import { Link } from 'react-router-dom'
import { useAuth } from '../AuthContext'

export default function Header() {
  const { user, logout } = useAuth()

  return (
    <header className="site-header">
      <Link to="/" className="brand">
        Quiz<span>?</span>
      </Link>
      <nav className="nav">
        {user ? (
          <>
            <span className="user">Hi, {user.username}</span>
            <button className="btn" onClick={logout}>
              Logout
            </button>
          </>
        ) : (
          <Link to="/login" className="btn btn-primary">
            Login
          </Link>
        )}
      </nav>
    </header>
  )
}
