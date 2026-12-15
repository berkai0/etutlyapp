/** Saf (arayüzden bağımsız) kurallar: e-posta denetimi ve Supabase Auth hatalarının Türkçe karşılıkları. */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
export const isValidEmail = (v: string) => { const t = v.trim(); return t.length <= 254 && EMAIL_RE.test(t) }

interface AuthLike { code?: string; status?: number; message?: string; name?: string }

export function mapAuthError(e: unknown): string {
  const err = (e ?? {}) as AuthLike
  const msg = (err.message ?? '').toLowerCase()
  switch (err.code) {
    case 'invalid_credentials': return 'E-posta veya şifre hatalı. Kontrol edip tekrar dene.'
    case 'email_not_confirmed': return 'E-postanı henüz doğrulamadın. Gelen kutundaki bağlantıya dokun, sonra tekrar giriş yap.'
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit': return 'Çok fazla deneme yaptın. Birkaç dakika sonra tekrar dene.'
    case 'user_banned': return 'Bu hesap şu anda kullanıma kapalı. Destek ekibiyle iletişime geç.'
  }
  if (err.status === 429) return 'Çok fazla deneme yaptın. Birkaç dakika sonra tekrar dene.'
  if (err.name === 'AuthRetryableFetchError' || /network request failed|failed to fetch|fetch failed/.test(msg)) return 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene.'
  if (msg.includes('invalid login credentials')) return 'E-posta veya şifre hatalı. Kontrol edip tekrar dene.'
  return 'Giriş yapılamadı. Biraz sonra tekrar dene.'
}

/** profiles.account_status 'active' dışındaysa gösterilecek metin. */
export function blockedMessage(status: string): string {
  switch (status) {
    case 'suspended': return 'Hesabın askıya alındı. Destek ekibiyle iletişime geç.'
    case 'deactivated': return 'Hesabın devre dışı bırakılmış. Yeniden açmak için destek ekibiyle iletişime geç.'
    case 'pending_deletion': return 'Hesabın silinme sürecinde. İşlemi durdurmak için destek ekibiyle iletişime geç.'
    default: return 'Bu hesapla şu anda giriş yapılamıyor.'
  }
}

/* ---------- Kayıt (SignUpScreen) ---------- */
export const MIN_PASSWORD = 8
export const EMAIL_TAKEN = 'Bu e-posta adresiyle zaten bir hesap var. Giriş yapmayı dene.'

export function validateSignUp(v: { name: string; email: string; password: string; accepted: boolean }): string | null {
  if (v.name.trim().length < 2) return 'Adını yaz (en az 2 karakter).'
  if (!isValidEmail(v.email)) return 'Geçerli bir e-posta adresi yaz.'
  if (v.password.length < MIN_PASSWORD) return `Şifren en az ${MIN_PASSWORD} karakter olmalı.`
  if (v.password.trim().toLowerCase() === v.email.trim().toLowerCase()) return 'Şifren e-posta adresinle aynı olamaz.'
  if (!v.accepted) return 'Devam etmek için Kullanım Koşulları ve Gizlilik Politikası’nı kabul etmelisin.'
  return null
}

export function mapSignUpError(e: unknown): string {
  const err = (e ?? {}) as AuthLike
  const msg = (err.message ?? '').toLowerCase()
  switch (err.code) {
    case 'user_already_exists':
    case 'email_exists': return EMAIL_TAKEN
    case 'weak_password': return 'Bu şifre kolay tahmin edilebilir. Daha güçlü bir şifre seç.'
    case 'email_address_invalid':
    case 'validation_failed': return 'Geçerli bir e-posta adresi yaz.'
    case 'signup_disabled': return 'Şu anda yeni kayıt alınmıyor. Daha sonra tekrar dene.'
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit': return 'Çok fazla deneme yaptın. Birkaç dakika sonra tekrar dene.'
  }
  if (err.status === 429) return 'Çok fazla deneme yaptın. Birkaç dakika sonra tekrar dene.'
  if (err.name === 'AuthRetryableFetchError' || /network request failed|failed to fetch|fetch failed/.test(msg)) return 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene.'
  if (msg.includes('already registered')) return EMAIL_TAKEN
  return 'Kayıt tamamlanamadı. Biraz sonra tekrar dene.'
}

/* ---------- Şifre yenileme (ResetPasswordScreen) ---------- */
export const MAX_PASSWORD = 72 // bcrypt sınırı

export function validateNewPassword(password: string, confirm: string, email?: string | null): string | null {
  if (password.length < MIN_PASSWORD) return `Şifren en az ${MIN_PASSWORD} karakter olmalı.`
  if (password.length > MAX_PASSWORD) return `Şifren en fazla ${MAX_PASSWORD} karakter olabilir.`
  if (email && password.trim().toLowerCase() === email.trim().toLowerCase()) return 'Şifren e-posta adresinle aynı olamaz.'
  if (password !== confirm) return 'Şifreler birbiriyle uyuşmuyor.'
  return null
}

export function mapResetError(e: unknown): string {
  const err = (e ?? {}) as AuthLike
  const msg = (err.message ?? '').toLowerCase()
  switch (err.code) {
    case 'same_password': return 'Yeni şifren eskisiyle aynı olamaz. Farklı bir şifre seç.'
    case 'weak_password': return 'Bu şifre kolay tahmin edilebilir. Daha güçlü bir şifre seç.'
    case 'session_expired':
    case 'session_not_found':
    case 'refresh_token_not_found': return 'Bağlantının süresi dolmuş. Giriş ekranından yeni bir şifre yenileme bağlantısı iste.'
    case 'over_request_rate_limit': return 'Çok fazla deneme yaptın. Birkaç dakika sonra tekrar dene.'
  }
  if (err.status === 429) return 'Çok fazla deneme yaptın. Birkaç dakika sonra tekrar dene.'
  if (err.name === 'AuthRetryableFetchError' || /network request failed|failed to fetch|fetch failed/.test(msg)) return 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene.'
  return 'Şifre değiştirilemedi. Biraz sonra tekrar dene.'
}
