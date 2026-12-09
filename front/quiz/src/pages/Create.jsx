import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import BoardEditor from '../components/game/BoardEditor'
import QuestionEditor from '../components/game/QuestionEditor'
import { NAME_MAX, SCORING_MODES, emptyBoard, newGame } from '../components/game/gameModel'
import './Create.css'

export default function Create() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [game, setGame] = useState(newGame)
  const [loading, setLoading] = useState(Boolean(id))
  const [editing, setEditing] = useState(null) // { b, c, q }
  const [status, setStatus] = useState({ type: '', msg: '' })
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)

  // Load an existing game when opened as /create/:id
  useEffect(() => {
    if (!id) return
    api
      .getGame(id)
      .then((g) => {
        const boards = [...g.boards]
        if (boards.length < 2) boards.push(emptyBoard(1))
        setGame({ name: g.name, board_count: g.board_count, scoring_mode: g.scoring_mode, boards })
      })
      .catch((err) => setStatus({ type: 'error', msg: err.message }))
      .finally(() => setLoading(false))
  }, [id])

  // Warn before closing the tab with unsaved changes
  useEffect(() => {
    if (!dirty) return
    const handler = (e) => e.preventDefault()
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [dirty])

  function update(changes) {
    setGame((g) => ({ ...g, ...changes }))
    setDirty(true)
    setStatus({ type: '', msg: '' })
  }

  function updateBoard(b, fn) {
    const boards = structuredClone(game.boards)
    fn(boards[b])
    update({ boards })
  }

  async function handleSave() {
    if (!game.name.trim()) {
      setStatus({ type: 'error', msg: 'Please give your game a name.' })
      document.getElementById('game-name')?.focus()
      return
    }
    setSaving(true)
    setStatus({ type: '', msg: '' })
    const payload = { ...game, name: game.name.trim(), boards: game.boards.slice(0, game.board_count) }
    try {
      const saved = id ? await api.updateGame(id, payload) : await api.createGame(payload)
      setDirty(false)
      setStatus({ type: 'success', msg: 'Game saved!' })
      if (!id) navigate(`/create/${saved.id}`, { replace: true })
    } catch (err) {
      setStatus({ type: 'error', msg: err.message })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <section id="center">
        <p>Loading game…</p>
      </section>
    )
  }

  const editingQuestion = editing && game.boards[editing.b].categories[editing.c].questions[editing.q]

  return (
    <div className="create-page">
      <div className="create-title">
        <h1>{id ? 'Edit game' : 'Create a game'}</h1>
        <p>Set up your boards, fill in the questions and save.</p>
      </div>

      <section className="settings-bar">
        <div className="setting">
          <label htmlFor="game-name">Game name</label>
          <div className="name-field">
            <input
              id="game-name"
              value={game.name}
              maxLength={NAME_MAX}
              placeholder="My quiz"
              onChange={(e) => update({ name: e.target.value })}
            />
            <span className="counter">
              {game.name.length}/{NAME_MAX}
            </span>
          </div>
        </div>

        <div className="setting">
          <span className="setting-label">Boards</span>
          <div className="segmented" role="radiogroup" aria-label="Number of boards">
            {[1, 2].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={game.board_count === n}
                className={game.board_count === n ? 'active' : ''}
                onClick={() => update({ board_count: n })}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        <div className="setting">
          <span className="setting-label">Scoring</span>
          <div className="segmented" role="radiogroup" aria-label="Scoring mode">
            {SCORING_MODES.map((m) => (
              <button
                key={m.value}
                type="button"
                role="radio"
                title={m.hint}
                aria-checked={game.scoring_mode === m.value}
                className={game.scoring_mode === m.value ? 'active' : ''}
                onClick={() => update({ scoring_mode: m.value })}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {game.boards.slice(0, game.board_count).map((board, b) => (
        <BoardEditor
          key={b}
          index={b}
          board={board}
          onCategoryName={(c, name) => updateBoard(b, (bd) => (bd.categories[c].name = name))}
          onEditQuestion={(c, q) => setEditing({ b, c, q })}
        />
      ))}

      <div className="save-bar">
        {status.msg && <p className={status.type === 'error' ? 'error' : 'success'}>{status.msg}</p>}
        {dirty && !status.msg && <p className="unsaved">You have unsaved changes</p>}
        <button type="button" className="btn btn-primary btn-save" onClick={handleSave} disabled={saving}>
          {saving ? 'Saving…' : 'Save Game'}
        </button>
      </div>

      {editing && (
        <QuestionEditor
          key={`${editing.b}-${editing.c}-${editing.q}`}
          categoryName={game.boards[editing.b].categories[editing.c].name}
          question={editingQuestion}
          onClose={() => setEditing(null)}
          onSave={(updated) => {
            updateBoard(editing.b, (bd) => (bd.categories[editing.c].questions[editing.q] = updated))
            setEditing(null)
          }}
        />
      )}
    </div>
  )
}
