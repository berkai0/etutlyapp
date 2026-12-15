import { useEffect } from 'react'
import * as ExpoLinking from 'expo-linking'
import { router, useLocalSearchParams } from 'expo-router'
import LoadingScreen from '../../components/LoadingScreen'
import { completeSessionFromUrl } from '../../lib/authUrl'
import { useAuth } from '../../providers/AuthProvider'
import { stringParams } from '../../lib/urlParams'

/**
 * `etutly://auth/callback?code=…`: e-posta doğrulama bağlantısı ya da Google dönüşü.
 * PKCE kodu yalnızca bu cihazdaki code_verifier ile geçerlidir (çift işlem `completeSessionFromUrl`’de engellenir).
 * Oturum açılınca hedef yeniden hesaplanır; her durumda kök yönlendiriciye dönülür.
 */
export default function AuthCallback() {
  const params = useLocalSearchParams()
  const { refresh } = useAuth()

  useEffect(() => {
    const url = ExpoLinking.createURL('auth/callback', { queryParams: stringParams(params) })
    completeSessionFromUrl(url)
      .then((ok) => (ok ? refresh() : undefined))
      .catch(() => console.warn('auth link hatası'))
      .finally(() => router.replace('/'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return <LoadingScreen />
}
