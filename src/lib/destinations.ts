/**
 * Uygulamanın “hangi ekranda olmalı” modeli (saf dosya: ağ/Supabase yok, birim testi var).
 * Giriş sonrası hedefi `postLogin.ts` hesaplar; burada hedef → rota eşlemesi ve rol önceliği durur.
 */

/** Sunucudaki `app_role` değerlerinden mobil uygulamanın bildikleri. moderator/admin için mobil deneyim yok. */
export type AppRole = 'student' | 'parent' | 'teacher'

/** Giriş sonrası nereye gidilecek. Ana ekran rolüne göre ayrılır. */
export type PostLoginDestination =
  | 'home_student' | 'home_parent' | 'home_teacher'
  | 'onboarding' | 'consent_pending' | 'parent_link' | 'parent_approve'

/** Oturum açık olmayan ya da şifre yenileme sürerken dahil, uygulamanın tüm durumları. */
export type AppStatus = 'loading' | 'signed_out' | 'reset' | PostLoginDestination

/**
 * Birden çok etkin rolü olan hesap için hangi deneyimin açılacağı (soldan sağa öncelik).
 * Rol değiştirme (ör. öğretmen + veli) ürün kararı olarak sonraya bırakıldı; sıra tek yerden değişir.
 */
export const ROLE_PRIORITY: readonly AppRole[] = ['student', 'parent', 'teacher']

/**
 * Etkin rol adlarından uygulama rolünü seçer. Hiç rol yoksa null (→ onboarding).
 * Yalnızca mobilin tanımadığı roller varsa (moderator/admin) önceki davranış korunur: öğrenci akışı.
 */
export function primaryRole(names: readonly string[]): AppRole | null {
  if (!names.length) return null
  return ROLE_PRIORITY.find((r) => names.includes(r)) ?? 'student'
}

export const homeFor = (role: AppRole): PostLoginDestination =>
  role === 'parent' ? 'home_parent' : role === 'teacher' ? 'home_teacher' : 'home_student'

/** Durum → rota. Kök `index` bu eşlemeyle yönlendirir; `Stack.Protected` koruması da aynı durumlara bağlıdır. */
export function pathFor(status: AppStatus): string {
  switch (status) {
    case 'signed_out': return '/login'
    case 'reset': return '/reset-password'
    case 'onboarding': return '/onboarding'
    case 'consent_pending': return '/consent'
    case 'parent_link': return '/parent-link'
    case 'parent_approve': return '/parent-approve'
    case 'home_student': return '/student'
    case 'home_parent': return '/parent'
    case 'home_teacher': return '/teacher'
    default: return '/'
  }
}
