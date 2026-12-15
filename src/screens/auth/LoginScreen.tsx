import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react'
import {
  ActivityIndicator, Image, Keyboard, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView,
  StyleSheet, Text, TextInput, View,
} from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import * as ExpoLinking from 'expo-linking'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { supabase } from '../../lib/supabase'
import { colors, fonts } from '../../theme/colors'
import { blockedMessage, isValidEmail, mapAuthError } from '../../lib/authErrors'
import { AccountBlockedError, resolvePostLogin, type PostLoginDestination } from '../../lib/postLogin'
import { signInWithGoogle } from '../../lib/googleSignIn'

// Görseller: arka plan, karakterler (şeffaf), mezuniyet şapkası (şeffaf) ve resmi çok renkli Google “G”.
const BG = require('../../../assets/auth/login-bg.webp')
const CAP = require('../../../assets/auth/cap.png')
const HERO = require('../../../assets/auth/login-hero.webp')
const GOOGLE_G = require('../../../assets/auth/google-g.png')

const PRIVACY_URL = process.env.EXPO_PUBLIC_PRIVACY_URL ?? ''
const TERMS_URL = process.env.EXPO_PUBLIC_TERMS_URL ?? ''
const RESET_COOLDOWN_MS = 60_000
const HERO_MIN_HEIGHT = 110 // karakterlere ayrılan alan bundan küçükse gizlenir (küçük ekran / klavye)

interface Props {
  /** Giriş (e-posta ya da Google) tamamlandığında çağrılır; hedefe yönlendirmeyi uygulamanın router’ı yapar. */
  onAuthenticated: (dest: PostLoginDestination) => void
  onSignUp: () => void
}

type Busy = null | 'password' | 'google'

