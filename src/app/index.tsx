import { Redirect } from 'expo-router'
import { useAuth } from '../providers/AuthProvider'
import { pathFor } from '../lib/destinations'

/** Yönlendirici: durum neyse oraya gider (açılış, rol değişimi, korumalı ekran kapanınca geri dönüş). */
export default function Index() {
  const { status } = useAuth()
  return <Redirect href={pathFor(status) as '/'} />
}
