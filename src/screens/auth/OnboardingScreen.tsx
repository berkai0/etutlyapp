import { useEffect, useMemo, useRef, useState, type ComponentProps, type ComponentRef } from 'react'
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { colors, fonts } from '../../theme/colors'
import { checkAge, parseBirthDate, toIsoDate, type OnboardingRole } from '../../lib/ageRules'
import { describeFamilyError } from '../../lib/familyErrors'
import { realFamilyApi, type FamilyApi } from '../../lib/familyApi'
import { resolvePostLogin, AccountBlockedError, type PostLoginDestination } from '../../lib/postLogin'
import { blockedMessage } from '../../lib/authErrors'
import { AuthShell, LinkText, Notice, PrimaryButton, TextField, CardSub, CardTitle } from '../../components/ui'

interface Props {
  onDone: (dest: PostLoginDestination) => void
  onSignOut: () => void
  api?: FamilyApi
  /** Önizleme/test için: yönlendirme hesaplayıcısını değiştirir. */
  resolve?: () => Promise<PostLoginDestination>
}

type IconName = ComponentProps<typeof Ionicons>['name']
type Ref = ComponentRef<typeof TextInput>
const ROLES: Array<{ id: OnboardingRole; label: string; caption: string; icon: IconName }> = [
  { id: 'student', label: 'Öğrenciyim', caption: 'Ders almak ve çalışmak istiyorum', icon: 'school' },
  { id: 'parent', label: 'Veliyim', caption: 'Çocuğumun hesabını onaylayıp takip etmek istiyorum', icon: 'people' },
  { id: 'teacher', label: 'Öğretmenim', caption: 'Öğrencilere ders vermek istiyorum', icon: 'easel' },
]

