import { useEffect } from 'react'
import * as ExpoLinking from 'expo-linking'
import { router, useLocalSearchParams } from 'expo-router'
import LoadingScreen from '../../components/LoadingScreen'
import { completeSessionFromUrl } from '../../lib/authUrl'
import { useAuth } from '../../providers/AuthProvider'
import { stringParams } from '../../lib/urlParams'

/** `etutly://auth/reset?code=…`: şifre yenileme bağlantısı → oturum aç, yeni şifre ekranına (ya da “süresi doldu”ya) geç. */
export default function AuthReset() {
  const params = useLocalSearchParams()
  const { startReset, finishReset } = useAuth()

  useEffect(() => {
    startReset()
    const url = ExpoLinking.createURL('auth/reset', { queryParams: stringParams(params) })
    completeSessionFromUrl(url)
      .then((ok) => finishReset(ok))
      .catch(() => finishReset(false))
      .finally(() => router.replace('/'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return <LoadingScreen />
}
