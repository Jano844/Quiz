export const CATEGORIES = 5
export const BASE_POINTS = [100, 200, 300, 400, 500]
export const NAME_MAX = 12

export const SCORING_MODES = [
  { value: 'with_deduction', label: 'With point deduction', hint: 'Wrong answers lose points' },
  { value: 'without_deduction', label: 'Without point deduction', hint: 'Wrong answers cost nothing' },
]

export const emptyContent = () => ({ text: '', image: null, audio: null })

// boardIndex 0 → 100..500, boardIndex 1 → 200..1000
export const emptyBoard = (boardIndex) => ({
  categories: Array.from({ length: CATEGORIES }, () => ({
    name: '',
    questions: BASE_POINTS.map((p) => ({
      points: p * (boardIndex + 1),
      question: emptyContent(),
      answer: emptyContent(),
    })),
  })),
})

export const newGame = () => ({
  name: '',
  board_count: 1,
  scoring_mode: 'with_deduction',
  boards: [emptyBoard(0), emptyBoard(1)],
})

export const hasContent = (c) => Boolean(c.text.trim() || c.image || c.audio)

// A question counts as complete when both the question and the answer have content
export const isComplete = (q) => hasContent(q.question) && hasContent(q.answer)
