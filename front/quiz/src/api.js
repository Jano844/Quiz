const TOKEN_KEY = 'token'

export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const setToken = (t) => localStorage.setItem(TOKEN_KEY, t)
export const clearToken = () => localStorage.removeItem(TOKEN_KEY)

async function request(path, options = {}) {
  const headers = { ...(options.headers || {}) }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(`/api${path}`, { ...options, headers })
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    let msg = data?.detail ?? `Request failed (${res.status})`
    if (Array.isArray(msg)) msg = msg.map((e) => `${e.loc?.at(-1)}: ${e.msg}`).join('\n')
    const err = new Error(msg)
    err.status = res.status
    throw err
  }
  return data
}

const json = (path, method, data) =>
  request(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })

export const api = {
  register: (username, email, password) =>
    request('/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email, password }),
    }),

  login: (username, password) =>
    request('/auth/login', {
      method: 'POST',
      body: new URLSearchParams({ username, password }),
    }),

  me: () => request('/users/me'),
  config: () => request('/config'),

  listGames: () => request('/games'),
  getGame: (id) => request(`/games/${id}`),
  createGame: (game) => json('/games', 'POST', game),
  updateGame: (id, game) => json(`/games/${id}`, 'PUT', game),

  libraryGames: ({ q = '', offset = 0, limit = 10 }) =>
    request(`/games/library?${new URLSearchParams({ q, offset, limit })}`),

  createSession: (gameId) => json('/sessions', 'POST', { game_id: gameId }),
  getSession: (code) => request(`/sessions/${encodeURIComponent(code)}`),
  publicSession: (code) => request(`/sessions/${encodeURIComponent(code)}/public`),
  updateSession: (code, data) => json(`/sessions/${encodeURIComponent(code)}`, 'PUT', data),

  uploadMedia: (file) => {
    const body = new FormData()
    body.append('file', file)
    return request('/uploads', { method: 'POST', body })
  },
}
