import { useEffect, useRef } from 'react'
import ContentView from '../game/ContentView'
import { ResultList, TeamTag } from './QuestionParts'
import { signed } from './hostLogic'

// Flow (current.phase):
//   ask → (Right) done
//       → (Wrong) steal → (no other team) closed
//                       → (pick team) steal-answer → (Right / Wrong) done
// Every step is saved to the session, so players see it live.
// Points are only applied when the host clicks "Close question".
export default function QuestionModal({ current, category, question, teams, turn, deduction, onUpdate, onResolve, onClose }) {
  const dialogRef = useRef(null)
  const { phase, deltas, stealer } = current
  const value = question.points
  const half = value / 2

  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  const right = () => onUpdate({ phase: 'done', deltas: [{ team: turn, delta: value }] })
  const wrong = () => onUpdate({ phase: 'steal', deltas: [{ team: turn, delta: deduction ? -half : 0 }] })
  const stealResult = (correct) =>
    onUpdate({
      phase: 'done',
      deltas: [...deltas, { team: stealer, delta: correct ? half : deduction ? -half : 0 }],
    })

  return (
    <dialog
      ref={dialogRef}
      className="question-modal"
      onClose={onClose}
      // Once points were changed, the question must be finished – no escaping
      onCancel={(e) => phase !== 'ask' && e.preventDefault()}
    >
      <header>
        <span className="points-badge">{value}</span>
        <h2>{category || 'Question'}</h2>
        {phase === 'ask' && (
          <button className="close" aria-label="Close without answering" title="Close (question stays open)" onClick={onClose}>
            ×
          </button>
        )}
      </header>

      <div className="question-body">
        <ContentView content={question.question} />
      </div>

      <div className="answer-box">
        <span className="setting-label">Answer</span>
        <ContentView content={question.answer} size="small" />
      </div>

      <footer className="modal-actions">
        {phase === 'ask' && (
          <>
            <p className="modal-status">
              Answering: <TeamTag team={teams[turn]} />
            </p>
            <div className="judge-buttons">
              <button className="btn-judge wrong" onClick={wrong}>
                ✗ Wrong
              </button>
              <button className="btn-judge right" onClick={right}>
                ✓ Right
              </button>
            </div>
          </>
        )}

        {phase === 'steal' && (
          <>
            <p className="modal-status">
              <TeamTag team={teams[turn]} /> was wrong{deduction ? ` (${signed(-half)})` : ''}. Let another team
              answer for {half} points?
            </p>
            <div className="steal-teams">
              {teams.map((t, i) =>
                i === turn ? null : (
                  <button
                    key={i}
                    className="steal-team"
                    style={{ '--team': t.color }}
                    onClick={() => onUpdate({ phase: 'steal-answer', stealer: i })}
                  >
                    {t.name}
                  </button>
                ),
              )}
            </div>
            <button className="btn" onClick={() => onResolve(deltas)}>
              No, close question
            </button>
          </>
        )}

        {phase === 'steal-answer' && (
          <>
            <p className="modal-status">
              Answering: <TeamTag team={teams[stealer]} /> for {signed(half)}
              {deduction ? ` / ${signed(-half)}` : ''}
            </p>
            <div className="judge-buttons">
              <button className="btn-judge wrong" onClick={() => stealResult(false)}>
                ✗ Wrong
              </button>
              <button className="btn-judge right" onClick={() => stealResult(true)}>
                ✓ Right
              </button>
            </div>
          </>
        )}

        {phase === 'done' && (
          <>
            <ResultList deltas={deltas} teams={teams} />
            <button className="btn btn-primary btn-big" onClick={() => onResolve(deltas)} autoFocus>
              Close question
            </button>
          </>
        )}
      </footer>
    </dialog>
  )
}
