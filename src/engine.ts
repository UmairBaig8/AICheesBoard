import type { EngineEval } from './types'

type EvalCallback = (engineEval: EngineEval) => void
type BestMoveCallback = (move: string) => void
type ReadyCallback = () => void
type ErrorCallback = (err: string) => void

interface EngineHandlers {
  onEval: EvalCallback
  onBestMove: BestMoveCallback
  onReady: ReadyCallback
  onError: ErrorCallback
}

let worker: Worker | null = null
let handlers: EngineHandlers | null = null
let ready = false
const queue: string[] = []

function parseInfoLine(line: string): EngineEval | null {
  const match = line.match(/^info.*\bdepth\s+(\d+)/)
  if (!match) return null

  const depth = parseInt(match[1])
  let score: number | null = null
  let mate: number | null = null

  const cpMatch = line.match(/score\s+cp\s+([-\d]+)/)
  if (cpMatch) score = parseInt(cpMatch[1])
  const mateMatch = line.match(/score\s+mate\s+([-\d]+)/)
  if (mateMatch) mate = parseInt(mateMatch[1])

  const pv: string[] = []
  const pvStart = line.indexOf(' pv ')
  if (pvStart !== -1) {
    const pvPart = line.slice(pvStart + 4).trim()
    for (const m of pvPart.split(/\s+/)) {
      if (m) pv.push(m)
    }
  }

  return { score, mate, depth, pv }
}

export function initEngine(handlers_: EngineHandlers) {
  handlers = handlers_
  const base = import.meta.env.BASE_URL || '/'
  const workerUrl = `${base}stockfish/stockfish.js`

  try {
    worker = new Worker(workerUrl)

    worker.onmessage = (e: MessageEvent) => {
      if (!handlers) return
      const line = String(e.data)

      if (line.startsWith('bestmove ')) {
        const parts = line.split(/\s+/)
        const move = parts[1]
        handlers.onBestMove(move)
        return
      }

      if (line.includes('score cp') || line.includes('score mate')) {
        const ev = parseInfoLine(line)
        if (ev) handlers.onEval(ev)
      }

      // Detect when engine is ready
      if (line === 'uciok' || line === 'readyok') {
        if (!ready && handlers) {
          ready = true
          handlers.onReady()
          // Flush queue
          for (const cmd of queue) {
            worker!.postMessage(cmd)
          }
          queue.length = 0
        }
      }
    }

    worker.onerror = (err) => {
      handlers?.onError(`Worker error: ${err.message}`)
    }

    // Start initialization
    worker.postMessage('uci')
  } catch (err) {
    handlers.onError(`Failed to create engine: ${err}`)
  }
}

export function sendCommand(cmd: string) {
  if (worker && ready) {
    worker.postMessage(cmd)
  } else if (worker) {
    queue.push(cmd)
  }
}

export function stopEngine() {
  sendCommand('stop')
}

export function destroyEngine() {
  if (worker) {
    try { worker.postMessage('quit') } catch {}
    worker.terminate()
    worker = null
  }
  ready = false
  handlers = null
  queue.length = 0
}

export function isEngineReady() {
  return ready
}
