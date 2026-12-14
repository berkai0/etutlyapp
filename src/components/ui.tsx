import { useEffect, useState, type ComponentProps, type ComponentRef, type ReactNode, type Ref } from 'react'
import {
  ActivityIndicator, Image, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView,
  StyleSheet, Text, TextInput, View, type TextInputProps,
} from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors, fonts } from '../theme/colors'

const BG = require('../../assets/auth/login-bg.webp')
const CAP = require('../../assets/auth/cap.png')
const HERO = require('../../assets/auth/login-hero.webp')
const HERO_MIN_HEIGHT = 110

type IconName = ComponentProps<typeof Ionicons>['name']

/**
 * Giriş ekranıyla aynı düzen: arka plan, marka, esneyen karakter alanı, beyaz kart, alt bağlantılar.
 * İçerik ekrana sığar; yalnızca çok küçük ekranda kaydırma açılır. Klavye açılınca karakterler gizlenir.
 */
export function AuthShell({ title, subtitle, hero = true, children, footer }: {
  title?: string; subtitle?: string; hero?: boolean; children: ReactNode; footer?: ReactNode
}) {
  const insets = useSafeAreaInsets()
  const [keyboardUp, setKeyboardUp] = useState(false)
  const [heroH, setHeroH] = useState(0)
  const showHero = hero && !keyboardUp && heroH >= HERO_MIN_HEIGHT

  useEffect(() => {
    const ios = Platform.OS === 'ios'
    const a = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', () => setKeyboardUp(true))
    const b = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setKeyboardUp(false))
    return () => { a.remove(); b.remove() }
  }, [])

  return (
    <View style={s.fill}>
      <Image source={BG} style={s.bg} accessible={false} />
      <KeyboardAvoidingView style={s.flex1} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          bounces={false} overScrollMode="never" keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
          contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 10 }}
        >
          <View style={s.header}>
            <View style={s.brand} accessible accessibilityRole="image" accessibilityLabel="Etütly">
              <Image source={CAP} style={s.cap} resizeMode="contain" />
              <Text style={s.brandText}>Etütly</Text>
            </View>
            {title ? <Text style={s.tagline} accessibilityRole="header">{title}</Text> : null}
            {subtitle ? <Text style={s.sub}>{subtitle}</Text> : null}
          </View>

          <View
            style={[s.heroBox, keyboardUp && { flex: 0, height: 0 }]}
            onLayout={(e) => setHeroH(e.nativeEvent.layout.height)}
          >
            {showHero && <Image source={HERO} style={s.heroImg} resizeMode="contain" accessible={false} />}
          </View>

          <View style={s.card}>{children}</View>
          {footer ? <View style={s.footer}>{footer}</View> : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  )
}

export const CardTitle = ({ children }: { children: ReactNode }) => <Text style={s.cardTitle} accessibilityRole="header">{children}</Text>
export const CardSub = ({ children }: { children: ReactNode }) => <Text style={s.cardSub}>{children}</Text>

export function TextField({ icon, right, inputRef, ...rest }: { icon: IconName; right?: ReactNode; inputRef?: Ref<ComponentRef<typeof TextInput>> } & TextInputProps) {
  return (
    <View style={s.field}>
      <Ionicons name={icon} size={22} color={colors.primary} />
      <TextInput ref={inputRef} style={s.input} placeholderTextColor={colors.placeholder} {...rest} />
      {right}
    </View>
  )
}

