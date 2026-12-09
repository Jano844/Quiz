import ContentView from '../game/ContentView'
import { ResultList, TeamTag } from '../host/QuestionParts'
import { signed } from '../host/hostLogic'

// Full-screen question for players. Only the host can close it.
export default function PlayerQuestion({ current, teams, turn, deduction }) {
  const { phase, deltas, stealer, points } = current
  const half = points / 2

  return (
    <div className="player-question" role="dialog" aria-modal="true" aria-label="Question">
      <div className={`player-question-card phase-${phase}`}>
        <header>
          <span className="points-badge">{points}</span>
          <h2>{current.category || 'Question'}</h2>
        </header>

        <div className="question-body">
          <ContentView content={current.question} />
        </div>

        <footer className="modal-actions">
          {phase === 'ask' && (
            <p className="modal-status big">
              Answering: <TeamTag team={teams[turn]} />
            </p>
          )}

          {phase === 'steal' && (
            <p className="modal-status big">
              <span className="verdict wrong">✗ Wrong</span>
              <TeamTag team={teams[turn]} />
              {deduction ? ` ${signed(-half)}` : ''}
              <br />
              <span className="sub">Another team may answer…</span>
            </p>
          )}

          {phase === 'steal-answer' && (
            <p className="modal-status big">
              Answering: <TeamTag team={teams[stealer]} /> for {signed(half)}
            </p>
          )}

          {phase === 'done' && (
            <>
              <span className={`verdict ${deltas.at(-1)?.delta > 0 ? 'right' : 'wrong'}`}>
                {deltas.at(-1)?.delta > 0 ? '✓ Right!' : '✗ Wrong'}
              </span>
              <ResultList deltas={deltas} teams={teams} />
              {current.answer && (
                <div className="answer-box">
                  <span className="setting-label">Answer</span>
                  <ContentView content={current.answer} size="small" />
                </div>
              )}
            </>
          )}
        </footer>
      </div>
    </div>
  )
}
