// Keeps the original files the user picked in this tab, so "Export" can include
// them even when the server is unreachable, and so files that could not be
// uploaded (e.g. storage limit reached) are not lost.

const files = new Map() // url (/api/media/... or blob:...) -> File

export function rememberUploaded(url, file) {
  files.set(url, file)
}

// For a file that could not be uploaded: a local blob: URL the browser can display
export function keepLocally(file) {
  const url = URL.createObjectURL(file)
  files.set(url, file)
  return url
}

export const getFile = (url) => files.get(url)

export const isLocal = (url) => Boolean(url?.startsWith('blob:'))
