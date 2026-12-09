import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../AuthContext'

// Wrap a page with this to make it available only to logged-in users.
// Logged-out visitors go to /login and come back here after logging in.
export default function RequireAuth({ children }) {
  const { user } = useAuth()
  const location = useLocation()

  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return children
}
