import OnboardingScreen from '../screens/auth/OnboardingScreen'
import { useAuth } from '../providers/AuthProvider'

export default function Onboarding() {
  const { setDestination, signOut } = useAuth()
  return <OnboardingScreen onDone={setDestination} onSignOut={() => void signOut()} />
}
