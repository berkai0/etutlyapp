import { useCallback, useEffect, useRef, useState } from 'react'
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { useFonts, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold } from '@expo-google-fonts/nunito'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './src/lib/supabase'
import { completeSessionFromUrl, isAuthCallback, isAuthReset } from './src/lib/authUrl'
import { resolvePostLogin, type PostLoginDestination } from './src/lib/postLogin'
import LoginScreen from './src/screens/auth/LoginScreen'
import SignUpScreen from './src/screens/auth/SignUpScreen'
import OnboardingScreen from './src/screens/auth/OnboardingScreen'
import ResetPasswordScreen from './src/screens/auth/ResetPasswordScreen'
import StudentConsentScreen from './src/screens/family/StudentConsentScreen'
import ParentLinkScreen from './src/screens/family/ParentLinkScreen'
import ParentApproveScreen from './src/screens/family/ParentApproveScreen'
import LoadingScreen from './src/components/LoadingScreen'
import { colors, fonts } from './src/theme/colors'

type Route = 'login' | 'signup' | 'reset_password' | 'reset_expired' | PostLoginDestination

/**
 * TEST İSKELETİ: gerçek uygulamada burası router (expo-router / react-navigation) olacak;
 * ekranlar router’dan bağımsızdır, yalnızca callback prop’larını bağlamak yeterli.
 */
export default function App() {
  const [loaded] = useFonts({ Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold })
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [route, setRoute] = useState<Route | null>(null)
  // Şifre yenileme akışı sürerken (oturum yeni açıldı) arka plandaki otomatik yönlendirme ekranı ezmesin.
  const resetting = useRef(false)

  // Oturum durumu
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s)
      if (!s) setRoute((r) => (r === 'signup' ? 'signup' : 'login'))
    })
    return () => data.subscription.unsubscribe()
  }, [])

  // Uygulama açılışı: oturum varsa rolüne/durumuna göre doğru ekrana, yoksa girişe.
  useEffect(() => {
    if (route !== null || session === undefined) return
    if (!session) { setRoute('login'); return }
    resolvePostLogin().then((r) => { if (!resetting.current) setRoute(r) }).catch(() => { if (!resetting.current) setRoute('login') })
  }, [session, route])

  // Derin bağlantı: e-posta doğrulama bağlantısı uygulamayı açar → oturum aç → yönlendir.
  useEffect(() => {
    const handle = (url: string | null | undefined) => {
      if (isAuthReset(url)) {
        resetting.current = true
        completeSessionFromUrl(url)
          .then((ok) => setRoute(ok ? 'reset_password' : 'reset_expired'))
          .catch(() => setRoute('reset_expired'))
        return
      }
      if (!isAuthCallback(url)) return
      completeSessionFromUrl(url).then((ok) => (ok ? resolvePostLogin().then(setRoute) : undefined)).catch((e) => console.warn('auth link hatası'))
    }
    void Linking.getInitialURL().then(handle)
    const sub = Linking.addEventListener('url', (e) => handle(e.url))
    return () => sub.remove()
  }, [])

  const signOut = useCallback(() => { resetting.current = false; void supabase.auth.signOut(); setRoute('login') }, [])
  const refreshRoute = useCallback(() => { void resolvePostLogin().then(setRoute).catch(() => setRoute('login')) }, [])

  // Yükleme ekranı: font + oturum/rota çözülene kadar (telefon genişliğinde çerçeve içinde).
  if (!loaded || route === null) {
    return <View style={st.root}><View style={st.frame}><LoadingScreen /></View></View>
  }

  let screen
  switch (route) {
    case 'login': screen = <LoginScreen onAuthenticated={setRoute} onSignUp={() => setRoute('signup')} />; break
    case 'signup': screen = <SignUpScreen onAuthenticated={setRoute} onLogin={() => setRoute('login')} />; break
    case 'reset_password':
    case 'reset_expired':
      screen = <ResetPasswordScreen expired={route === 'reset_expired'} onDone={(d) => { resetting.current = false; setRoute(d) }} onCancel={signOut} />
      break
    case 'onboarding': screen = <OnboardingScreen onDone={setRoute} onSignOut={signOut} />; break
    case 'consent_pending': screen = <StudentConsentScreen onApproved={() => setRoute('home')} onSignOut={signOut} />; break
    case 'parent_link': screen = <ParentLinkScreen onLinked={() => setRoute('parent_approve')} onSignOut={signOut} />; break
    case 'parent_approve': screen = <ParentApproveScreen onDone={refreshRoute} onSignOut={signOut} />; break
    default:
      screen = (
        <View style={st.center}>
          <Text style={st.h}>Giriş başarılı ✅</Text>
          <Text style={st.p}>{session?.user.email}</Text>
          <Pressable style={st.btn} onPress={signOut}><Text style={st.btnT}>Çıkış yap</Text></Pressable>
        </View>
      )
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {/* Telefonda tam ekran; tarayıcıda (web) telefon genişliğinde ortalanır. */}
      <View style={st.root}><View style={st.frame}>{screen}</View></View>
    </SafeAreaProvider>
  )
}

const st = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', backgroundColor: colors.bgBottom },
  frame: { flex: 1, width: '100%', maxWidth: 480 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.bgTop },
  h: { fontFamily: fonts.black, fontSize: 24, color: colors.ink },
  p: { fontFamily: fonts.semi, fontSize: 16, color: colors.muted },
  btn: { marginTop: 12, paddingHorizontal: 22, paddingVertical: 12, borderRadius: 24, backgroundColor: colors.primary },
  btnT: { fontFamily: fonts.bold, color: '#fff', fontSize: 16 },
})
