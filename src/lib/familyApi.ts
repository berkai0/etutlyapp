import AsyncStorage from '@react-native-async-storage/async-storage'
import { supabase } from './supabase'
import { FamilyError, isAlreadyOnboarded } from './familyErrors'
import { isValidInviteCode } from './inviteCode'
import type { OnboardingRole, AgeBand } from './ageRules'

/** Veli onay metninin sürümü (consent_records.consent_version’a yazılır; en fazla 50 karakter). */
export const CONSENT_VERSION = process.env.EXPO_PUBLIC_CONSENT_VERSION ?? 'v1'

export interface Invite { code: string; expiresAt: string }
export type StudentConsentStatus = 'no_link' | 'awaiting_approval' | 'granted' | 'denied' | 'revoked'
export interface PendingConsent { id: string; studentId: string; studentName: string }
export interface NameSeed { needsName: boolean; suggested: string }

/** Ekranların konuştuğu arayüz. Gerçek uygulama Supabase’i kullanır; testte/önizlemede sahtesi verilebilir. */
export interface FamilyApi {
  /** Öğrenci: veli bağlantı kodu (süresi dolmadıkça aynı kod; force=true yenisini üretir). */
  issueInvite(force?: boolean): Promise<Invite>
  /** Öğrenci: veli bağlantısı ve onay durumu. */
  getStudentStatus(): Promise<StudentConsentStatus>
  /** Veli: öğrencinin kodunu kullanarak bağlan. Hata olursa fırlatır. */
  redeemInvite(code: string): Promise<void>
  /** Veli: karar bekleyen hesap-açma onayları. */
  listPendingConsents(): Promise<PendingConsent[]>
  /** Veli: onayla (grant=true) ya da reddet. */
  decideConsent(id: string, grant: boolean): Promise<void>
  /** Rol + doğum tarihi (yalnızca yaş aralığı saklanır). */
  completeOnboarding(role: OnboardingRole, isoBirthDate: string, name?: string): Promise<{ role: OnboardingRole; ageBand: AgeBand }>
  /** Google gibi yollarla gelip adı “Kullanıcı” kalanlar için ad önerisi. */
  getNameSeed(): Promise<NameSeed>
}

async function uid(): Promise<string> {
  const { data, error } = await supabase.auth.getUser()
  if (error || !data.user) throw new FamilyError('not_authenticated')
  return data.user.id
}
const inviteKey = (id: string) => `etutly:invite:${id}`

export const realFamilyApi: FamilyApi = {
  async issueInvite(force = false) {
    const id = await uid()
    if (!force) {
      try {
        const raw = await AsyncStorage.getItem(inviteKey(id))
        const v = raw ? (JSON.parse(raw) as Invite) : null
        if (v && isValidInviteCode(v.code) && Date.parse(v.expiresAt) - Date.now() > 60_000) return v
      } catch { /* önbellek bozuksa yenisini al */ }
    }
    const { data, error } = await supabase.rpc('issue_parent_invite')
    if (error) throw error
    const invite: Invite = { code: String(data.code), expiresAt: String(data.expires_at) }
    await AsyncStorage.setItem(inviteKey(id), JSON.stringify(invite)).catch(() => {})
    return invite
  },

  async getStudentStatus() {
    const id = await uid()
    const [link, consent] = await Promise.all([
      supabase.from('parent_student_links').select('id').eq('student_id', id).is('revoked_at', null).limit(1),
      supabase.from('consent_records').select('status').eq('student_id', id).eq('consent_type', 'account_creation')
        .order('requested_at', { ascending: false }).limit(1),
    ])
    if (link.error) throw link.error
    if (consent.error) throw consent.error
    const linked = (link.data?.length ?? 0) > 0
    const status = consent.data?.[0]?.status as string | undefined
    let result: StudentConsentStatus
    if (!linked) result = 'no_link'                                  // onay, aktif bir veliye bağlı olmadan geçerli sayılmaz
    else if (status === 'granted') result = 'granted'
    else if (status === 'denied') result = 'denied'
    else if (status === 'revoked') result = 'revoked'
    else result = 'awaiting_approval'
    if (result !== 'no_link') await AsyncStorage.removeItem(inviteKey(id)).catch(() => {}) // kod kullanıldı
    return result
  },

  async redeemInvite(code) {
    const { data, error } = await supabase.rpc('redeem_parent_invite', { p_code: code })
    if (error) throw error
    if (!data?.ok) throw new FamilyError(String(data?.error ?? 'invalid_or_expired_invite'))
  },

  async listPendingConsents() {
    const { data, error } = await supabase.from('consent_records').select('id, student_id')
      .eq('consent_type', 'account_creation').eq('status', 'pending')   // RLS: yalnızca bağlı öğrencilerin kayıtları
    if (error) throw error
    if (!data?.length) return []
    const ids = data.map((r) => r.student_id as string)
    const names = await supabase.from('profiles').select('id, display_name').in('id', ids)  // profiles_select_linked_parent
    const byId = new Map((names.data ?? []).map((p) => [p.id as string, p.display_name as string]))
    return data.map((r) => ({ id: r.id as string, studentId: r.student_id as string, studentName: byId.get(r.student_id as string) ?? 'Öğrencin' }))
  },

  async decideConsent(id, grant) {
    const patch = grant ? { status: 'granted', consent_version: CONSENT_VERSION } : { status: 'denied' }
    const { data, error } = await supabase.from('consent_records').update(patch).eq('id', id).eq('status', 'pending').select('id')
    if (error) throw error
    if (!data?.length) throw new FamilyError('consent_not_updated')
  },

  async completeOnboarding(role, isoBirthDate, name) {
    const { data, error } = await supabase.rpc('complete_onboarding', { p_role: role, p_birth_date: isoBirthDate, p_display_name: name ?? null })
    if (error) {
      if (isAlreadyOnboarded(error)) return { role, ageBand: 'age_18_plus' } // çağıran yönlendirmeyi yeniden hesaplar
      throw error
    }
    return { role: data.role as OnboardingRole, ageBand: data.age_band as AgeBand }
  },

  async getNameSeed() {
    const { data } = await supabase.auth.getUser()
    const user = data.user
    if (!user) return { needsName: false, suggested: '' }
    const meta = (user.user_metadata ?? {}) as Record<string, unknown>
    const suggested = String(meta.display_name ?? meta.full_name ?? meta.name ?? '').trim().slice(0, 60)
    const prof = await supabase.from('profiles').select('display_name').eq('id', user.id).single()
    return { needsName: !prof.data || prof.data.display_name === 'Kullanıcı', suggested }
  },
}
