import { useGameStore } from '../store'

const BAR_H = 400

export function EvalBar() {
  const evalScore = useGameStore((s) => s.evalScore)
  const evalMate = useGameStore((s) => s.evalMate)
  const isThinking = useGameStore((s) => s.isThinking)
  const engineReady = useGameStore((s) => s.engineReady)
  const engineEnabled = useGameStore((s) => s.engineEnabled)

  const displayScore = evalScore !== null ? (evalScore / 100).toFixed(2) : ''
  const displayMate = evalMate !== null ? `M${Math.abs(evalMate)}` : ''

  // Normalize score to bar position (0 = bottom/black, 1 = top/white, 0.5 = equal)
  let barPct = 50
  if (evalScore !== null) {
    // Clamp to [-500, 500] centipawns for display
    const clamped = Math.max(-500, Math.min(500, evalScore))
    barPct = 50 + (clamped / 500) * 50
  } else if (evalMate !== null) {
    barPct = evalMate > 0 ? 100 : 0
  }

  return (
    <div className="flex flex-col items-center gap-1">
      {/* Engine indicator */}
      {!engineEnabled && (
        <div className="text-xs text-gray-500">Engine off</div>
      )}
      {engineEnabled && !engineReady && (
        <div className="text-xs text-yellow-400">Loading engine...</div>
      )}

      {/* Eval text */}
      <div className="text-sm font-mono font-bold min-h-[1.2em]">
        {displayMate || (displayScore ? (evalScore! >= 0 ? '+' : '') + displayScore : isThinking ? '...' : '—')}
      </div>

      {/* Bar */}
      <div
        className="relative rounded-full overflow-hidden border border-gray-600"
        style={{ width: 24, height: BAR_H }}
      >
        {/* Background gradient */}
        <div
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(to top, #1a1a1a 0%, #444 50%, #ddd 100%)',
          }}
        />

        {/* Indicator */}
        <div
          className="absolute left-0 right-0 transition-all duration-200 ease-out"
          style={{
            bottom: `${barPct}%`,
            height: 3,
            backgroundColor: '#fff',
            boxShadow: '0 0 4px rgba(255,255,255,0.6)',
          }}
        />
      </div>

      {/* Engine info */}
      {isThinking && (
        <div className="text-xs text-gray-400">
          depth {useGameStore.getState().depth}
        </div>
      )}
    </div>
  )
}
