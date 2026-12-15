import { StyleSheet, View } from 'react-native'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { useFonts, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold } from '@expo-google-fonts/nunito'
import { AuthProvider, useAuth } from '../providers/AuthProvider'
import LoadingScreen from '../components/LoadingScreen'
import { colors } from '../theme/colors'

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold })
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <AuthProvider>
        {/* Telefonda tam ekran; tarayıcıda (web) telefon genişliğinde ortalanır. */}
        <View style={st.root}>
          <View style={st.frame}>
            <RootNavigator fontsLoaded={fontsLoaded} />
          </View>
        </View>
      </AuthProvider>
    </SafeAreaProvider>
  )
}

/**
 * Erişim tek yerde: her `Stack.Protected` bir durumu (rol/aşama) korur; durum değişince ekran
 * kapanır, geçmiş temizlenir ve gezgin uygun ekrana geçer (kök `index` yönlendirici olarak çalışır).
 * Not: bu yalnızca istemci tarafı yönlendirmesidir; veri erişimini RLS ve RPC kuralları belirler.
 */
function RootNavigator({ fontsLoaded }: { fontsLoaded: boolean }) {
  const { status } = useAuth()
  if (!fontsLoaded || status === 'loading') return <LoadingScreen />

  return (
    <Stack screenOptions={{ headerShown: false, animation: 'fade' }}>
      {/* Herkese açık: yönlendirici ve e-posta/OAuth dönüş bağlantıları */}
      <Stack.Screen name="index" />
      <Stack.Screen name="auth/callback" />
      <Stack.Screen name="auth/reset" />

      <Stack.Protected guard={status === 'signed_out'}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={status === 'reset'}>
        <Stack.Screen name="reset-password" />
      </Stack.Protected>

      {/* Hesap kurulumu */}
      <Stack.Protected guard={status === 'onboarding'}>
        <Stack.Screen name="onboarding" />
      </Stack.Protected>
      <Stack.Protected guard={status === 'consent_pending'}>
        <Stack.Screen name="consent" />
      </Stack.Protected>
      <Stack.Protected guard={status === 'parent_link'}>
        <Stack.Screen name="parent-link" />
      </Stack.Protected>
      <Stack.Protected guard={status === 'parent_approve'}>
        <Stack.Screen name="parent-approve" />
      </Stack.Protected>

      {/* Rol bazlı ana alanlar */}
      <Stack.Protected guard={status === 'home_student'}>
        <Stack.Screen name="student" />
      </Stack.Protected>
      <Stack.Protected guard={status === 'home_parent'}>
        <Stack.Screen name="parent" />
      </Stack.Protected>
      <Stack.Protected guard={status === 'home_teacher'}>
        <Stack.Screen name="teacher" />
      </Stack.Protected>
    </Stack>
  )
}

const st = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', backgroundColor: colors.bgBottom },
  frame: { flex: 1, width: '100%', maxWidth: 480 },
})
