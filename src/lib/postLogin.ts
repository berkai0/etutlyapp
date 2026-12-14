import { supabase } from './supabase'

/** Giriş sonrası nereye gidilecek. Kurallar veritabanı şemasından (profiles, user_roles, consent_records) gelir. */
export type PostLoginDestination = 'home' | 'onboarding' | 'consent_pending' | 'parent_link' | 'parent_approve'

export class AccountBlockedError extends Error {
  constructor(public readonly status: string) { super('account_blocked') }
}

/**
 * - profiles.account_status 'active' değilse: oturumu kapatır, AccountBlockedError fırlatır.
 * - Etkin (revoked_at IS NULL) rolü yoksa: 'onboarding' (complete_onboarding RPC’si çağrılacak).
 * - Yalnızca veli rolü varsa: karar bekleyen onay → 'parent_approve'; hiç öğrenci bağlantısı yok → 'parent_link'; aksi halde 'home'.
 * - 18 yaş altı (age_band ≠ 'age_18_plus') öğrenci ve 'account_creation' onayı 'granted' değilse: 'consent_pending'.
 *   Onay beklerken uygulamanın ne kadarının açık olacağı ürün kararıdır; bu dosya sadece yönlendirir.
 * Okumalar RLS ile sınırlıdır: kullanıcı kendi satırlarını, veli ise bağlı öğrencilerin onay kayıtlarını görür.
 */
export async function resolvePostLogin(): Promise<PostLoginDestination> {
  const { data: auth, error: authErr } = await supabase.auth.getUser()
  if (authErr || !auth.user) throw authErr ?? new Error('not_authenticated')
  const uid = auth.user.id

  const [profile, roles] = await Promise.all([
    supabase.from('profiles').select('account_status, age_band').eq('id', uid).single(),
    supabase.from('user_roles').select('role').eq('user_id', uid).is('revoked_at', null),
  ])
  if (profile.error) throw profile.error
  if (roles.error) throw roles.error

  if (profile.data.account_status !== 'active') {
    await supabase.auth.signOut()
    throw new AccountBlockedError(profile.data.account_status)
  }
  const names = (roles.data ?? []).map((r) => String(r.role))
  if (!names.length) return 'onboarding'

  if (names.includes('parent') && !names.includes('student')) return resolveParent()

  if (profile.data.age_band && profile.data.age_band !== 'age_18_plus') {
    const consent = await supabase.from('consent_records').select('id').eq('student_id', uid)
      .eq('consent_type', 'account_creation').eq('status', 'granted').limit(1)
    if (consent.error) throw consent.error
    if (!consent.data?.length) return 'consent_pending'
  }
  return 'home'
}

async function resolveParent(): Promise<PostLoginDestination> {
  // RLS: veli yalnızca bağlı öğrencilerin onay kayıtlarını görür.
  const pending = await supabase.from('consent_records').select('id')
    .eq('consent_type', 'account_creation').eq('status', 'pending').limit(1)
  if (pending.error) throw pending.error
  if (pending.data?.length) return 'parent_approve'

  const any = await supabase.from('consent_records').select('id').eq('consent_type', 'account_creation').limit(1)
  if (any.error) throw any.error
  if (any.data?.length) return 'home'

  const links = await supabase.from('parent_student_links').select('id').is('revoked_at', null).limit(1)
  if (links.error) throw links.error
  return links.data?.length ? 'home' : 'parent_link'
}
