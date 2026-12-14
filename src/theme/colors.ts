/** Etütly mobil – ortak tasarım değerleri (giriş ekranı maketinden). */
export const colors = {
  bgTop: '#F3EEFF',
  bgBottom: '#E6DEFF',
  card: '#FFFFFF',
  field: '#EFEBFE',
  fieldBorder: '#E2DAFB',
  primary: '#6C48E5',
  primaryDark: '#5B3CD1',
  ink: '#1E1A5F',        // başlıklar, giriş metni
  muted: '#5E579A',      // yardımcı metin
  placeholder: '#7F78B3',
  line: '#DDD6F5',
  errorBg: '#FDECEF', errorText: '#B4233E',
  infoBg: '#E9F6EF', infoText: '#1F6B45',
  google: '#4285F4',
} as const

/** Nunito: App kökünde `useFonts` ile yüklenmeli (kurulum notuna bak). */
export const fonts = {
  semi: 'Nunito_600SemiBold',
  bold: 'Nunito_700Bold',
  black: 'Nunito_800ExtraBold',
} as const
