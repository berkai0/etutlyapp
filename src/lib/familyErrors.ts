/** Aile/onay akışının hata kodları ve Türkçe karşılıkları (saf dosya). */
export class FamilyError extends Error {
  readonly code: string
  constructor(code: string) { super(code); this.code = code }
}

const RULES: Array<[RegExp, string]> = [
  [/too_many_attempts/, 'Çok fazla hatalı deneme yaptın. 15 dakika sonra tekrar dene.'],
  [/invalid_or_expired_invite/, 'Kod geçersiz ya da süresi dolmuş. Öğrenciden yeni bir kod iste.'],
  [/too_many_requests/, 'Çok fazla kod istedin. Bir saat sonra tekrar dene.'],
  [/parent_role_required/, 'Bu işlem için veli hesabı gerekir.'],
  [/student_role_required/, 'Bu işlem için öğrenci hesabı gerekir.'],
  [/too_young/, 'Etütly 10 yaşından küçükler için kullanılamıyor.'],
  [/adult_required/, 'Veli ve öğretmen hesapları için 18 yaşında ya da daha büyük olmalısın.'],
  [/invalid_birth_date/, 'Doğum tarihini kontrol et.'],
  [/account_not_active/, 'Bu hesap şu anda kullanıma kapalı. Destek ekibiyle iletişime geç.'],
  [/not_authenticated/, 'Oturumun sona ermiş. Lütfen tekrar giriş yap.'],
  [/consent_not_updated/, 'Onay işlemi tamamlanamadı. Sayfayı yenileyip tekrar dene.'],
  [/network request failed|failed to fetch|fetch failed/, 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene.'],
]

export function describeFamilyError(e: unknown): string {
  const text = (e instanceof FamilyError ? e.code : (e as { message?: string } | null)?.message ?? '').toLowerCase()
  for (const [re, msg] of RULES) if (re.test(text)) return msg
  return 'Bir sorun oluştu. Biraz sonra tekrar dene.'
}

/** Rol/yaş uyuşmazlığı gibi “zaten tamamlanmış” durumlar hata sayılmaz. */
export const isAlreadyOnboarded = (e: unknown) => /already_onboarded/.test(((e as { message?: string } | null)?.message ?? '').toLowerCase())
