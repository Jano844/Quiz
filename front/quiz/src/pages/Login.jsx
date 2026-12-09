import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import AuthForm from '../components/AuthForm'

export default function Login({ mode = 'login' }) {
  const { user } = useAuth()
  const location = useLocation()
  if (user) return <Navigate to={location.state?.from ?? '/'} replace />

  return (
    <section id="center">
      <AuthForm key={mode} mode={mode} />
    </section>
  )
}
