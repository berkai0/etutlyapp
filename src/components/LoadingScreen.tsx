import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Image, Platform, StyleSheet, Text, View } from 'react-native'
import { colors } from '../theme/colors'

const BG = require('../../assets/auth/login-bg.webp')
const ICON = require('../../assets/auth/cap.png')
const SHADOW = require('../../assets/auth/etutly_logo_shadow.png')
const WORDMARK = require('../../assets/auth/etutly_wordmark.png')

const FLOAT_MS = 1700
const DOTS_MS = 1300
const native = Platform.OS !== 'web'

/**
 * Açılış / yükleme ekranı. Giriş ekranıyla aynı bulut arka planı; marka görselleri (kep, gölge, yazı) PNG olduğu
 * için font yüklenmesini beklemez — uygulama açılır açılmaz çizilebilir.
 * Tek hareketli öğe: havada hafifçe sallanan mezuniyet kepi (gölgesi yükseldikçe küçülür).
 * Sistem ayarlarında "hareketi azalt" açıksa animasyon çalışmaz, kep sabit durur.
 */
export default function LoadingScreen({ label = 'Yükleniyor' }: { label?: string }) {
  const float = useRef(new Animated.Value(0)).current
  const dots = useRef(new Animated.Value(0)).current
  const [reduceMotion, setReduceMotion] = useState(false)

  useEffect(() => {
    let alive = true
    void AccessibilityInfo.isReduceMotionEnabled().then((v) => { if (alive) setReduceMotion(v) })
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion)
    return () => { alive = false; sub.remove() }
  }, [])

  useEffect(() => {
    if (reduceMotion) { float.setValue(0.5); dots.setValue(0.5); return }
    const floatLoop = Animated.loop(Animated.sequence([
      Animated.timing(float, { toValue: 1, duration: FLOAT_MS, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
      Animated.timing(float, { toValue: 0, duration: FLOAT_MS, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
    ]))
    const dotsLoop = Animated.loop(
      Animated.timing(dots, { toValue: 1, duration: DOTS_MS, easing: Easing.linear, useNativeDriver: native }),
    )
    floatLoop.start()
    dotsLoop.start()
    return () => { floatLoop.stop(); dotsLoop.stop() }
  }, [reduceMotion, float, dots])

  const capY = float.interpolate({ inputRange: [0, 1], outputRange: [8, -12] })
  const capTilt = float.interpolate({ inputRange: [0, 1], outputRange: ['-4deg', '4deg'] })
  const shadowScale = float.interpolate({ inputRange: [0, 1], outputRange: [1, 0.72] })
  const shadowOpacity = float.interpolate({ inputRange: [0, 1], outputRange: [0.3, 0.14] })

  return (
    <View style={s.fill} accessible accessibilityRole="progressbar" accessibilityLabel={label} accessibilityLiveRegion="polite">
      <Image source={BG} style={s.bg} accessible={false} />

      <View style={s.center}>
        <View style={s.stage}>
          <Animated.Image source={SHADOW} resizeMode="contain" style={[s.shadow, { opacity: shadowOpacity, transform: [{ scaleX: shadowScale }] }]} />
          <Animated.Image
            source={ICON}
            resizeMode="contain"
            style={[s.icon, { transform: [{ translateY: capY }, { rotate: capTilt }] }]}
          />
        </View>

        <Image source={WORDMARK} style={s.wordmark} resizeMode="contain" accessible={false} />

        <View style={s.dots} accessible={false}>
          {[0, 1, 2].map((i) => {
            const start = 0.05 + i * 0.2
            const opacity = dots.interpolate({
              inputRange: [0, start, start + 0.2, start + 0.4, 1],
              outputRange: [0.3, 0.3, 1, 0.3, 0.3],
            })
            const scale = dots.interpolate({
              inputRange: [0, start, start + 0.2, start + 0.4, 1],
              outputRange: [1, 1, 1.35, 1, 1],
            })
            return <Animated.View key={i} style={[s.dot, { opacity, transform: [{ scale }] }]} />
          })}
        </View>
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bgTop },
  bg: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', resizeMode: 'cover' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 40 },
  stage: { width: 240, height: 176, alignItems: 'center' },
  icon: { width: 150, height: 126 },
  shadow: { position: 'absolute', bottom: 0, width: 240, height: 62 },
  wordmark: { width: 150, height: 61, marginTop: 4 },
  dots: { flexDirection: 'row', gap: 9, marginTop: 20 },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.primary },
})
