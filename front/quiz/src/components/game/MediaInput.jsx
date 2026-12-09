import { useRef, useState } from 'react'
import { api } from '../../api'

const ACCEPT = {
  image: 'image/png,image/jpeg,image/gif,image/webp',
  audio: 'audio/mpeg,audio/wav,audio/ogg,audio/mp4,audio/x-m4a,audio/aac,audio/webm',
}

export default function MediaInput({ kind, value, onChange }) {
  const inputRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleFile(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError('')
    setBusy(true)
    try {
      const { url } = await api.uploadMedia(file)
      onChange(url)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const label = kind === 'image' ? 'Image' : 'Audio'

  return (
    <div className="media-input">
      {value ? (
        <div className="media-preview">
          {kind === 'image' ? <img src={value} alt="" /> : <audio src={value} controls />}
          <button type="button" className="link danger" onClick={() => onChange(null)}>
            Remove {label.toLowerCase()}
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="media-add"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
        >
          {busy ? 'Uploading…' : `+ Add ${label.toLowerCase()}`}
        </button>
      )}
      <input ref={inputRef} type="file" accept={ACCEPT[kind]} hidden onChange={handleFile} />
      {error && <p className="error">{error}</p>}
    </div>
  )
}
