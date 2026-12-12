import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import BoardEditor from '../components/game/BoardEditor'
import QuestionEditor from '../components/game/QuestionEditor'
import { exportGame } from '../components/game/exportGame'
import { importGame } from '../components/game/importGame'
import { isLocal } from '../components/game/mediaCache'
import { NAME_MAX, SCORING_MODES, emptyBoard, hasContent, newGame } from '../components/game/gameModel'
import './Create.css'

// Number of images/audio that only exist in this browser (upload failed)
function countLocalMedia(game) {
  let count = 0
  for (const board of game.boards.slice(0, game.board_count))
    for (const category of board.categories)
      for (const q of category.questions)
        for (const c of [q.question, q.answer]) count += isLocal(c.image) + isLocal(c.audio)
  return count
}

function isEmpty(game) {
  return (
    !game.name.trim() &&
    game.boards.every((board) =>
      board.categories.every(
        (category) =>
          !category.name.trim() && category.questions.every((q) => !hasContent(q.question) && !hasContent(q.answer)),
      ),
    )
  )
}

export default function Create() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [game, setGame] = useState(newGame)
  const [loading, setLoading] = useState(Boolean(id))
  const [editing, setEditing] = useState(null) // { b, c, q }
  const [status, setStatus] = useState({ type: '', msg: '' })
  const [saving, setSaving] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [importing, setImporting] = useState('') // progress text while importing
  const importInput = useRef(null)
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
    const notUploaded = countLocalMedia(game)
    if (notUploaded) {
      setStatus({
        type: 'error',
        msg: `${notUploaded} image/audio file(s) are not uploaded yet. Open the question and click "Retry upload" or remove them. Use "Export" to keep a copy on your computer.`,
      })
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
      setStatus({
        type: 'error',
        msg: `Saving failed: ${err.message}. Use "Export" to keep a copy on your computer.`,
      })
    } finally {
      setSaving(false)
    }
  }

  async function handleExport() {
    setExporting(true)
    try {
      const missing = await exportGame(game)
      setStatus(
        missing.length
          ? { type: 'error', msg: `Exported, but ${missing.length} image/audio file(s) could not be included.` }
          : { type: 'success', msg: 'Exported. Check your downloads folder.' },
      )
    } catch (err) {
      setStatus({ type: 'error', msg: `Export failed: ${err.message}` })
    } finally {
      setExporting(false)
    }
  }

  async function handleImport(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!isEmpty(game)) {
      const warning = id
        ? 'Importing replaces everything in the editor. When you save, this game will be overwritten. Continue?'
        : 'Importing replaces everything in the editor. Continue?'
      if (!window.confirm(warning)) return
    }
    setStatus({ type: '', msg: '' })
    setImporting('Importing…')
    try {
      const result = await importGame(file, (done, total) =>
        setImporting(total ? `Importing… ${done}/${total} files` : 'Importing…'),
      )
      setEditing(null)
      setGame(result.game)
      setDirty(true)
      const problems = []
      if (result.notUploaded)
        problems.push(`${result.notUploaded} file(s) could not be uploaded (marked "Not uploaded")`)
      if (result.missing.length) problems.push(`${result.missing.length} file(s) were missing in the .zip`)
      setStatus(
        problems.length
          ? { type: 'error', msg: `Imported, but ${problems.join(' and ')}. Remember to save.` }
          : { type: 'success', msg: 'Imported. Check the questions and click "Save Game".' },
      )
    } catch (err) {
      setStatus({ type: 'error', msg: `Import failed: ${err.message}` })
    } finally {
      setImporting('')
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
        <div className="save-actions">
          <button type="button" className="btn btn-primary btn-save" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : 'Save Game'}
          </button>
          <button
            type="button"
            className="btn btn-export"
            onClick={handleExport}
            disabled={exporting}
            title="Download all questions, images and audio as a .zip file to your computer"
          >
            {exporting ? 'Exporting…' : 'Export (.zip)'}
          </button>
          <button
            type="button"
            className="btn btn-export"
            onClick={() => importInput.current?.click()}
            disabled={Boolean(importing)}
            title="Load questions, images and audio from a .zip file made with Export"
          >
            {importing || 'Import (.zip)'}
          </button>
          <input ref={importInput} type="file" accept=".zip,application/zip" hidden onChange={handleImport} />
        </div>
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
