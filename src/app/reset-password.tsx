import ResetPasswordScreen from '../screens/auth/ResetPasswordScreen'
import { useAuth } from '../providers/AuthProvider'

export default function ResetPassword() {
  const { resetExpired, endReset, signOut } = useAuth()
  return <ResetPasswordScreen expired={resetExpired} onDone={endReset} onCancel={() => void signOut()} />
}
