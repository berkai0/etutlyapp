import { supabase } from './supabase'
import { homeFor, primaryRole, type PostLoginDestination } from './destinations'

/** Kurallar veritabanı şemasından (profiles, user_roles, consent_records) gelir. Tür `destinations.ts`’te tanımlı. */
export type { PostLoginDestination } from './destinations'

export class AccountBlockedError extends Error {
  constructor(public readonly status: string) { super('account_blocked') }
}

/**
 * - profiles.account_status 'active' değilse: oturumu kapatır, AccountBlockedError fırlatır.
 * - Etkin (revoked_at IS NULL) rolü yoksa: 'onboarding' (complete_onboarding RPC’si çağrılacak).
 * - Rol önceliği `destinations.primaryRole`’dedir (öğrenci > veli > öğretmen).
 * - Veli: karar bekleyen onay → 'parent_approve'; hiç öğrenci bağlantısı yok → 'parent_link'; aksi halde 'home_parent'.
 * - Öğretmen: 'home_teacher' (reşit olma zorunluluğu complete_onboarding RPC’sindedir).
 * - 18 yaş altı (age_band ≠ 'age_18_plus') öğrenci ve 'account_creation' onayı 'granted' değilse: 'consent_pending'; değilse 'home_student'.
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
  const role = primaryRole(names)
  if (!role) return 'onboarding'
  if (role === 'parent') return resolveParent()
  if (role === 'teacher') return homeFor('teacher')

  if (profile.data.age_band && profile.data.age_band !== 'age_18_plus') {
    const consent = await supabase.from('consent_records').select('id').eq('student_id', uid)
      .eq('consent_type', 'account_creation').eq('status', 'granted').limit(1)
    if (consent.error) throw consent.error
    if (!consent.data?.length) return 'consent_pending'
  }
  return homeFor('student')
}

async function resolveParent(): Promise<PostLoginDestination> {
  // RLS: veli yalnızca bağlı öğrencilerin onay kayıtlarını görür.
  const pending = await supabase.from('consent_records').select('id')
    .eq('consent_type', 'account_creation').eq('status', 'pending').limit(1)
  if (pending.error) throw pending.error
  if (pending.data?.length) return 'parent_approve'

  const any = await supabase.from('consent_records').select('id').eq('consent_type', 'account_creation').limit(1)
  if (any.error) throw any.error
  if (any.data?.length) return homeFor('parent')

  const links = await supabase.from('parent_student_links').select('id').is('revoked_at', null).limit(1)
  if (links.error) throw links.error
  return links.data?.length ? homeFor('parent') : 'parent_link'
}
