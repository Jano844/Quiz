import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api'
import './Host.css'

const ROW_HEIGHT = 84 // approx. height of one game row incl. gap

const scoringLabel = (mode) => (mode === 'with_deduction' ? 'With deduction' : 'No deduction')

export default function Host() {
  const navigate = useNavigate()
  // Load enough games to fill the screen, then the same amount per "Load more"
  const pageSize = useMemo(
    () => Math.min(50, Math.max(5, Math.ceil((window.innerHeight - 260) / ROW_HEIGHT))),
    [],
  )
  const [query, setQuery] = useState('')
  const [games, setGames] = useState([])
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [starting, setStarting] = useState(null)
  const requestId = useRef(0)

  const load = useCallback(
    async (q, offset) => {
      const id = ++requestId.current // ignore answers to outdated searches
      setLoading(true)
      setError('')
      try {
        const page = await api.libraryGames({ q: q.trim(), offset, limit: pageSize })
        if (id !== requestId.current) return
        setGames((prev) => (offset === 0 ? page.items : [...prev, ...page.items]))
        setHasMore(page.has_more)
      } catch (err) {
        if (id === requestId.current) setError(err.message)
      } finally {
        if (id === requestId.current) setLoading(false)
      }
    },
    [pageSize],
  )

  // (Re)load the first page whenever the search changes (debounced while typing)
  useEffect(() => {
    const timer = setTimeout(() => load(query, 0), query ? 300 : 0)
    return () => clearTimeout(timer)
  }, [query, load])

  async function hostGame(game) {
    setStarting(game.id)
    setError('')
    try {
      const session = await api.createSession(game.id)
      navigate(`/host/${session.code}`)
    } catch (err) {
      setError(err.message)
      setStarting(null)
    }
  }

  return (
    <div className="host-page">
      <div className="host-title">
        <h1>Host a game</h1>
        <p>Pick a game. You become the host and get a code for the players.</p>
      </div>

      <div className="search-bar">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          type="search"
          placeholder="Search games or authors…"
          value={query}
          maxLength={50}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search games"
          autoFocus
        />
      </div>

      {error && <p className="error">{error}</p>}

      <ul className="game-list">
        {games.map((g) => (
          <li key={g.id} className="game-row">
            <div className="game-info">
              <h3>{g.name}</h3>
              <p className="game-meta">
                <span>by {g.author}</span>
                <span>
                  {g.board_count} board{g.board_count > 1 ? 's' : ''}
                </span>
                <span>{g.question_count} questions</span>
                <span>{scoringLabel(g.scoring_mode)}</span>
                <span>{new Date(g.created_at).toLocaleDateString()}</span>
              </p>
            </div>
            <button
              className="btn btn-primary"
              onClick={() => hostGame(g)}
              disabled={starting !== null || g.question_count === 0}
              title={g.question_count === 0 ? 'This game has no questions yet' : undefined}
            >
              {starting === g.id ? 'Starting…' : 'Host'}
            </button>
          </li>
        ))}
      </ul>

      {!loading && games.length === 0 && !error && (
        <div className="empty-state">
          {query ? (
            <p>No games match “{query}”.</p>
          ) : (
            <p>
              No games yet. <Link className="link" to="/create">Create the first one!</Link>
            </p>
          )}
        </div>
      )}

      {loading && <p className="list-status">Loading…</p>}

      {hasMore && !loading && (
        <button className="btn load-more" onClick={() => load(query, games.length)}>
          Load more
        </button>
      )}
    </div>
  )
}
