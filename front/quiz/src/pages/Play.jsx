import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import './Host.css'
import './Play.css'

const CODE_LENGTH = 6
// Same alphabet as the server (no 0/O, 1/I/L)
const clean = (v) => v.toUpperCase().replace(/[^A-HJKMNP-Z2-9]/g, '').slice(0, CODE_LENGTH)

export default function Play() {
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(false)

  async function join(value) {
    if (value.length !== CODE_LENGTH || checking) return
    setChecking(true)
    setError('')
    try {
      await api.publicSession(value)
      navigate(`/play/${value}`)
    } catch {
      setError('No game found with this code. Please check it and try again.')
      setChecking(false)
    }
  }

  function handleChange(e) {
    const value = clean(e.target.value)
    setCode(value)
    setError('')
    if (value.length === CODE_LENGTH) join(value) // join automatically once complete
  }

  return (
    <section id="center" className="join-page">
      <div>
        <h1>Join a game</h1>
        <p>Enter the code shown by your host.</p>
      </div>

      <form
        className="join-form"
        onSubmit={(e) => {
          e.preventDefault()
          join(code)
        }}
      >
        <input
          className={`code-input ${error ? 'invalid' : ''}`}
          value={code}
          onChange={handleChange}
          placeholder="ABC123"
          maxLength={CODE_LENGTH}
          autoFocus
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          aria-label="Game code"
        />
        <button type="submit" className="btn btn-primary btn-big" disabled={code.length !== CODE_LENGTH || checking}>
          {checking ? 'Joining…' : 'Join'}
        </button>
        {error && <p className="error">{error}</p>}
      </form>
    </section>
  )
}