export default function LoginScreen({ onAuthenticated, onSignUp }: Props) {
  const insets = useSafeAreaInsets()
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null)
  const resetAfter = useRef(0)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [busy, setBusy] = useState<Busy>(null)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)

  const [keyboardUp, setKeyboardUp] = useState(false)
  const [heroH, setHeroH] = useState(0)
  const showHero = !keyboardUp && heroH >= HERO_MIN_HEIGHT

  // Klavye açılınca karakterleri gizle: form ekrana sığsın, kaydırma gerekmesin.
  useEffect(() => {
    const ios = Platform.OS === 'ios'
    const a = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', () => setKeyboardUp(true))
    const b = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setKeyboardUp(false))
    return () => { a.remove(); b.remove() }
  }, [])

  const clear = () => { setError(null); setInfo(null) }

  /** Oturum açıldıktan sonra hesap durumu/rol/onay kontrolü ve yönlendirme. */
  const finish = async () => {
    try { onAuthenticated(await resolvePostLogin()) }
    catch (e) { setError(e instanceof AccountBlockedError ? blockedMessage(e.status) : mapAuthError(e)) }
  }

  const login = async () => {
    if (busy) return
    clear()
    if (!isValidEmail(email)) return setError('Geçerli bir e-posta adresi yaz.')
    if (!password) return setError('Şifreni yaz.')
    setBusy('password')
    try {
      const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password })
      if (err) return setError(mapAuthError(err))
      await finish()
    } catch (e) { setError(mapAuthError(e)) }
    finally { setBusy(null) }
  }

  const google = async () => {
    if (busy) return
    clear()
    setBusy('google')
    try { if (await signInWithGoogle()) await finish() }
    catch (e) { setError(mapAuthError(e)) }
    finally { setBusy(null) }
  }

  const forgot = async () => {
    if (busy) return
    clear()
    if (!isValidEmail(email)) return setError('Şifreni yenilemek için önce e-posta adresini yaz.')
    if (Date.now() < resetAfter.current) return setInfo('Bağlantı az önce gönderildi. Yenisini istemek için biraz bekle.')
    resetAfter.current = Date.now() + RESET_COOLDOWN_MS
    try { await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: ExpoLinking.createURL('auth/reset') }) } catch { /* sonucu açığa çıkarma */ }
    // Hesap var mı yok mu belli olmasın diye mesaj her durumda aynı.
    setInfo('Bu e-posta kayıtlıysa şifre yenileme bağlantısı gönderildi. Gelen kutunu kontrol et.')
  }

  const openLink = (url: string) => { if (/^https:\/\//i.test(url)) void Linking.openURL(url) }

  return (
    <View style={s.fill}>
      {/* ImageBackground yerine kendi tam ekran görselimiz: web’de ImageBackground görseli doğal boyutunda çiziyordu. */}
      <Image source={BG} style={s.bg} accessible={false} />
      <KeyboardAvoidingView style={s.flex1} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* İçerik ekrana sığar (karakter alanı esner); yalnızca çok küçük ekranda kaydırma açılır. */}
        <ScrollView
          bounces={false} overScrollMode="never" keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
          contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 10 }}
        >
          <View style={s.header}>
            <View style={s.brand} accessible accessibilityRole="image" accessibilityLabel="Etütly">
              <Image source={CAP} style={s.cap} resizeMode="contain" />
              <Text style={s.brandText}>Etütly</Text>
            </View>
            <Text style={s.tagline} accessibilityRole="header">Derslerin artık hep yanında!</Text>
            <Text style={s.sub}>Hedeflerine birlikte ulaşalım ✨💜</Text>
          </View>

          <View
            style={[s.heroBox, keyboardUp && { flex: 0, height: 0 }]}
            onLayout={(e) => setHeroH(e.nativeEvent.layout.height)}
          >
            {showHero && <Image source={HERO} style={s.heroImg} resizeMode="contain" accessible={false} />}
          </View>

          <View style={s.card}>
            <Text style={s.title} accessibilityRole="header">Etütly’e hoş geldin!</Text>
            <Text style={s.cardSub}>Hesabına giriş yap ve öğrenmeye devam et.</Text>

            <Field icon="mail">
              <TextInput
                style={s.input} value={email} onChangeText={(t) => { setEmail(t); if (error) setError(null) }}
                placeholder="E-posta adresin" placeholderTextColor={colors.placeholder}
                autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress"
                keyboardType="email-address" returnKeyType="next" onSubmitEditing={() => passwordRef.current?.focus()}
                editable={busy === null} accessibilityLabel="E-posta adresi" maxLength={254}
              />
            </Field>

            <Field icon="lock-closed">
              <TextInput
                ref={passwordRef} style={s.input} value={password} onChangeText={(t) => { setPassword(t); if (error) setError(null) }}
                placeholder="Şifren" placeholderTextColor={colors.placeholder} secureTextEntry={!showPw}
                autoCapitalize="none" autoCorrect={false} autoComplete="current-password" textContentType="password"
                returnKeyType="go" onSubmitEditing={login} editable={busy === null} accessibilityLabel="Şifre" maxLength={200}
              />
              <Pressable onPress={() => setShowPw((v) => !v)} hitSlop={12} accessibilityRole="button"
                accessibilityLabel={showPw ? 'Şifreyi gizle' : 'Şifreyi göster'}>
                <Ionicons name={showPw ? 'eye' : 'eye-off'} size={22} color={colors.muted} />
              </Pressable>
            </Field>

            <Pressable onPress={forgot} hitSlop={8} style={s.forgot} accessibilityRole="button" disabled={busy !== null}>
              <Text style={s.forgotText}>Şifremi unuttum?</Text>
            </Pressable>

            {error && <Notice tone="error" text={error} />}
            {info && <Notice tone="info" text={info} />}

            <Pressable onPress={login} disabled={busy !== null} accessibilityRole="button"
              accessibilityLabel="Giriş yap" accessibilityState={{ busy: busy === 'password', disabled: busy !== null }}
              style={({ pressed }) => [s.btnWrap, pressed && { opacity: 0.9, transform: [{ scale: 0.985 }] }, busy !== null && busy !== 'password' && { opacity: 0.6 }]}>
              <LinearGradient colors={[colors.primary, colors.primaryDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.btn}>
                {busy === 'password'
                  ? <ActivityIndicator color="#fff" />
                  : <><Text style={s.btnText}>Giriş Yap</Text><Ionicons name="chevron-forward" size={20} color="#fff" /></>}
              </LinearGradient>
            </Pressable>

            <View style={s.divider}><View style={s.rule} /><Text style={s.dividerText}>veya</Text><View style={s.rule} /></View>

            <Pressable onPress={google} disabled={busy !== null} accessibilityRole="button" accessibilityLabel="Google ile devam et"
              accessibilityState={{ busy: busy === 'google', disabled: busy !== null }}
              style={({ pressed }) => [s.google, pressed && { opacity: 0.85 }, busy !== null && busy !== 'google' && { opacity: 0.6 }]}>
              {busy === 'google'
                ? <ActivityIndicator color={colors.primary} />
                : <><Image source={GOOGLE_G} style={s.googleIcon} accessible={false} /><Text style={s.googleText}>Google ile devam et</Text></>}
            </Pressable>

            <View style={s.signup}>
              <Text style={s.signupText}>Hesabın yok mu?</Text>
              <Pressable onPress={onSignUp} hitSlop={8} accessibilityRole="button" style={s.signupLink} disabled={busy !== null}>
                <Text style={s.signupLinkText}>Kayıt Ol</Text>
                <Ionicons name="chevron-forward" size={16} color={colors.primary} />
              </Pressable>
            </View>
          </View>

          <View style={s.footer}>
            <Pressable onPress={() => openLink(PRIVACY_URL)} hitSlop={8} accessibilityRole="link"><Text style={s.footerText}>Gizlilik Politikası</Text></Pressable>
            <Text style={s.footerText}>•</Text>
            <Pressable onPress={() => openLink(TERMS_URL)} hitSlop={8} accessibilityRole="link"><Text style={s.footerText}>Kullanım Koşulları</Text></Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  )
}

