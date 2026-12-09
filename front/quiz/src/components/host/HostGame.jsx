import { useState } from 'react'
import HostBoard from './HostBoard'
import QuestionModal from './QuestionModal'
import Scoreboard from './Scoreboard'
import { progress, questionKey } from './hostLogic'

export default function HostGame({ game, state, onChange }) {
  const [intro, setIntro] = useState(null) // board index to announce
  const deduction = game.scoring_mode === 'with_deduction'
  const board = game.boards[state.board]
  const active = state.teams[state.turn]
  // The open question lives in the shared state so players see it live
  const current = state.current

  const setCurrent = (cur) => onChange('playing', { ...state, current: cur })

  function updateTeams(fn) {
    onChange('playing', { ...state, teams: state.teams.map(fn) })
  }

  function resolve(deltas) {
    const teams = state.teams.map((t, i) => ({
      ...t,
      score: t.score + deltas.filter((d) => d.team === i).reduce((sum, d) => sum + d.delta, 0),
    }))
    const next = {
      ...state,
      teams,
      answered: [...state.answered, questionKey(current.board, current.c, current.q)],
      turn: (state.turn + 1) % teams.length,
      current: null,
    }
    const p = progress(game, next)
    if (p.status === 'playing' && p.board !== state.board) setIntro(p.board)
    onChange(p.status, { ...next, board: p.board })
  }

  function endGame() {
    if (window.confirm('End the game now and show the final results?')) onChange('finished', { ...state, current: null })
  }

  return (
    <div className="host-game">
      <div className="game-bar">
        <div className="game-bar-left">
          <h2>{game.name}</h2>
          {game.board_count > 1 && (
            <span className="board-label">
              Board {state.board + 1} of {game.board_count}
            </span>
          )}
        </div>
        <div className="turn-pill" style={{ '--team': active.color }}>
          <span className="team-dot" aria-hidden="true" />
          {active.name}'s turn
        </div>
        <button className="btn" onClick={endGame}>
          End game
        </button>
      </div>

      <HostBoard board={board} boardIndex={state.board} answered={state.answered} onOpen={(c, q) =>
          setCurrent({ board: state.board, c, q, phase: 'ask', deltas: [], stealer: null })
        } />

      <Scoreboard
        teams={state.teams}
        turn={state.turn}
        onScore={(i, score) => updateTeams((t, j) => (j === i ? { ...t, score } : t))}
        onTurn={(i) => onChange('playing', { ...state, turn: i })}
      />

      {current && (
        <QuestionModal
          key={`${current.board}-${current.c}-${current.q}`}
          current={current}
          category={game.boards[current.board].categories[current.c].name}
          question={game.boards[current.board].categories[current.c].questions[current.q]}
          teams={state.teams}
          turn={state.turn}
          deduction={deduction}
          onUpdate={(patch) => setCurrent({ ...current, ...patch })}
          onResolve={resolve}
          onClose={() => setCurrent(null)}
        />
      )}

      {intro !== null && (
        <div className="board-intro" role="dialog" aria-modal="true">
          <div>
            <p>Board {intro} complete!</p>
            <h1>Board {intro + 1}</h1>
            <p>All points are doubled.</p>
            <button className="btn btn-primary btn-big" onClick={() => setIntro(null)} autoFocus>
              Let's go
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
