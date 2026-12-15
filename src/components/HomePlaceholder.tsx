import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useAuth } from '../providers/AuthProvider'
import { colors, fonts } from '../theme/colors'

/** Rol ana ekranları gerçek içeriğe kavuşana kadar yer tutucu: hangi role yönlendirildiğini gösterir. */
export default function HomePlaceholder({ title, caption }: { title: string; caption: string }) {
  const { session, signOut } = useAuth()
  return (
    <View style={st.center}>
      <Text style={st.h}>{title}</Text>
      <Text style={st.p}>{caption}</Text>
      <Text style={st.p}>{session?.user.email}</Text>
      <Pressable style={st.btn} onPress={() => void signOut()} accessibilityRole="button">
        <Text style={st.btnT}>Çıkış yap</Text>
      </Pressable>
    </View>
  )
}

const st = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.bgTop, padding: 24 },
  h: { fontFamily: fonts.black, fontSize: 24, color: colors.ink, textAlign: 'center' },
  p: { fontFamily: fonts.semi, fontSize: 16, color: colors.muted, textAlign: 'center' },
  btn: { marginTop: 12, paddingHorizontal: 22, paddingVertical: 12, borderRadius: 24, backgroundColor: colors.primary },
  btnT: { fontFamily: fonts.bold, color: '#fff', fontSize: 16 },
})
