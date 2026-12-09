import { hasContent } from '../game/gameModel'

export const MIN_TEAMS = 2
export const MAX_TEAMS = 10

// 10 clearly distinguishable colors – one per team
export const TEAM_COLORS = [
  '#ef4444', // red
  '#3b82f6', // blue
  '#22c55e', // green
  '#eab308', // yellow
  '#a855f7', // purple
  '#f97316', // orange
  '#14b8a6', // teal
  '#ec4899', // pink
  '#84cc16', // lime
  '#a16207', // brown
]

export const questionKey = (b, c, q) => `${b}-${c}-${q}`

// Questions without any content (incomplete games) can't be played
export const isPlayable = (question) => hasContent(question.question)

export function isBoardDone(game, answered, b) {
  const done = new Set(answered)
  return game.boards[b].categories.every((cat, c) =>
    cat.questions.every((q, i) => !isPlayable(q) || done.has(questionKey(b, c, i))),
  )
}

// Decide which board to show next, or whether the game is over
export function progress(game, state) {
  for (let b = state.board; b < game.board_count; b++) {
    if (!isBoardDone(game, state.answered, b)) return { status: 'playing', board: b }
  }
  return { status: 'finished', board: state.board }
}

export const winners = (teams) => {
  const top = Math.max(...teams.map((t) => t.score))
  return teams.filter((t) => t.score === top)
}

export const signed = (n) => (n > 0 ? `+${n}` : `${n}`)
