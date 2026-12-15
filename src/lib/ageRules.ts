/** Doğum tarihi / yaş kuralları. complete_onboarding RPC’sinin kurallarıyla birebir aynıdır (sunucu yine de doğrular). */
export type OnboardingRole = 'student' | 'parent' | 'teacher'
export type AgeBand = 'age_10_13' | 'age_14_17' | 'age_18_plus'

export const MIN_AGE = 10
export const ADULT_AGE = 18

/** GG / AA / YYYY → Date. Geçersiz, gelecek ya da 100 yıldan eski tarihte null. */
export function parseBirthDate(day: string, month: string, year: string, today: Date = new Date()): Date | null {
  if (!/^\d{1,2}$/.test(day) || !/^\d{1,2}$/.test(month) || !/^\d{4}$/.test(year)) return null
  const d = Number(day), m = Number(month), y = Number(year)
  const date = new Date(y, m - 1, d)
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null
  const t0 = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  if (date > t0) return null
  const oldest = new Date(t0.getFullYear() - 100, t0.getMonth(), t0.getDate())
  if (date < oldest) return null
  return date
}

/** Tam yaş (PostgreSQL age() ile aynı: doğum günü gelmeden yaş artmaz; 29 Şubat doğumlular artık olmayan yılda 1 Mart’ta). */
export function calcAge(birth: Date, today: Date = new Date()): number {
  let age = today.getFullYear() - birth.getFullYear()
  const beforeBirthday = today.getMonth() < birth.getMonth() || (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate())
  if (beforeBirthday) age -= 1
  return age
}

export function ageBand(age: number): AgeBand {
  return age < 14 ? 'age_10_13' : age < ADULT_AGE ? 'age_14_17' : 'age_18_plus'
}

export const toIsoDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export type AgeCheck =
  | { ok: true; age: number; band: AgeBand; needsParent: boolean }
  | { ok: false; reason: 'too_young' | 'adult_required' }

export function checkAge(role: OnboardingRole, birth: Date, today: Date = new Date()): AgeCheck {
  const age = calcAge(birth, today)
  if (age < MIN_AGE) return { ok: false, reason: 'too_young' }
  if (role !== 'student' && age < ADULT_AGE) return { ok: false, reason: 'adult_required' } // veli ve öğretmen reşit olmalı
  return { ok: true, age, band: ageBand(age), needsParent: role === 'student' && age < ADULT_AGE }
}
