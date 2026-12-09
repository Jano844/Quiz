import { useState } from 'react'
import { MAX_TEAMS, MIN_TEAMS, TEAM_COLORS } from './hostLogic'

const makeTeam = (i) => ({ name: '', color: TEAM_COLORS[i], score: 0 })

function JoinInfo({ code }) {
  const link = `${window.location.origin}/play/${code}`
  const [copied, setCopied] = useState('')

  async function copy(text, what) {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(what)
      setTimeout(() => setCopied(''), 1500)
    } catch {
      setCopied('')
    }
  }

  return (
    <section className="join-panel">
      <span className="setting-label">Join code</span>
      <button className="join-code" onClick={() => copy(code, 'code')} title="Click to copy">
        {code}
      </button>
      <div className="join-link">
        <input readOnly value={link} onFocus={(e) => e.target.select()} aria-label="Join link" />
        <button className="btn" onClick={() => copy(link, 'link')}>
          {copied === 'link' ? 'Copied!' : 'Copy link'}
        </button>
      </div>
      {copied === 'code' && <span className="copied">Code copied!</span>}
    </section>
  )
}

export default function TeamSetup({ code, game, onStart, error }) {
  const [teams, setTeams] = useState(() => [makeTeam(0), makeTeam(1)])

  function setCount(n) {
    if (n < MIN_TEAMS || n > MAX_TEAMS) return
    setTeams((t) => (n > t.length ? [...t, makeTeam(t.length)] : t.slice(0, n)))
  }

  function start(e) {
    e.preventDefault()
    // Empty names fall back to "Team N"
    onStart(teams.map((t, i) => ({ ...t, name: t.name.trim() || `Team ${i + 1}` })))
  }

  return (
    <div className="setup">
      <div className="host-title">
        <h1>{game.name}</h1>
        <p>Share the code with the players and set up the teams.</p>
      </div>

      <JoinInfo code={code} />

      <form className="team-setup" onSubmit={start}>
        <div className="team-count">
          <span className="setting-label">Teams</span>
          <div className="stepper">
            <button type="button" onClick={() => setCount(teams.length - 1)} disabled={teams.length <= MIN_TEAMS} aria-label="Fewer teams">
              −
            </button>
            <span>{teams.length}</span>
            <button type="button" onClick={() => setCount(teams.length + 1)} disabled={teams.length >= MAX_TEAMS} aria-label="More teams">
              +
            </button>
          </div>
        </div>

        <ol className="team-inputs">
          {teams.map((t, i) => (
            <li key={i} style={{ '--team': t.color }}>
              <span className="team-dot" aria-hidden="true" />
              <input
                value={t.name}
                maxLength={30}
                placeholder={`Team ${i + 1}`}
                aria-label={`Name of team ${i + 1}`}
                onChange={(e) =>
                  setTeams((all) => all.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))
                }
              />
            </li>
          ))}
        </ol>

        {error && <p className="error">{error}</p>}

        <button type="submit" className="btn btn-primary btn-big">
          Start game
        </button>
        <p className="hint">{teams[0].name.trim() || 'Team 1'} starts. Teams then take turns in order.</p>
      </form>
    </div>
  )
}
