import { useRef, useState } from 'react'
import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native'
import { CameraView, useCameraPermissions } from 'expo-camera'
import { colors, fonts } from '../../theme/colors'
import { extractInviteCode, formatInviteCode } from '../../lib/inviteCode'
import { describeFamilyError } from '../../lib/familyErrors'
import { realFamilyApi, type FamilyApi } from '../../lib/familyApi'
import { AuthShell, CardSub, CardTitle, LinkText, Notice, PrimaryButton, SecondaryButton, TextField } from '../../components/ui'

interface Props {
  /** Bağlantı kuruldu (onay bekleyen kayıt oluştu) → onay ekranına geç. */
  onLinked: () => void
  onSignOut: () => void
  api?: FamilyApi
}

export default function ParentLinkScreen({ onLinked, onSignOut, api = realFamilyApi }: Props) {
  const [perm, requestPerm] = useCameraPermissions()
  const [manual, setManual] = useState(Platform.OS === 'web')
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const lock = useRef(false)

  const unlockLater = (ms: number) => setTimeout(() => { lock.current = false }, ms)

  const redeem = async (code: string) => {
    lock.current = true; setBusy(true); setError(null)
    try { await api.redeemInvite(code); onLinked(); return }
    catch (e) { setError(describeFamilyError(e)) }
    finally { setBusy(false) }
    unlockLater(1500)
  }

  const onScan = ({ data }: { data: string }) => {
    if (lock.current) return
    const code = extractInviteCode(data)
    if (!code) { lock.current = true; setError('Bu QR kod bir Etütly kodu değil.'); unlockLater(2000); return }
    void redeem(code)
  }

  const submitManual = () => {
    if (lock.current) return
    const code = extractInviteCode(text)
    if (!code) return setError('Kod 8 karakterden oluşur (harf ve rakam). Kodu kontrol et.')
    void redeem(code)
  }

  const scanning = !manual && perm?.granted
  const footer = <LinkText onPress={onSignOut} disabled={busy}>Çıkış yap</LinkText>

  return (
    <AuthShell title="Öğrencini bağla" subtitle="Hesabı onaylamak için öğrencinin kodu gerekli." hero={false} footer={footer}>
      <CardTitle>{scanning ? 'QR kodu okut' : 'Kodu gir'}</CardTitle>
      <CardSub>{scanning ? 'Öğrencinin telefonundaki QR kodu kameranın önüne tut.' : 'Öğrencinin ekranındaki 8 karakterli kodu yaz.'}</CardSub>

      {scanning ? (
        <View style={st.camera}>
          <CameraView style={StyleSheet.absoluteFill} facing="back" barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={busy ? undefined : onScan} />
          <View pointerEvents="none" style={st.frame} />
          {busy && <View style={st.cameraBusy}><ActivityIndicator color="#fff" size="large" /></View>}
        </View>
      ) : (
        <>
          {!manual && perm && !perm.granted && (
            <View style={{ marginBottom: 10 }}>
              <SecondaryButton label="Kameraya izin ver" icon="camera" onPress={() => void requestPerm()} />
            </View>
          )}
          {!manual && !perm && <ActivityIndicator color={colors.primary} style={{ marginBottom: 10 }} />}
          <TextField
            icon="keypad" value={text} onChangeText={(t) => { setText(t.toUpperCase()); if (error) setError(null) }} placeholder="ABCD 2345"
            autoCapitalize="characters" autoCorrect={false} maxLength={30} returnKeyType="go" onSubmitEditing={submitManual}
            editable={!busy} accessibilityLabel="Veli kodu"
            right={text ? <Text style={st.preview}>{(() => { const c = extractInviteCode(text); return c ? formatInviteCode(c) : '' })()}</Text> : undefined}
          />
        </>
      )}

      {error && <Notice tone="error" text={error} />}

      {!scanning && <PrimaryButton label="Bağlan" onPress={submitManual} busy={busy} disabled={!text.trim()} />}
      {Platform.OS !== 'web' && (
        <View style={st.switch}>
          <LinkText onPress={() => { setManual((v) => !v); setError(null) }} disabled={busy}>
            {scanning ? 'Kodu elle gir' : perm?.granted ? 'QR kod okut' : ' '}
          </LinkText>
        </View>
      )}
    </AuthShell>
  )
}

const st = StyleSheet.create({
  camera: { height: 210, borderRadius: 24, overflow: 'hidden', backgroundColor: '#1E1A5F', marginBottom: 10 },
  frame: { position: 'absolute', top: '16%', left: '22%', right: '22%', bottom: '16%', borderWidth: 3, borderColor: '#fff', borderRadius: 22, opacity: 0.9 },
  cameraBusy: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(30,26,95,0.55)', alignItems: 'center', justifyContent: 'center' },
  switch: { alignItems: 'center', marginTop: 8 },
  preview: { fontFamily: fonts.bold, fontSize: 12, color: colors.muted },
})
