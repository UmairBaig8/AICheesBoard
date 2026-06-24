import { useEffect } from 'react'
import { Board } from './components/Board'
import { EvalBar } from './components/EvalBar'
import { Controls } from './components/Controls'
import { MoveHistory } from './components/MoveHistory'
import { useGameStore } from './store'

export function App() {
  const setupEngine = useGameStore((s) => s._setupEngine)
  const teardownEngine = useGameStore((s) => s._teardownEngine)
  const isGameOver = useGameStore((s) => s.isGameOver)
  const gameResult = useGameStore((s) => s.gameResult)
  const isCheck = useGameStore((s) => s.isCheck)
  const turn = useGameStore((s) => s.turn)
  const playerColor = useGameStore((s) => s.playerColor)

  useEffect(() => {
    setupEngine()
    return () => teardownEngine()
  }, [setupEngine, teardownEngine])

  const statusText = isGameOver
    ? gameResult === '1-0'
      ? 'White wins!'
      : gameResult === '0-1'
        ? 'Black wins!'
        : 'Draw!'
    : isCheck
      ? 'Check!'
      : turn === playerColor
        ? 'Your turn'
        : 'Engine thinking...'

  return (
    <div className="min-h-screen bg-gray-900 text-white p-4 flex items-center justify-center">
      <div className="flex flex-col lg:flex-row items-center lg:items-start gap-6 max-w-4xl w-full">
        {/* Board area */}
        <div className="flex flex-col items-center gap-3">
          <h1 className="text-xl font-bold tracking-tight">
            ♚ Live Brain Chess
          </h1>

          {/* Status */}
          <div
            className={`text-sm font-semibold px-3 py-1 rounded ${
              isGameOver
                ? 'bg-yellow-700 text-yellow-200'
                : isCheck
                  ? 'bg-red-800 text-red-200'
                  : 'bg-gray-800 text-gray-300'
            }`}
          >
            {statusText}
          </div>

          <Board />
        </div>

        {/* Side panel */}
        <div className="flex flex-row lg:flex-col items-start gap-6 lg:min-w-[200px] w-full lg:w-auto">
          <EvalBar />
          <div className="flex flex-col gap-4 flex-1 w-full">
            <Controls />
            <MoveHistory />
          </div>
        </div>
      </div>
    </div>
  )
}
