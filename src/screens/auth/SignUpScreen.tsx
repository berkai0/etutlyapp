import { useRef, useState, type ComponentRef } from 'react'
import { Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { supabase } from '../../lib/supabase'
import { colors, fonts } from '../../theme/colors'
import { EMAIL_TAKEN, MIN_PASSWORD, mapAuthError, mapSignUpError, validateSignUp } from '../../lib/authErrors'
import { resolvePostLogin, AccountBlockedError, type PostLoginDestination } from '../../lib/postLogin'
import { blockedMessage } from '../../lib/authErrors'
import { signInWithGoogle } from '../../lib/googleSignIn'
import { AUTH_REDIRECT } from '../../lib/authUrl'
import { AuthShell, CardSub, CardTitle, Checkbox, LinkText, Notice, PrimaryButton, SecondaryButton, TextField, ui } from '../../components/ui'

const PRIVACY_URL = process.env.EXPO_PUBLIC_PRIVACY_URL ?? ''
const TERMS_URL = process.env.EXPO_PUBLIC_TERMS_URL ?? ''
const TERMS_VERSION = process.env.EXPO_PUBLIC_TERMS_VERSION ?? 'v1'
const RESEND_COOLDOWN_MS = 60_000

interface Props {
  /** Hesap açıldı ve oturum var (e-posta doğrulaması kapalıysa ya da Google ile). Genelde 'onboarding'. */
  onAuthenticated: (dest: PostLoginDestination) => void
  onLogin: () => void
}

type Busy = null | 'email' | 'google'
type Ref = ComponentRef<typeof TextInput>

export default function SignUpScreen({ onAuthenticated, onLogin }: Props) {
  const emailRef = useRef<Ref>(null)
  const passwordRef = useRef<Ref>(null)
  const resendAfter = useRef(0)

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [accepted, setAccepted] = useState(false)
  const [busy, setBusy] = useState<Busy>(null)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [sentTo, setSentTo] = useState<string | null>(null)

  const clear = () => { setError(null); setInfo(null) }
  const openLink = (url: string) => { if (/^https:\/\//i.test(url)) void Linking.openURL(url) }

  const finish = async () => {
    try { onAuthenticated(await resolvePostLogin()) }
    catch (e) { setError(e instanceof AccountBlockedError ? blockedMessage(e.status) : mapAuthError(e)) }
  }

  const signUp = async () => {
    if (busy) return
    clear()
    const problem = validateSignUp({ name, email, password, accepted })
    if (problem) return setError(problem)
    setBusy('email')
    try {
      const mail = email.trim().toLowerCase()
      const { data, error: err } = await supabase.auth.signUp({
        email: mail, password,
        options: {
          emailRedirectTo: AUTH_REDIRECT,
          data: { display_name: name.trim(), terms_accepted_at: new Date().toISOString(), terms_version: TERMS_VERSION },
        },
      })
      if (err) return setError(mapSignUpError(err))
      // E-posta doğrulaması açıkken var olan adres için Supabase hata vermez; kimlik listesi boş döner.
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) return setError(EMAIL_TAKEN)
      if (data.session) await finish()
      else setSentTo(mail)
    } catch (e) { setError(mapSignUpError(e)) }
    finally { setBusy(null) }
  }

  const google = async () => {
    if (busy) return
    clear()
    if (!accepted) return setError('Devam etmek için Kullanım Koşulları ve Gizlilik Politikası’nı kabul etmelisin.')
    setBusy('google')
    try { if (await signInWithGoogle()) await finish() }
    catch (e) { setError(mapAuthError(e)) }
    finally { setBusy(null) }
  }

  const resend = async () => {
    if (!sentTo) return
    clear()
    if (Date.now() < resendAfter.current) return setInfo('Bağlantı az önce gönderildi. Yenisini istemek için biraz bekle.')
    resendAfter.current = Date.now() + RESEND_COOLDOWN_MS
    try { await supabase.auth.resend({ type: 'signup', email: sentTo, options: { emailRedirectTo: AUTH_REDIRECT } }) } catch { /* sonucu açığa çıkarma */ }
    setInfo('Doğrulama bağlantısı yeniden gönderildi. Gelen kutunu ve gereksiz (spam) klasörünü kontrol et.')
  }

  if (sentTo) {
    return (
      <AuthShell title="Neredeyse hazır!" hero={false}>
        <View style={st.mailCircle}><Ionicons name="mail-open" size={34} color={colors.primary} /></View>
        <CardTitle>E-postanı doğrula</CardTitle>
        <CardSub>{`${sentTo} adresine bir doğrulama bağlantısı gönderdik. Bağlantıya dokununca hesabın açılır.`}</CardSub>
        {info && <Notice tone="info" text={info} />}
        <PrimaryButton label="Giriş ekranına dön" onPress={onLogin} />
        <View style={st.center}><LinkText onPress={resend}>Bağlantıyı tekrar gönder</LinkText></View>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      title="Hemen aramıza katıl!" subtitle="Hesabını oluştur, öğrenmeye başla."
      footer={<><Text style={st.footText}>Zaten hesabın var mı?</Text><LinkText onPress={onLogin} disabled={busy !== null}>Giriş Yap ›</LinkText></>}
    >
      <TextField
        icon="person" value={name} onChangeText={(t) => { setName(t); if (error) setError(null) }} placeholder="Adın"
        autoCapitalize="words" autoComplete="name" textContentType="name" returnKeyType="next" maxLength={60}
        onSubmitEditing={() => emailRef.current?.focus()} editable={busy === null} accessibilityLabel="Adın"
      />
      <TextField
        inputRef={emailRef} icon="mail" value={email} onChangeText={(t) => { setEmail(t); if (error) setError(null) }} placeholder="E-posta adresin"
        autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress" keyboardType="email-address"
        returnKeyType="next" maxLength={254} onSubmitEditing={() => passwordRef.current?.focus()} editable={busy === null} accessibilityLabel="E-posta adresi"
      />
      <TextField
        inputRef={passwordRef} icon="lock-closed" value={password} onChangeText={(t) => { setPassword(t); if (error) setError(null) }}
        placeholder={`Şifren (en az ${MIN_PASSWORD} karakter)`} secureTextEntry={!showPw} autoCapitalize="none" autoCorrect={false}
        autoComplete="new-password" textContentType="newPassword" returnKeyType="done" maxLength={200}
        onSubmitEditing={signUp} editable={busy === null} accessibilityLabel="Şifre"
        right={
          <Pressable onPress={() => setShowPw((v) => !v)} hitSlop={12} accessibilityRole="button" accessibilityLabel={showPw ? 'Şifreyi gizle' : 'Şifreyi göster'}>
            <Ionicons name={showPw ? 'eye' : 'eye-off'} size={22} color={colors.muted} />
          </Pressable>
        }
      />

      <Checkbox checked={accepted} onToggle={() => { setAccepted((v) => !v); if (error) setError(null) }}>
        <Text onPress={() => openLink(TERMS_URL)} style={st.underline}>Kullanım Koşulları</Text>
        {' ve '}
        <Text onPress={() => openLink(PRIVACY_URL)} style={st.underline}>Gizlilik Politikası</Text>
        {'’nı okudum, kabul ediyorum.'}
      </Checkbox>

      {error && <Notice tone="error" text={error} />}
      <PrimaryButton label="Kayıt Ol" onPress={signUp} busy={busy === 'email'} disabled={busy !== null} />

      <View style={ui.footer}><Text style={st.footText}>veya</Text></View>
      <SecondaryButton label="Google ile kayıt ol" icon="logo-google" onPress={google} disabled={busy !== null} />
    </AuthShell>
  )
}

const st = StyleSheet.create({
  center: { alignItems: 'center', marginTop: 8 },
  mailCircle: { alignSelf: 'center', width: 64, height: 64, borderRadius: 32, backgroundColor: colors.field, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  footText: { fontFamily: fonts.semi, fontSize: 14, color: colors.ink },
  underline: { fontFamily: fonts.bold, color: colors.primary, textDecorationLine: 'underline' },
})
