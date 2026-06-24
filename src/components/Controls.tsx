import { useGameStore } from '../store'

export function Controls() {
  const newGame = useGameStore((s) => s.newGame)
  const undoMove = useGameStore((s) => s.undoMove)
  const flipBoard = useGameStore((s) => s.flipBoard)
  const toggleEngine = useGameStore((s) => s.toggleEngine)
  const setSearchDepth = useGameStore((s) => s.setSearchDepth)
  const searchDepth = useGameStore((s) => s.searchDepth)
  const engineEnabled = useGameStore((s) => s.engineEnabled)
  const isThinking = useGameStore((s) => s.isThinking)
  const history = useGameStore((s) => s.history)
  const playerColor = useGameStore((s) => s.playerColor)

  return (
    <div className="flex flex-col gap-3">
      {/* Button row */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={newGame}
          disabled={isThinking}
          className="px-3 py-1.5 text-sm font-semibold rounded bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          New Game
        </button>
        <button
          onClick={undoMove}
          disabled={isThinking || history.length === 0}
          className="px-3 py-1.5 text-sm font-semibold rounded bg-gray-700 hover:bg-gray-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          Undo
        </button>
        <button
          onClick={flipBoard}
          className="px-3 py-1.5 text-sm font-semibold rounded bg-gray-700 hover:bg-gray-600 transition-colors"
        >
          {playerColor === 'w' ? '⬇ Play Black' : '⬆ Play White'}
        </button>
        <button
          onClick={toggleEngine}
          className={`px-3 py-1.5 text-sm font-semibold rounded transition-colors ${
            engineEnabled
              ? 'bg-green-700 hover:bg-green-600'
              : 'bg-red-700 hover:bg-red-600'
          }`}
        >
          {engineEnabled ? 'Engine ON' : 'Engine OFF'}
        </button>
      </div>

      {/* Depth slider */}
      <div className="flex items-center gap-2">
        <span className="text-xs text-gray-400 w-14">Depth:</span>
        <input
          type="range"
          min={1}
          max={20}
          value={searchDepth}
          onChange={(e) => setSearchDepth(Number(e.target.value))}
          className="flex-1 accent-indigo-500"
        />
        <span className="text-sm font-mono w-6 text-right">{searchDepth}</span>
      </div>
    </div>
  )
}
