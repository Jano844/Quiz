import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'

export default function AuthForm({ mode }) {
  const { login, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from ?? '/'
  const [form, setForm] = useState({ username: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const isLogin = mode === 'login'
  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (isLogin) await login(form.username, form.password)
      else await register(form.username, form.email, form.password)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-card">
      <h1>{isLogin ? 'Login' : 'Create account'}</h1>
      <form className="auth-form" onSubmit={handleSubmit}>
        <label>
          Username
          <input name="username" value={form.username} onChange={update} required autoComplete="username" />
        </label>
        {!isLogin && (
          <label>
            Email
            <input name="email" type="email" value={form.email} onChange={update} required autoComplete="email" />
          </label>
        )}
        <label>
          Password
          <input
            name="password"
            type="password"
            value={form.password}
            onChange={update}
            required
            minLength={isLogin ? undefined : 8}
            autoComplete={isLogin ? 'current-password' : 'new-password'}
          />
        </label>
        {error && <p className="error">{error}</p>}
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? 'Please wait…' : isLogin ? 'Login' : 'Register'}
        </button>
      </form>
      <p className="switch">
        {isLogin ? "Don't have an account? " : 'Already have an account? '}
        <Link className="link" to={isLogin ? '/register' : '/login'} state={location.state}>
          {isLogin ? 'Register' : 'Login'}
        </Link>
      </p>
    </div>
  )
}
