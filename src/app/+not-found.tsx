import { Redirect } from 'expo-router'

/**
 * Eşleşmeyen ya da o an korumalı olan bir adres (ör. `etutly://parent-link?code=…` oturumsuz açıldı) →
 * durumun hedefine gönderen kök yönlendiriciye dön.
 */
export default function NotFound() {
  return <Redirect href="/" />
}
