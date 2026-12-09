// Small pieces shared by the host's question modal and the player's question view

import { signed } from './hostLogic'

export function TeamTag({ team }) {
  return (
    <span className="team-tag" style={{ '--team': team.color }}>
      {team.name}
    </span>
  )
}

export function ResultList({ deltas, teams }) {
  return (
    <ul className="result-list">
      {deltas.map((d, i) => (
        <li key={i}>
          <TeamTag team={teams[d.team]} />
          <span className={`result-delta ${d.delta > 0 ? 'plus' : d.delta < 0 ? 'minus' : ''}`}>
            {d.delta === 0 ? '±0' : signed(d.delta)}
          </span>
        </li>
      ))}
    </ul>
  )
}