export default function OnboardingScreen({ onDone, onSignOut, api = realFamilyApi, resolve = () => resolvePostLogin() }: Props) {
  const monthRef = useRef<Ref>(null)
  const yearRef = useRef<Ref>(null)
  const [role, setRole] = useState<OnboardingRole | null>(null)
  const [day, setDay] = useState('')
  const [month, setMonth] = useState('')
  const [year, setYear] = useState('')
  const [name, setName] = useState('')
  const [needsName, setNeedsName] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    api.getNameSeed().then((seed) => { if (alive) { setNeedsName(seed.needsName); setName(seed.suggested) } }).catch(() => {})
    return () => { alive = false }
  }, [api])

  const birth = useMemo(() => parseBirthDate(day, month, year), [day, month, year])
  const filled = day.length > 0 && month.length > 0 && year.length === 4
  const check = role && birth ? checkAge(role, birth) : null

  const dateProblem = filled && !birth ? 'Doğum tarihini kontrol et (gün, ay, yıl).' : null
  const ageProblem = check && !check.ok
    ? (check.reason === 'too_young' ? 'Etütly 10 yaşından küçükler için kullanılamıyor.'
      : `${role === 'teacher' ? 'Öğretmen' : 'Veli'} hesabı için 18 yaşında ya da daha büyük olmalısın.`)
    : null
  const needsParent = !!check && check.ok && check.needsParent
  const nameMissing = needsName && name.trim().length < 2
  const canSubmit = !!role && !!birth && !!check && check.ok && !nameMissing

  const submit = async () => {
    if (busy || !role || !birth || !canSubmit) return
    setBusy(true); setError(null)
    try {
      await api.completeOnboarding(role, toIsoDate(birth), needsName ? name.trim() : undefined)
      onDone(await resolve())
    } catch (e) {
      setError(e instanceof AccountBlockedError ? blockedMessage(e.status) : describeFamilyError(e))
    } finally { setBusy(false) }
  }

  const onDay = (t: string) => { const v = t.replace(/\D/g, '').slice(0, 2); setDay(v); if (v.length === 2) monthRef.current?.focus() }
  const onMonth = (t: string) => { const v = t.replace(/\D/g, '').slice(0, 2); setMonth(v); if (v.length === 2) yearRef.current?.focus() }
  const onYear = (t: string) => setYear(t.replace(/\D/g, '').slice(0, 4))

  return (
    <AuthShell
      title="Seni tanıyalım" subtitle="Sana uygun deneyimi hazırlayalım."
      footer={<LinkText onPress={onSignOut} disabled={busy}>Çıkış yap</LinkText>}
    >
      <CardTitle>Etütly’yi nasıl kullanacaksın?</CardTitle>
      <CardSub> </CardSub>
      <View style={st.roles} accessibilityRole="radiogroup">
        {ROLES.map((r) => {
          const on = role === r.id
          return (
            <Pressable key={r.id} onPress={() => { setRole(r.id); setError(null) }} accessibilityRole="radio" accessibilityState={{ selected: on }}
              accessibilityLabel={`${r.label}. ${r.caption}`} style={[st.role, on && st.roleOn]}>
              <Ionicons name={r.icon} size={26} color={on ? colors.primary : colors.muted} />
              <View style={st.roleText}>
                <Text style={[st.roleLabel, on && { color: colors.primary }]}>{r.label}</Text>
                <Text style={st.roleCaption} numberOfLines={2}>{r.caption}</Text>
              </View>
            </Pressable>
          )
        })}
      </View>

      {needsName && (
        <TextField icon="person" value={name} onChangeText={setName} placeholder="Adın" autoCapitalize="words" maxLength={60}
          editable={!busy} accessibilityLabel="Adın" />
      )}

      <Text style={st.label}>Doğum tarihin</Text>
      <View style={st.dateRow}>
        <DateBox value={day} onChange={onDay} placeholder="GG" label="Gün" max={2} disabled={busy} />
        <DateBox inputRef={monthRef} value={month} onChange={onMonth} placeholder="AA" label="Ay" max={2} disabled={busy} />
        <DateBox inputRef={yearRef} value={year} onChange={onYear} placeholder="YYYY" label="Yıl" max={4} wide disabled={busy} onSubmit={submit} />
      </View>
      <Text style={st.privacy}>Doğum tarihin kaydedilmez; yalnızca yaş aralığın saklanır.</Text>

      {(dateProblem || ageProblem) && <Notice tone="error" text={(dateProblem ?? ageProblem)!} />}
      {needsParent && <Notice tone="info" text="18 yaşından küçük olduğun için hesabının açılması velinin onayına bağlı. Sonraki adımda velin için bir QR kod göreceksin." />}
      {error && <Notice tone="error" text={error} />}

      <PrimaryButton label="Devam Et" onPress={submit} busy={busy} disabled={!canSubmit} />
    </AuthShell>
  )
}

function DateBox({ value, onChange, placeholder, label, max, wide, disabled, inputRef, onSubmit }: {
  value: string; onChange: (t: string) => void; placeholder: string; label: string; max: number; wide?: boolean
  disabled?: boolean; inputRef?: React.Ref<Ref>; onSubmit?: () => void
}) {
  return (
    <TextInput
      ref={inputRef} value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={colors.placeholder}
      keyboardType="number-pad" maxLength={max} editable={!disabled} accessibilityLabel={label} textAlign="center"
      returnKeyType={onSubmit ? 'done' : 'next'} onSubmitEditing={onSubmit} style={[st.dateBox, wide && { flex: 1.6 }]}
    />
  )
}

const st = StyleSheet.create({
  roles: { gap: 8, marginBottom: 12 },
  role: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 20, backgroundColor: colors.field, borderWidth: 2, borderColor: 'transparent' },
  roleOn: { backgroundColor: '#E8E0FF', borderColor: colors.primary },
  roleText: { flex: 1 },
  roleLabel: { fontFamily: fonts.black, fontSize: 16, color: colors.ink },
  roleCaption: { fontFamily: fonts.semi, fontSize: 12, lineHeight: 16, color: colors.muted },
  label: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink, marginBottom: 6, marginLeft: 4 },
  dateRow: { flexDirection: 'row', gap: 8 },
  dateBox: { flex: 1, height: 48, borderRadius: 24, backgroundColor: colors.field, borderWidth: 1, borderColor: colors.fieldBorder, fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  privacy: { marginTop: 6, marginBottom: 10, marginLeft: 4, fontFamily: fonts.semi, fontSize: 12, color: colors.muted },
})
