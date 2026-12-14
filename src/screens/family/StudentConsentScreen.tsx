import { useCallback, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, AppState, Share, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import QRCode from 'react-native-qrcode-svg'
import { colors, fonts } from '../../theme/colors'
import { buildInviteLink, formatInviteCode } from '../../lib/inviteCode'
import { describeFamilyError } from '../../lib/familyErrors'
import { realFamilyApi, type FamilyApi, type Invite, type StudentConsentStatus } from '../../lib/familyApi'
import { AuthShell, CardSub, CardTitle, LinkText, Notice, SecondaryButton } from '../../components/ui'

const POLL_MS = 5000

interface Props {
  /** Veli onay verdi → uygulamaya devam. */
  onApproved: () => void
  onSignOut: () => void
  api?: FamilyApi
}

/** Dakika hassasiyetinde kalan süre metni. */
export function remainingText(expiresAt: string, now = Date.now()): string | null {
  const ms = Date.parse(expiresAt) - now
  if (!(ms > 0)) return null
  const mins = Math.floor(ms / 60_000)
  const h = Math.floor(mins / 60), m = mins % 60
  return h > 0 ? `${h} sa ${m} dk` : `${m} dk`
}

export default function StudentConsentScreen({ onApproved, onSignOut, api = realFamilyApi }: Props) {
  const [invite, setInvite] = useState<Invite | null>(null)
  const [status, setStatus] = useState<StudentConsentStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [, tick] = useState(0)
  const approved = useRef(false)

  const loadInvite = useCallback(async (force = false) => {
    setLoading(true); setError(null)
    try { setInvite(await api.issueInvite(force)) }
    catch (e) { setError(describeFamilyError(e)) }
    finally { setLoading(false) }
  }, [api])

  const refresh = useCallback(async (): Promise<StudentConsentStatus | null> => {
    try {
      const st = await api.getStudentStatus()
      setStatus(st)
      if (st === 'granted' && !approved.current) { approved.current = true; onApproved() }
      return st
    } catch { return null }
  }, [api, onApproved])

  // İlk açılış: durumu öğren; bağlantı yoksa kod üret.
  useEffect(() => {
    let alive = true
    ;(async () => {
      const st = await refresh()
      if (!alive) return
      if (st === 'no_link' || st === null) await loadInvite()
      else setLoading(false)
    })()
    return () => { alive = false }
  }, [refresh, loadInvite])

  // Velinin işlemini yakala: 5 sn’de bir kontrol, uygulama öne gelince hemen.
  useEffect(() => {
    const id = setInterval(() => { void refresh() }, POLL_MS)
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') void refresh() })
    const clock = setInterval(() => tick((n) => n + 1), 30_000)
    return () => { clearInterval(id); clearInterval(clock); sub.remove() }
  }, [refresh])

  const left = invite ? remainingText(invite.expiresAt) : null
  const expired = !!invite && !left
  const code = invite?.code ?? ''

  const share = () => {
    if (!code) return
    void Share.share({ message: `Merhaba! Etütly hesabımın açılması için onayına ihtiyacım var. Etütly’ye veli olarak kayıt ol, “Öğrencimi bağla” bölümüne şu kodu gir: ${formatInviteCode(code)}` })
  }

  const footer = <LinkText onPress={onSignOut}>Çıkış yap</LinkText>

  if (status === 'awaiting_approval') {
    return (
      <AuthShell title="Neredeyse hazır!" hero={false} footer={footer}>
        <View style={st.badge}><Ionicons name="hourglass" size={32} color={colors.primary} /></View>
        <CardTitle>Veli onayı bekleniyor</CardTitle>
        <CardSub>Velin seninle bağlandı. Onay verdiği anda hesabın açılacak; bu ekran kendiliğinden yenilenir.</CardSub>
        <View style={st.waiting}><ActivityIndicator color={colors.primary} /><Text style={st.waitingText}>Kontrol ediliyor…</Text></View>
      </AuthShell>
    )
  }

  if (status === 'denied' || status === 'revoked') {
    return (
      <AuthShell title="Hesabın açılamadı" hero={false} footer={footer}>
        <View style={[st.badge, { backgroundColor: colors.errorBg }]}><Ionicons name="close" size={34} color={colors.errorText} /></View>
        <CardTitle>{status === 'denied' ? 'Veli onayı verilmedi' : 'Veli onayı geri alındı'}</CardTitle>
        <CardSub>Etütly’yi kullanabilmen için velinin onayı gerekiyor. Bir yanlışlık olduğunu düşünüyorsan velinle konuşup destek ekibiyle iletişime geçebilirsin.</CardSub>
      </AuthShell>
    )
  }

  return (
    <AuthShell title="Bir adım kaldı!" subtitle="Hesabını açmak için velinin onayı gerekiyor." hero={false} footer={footer}>
      <CardTitle>Veline bu kodu göster</CardTitle>
      <CardSub>Velin Etütly’ye veli olarak kayıt olup “Öğrencimi bağla” ekranında bu QR kodu okutacak.</CardSub>

      <View style={st.qrBox} accessible accessibilityLabel={code ? `Veli kodu: ${code.split('').join(' ')}` : 'Veli kodu yükleniyor'}>
        {loading ? <ActivityIndicator color={colors.primary} />
          : code && !expired ? <QRCode value={buildInviteLink(code)} size={168} color={colors.ink} backgroundColor="#FFFFFF" />
          : <Ionicons name="qr-code-outline" size={72} color={colors.placeholder} />}
      </View>

      {code && !expired ? (
        <>
          <Text style={st.code} selectable accessibilityLabel="Kod">{formatInviteCode(code)}</Text>
          <Text style={st.expiry}>{left} geçerli</Text>
        </>
      ) : null}
      {expired && <Notice tone="info" text="Kodun süresi doldu. Yeni bir kod oluştur." />}
      {error && <Notice tone="error" text={error} />}

      <View style={st.actions}>
        <View style={{ flex: 1 }}><SecondaryButton label="Kodu paylaş" icon="share-outline" onPress={share} disabled={!code || expired} /></View>
        <View style={{ flex: 1 }}><SecondaryButton label="Yenile" icon="refresh" onPress={() => void loadInvite(true)} disabled={loading} /></View>
      </View>
    </AuthShell>
  )
}

const st = StyleSheet.create({
  badge: { alignSelf: 'center', width: 64, height: 64, borderRadius: 32, backgroundColor: colors.field, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  waiting: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 8 },
  waitingText: { fontFamily: fonts.semi, fontSize: 14, color: colors.muted },
  qrBox: { alignSelf: 'center', width: 196, height: 196, borderRadius: 24, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.fieldBorder, alignItems: 'center', justifyContent: 'center' },
  code: { marginTop: 10, textAlign: 'center', fontFamily: fonts.black, fontSize: 28, letterSpacing: 4, color: colors.ink },
  expiry: { textAlign: 'center', fontFamily: fonts.semi, fontSize: 13, color: colors.muted, marginBottom: 10 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 4 },
})
