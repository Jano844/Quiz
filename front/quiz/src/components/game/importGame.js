import { strFromU8, unzipSync } from 'fflate'
import { api } from '../../api'
import { EXPORT_FORMAT, EXPORT_VERSION } from './exportGame'
import { NAME_MAX, SCORING_MODES, emptyBoard, emptyContent } from './gameModel'
import { keepLocally, rememberUploaded } from './mediaCache'

const MIME_TYPES = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  webm: 'audio/webm',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
}
const SERVER_NAME = /^[0-9a-f]{32}\.[a-z0-9]{2,5}$/
const PARALLEL_UPLOADS = 3

// Reads a .zip made by exportGame and returns { game, notUploaded, missing }.
// Media are uploaded again; files that cannot be uploaded (server down, storage
// full) are kept in the browser and shown as "Not uploaded", like in MediaInput.
export async function importGame(zipFile, onProgress = () => {}) {
  let entries
  try {
    entries = unzipSync(new Uint8Array(await zipFile.arrayBuffer()))
  } catch {
    throw new Error('This is not a valid .zip file.')
  }
  if (!entries['game.json']) throw new Error('game.json is missing — was this file made with "Export"?')

  let data
  try {
    data = JSON.parse(strFromU8(entries['game.json']))
  } catch {
    throw new Error('game.json is damaged.')
  }
  if (data?.format !== EXPORT_FORMAT || !data.game) throw new Error('This file is not a quiz export.')
  if (data.version > EXPORT_VERSION) throw new Error('This export is from a newer version of the app.')

  const game = normalizeGame(data.game)

  // Upload every referenced media file once
  const paths = new Set()
  for (const c of contents(game)) for (const key of ['image', 'audio']) if (c[key]) paths.add(c[key])

  const urls = new Map() // path in the zip -> url in the game (null = could not be restored)
  const missing = []
  let notUploaded = 0
  let done = 0
  const queue = [...paths]
  onProgress(0, queue.length)

  async function worker() {
    while (queue.length) {
      const path = queue.shift()
      const file = zipEntryToFile(entries, path)
      if (!file) {
        missing.push(path)
        urls.set(path, null)
      } else {
        const url = (await reuseOnServer(file)) ?? (await upload(file))
        if (url.startsWith('blob:')) notUploaded++
        urls.set(path, url)
      }
      onProgress(++done, paths.size)
    }
  }
  await Promise.all(Array.from({ length: PARALLEL_UPLOADS }, worker))

  for (const c of contents(game))
    for (const key of ['image', 'audio']) if (c[key]) c[key] = urls.get(c[key]) ?? null

  return { game, notUploaded, missing }
}

function* contents(game) {
  for (const board of game.boards)
    for (const category of board.categories)
      for (const q of category.questions) {
        yield q.question
        yield q.answer
      }
}

function zipEntryToFile(entries, path) {
  if (typeof path !== 'string' || !path.startsWith('media/')) return null
  const bytes = entries[path]
  const name = path.slice('media/'.length)
  const type = MIME_TYPES[name.split('.').pop().toLowerCase()]
  if (!bytes || !type) return null
  return new File([bytes], name, { type })
}

// Files exported from this server keep their server name. If the file is still
// there, use it instead of uploading a copy (saves the user's storage).
async function reuseOnServer(file) {
  if (!SERVER_NAME.test(file.name)) return null
  const url = `/api/media/${file.name}`
  try {
    const res = await fetch(url, { method: 'HEAD', cache: 'no-store' })
    if (!res.ok || Number(res.headers.get('content-length')) !== file.size) return null
  } catch {
    return null
  }
  rememberUploaded(url, file)
  return url
}

async function upload(file) {
  try {
    const { url } = await api.uploadMedia(file)
    rememberUploaded(url, file)
    return url
  } catch {
    return keepLocally(file)
  }
}

// Brings an imported game into exactly the shape the editor and the server expect,
// so a damaged or hand-edited file cannot break the editor.
function normalizeGame(raw) {
  const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '')
  const media = (v) => (typeof v === 'string' ? v : null)
  const content = (c) => ({ ...emptyContent(), text: str(c?.text, 2000), image: media(c?.image), audio: media(c?.audio) })

  const boards = [0, 1].map((b) => {
    const empty = emptyBoard(b)
    const rawBoard = raw.boards?.[b]
    return {
      categories: empty.categories.map((cat, c) => {
        const rawCat = rawBoard?.categories?.[c]
        return {
          name: str(rawCat?.name, 40),
          questions: cat.questions.map((q, i) => {
            const rawQ = rawCat?.questions?.[i]
            return { points: q.points, question: content(rawQ?.question), answer: content(rawQ?.answer) }
          }),
        }
      }),
    }
  })

  return {
    name: str(raw.name, NAME_MAX),
    board_count: raw.board_count === 2 ? 2 : 1,
    scoring_mode: SCORING_MODES.some((m) => m.value === raw.scoring_mode) ? raw.scoring_mode : SCORING_MODES[0].value,
    boards,
  }
}
