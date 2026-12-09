import { hasContent, isComplete } from './gameModel'

function QuestionTile({ question, onClick }) {
  const q = question.question
  const complete = isComplete(question)
  const started = hasContent(q) || hasContent(question.answer)
  const state = complete ? 'complete' : started ? 'partial' : 'empty'

  return (
    <button type="button" className={`tile ${state}`} onClick={onClick}>
      <span className="tile-points">{question.points}</span>
      <span className="tile-preview">
        {q.text.trim() || (started ? '' : 'Add question')}
      </span>
      <span className="tile-meta">
        {q.image && <span title="Has image">🖼</span>}
        {q.audio && <span title="Has audio">🔊</span>}
        {started && !complete && <span className="tile-warn">Incomplete</span>}
      </span>
    </button>
  )
}

export default function BoardEditor({ index, board, onCategoryName, onEditQuestion }) {
  const total = board.categories.length * board.categories[0].questions.length
  const done = board.categories.flatMap((c) => c.questions).filter(isComplete).length

  return (
    <section className="board">
      <div className="board-head">
        <h2>Board {index + 1}</h2>
        <span className="board-progress">
          {done}/{total} questions ready
        </span>
      </div>
      <div className="board-grid">
        {board.categories.map((category, c) => (
          <div className="category" key={c}>
            <input
              className="category-name"
              placeholder={`Category ${c + 1}`}
              maxLength={40}
              value={category.name}
              onChange={(e) => onCategoryName(c, e.target.value)}
              aria-label={`Board ${index + 1}, category ${c + 1} name`}
            />
            {category.questions.map((question, q) => (
              <QuestionTile
                key={q}
                question={question}
                onClick={() => onEditQuestion(c, q)}
              />
            ))}
          </div>
        ))}
      </div>
    </section>
  )
}
