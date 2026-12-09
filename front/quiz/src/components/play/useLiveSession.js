import { useEffect, useState } from 'react'

const NOT_FOUND = 4404

// Connects to the game's WebSocket and always returns the latest player view.
// Reconnects automatically if the connection drops.
export default function useLiveSession(code) {
  const [view, setView] = useState(null)
  const [connection, setConnection] = useState('connecting') // connecting | live | reconnecting | notfound

  useEffect(() => {
    let ws
    let retryTimer
    let retries = 0
    let stopped = false

    function connect() {
      const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws'
      ws = new WebSocket(`${protocol}://${window.location.host}/api/sessions/${encodeURIComponent(code)}/ws`)

      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data)
        if (msg.type !== 'state') return
        retries = 0
        setConnection('live')
        // Ignore states that are older than what we already show
        setView((prev) => (!prev || msg.data.version >= prev.version ? msg.data : prev))
      }

      ws.onclose = (event) => {
        if (stopped) return
        if (event.code === NOT_FOUND) {
          setConnection('notfound')
          return
        }
        setConnection('reconnecting')
        const delay = Math.min(10000, 1000 * 2 ** retries++)
        retryTimer = setTimeout(connect, delay)
      }
    }

    connect()
    return () => {
      stopped = true
      clearTimeout(retryTimer)
      ws?.close()
    }
  }, [code])

  return { view, connection }
}
