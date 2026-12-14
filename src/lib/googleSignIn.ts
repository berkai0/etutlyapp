import * as WebBrowser from 'expo-web-browser'
import { supabase } from './supabase'
import { AUTH_REDIRECT, completeSessionFromUrl } from './authUrl'

WebBrowser.maybeCompleteAuthSession()

/**
 * true: oturum açıldı · false: kullanıcı vazgeçti. Hata olursa fırlatır.
 * Oturum açma adımı authUrl.completeSessionFromUrl’dedir: App.tsx’teki derin bağlantı dinleyicisi aynı adresi
 * yakalasa bile PKCE kodu yalnızca bir kez kullanılır.
 */
export async function signInWithGoogle(): Promise<boolean> {
  const { data, error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: AUTH_REDIRECT, skipBrowserRedirect: true } })
  if (error || !data?.url) throw error ?? new Error('oauth_no_url')

  const res = await WebBrowser.openAuthSessionAsync(data.url, AUTH_REDIRECT)
  if (res.type !== 'success') return false
  if (await completeSessionFromUrl(res.url)) return true
  throw new Error('oauth_no_session')
}
