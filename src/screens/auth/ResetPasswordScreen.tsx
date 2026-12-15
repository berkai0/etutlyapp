import { useRef, useState, type ComponentRef } from 'react'
import { Pressable, TextInput } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { supabase } from '../../lib/supabase'
import { colors } from '../../theme/colors'
import { MAX_PASSWORD, blockedMessage, mapAuthError, mapResetError, validateNewPassword } from '../../lib/authErrors'
import { AccountBlockedError, resolvePostLogin, type PostLoginDestination } from '../../lib/postLogin'
import { AuthShell, CardSub, CardTitle, LinkText, Notice, PrimaryButton, TextField } from '../../components/ui'

interface Props {
  /** true: bağlantı geçersiz/süresi dolmuş (oturum açılamadı) → yalnızca bilgi ve “girişe dön”. */
  expired?: boolean
  /** Şifre değişti; hesap durumuna göre gidilecek ekran. */
  onDone: (dest: PostLoginDestination) => void
  /** Vazgeç: oturum kapatılır, giriş ekranına dönülür. */
  onCancel: () => void
}

export default function ResetPasswordScreen({ expired = false, onDone, onCancel }: Props) {
  const confirmRef = useRef<ComponentRef<typeof TextInput>>(null)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (expired) {
    return (
      <AuthShell title="Bağlantı geçersiz" hero={false}>
        <CardTitle>Bağlantı kullanılamıyor</CardTitle>
        <CardSub>
          Bu şifre yenileme bağlantısının süresi dolmuş, daha önce kullanılmış ya da isteği yaptığından farklı bir cihazda açılmış.
          Giriş ekranından “Şifremi unuttum?” ile yeni bir bağlantı iste ve bağlantıyı bu cihazda aç.
        </CardSub>
        <PrimaryButton label="Giriş ekranına dön" onPress={onCancel} />
      </AuthShell>
    )
  }

  const submit = async () => {
    if (busy) return
    setError(null)
    setBusy(true)
    try {
      const { data: u, error: ue } = await supabase.auth.getUser()
      if (ue || !u.user) return setError(mapResetError(ue ?? { code: 'session_not_found' }))
      const problem = validateNewPassword(password, confirm, u.user.email)
      if (problem) return setError(problem)

      const { error: err } = await supabase.auth.updateUser({ password })
      if (err) return setError(mapResetError(err))

      // Şifre değişti: bu cihaz dışındaki tüm oturumları kapat (çalınmış/unutulmuş oturumlar geçersiz olsun).
      await supabase.auth.signOut({ scope: 'others' }).catch(() => {})
      try { onDone(await resolvePostLogin()) }
      catch (e) { setError(e instanceof AccountBlockedError ? blockedMessage(e.status) : mapAuthError(e)) }
    } catch (e) { setError(mapResetError(e)) }
    finally { setBusy(false) }
  }

  const eye = (
    <Pressable onPress={() => setShowPw((v) => !v)} hitSlop={12} accessibilityRole="button" accessibilityLabel={showPw ? 'Şifreyi gizle' : 'Şifreyi göster'}>
      <Ionicons name={showPw ? 'eye' : 'eye-off'} size={22} color={colors.muted} />
    </Pressable>
  )

  return (
    <AuthShell title="Yeni şifre belirle" subtitle="Hesabına yeniden güvenle gir 🔐" hero={false}
      footer={<LinkText onPress={onCancel} disabled={busy}>Vazgeç</LinkText>}>
      <CardTitle>Yeni şifren</CardTitle>
      <CardSub>En az 8 karakter olsun ve başka yerlerde kullanmadığın bir şifre seç.</CardSub>

      <TextField
        icon="lock-closed" value={password} onChangeText={(t) => { setPassword(t); if (error) setError(null) }}
        placeholder="Yeni şifre" secureTextEntry={!showPw} right={eye}
        autoCapitalize="none" autoCorrect={false} autoComplete="new-password" textContentType="newPassword"
        returnKeyType="next" onSubmitEditing={() => confirmRef.current?.focus()}
        editable={!busy} accessibilityLabel="Yeni şifre" maxLength={MAX_PASSWORD}
      />
      <TextField
        icon="lock-closed" inputRef={confirmRef} value={confirm} onChangeText={(t) => { setConfirm(t); if (error) setError(null) }}
        placeholder="Yeni şifre (tekrar)" secureTextEntry={!showPw}
        autoCapitalize="none" autoCorrect={false} autoComplete="new-password" textContentType="newPassword"
        returnKeyType="go" onSubmitEditing={submit}
        editable={!busy} accessibilityLabel="Yeni şifre tekrar" maxLength={MAX_PASSWORD}
      />

      {error && <Notice tone="error" text={error} />}
      <PrimaryButton label="Şifreyi değiştir" onPress={submit} busy={busy} />
    </AuthShell>
  )
}
