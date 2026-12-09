import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Results from '../components/host/Results'
import PlayerBoard from '../components/play/PlayerBoard'
import PlayerQuestion from '../components/play/PlayerQuestion'
import PlayerScoreboard from '../components/play/PlayerScoreboard'
import useLiveSession from '../components/play/useLiveSession'
import './Host.css'
import './Play.css'

const CONNECTION_LABEL = {
  connecting: 'Connecting…',
  live: 'Live',
  reconnecting: 'Reconnecting…',
}

function PlayerGame({ view }) {
  const board = view.boards[view.board]
  const active = view.teams[view.turn]

  // Announce a new board for a few seconds when the game moves on
  const [shownBoard, setShownBoard] = useState(view.board)
  const [intro, setIntro] = useState(null)
  if (view.board !== shownBoard) {
    setShownBoard(view.board)
    if (view.board > shownBoard) setIntro(view.board)
  }
  useEffect(() => {
    if (intro === null) return
    const timer = setTimeout(() => setIntro(null), 3500)
    return () => clearTimeout(timer)
  }, [intro])

  return (
    <div className="host-game player-game">
      <div className="game-bar">
        <div className="game-bar-left">
          <h2>{view.name}</h2>
          {view.board_count > 1 && (
            <span className="board-label">
              Board {view.board + 1} of {view.board_count}
            </span>
          )}
        </div>
        <div className="turn-pill" style={{ '--team': active.color }}>
          <span className="team-dot" aria-hidden="true" />
          {active.name}'s turn
        </div>
      </div>

      <PlayerBoard board={board} boardIndex={view.board} answered={view.answered} current={view.current} />
      <PlayerScoreboard teams={view.teams} turn={view.turn} />

      {view.current && (
        <PlayerQuestion
          key={`${view.current.board}-${view.current.c}-${view.current.q}`}
          current={view.current}
          teams={view.teams}
          turn={view.turn}
          deduction={view.scoring_mode === 'with_deduction'}
        />
      )}

      {intro !== null && !view.current && (
        <div className="board-intro">
          <div>
            <p>Board {intro} complete!</p>
            <h1>Board {intro + 1}</h1>
            <p>All points are doubled.</p>
          </div>
        </div>
      )}
    </div>
  )
}

export default function PlaySession() {
  const { code } = useParams()
  const { view, connection } = useLiveSession(code.toUpperCase())

  if (connection === 'closed') {
    return (
      <section id="center">
        <h1>Game closed</h1>
        <p>This game session has ended and was closed.</p>
        <div className="actions">
          <Link to="/play" className="btn btn-primary">
            Join another game
          </Link>
          <Link to="/" className="btn">
            Home
          </Link>
        </div>
      </section>
    )
  }

  if (connection === 'notfound') {
    return (
      <section id="center">
        <h1>Game not found</h1>
        <p>There is no game with the code “{code}”.</p>
        <Link to="/play" className="btn btn-primary">
          Try another code
        </Link>
      </section>
    )
  }

  if (!view) {
    return (
      <section id="center">
        <p>Connecting to game…</p>
      </section>
    )
  }

  return (
    <div className="host-page wide">
      <div className="session-bar">
        <span>
          Code <strong>{view.code}</strong>
        </span>
        <span className={`live ${connection}`}>{CONNECTION_LABEL[connection]}</span>
      </div>

      {view.status === 'setup' && (
        <div className="waiting">
          <h1>{view.name}</h1>
          <p>You're in! Waiting for the host to start the game</p>
          <div className="dots" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
        </div>
      )}

      {view.status === 'playing' && <PlayerGame view={view} />}

      {view.status === 'finished' && (
        <Results name={view.name} teams={view.teams}>
          <Link to="/" className="btn btn-primary">
            Home
          </Link>
          <Link to="/play" className="btn">
            Join another game
          </Link>
        </Results>
      )}
    </div>
  )
}
