import { router } from 'expo-router'
import SignUpScreen from '../../screens/auth/SignUpScreen'
import { useAuth } from '../../providers/AuthProvider'

export default function SignUp() {
  const { setDestination } = useAuth()
  return <SignUpScreen onAuthenticated={setDestination} onLogin={() => router.replace('/login')} />
}
