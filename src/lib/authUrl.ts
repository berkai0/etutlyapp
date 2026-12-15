import * as ExpoLinking from 'expo-linking'
import { supabase } from './supabase'

/** Dönüş adresi (Supabase → Authentication → URL Configuration → Redirect URLs listesine eklenmeli). */
export const AUTH_REDIRECT = ExpoLinking.createURL('auth/callback')

/** Şifre yenileme e-postasının dönüş adresi (Redirect URLs listesine eklenmeli). */
export const AUTH_RESET_REDIRECT = ExpoLinking.createURL('auth/reset')

const pathOf = (u: string) => u.split(/[?#]/)[0]

/**
 * Yalnızca bu uygulamanın kendi dönüş adreslerine ait bağlantıları kabul eder.
 * Başka bir uygulamanın/sayfanın `etutly://…auth/callback…` biçiminde uydurduğu adresler reddedilir.
 */
export function isAuthCallback(url: string | null | undefined): url is string {
  return !!url && pathOf(url) === pathOf(AUTH_REDIRECT)
}

export function isAuthReset(url: string | null | undefined): url is string {
  return !!url && pathOf(url) === pathOf(AUTH_RESET_REDIRECT)
}

export function readAuthParams(url: string) {
  const [beforeHash, hash = ''] = url.split('#')
  const query = beforeHash.includes('?') ? beforeHash.split('?')[1] : ''
  const p = new URLSearchParams(`${query}&${hash}`)
  // Not: access_token/refresh_token bilerek OKUNMAZ. PKCE akışında yalnızca `code` geçerlidir ve bu cihazdaki
  // code_verifier ile eşleşmezse reddedilir; böylece saldırganın hazırladığı bir bağlantı (login CSRF / oturum
  // sabitleme) kurbanı saldırganın hesabına giriş yaptıramaz.
  return { code: p.get('code'), error: p.get('error_description') ?? p.get('error') }
}

const inflight = new Map<string, Promise<boolean>>()

/**
 * Bir auth dönüş adresinden (Google girişi ya da e-posta doğrulama bağlantısı) oturum açar.
 * Aynı adres hem tarayıcı oturumundan hem derin bağlantıdan gelebilir; çift işlemi engellemek için tek sefer çalışır.
 * true: oturum açıldı · false: adreste oturum bilgisi yok.
 */
export function completeSessionFromUrl(url: string): Promise<boolean> {
  if (!isAuthCallback(url) && !isAuthReset(url)) return Promise.resolve(false)
  const { code, error } = readAuthParams(url)
  if (error) return Promise.reject(new Error(error))
  if (!code) return Promise.resolve(false)
  const key = code
  const existing = inflight.get(key)
  if (existing) return existing

  const run = (async () => {
    const r = await supabase.auth.exchangeCodeForSession(code)
    if (r.error) throw r.error
    return true
  })()
  inflight.set(key, run)
  run.catch(() => inflight.delete(key))
  return run
}
