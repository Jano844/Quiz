import { Navigate, Route, Routes } from 'react-router-dom'
import './App.css'
import { useAuth } from './AuthContext'
import Header from './components/Header'
import RequireAuth from './components/RequireAuth'
import Create from './pages/Create'
import Home from './pages/Home'
import Host from './pages/Host'
import HostSession from './pages/HostSession'
import Login from './pages/Login'
import Play from './pages/Play'
import PlaySession from './pages/PlaySession'

function App() {
  const { loading } = useAuth()

  return (
    <>
      <Header />
      {loading ? (
        <section id="center">
          <p>Loading…</p>
        </section>
      ) : (
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login mode="login" />} />
          <Route path="/register" element={<Login mode="register" />} />
          <Route
            path="/create"
            element={
              <RequireAuth>
                <Create />
              </RequireAuth>
            }
          />
          <Route
            path="/create/:id"
            element={
              <RequireAuth>
                <Create />
              </RequireAuth>
            }
          />
          <Route
            path="/host"
            element={
              <RequireAuth>
                <Host />
              </RequireAuth>
            }
          />
          <Route
            path="/host/:code"
            element={
              <RequireAuth>
                <HostSession />
              </RequireAuth>
            }
          />
          <Route path="/play" element={<Play />} />
          <Route path="/play/:code" element={<PlaySession />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      )}
    </>
  )
}

export default App
