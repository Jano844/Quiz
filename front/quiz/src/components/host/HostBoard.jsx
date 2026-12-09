import { isPlayable, questionKey } from './hostLogic'

export default function HostBoard({ board, boardIndex, answered, onOpen }) {
  const done = new Set(answered)

  return (
    <div className="host-board">
      {board.categories.map((cat, c) => (
        <div className="host-column" key={c}>
          <div className="host-category" title={cat.name}>
            {cat.name || `Category ${c + 1}`}
          </div>
          {cat.questions.map((q, i) => {
            const isDone = done.has(questionKey(boardIndex, c, i))
            const playable = isPlayable(q)
            return (
              <button
                key={i}
                className={`host-tile ${isDone ? 'done' : ''} ${playable ? '' : 'unavailable'}`}
                disabled={isDone || !playable}
                onClick={() => onOpen(c, i)}
                aria-label={`${cat.name || `Category ${c + 1}`} for ${q.points}${isDone ? ', answered' : ''}`}
              >
                {isDone ? '✓' : playable ? q.points : '—'}
              </button>
            )
          })}
        </div>
      ))}
    </div>
  )
}