export function PrimaryButton({ label, onPress, busy, disabled, icon = 'chevron-forward' }: {
  label: string; onPress: () => void; busy?: boolean; disabled?: boolean; icon?: IconName | null
}) {
  const off = !!disabled && !busy
  return (
    <Pressable onPress={onPress} disabled={busy || disabled} accessibilityRole="button" accessibilityLabel={label}
      accessibilityState={{ busy: !!busy, disabled: !!(busy || disabled) }}
      style={({ pressed }) => [s.btnWrap, pressed && { opacity: 0.9, transform: [{ scale: 0.985 }] }, off && { opacity: 0.5 }]}>
      <LinearGradient colors={[colors.primary, colors.primaryDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.btn}>
        {busy ? <ActivityIndicator color="#fff" /> : <><Text style={s.btnText}>{label}</Text>{icon ? <Ionicons name={icon} size={20} color="#fff" /> : null}</>}
      </LinearGradient>
    </Pressable>
  )
}

export function SecondaryButton({ label, onPress, disabled, icon }: { label: string; onPress: () => void; disabled?: boolean; icon?: IconName }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label}
      style={({ pressed }) => [s.secondary, pressed && { opacity: 0.85 }, disabled && { opacity: 0.5 }]}>
      {icon ? <Ionicons name={icon} size={18} color={colors.primary} /> : null}
      <Text style={s.secondaryText}>{label}</Text>
    </Pressable>
  )
}

export function LinkText({ children, onPress, disabled }: { children: ReactNode; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} hitSlop={8} accessibilityRole="button" style={{ paddingVertical: 4 }}>
      <Text style={s.link}>{children}</Text>
    </Pressable>
  )
}

export function Notice({ tone, text }: { tone: 'error' | 'info'; text: string }) {
  const err = tone === 'error'
  return (
    <View style={[s.notice, { backgroundColor: err ? colors.errorBg : colors.infoBg }]} accessibilityRole={err ? 'alert' : undefined} accessibilityLiveRegion="polite">
      <Ionicons name={err ? 'alert-circle' : 'information-circle'} size={18} color={err ? colors.errorText : colors.infoText} />
      <Text style={[s.noticeText, { color: err ? colors.errorText : colors.infoText }]}>{text}</Text>
    </View>
  )
}

export function Checkbox({ checked, onToggle, children }: { checked: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <Pressable onPress={onToggle} accessibilityRole="checkbox" accessibilityState={{ checked }} style={s.checkRow}>
      <Ionicons name={checked ? 'checkbox' : 'square-outline'} size={24} color={checked ? colors.primary : colors.muted} />
      <Text style={s.checkText}>{children}</Text>
    </Pressable>
  )
}

const s = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bgTop },
  flex1: { flex: 1 },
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
  cardTitle: { fontFamily: fonts.black, fontSize: 22, color: colors.ink, textAlign: 'center' },
  cardSub: { marginTop: 2, marginBottom: 12, fontFamily: fonts.semi, fontSize: 14, lineHeight: 19, color: colors.muted, textAlign: 'center' },
  field: {
    flexDirection: 'row', alignItems: 'center', gap: 10, height: 48, marginBottom: 8, paddingHorizontal: 16,
    backgroundColor: colors.field, borderRadius: 24, borderWidth: 1, borderColor: colors.fieldBorder,
  },
  input: { flex: 1, height: '100%', fontFamily: fonts.semi, fontSize: 15, color: colors.ink },
  btnWrap: { borderRadius: 25, shadowColor: colors.primary, shadowOpacity: 0.3, shadowRadius: 12, shadowOffset: { width: 0, height: 5 }, elevation: 5 },
  btn: { height: 50, borderRadius: 25, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  btnText: { fontFamily: fonts.black, fontSize: 17, color: '#fff' },
  secondary: {
    height: 46, borderRadius: 23, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: '#F7F5FF', borderWidth: 1, borderColor: colors.fieldBorder,
  },
  secondaryText: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  link: { fontFamily: fonts.black, fontSize: 14, color: colors.primary },
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, padding: 10, marginBottom: 8, borderRadius: 14 },
  noticeText: { flex: 1, fontFamily: fonts.semi, fontSize: 13, lineHeight: 18 },
  checkRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 10, paddingVertical: 2 },
  checkText: { flex: 1, fontFamily: fonts.semi, fontSize: 13, lineHeight: 18, color: colors.ink },
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: 10, flexWrap: 'wrap' },
})

/** Ekranların paylaştığı stiller (ör. ui.footer). */
export const ui = s
