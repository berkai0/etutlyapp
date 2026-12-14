import * as ExpoLinking from 'expo-linking'
import { supabase } from './supabase'

/** Dönüş adresi (Supabase → Authentication → URL Configuration → Redirect URLs listesine eklenmeli). */
export const AUTH_REDIRECT = ExpoLinking.createURL('auth/callback')

export function readAuthParams(url: string) {
  const [beforeHash, hash = ''] = url.split('#')
  const query = beforeHash.includes('?') ? beforeHash.split('?')[1] : ''
  const p = new URLSearchParams(`${query}&${hash}`)
  return { code: p.get('code'), access: p.get('access_token'), refresh: p.get('refresh_token'), error: p.get('error_description') ?? p.get('error') }
}

const inflight = new Map<string, Promise<boolean>>()

/**
 * Bir auth dönüş adresinden (Google girişi ya da e-posta doğrulama bağlantısı) oturum açar.
 * Aynı adres hem tarayıcı oturumundan hem derin bağlantıdan gelebilir; çift işlemi engellemek için tek sefer çalışır.
 * true: oturum açıldı · false: adreste oturum bilgisi yok.
 */
export function completeSessionFromUrl(url: string): Promise<boolean> {
  const { code, access, refresh, error } = readAuthParams(url)
  if (error) return Promise.reject(new Error(error))
  const key = code ?? access
  if (!key) return Promise.resolve(false)
  const existing = inflight.get(key)
  if (existing) return existing

  const run = (async () => {
    if (code) { const r = await supabase.auth.exchangeCodeForSession(code); if (r.error) throw r.error; return true }
    if (access && refresh) { const r = await supabase.auth.setSession({ access_token: access, refresh_token: refresh }); if (r.error) throw r.error; return true }
    return false
  })()
  inflight.set(key, run)
  return run
}
