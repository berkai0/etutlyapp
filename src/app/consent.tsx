import StudentConsentScreen from '../screens/family/StudentConsentScreen'
import { useAuth } from '../providers/AuthProvider'

export default function Consent() {
  const { setDestination, signOut } = useAuth()
  // Bu ekrana yalnızca öğrenci akışından gelinir; veli onay verince öğrenci ana alanına geçilir.
  return <StudentConsentScreen onApproved={() => setDestination('home_student')} onSignOut={() => void signOut()} />
}
