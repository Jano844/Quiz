export default function PlayerScoreboard({ teams, turn }) {
  return (
    <ul className="scoreboard">
      {teams.map((t, i) => (
        <li key={i} className={`team-card ${i === turn ? 'active' : ''}`} style={{ '--team': t.color }}>
          <span className="team-name">
            <span className="team-dot" aria-hidden="true" />
            {t.name}
          </span>
          <span className={`team-score static ${t.score < 0 ? 'negative' : ''}`}>{t.score}</span>
          {i === turn && <span className="turn-badge">Their turn</span>}
        </li>
      ))}
    </ul>
  )
}
