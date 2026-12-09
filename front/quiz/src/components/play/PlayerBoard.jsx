import { questionKey } from '../host/hostLogic'

// Read-only version of the host's board
export default function PlayerBoard({ board, boardIndex, answered, current }) {
  const done = new Set(answered)

  return (
    <div className="host-board player-board">
      {board.categories.map((cat, c) => (
        <div className="host-column" key={c}>
          <div className="host-category" title={cat.name}>
            {cat.name || `Category ${c + 1}`}
          </div>
          {cat.questions.map((q, i) => {
            const isDone = done.has(questionKey(boardIndex, c, i))
            const isOpen = current && current.board === boardIndex && current.c === c && current.q === i
            const cls = isOpen ? 'open' : isDone ? 'done' : q.playable ? '' : 'unavailable'
            return (
              <div key={i} className={`host-tile ${cls}`}>
                {isDone ? '✓' : q.playable ? q.points : '—'}
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}
