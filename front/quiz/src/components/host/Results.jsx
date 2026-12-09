import { winners } from './hostLogic'

export default function Results({ name, teams, children }) {
  const ranked = [...teams].sort((a, b) => b.score - a.score)
  const best = winners(teams)
  const tie = best.length > 1

  return (
    <div className="results">
      <p className="results-game">{name} · Final results</p>
      <h1>
        {tie ? "It's a tie!" : 'Winner'}
      </h1>

      <div className="winners">
        {best.map((t) => (
          <div key={t.name + t.color} className="winner-card" style={{ '--team': t.color }}>
            <span className="crown" aria-hidden="true">👑</span>
            <span className="winner-name">{t.name}</span>
            <span className="winner-score">{t.score}</span>
          </div>
        ))}
      </div>

      <ol className="ranking">
        {ranked.map((t) => {
          // Teams with equal score share a place
          const place = ranked.findIndex((x) => x.score === t.score) + 1
          return (
            <li key={t.name + t.color} className={best.includes(t) ? 'is-winner' : ''} style={{ '--team': t.color }}>
              <span className="place">{place}.</span>
              <span className="team-dot" aria-hidden="true" />
              <span className="rank-name">{t.name}</span>
              <span className={`rank-score ${t.score < 0 ? 'negative' : ''}`}>{t.score}</span>
            </li>
          )
        })}
      </ol>

      <div className="actions">{children}</div>
    </div>
  )
}
