/** Veli bağlantı kodu (issue_parent_invite): 8 karakter, alfabe sunucudaki ile aynı (I, O, 0, 1 yok). */
export const INVITE_LENGTH = 8
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const LINK_HOST = 'parent-link'

export const normalizeInviteCode = (raw: string) => raw.toUpperCase().replace(/[^A-Z0-9]/g, '')

export function isValidInviteCode(code: string): boolean {
  return code.length === INVITE_LENGTH && [...code].every((c) => ALPHABET.includes(c))
}

/** "ABCD 2345" biçimi (okunurluk için). */
export const formatInviteCode = (code: string) => `${code.slice(0, 4)} ${code.slice(4)}`

/** QR’ın içeriği. Kamera uygulamasıyla okutulursa Etütly açılır; uygulama içi tarayıcı kodu doğrudan alır. */
export const buildInviteLink = (code: string, scheme = 'etutly') => `${scheme}://${LINK_HOST}?code=${code}`

/**
 * QR ya da elle girilen metinden kodu çıkarır; geçerli değilse null.
 * Kabul: ham kod, "ABCD 2345", ya da `…://parent-link?code=XXXXXXXX` bağlantısı.
 * Başka bir QR’ın (ör. bir web sitesi) içinden kod “uydurmaz”.
 */
export function extractInviteCode(payload: string): string | null {
  const text = payload.trim()
  if (!text) return null
  let candidate: string
  if (text.includes('://')) {
    if (!new RegExp(`/${LINK_HOST}[/?]`, 'i').test(text)) return null  // etutly://parent-link?… ve exp://host:8081/--/parent-link?…
    const m = /[?&]code=([A-Za-z0-9]+)/.exec(text)
    if (!m) return null
    candidate = m[1]
  } else {
    if (text.length > INVITE_LENGTH + 4) return null
    candidate = text
  }
  const code = normalizeInviteCode(candidate)
  return isValidInviteCode(code) ? code : null
}
