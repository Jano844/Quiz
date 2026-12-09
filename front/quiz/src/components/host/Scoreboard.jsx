import { useState } from 'react'

function TeamCard({ team, active, onScore, onTurn }) {
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState('')

  function startEdit() {
    setValue(String(team.score))
    setEditing(true)
  }

  function finishEdit() {
    const n = parseInt(value, 10)
    if (!Number.isNaN(n)) onScore(n)
    setEditing(false)
  }

  return (
    <li className={`team-card ${active ? 'active' : ''}`} style={{ '--team': team.color }}>
      <span className="team-name">
        <span className="team-dot" aria-hidden="true" />
        {team.name}
      </span>

      {editing ? (
        <input
          className="score-input"
          type="number"
          step="50"
          value={value}
          autoFocus
          onChange={(e) => setValue(e.target.value)}
          onBlur={finishEdit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') finishEdit()
            if (e.key === 'Escape') setEditing(false)
          }}
          aria-label={`Score of ${team.name}`}
        />
      ) : (
        <button className={`team-score ${team.score < 0 ? 'negative' : ''}`} onClick={startEdit} title="Click to set score">
          {team.score}
        </button>
      )}

      <div className="score-controls">
        <button onClick={() => onScore(team.score - 100)} aria-label={`${team.name} minus 100`}>
          −100
        </button>
        <button onClick={() => onScore(team.score + 100)} aria-label={`${team.name} plus 100`}>
          +100
        </button>
      </div>

      {active ? (
        <span className="turn-badge">Their turn</span>
      ) : (
        <button className="link set-turn" onClick={onTurn}>
          Give turn
        </button>
      )}
    </li>
  )
}

export default function Scoreboard({ teams, turn, onScore, onTurn }) {
  return (
    <ul className="scoreboard">
      {teams.map((t, i) => (
        <TeamCard
          key={i}
          team={t}
          active={i === turn}
          onScore={(score) => onScore(i, score)}
          onTurn={() => onTurn(i)}
        />
      ))}
    </ul>
  )
}
