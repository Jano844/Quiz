import { useRef, useState } from 'react'
import { api } from '../../api'
import { getFile, isLocal, keepLocally, rememberUploaded } from './mediaCache'

const ACCEPT = {
  image: 'image/png,image/jpeg,image/gif,image/webp',
  audio: 'audio/mpeg,audio/wav,audio/ogg,audio/mp4,audio/x-m4a,audio/aac,audio/webm',
}

const UNSUPPORTED_TYPE = 415

export default function MediaInput({ kind, value, onChange }) {
  const inputRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function upload(file) {
    setError('')
    setBusy(true)
    try {
      const { url } = await api.uploadMedia(file)
      rememberUploaded(url, file)
      onChange(url)
    } catch (err) {
      if (err.status === UNSUPPORTED_TYPE) {
        setError(err.message)
      } else {
        // Server down, storage full, ...: keep the file in the browser so it is not lost
        if (!isLocal(value)) onChange(keepLocally(file))
        setError(`${err.message} — kept on this device only. Use "Export" to save it, or retry later.`)
      }
    } finally {
      setBusy(false)
    }
  }

  function handleFile(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file) upload(file)
  }

  const label = kind === 'image' ? 'Image' : 'Audio'
  const local = isLocal(value)

  return (
    <div className="media-input">
      {value ? (
        <div className="media-preview">
          {kind === 'image' ? <img src={value} alt="" /> : <audio src={value} controls />}
          {local && (
            <p className="unsaved">
              Not uploaded{' '}
              <button type="button" className="link" disabled={busy} onClick={() => upload(getFile(value))}>
                {busy ? 'Uploading…' : 'Retry upload'}
              </button>
            </p>
          )}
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
