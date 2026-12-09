import { useEffect, useRef, useState } from 'react'
import MediaInput from './MediaInput'

function ContentFields({ title, value, onChange, placeholder }) {
  const set = (key) => (v) => onChange({ ...value, [key]: v })
  return (
    <fieldset className="content-fields">
      <legend>{title}</legend>
      <textarea
        rows={3}
        maxLength={2000}
        placeholder={placeholder}
        value={value.text}
        onChange={(e) => set('text')(e.target.value)}
      />
      <div className="media-row">
        <MediaInput kind="image" value={value.image} onChange={set('image')} />
        <MediaInput kind="audio" value={value.audio} onChange={set('audio')} />
      </div>
    </fieldset>
  )
}

// Modal for editing one question + answer. Changes are kept in a draft
// and only applied to the game when the user clicks "Done".
export default function QuestionEditor({ categoryName, question, onSave, onClose }) {
  const dialogRef = useRef(null)
  const [draft, setDraft] = useState(question)

  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  return (
    <dialog
      ref={dialogRef}
      className="question-editor"
      onClose={onClose}
      onClick={(e) => e.target === dialogRef.current && onClose()}
    >
      <form
        method="dialog"
        onSubmit={(e) => {
          e.preventDefault()
          onSave(draft)
        }}
      >
        <header>
          <span className="points-badge">{question.points}</span>
          <h2>{categoryName || 'Unnamed category'}</h2>
          <button type="button" className="close" aria-label="Close" onClick={onClose}>
            ×
          </button>
        </header>

        <ContentFields
          title="Question"
          placeholder="Type the question…"
          value={draft.question}
          onChange={(question) => setDraft({ ...draft, question })}
        />
        <ContentFields
          title="Answer"
          placeholder="Type the answer…"
          value={draft.answer}
          onChange={(answer) => setDraft({ ...draft, answer })}
        />

        <footer>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            Done
          </button>
        </footer>
      </form>
    </dialog>
  )
}
