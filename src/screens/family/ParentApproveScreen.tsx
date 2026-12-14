import { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { colors, fonts } from '../../theme/colors'
import { describeFamilyError } from '../../lib/familyErrors'
import { realFamilyApi, type FamilyApi, type PendingConsent } from '../../lib/familyApi'
import { AuthShell, CardSub, CardTitle, Checkbox, LinkText, Notice, PrimaryButton, SecondaryButton } from '../../components/ui'

interface Props {
  /** Bekleyen onay kalmadı → uygulamaya devam. */
  onDone: () => void
  onSignOut: () => void
  api?: FamilyApi
}

const BULLETS = [
  'Çocuğunun Etütly hesabı açılır.',
  'Ders rezervasyonu, ödeme ve canlı derse katılım için ayrıca onayın istenir.',
  'Onayı istediğin zaman geri alabilirsin.',
]

export default function ParentApproveScreen({ onDone, onSignOut, api = realFamilyApi }: Props) {
  const [items, setItems] = useState<PendingConsent[] | null>(null)
  const [declared, setDeclared] = useState(false)
  const [confirmDeny, setConfirmDeny] = useState(false)
  const [busy, setBusy] = useState<'grant' | 'deny' | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const list = await api.listPendingConsents()
      if (list.length === 0) onDone()
      else setItems(list)
    } catch (e) { setError(describeFamilyError(e)); setItems([]) }
  }, [api, onDone])

  useEffect(() => { void load() }, [load])

  const current = items?.[0]

  const decide = async (grant: boolean) => {
    if (!current || busy) return
    setBusy(grant ? 'grant' : 'deny'); setError(null)
    try {
      await api.decideConsent(current.id, grant)
      setDeclared(false); setConfirmDeny(false); setItems(null)
      await load()
    } catch (e) { setError(describeFamilyError(e)) }
    finally { setBusy(null) }
  }

  const footer = <LinkText onPress={onSignOut} disabled={busy !== null}>Çıkış yap</LinkText>

  if (items === null) {
    return <AuthShell title="Veli onayı" hero={false} footer={footer}><ActivityIndicator color={colors.primary} style={{ marginVertical: 40 }} /></AuthShell>
  }
  if (!current) {
    return (
      <AuthShell title="Veli onayı" hero={false} footer={footer}>
        <CardTitle>Bekleyen onay yok</CardTitle>
        <CardSub>Şu anda onayını bekleyen bir öğrenci görünmüyor.</CardSub>
        {error && <Notice tone="error" text={error} />}
        <SecondaryButton label="Yenile" icon="refresh" onPress={() => { setItems(null); setError(null); void load() }} />
      </AuthShell>
    )
  }

  return (
    <AuthShell title="Veli onayı" subtitle="Bağlantı kuruldu. Son adım senin onayın." hero={false} footer={footer}>
      <View style={st.who}>
        <View style={st.avatar}><Ionicons name="school" size={22} color={colors.primary} /></View>
        <View style={{ flex: 1 }}>
          <Text style={st.name} numberOfLines={1}>{current.studentName}</Text>
          <Text style={st.role}>Öğrenci</Text>
        </View>
      </View>

      <Text style={st.lead}>{`${current.studentName} için Etütly hesabı açılmasını onaylıyor musun?`}</Text>
      {BULLETS.map((b) => (
        <View key={b} style={st.bulletRow}>
          <Ionicons name="checkmark-circle" size={18} color={colors.primary} />
          <Text style={st.bullet}>{b}</Text>
        </View>
      ))}

      <View style={{ height: 8 }} />
      <Checkbox checked={declared} onToggle={() => setDeclared((v) => !v)}>Bu öğrencinin velisi veya yasal vasisi olduğumu beyan ederim.</Checkbox>

      {error && <Notice tone="error" text={error} />}

      {confirmDeny ? (
        <>
          <Notice tone="info" text="Onay vermezsen öğrencinin hesabı açılmaz. Emin misin?" />
          <View style={st.row}>
            <View style={{ flex: 1 }}><SecondaryButton label="Vazgeç" onPress={() => setConfirmDeny(false)} disabled={busy !== null} /></View>
            <View style={{ flex: 1 }}><SecondaryButton label={busy === 'deny' ? 'İşleniyor…' : 'Evet, reddet'} onPress={() => void decide(false)} disabled={busy !== null} /></View>
          </View>
        </>
      ) : (
        <>
          <PrimaryButton label="Onaylıyorum" icon="checkmark" onPress={() => void decide(true)} busy={busy === 'grant'} disabled={!declared || busy !== null} />
          <View style={st.denyWrap}><LinkText onPress={() => setConfirmDeny(true)} disabled={busy !== null}>Onaylamıyorum</LinkText></View>
        </>
      )}
    </AuthShell>
  )
}

const st = StyleSheet.create({
  who: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, marginBottom: 10, borderRadius: 18, backgroundColor: colors.field },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: fonts.black, fontSize: 17, color: colors.ink },
  role: { fontFamily: fonts.semi, fontSize: 12, color: colors.muted },
  lead: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20, color: colors.ink, marginBottom: 6 },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 4 },
  bullet: { flex: 1, fontFamily: fonts.semi, fontSize: 13, lineHeight: 18, color: colors.muted },
  row: { flexDirection: 'row', gap: 10 },
  denyWrap: { alignItems: 'center', marginTop: 6 },
})
