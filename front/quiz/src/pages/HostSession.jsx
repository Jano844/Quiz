import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api'
import HostGame from '../components/host/HostGame'
import Results from '../components/host/Results'
import TeamSetup from '../components/host/TeamSetup'
import { progress } from '../components/host/hostLogic'
import './Host.css'

const SYNC_LABEL = { saving: 'Saving…', saved: 'Saved', error: 'Not saved – check connection' }

export default function HostSession() {
  const { code } = useParams()
  const [session, setSession] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [setupError, setSetupError] = useState('')
  const [sync, setSync] = useState('saved')
  const queue = useRef(Promise.resolve())
  const pending = useRef(0)

  useEffect(() => {
    api
      .getSession(code)
      .then(setSession)
      .catch((err) => setLoadError(err.message))
  }, [code])

  // Apply locally right away, then save to the server (one request at a time, in order)
  const commit = useCallback(
    (status, state) => {
      setSession((s) => ({ ...s, status, state }))
      pending.current += 1
      setSync('saving')
      queue.current = queue.current
        .then(() => api.updateSession(code, { status, state }))
        .then(
          () => {
            pending.current -= 1
            if (pending.current === 0) setSync('saved')
          },
          () => {
            pending.current -= 1
            setSync('error')
          },
        )
    },
    [code],
  )

  if (loadError) {
    return (
      <section id="center">
        <h1>Game not found</h1>
        <p>{loadError}</p>
        <Link to="/host" className="btn btn-primary">
          Back to games
        </Link>
      </section>
    )
  }

  if (!session) {
    return (
      <section id="center">
        <p>Loading game…</p>
      </section>
    )
  }

  const { game, state, status } = session

  function start(teams) {
    const first = progress(game, { board: 0, answered: [] })
    if (first.status === 'finished') {
      setSetupError('This game has no questions to play.')
      return
    }
    commit('playing', { teams, turn: 0, board: first.board, answered: [], current: null })
  }

  return (
    <div className="host-page wide">
      <div className="session-bar">
        <span>
          Code <strong>{code}</strong>
        </span>
        <span className={`sync ${sync}`}>{SYNC_LABEL[sync]}</span>
      </div>

      {status === 'setup' && <TeamSetup code={code} game={game} onStart={start} error={setupError} />}
      {status === 'playing' && <HostGame game={game} state={state} onChange={commit} />}
      {status === 'finished' && (
        <Results name={game.name} teams={state.teams}>
          <Link to="/host" className="btn btn-primary">
            Host another game
          </Link>
          <Link to="/" className="btn">
            Home
          </Link>
        </Results>
      )}
    </div>
  )
}