function Field({ icon, children }: { icon: 'mail' | 'lock-closed'; children: ReactNode }) {
  return (
    <View style={s.field}>
      <Ionicons name={icon} size={22} color={colors.primary} />
      {children}
    </View>
  )
}

function Notice({ tone, text }: { tone: 'error' | 'info'; text: string }) {
  const err = tone === 'error'
  return (
    <View style={[s.notice, { backgroundColor: err ? colors.errorBg : colors.infoBg }]} accessibilityRole={err ? 'alert' : undefined} accessibilityLiveRegion="polite">
      <Ionicons name={err ? 'alert-circle' : 'checkmark-circle'} size={18} color={err ? colors.errorText : colors.infoText} />
      <Text style={[s.noticeText, { color: err ? colors.errorText : colors.infoText }]}>{text}</Text>
    </View>
  )
}

const s = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bgTop },
  flex1: { flex: 1 }, // arka plan görselini örtmesin diye renksiz
  bg: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', resizeMode: 'cover' },
  header: { alignItems: 'center', paddingHorizontal: 24 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cap: { width: 60, height: 36 },
  brandText: { fontFamily: fonts.black, fontSize: 40, lineHeight: 48, color: colors.primary },
  tagline: { marginTop: 2, fontFamily: fonts.black, fontSize: 20, color: colors.ink, textAlign: 'center' },
  sub: { marginTop: 1, fontFamily: fonts.semi, fontSize: 14, color: colors.muted, textAlign: 'center' },

  heroBox: { flex: 1, minHeight: 0, alignItems: 'center', justifyContent: 'flex-end', marginTop: 4 },
  heroImg: { width: '100%', height: '100%' },

  card: {
    marginTop: -26, marginHorizontal: 16, paddingHorizontal: 18, paddingTop: 16, paddingBottom: 14,
    backgroundColor: colors.card, borderRadius: 30,
    shadowColor: '#4B35B8', shadowOpacity: 0.14, shadowRadius: 22, shadowOffset: { width: 0, height: 8 }, elevation: 8,
  },
  title: { fontFamily: fonts.black, fontSize: 22, color: colors.ink, textAlign: 'center' },
  cardSub: { marginTop: 2, marginBottom: 12, fontFamily: fonts.semi, fontSize: 14, color: colors.muted, textAlign: 'center' },

  field: {
    flexDirection: 'row', alignItems: 'center', gap: 10, height: 48, marginBottom: 8, paddingHorizontal: 16,
    backgroundColor: colors.field, borderRadius: 24, borderWidth: 1, borderColor: colors.fieldBorder,
  },
  input: { flex: 1, height: '100%', fontFamily: fonts.semi, fontSize: 15, color: colors.ink },
  forgot: { alignSelf: 'flex-end', marginBottom: 8, paddingVertical: 2 },
  forgotText: { fontFamily: fonts.bold, fontSize: 13, color: colors.primary },

  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, padding: 10, marginBottom: 8, borderRadius: 14 },
  noticeText: { flex: 1, fontFamily: fonts.semi, fontSize: 13, lineHeight: 18 },

  btnWrap: { borderRadius: 25, shadowColor: colors.primary, shadowOpacity: 0.3, shadowRadius: 12, shadowOffset: { width: 0, height: 5 }, elevation: 5 },
  btn: { height: 50, borderRadius: 25, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  btnText: { fontFamily: fonts.black, fontSize: 17, color: '#fff' },

  divider: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 10 },
  rule: { flex: 1, height: StyleSheet.hairlineWidth * 2, backgroundColor: colors.line },
  dividerText: { fontFamily: fonts.semi, fontSize: 12, color: colors.muted },

  google: {
    height: 48, borderRadius: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    backgroundColor: '#F7F5FF', borderWidth: 1, borderColor: colors.fieldBorder,
  },
  googleIcon: { width: 20, height: 20 },
  googleText: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },

  signup: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 12 },
  signupText: { fontFamily: fonts.semi, fontSize: 14, color: colors.ink },
  signupLink: { flexDirection: 'row', alignItems: 'center' },
  signupLinkText: { fontFamily: fonts.black, fontSize: 14, color: colors.primary },

  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10, marginTop: 10 },
  footerText: { fontFamily: fonts.semi, fontSize: 12, color: colors.muted },
})
