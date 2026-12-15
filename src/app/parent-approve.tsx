import ParentApproveScreen from '../screens/family/ParentApproveScreen'
import { useAuth } from '../providers/AuthProvider'

export default function ParentApprove() {
  const { refresh, signOut } = useAuth()
  return <ParentApproveScreen onDone={() => void refresh()} onSignOut={() => void signOut()} />
}
