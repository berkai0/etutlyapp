import ParentLinkScreen from '../screens/family/ParentLinkScreen'
import { useAuth } from '../providers/AuthProvider'

export default function ParentLink() {
  const { setDestination, signOut } = useAuth()
  return <ParentLinkScreen onLinked={() => setDestination('parent_approve')} onSignOut={() => void signOut()} />
}
