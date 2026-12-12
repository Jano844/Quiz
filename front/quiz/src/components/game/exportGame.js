import { zipSync, strToU8 } from 'fflate'
import { getFile } from './mediaCache'

export const EXPORT_FORMAT = 'quiz-game-export'
export const EXPORT_VERSION = 1

const MEDIA_PREFIX = '/api/media/'

function* contents(game) {
  for (const board of game.boards)
    for (const category of board.categories)
      for (const q of category.questions) {
        yield q.question
        yield q.answer
      }
}

// Builds a .zip with game.json and all images/audio (media/<file>) and downloads it.
// Runs entirely in the browser, so it also works when saving fails or the server is down.
// Returns the media urls that could not be included (empty = complete).
export async function exportGame(game) {
  const urls = new Set()
  for (const c of contents(game)) {
    if (c.image) urls.add(c.image)
    if (c.audio) urls.add(c.audio)
  }

  const files = {}
  const missing = []
  const local = new Map() // url in the game -> path inside the zip
  let n = 0
  await Promise.all(
    [...urls].map(async (url) => {
      const blob = await loadMedia(url)
      if (!blob) return missing.push(url)
      const path = `media/${zipName(url, blob, ++n)}`
      // level 0: images/audio are already compressed
      files[path] = [new Uint8Array(await blob.arrayBuffer()), { level: 0 }]
      local.set(url, path)
    }),
  )

  const exported = structuredClone(game)
  for (const c of contents(exported)) {
    // Point to the file inside the zip; keep the old url if it could not be downloaded
    if (c.image) c.image = local.get(c.image) ?? c.image
    if (c.audio) c.audio = local.get(c.audio) ?? c.audio
  }

  const data = {
    format: EXPORT_FORMAT,
    version: EXPORT_VERSION,
    exported_at: new Date().toISOString(),
    game: exported,
  }
  files['game.json'] = strToU8(JSON.stringify(data, null, 2))

  const blob = new Blob([zipSync(files)], { type: 'application/zip' })
  download(blob, `${fileName(game.name)}-${new Date().toISOString().slice(0, 10)}.zip`)
  return missing
}

// 1. file picked in this tab, 2. browser cache (works offline), 3. server
async function loadMedia(url) {
  const file = getFile(url)
  if (file) return file
  for (const cache of ['force-cache', 'default']) {
    try {
      const res = await fetch(url, { cache })
      if (res.ok) return await res.blob()
    } catch {
      // offline / not cached -> try next
    }
  }
  return null
}

function zipName(url, blob, n) {
  if (url.startsWith(MEDIA_PREFIX)) return url.slice(MEDIA_PREFIX.length)
  // Not uploaded (blob: url): use the original file extension
  const ext = blob.name?.match(/\.([a-z0-9]{2,5})$/i)?.[1]?.toLowerCase() ?? 'bin'
  return `local-${n}.${ext}`
}

function fileName(name) {
  return name.trim().replace(/[^\p{L}\p{N}_-]+/gu, '_').replace(/^_+|_+$/g, '') || 'quiz'
}

function download(blob, name) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
