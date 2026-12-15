import { router } from 'expo-router'
import LoginScreen from '../../screens/auth/LoginScreen'
import { useAuth } from '../../providers/AuthProvider'

export default function Login() {
  const { setDestination } = useAuth()
  return <LoginScreen onAuthenticated={setDestination} onSignUp={() => router.replace('/signup')} />
}
