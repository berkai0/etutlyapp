import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { resolvePostLogin } from '../lib/postLogin'
import type { AppStatus, PostLoginDestination } from '../lib/destinations'

interface AuthContextValue {
  /** Uygulamanın nerede olması gerektiği; kök düzen (`Stack.Protected`) ve `index` buna göre yönlendirir. */
  status: AppStatus
  session: Session | null
  /** Şifre yenileme bağlantısı geçersiz/süresi dolmuşsa true (`status === 'reset'` iken anlamlı). */
  resetExpired: boolean
  /** Ekranlar (giriş, kayıt, onboarding…) hedefi hesaplayıp buraya bildirir. */
  setDestination: (dest: PostLoginDestination) => void
  /** Hedefi sunucudan yeniden hesaplar (hata olursa girişe döner). */
  refresh: () => Promise<void>
  signOut: () => Promise<void>
  /** `auth/reset` rotası: bağlantı işlenmeye başlandı (arka plandaki otomatik yönlendirme ekranı ezmesin). */
  startReset: () => void
  finishReset: (ok: boolean) => void
  /** Yeni şifre belirlendi → hesabın hedefine geç. */
  endReset: (dest: PostLoginDestination) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth yalnızca <AuthProvider> içinde kullanılabilir')
  return ctx
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [status, setStatus] = useState<AppStatus>('loading')
  const [resetExpired, setResetExpired] = useState(false)
  // Şifre yenileme akışı sürerken (oturum yeni açıldı) arka plandaki otomatik yönlendirme ekranı ezmesin.
  const resetting = useRef(false)

  const resolve = useCallback(async () => {
    try {
      const dest = await resolvePostLogin()
      if (!resetting.current) setStatus(dest)
    } catch {
      if (!resetting.current) setStatus('signed_out')
    }
  }, [])

  // Oturum durumu
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
      if (!s && !resetting.current) setStatus('signed_out')
    })
    return () => data.subscription.unsubscribe()
  }, [])

  // Uygulama açılışı: oturum varsa rolüne/durumuna göre doğru hedefe, yoksa girişe.
  // Sonraki geçişleri ekranlar (setDestination/refresh) yönetir; oturum olayları burada hedefi yeniden hesaplamaz.
  useEffect(() => {
    if (status !== 'loading' || session === undefined) return
    if (!session) { setStatus('signed_out'); return }
    void resolve()
  }, [session, status, resolve])

  const setDestination = useCallback((dest: PostLoginDestination) => setStatus(dest), [])
  const refresh = useCallback(() => resolve(), [resolve])

  const signOut = useCallback(async () => {
    resetting.current = false
    setStatus('signed_out')
    await supabase.auth.signOut()
  }, [])

  const startReset = useCallback(() => { resetting.current = true }, [])
  const finishReset = useCallback((ok: boolean) => {
    resetting.current = true
    setResetExpired(!ok)
    setStatus('reset')
  }, [])
  const endReset = useCallback((dest: PostLoginDestination) => {
    resetting.current = false
    setStatus(dest)
  }, [])

  const value = useMemo<AuthContextValue>(() => ({
    status, session: session ?? null, resetExpired, setDestination, refresh, signOut, startReset, finishReset, endReset,
  }), [status, session, resetExpired, setDestination, refresh, signOut, startReset, finishReset, endReset])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
