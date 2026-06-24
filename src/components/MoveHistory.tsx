import { useGameStore } from '../store'
import { useRef, useEffect } from 'react'

export function MoveHistory() {
  const history = useGameStore((s) => s.history)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [history.length])

  // Group moves into pairs
  const pairs: { num: number; white: string; black?: string }[] = []
  for (let i = 0; i < history.length; i += 2) {
    pairs.push({
      num: Math.floor(i / 2) + 1,
      white: history[i].san,
      black: history[i + 1]?.san,
    })
  }

  return (
    <div className="flex flex-col gap-1">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1">
        Moves
      </h3>
      <div
        className="overflow-y-auto rounded bg-black/30 border border-gray-700"
        style={{ maxHeight: 200 }}
      >
        {pairs.length === 0 ? (
          <div className="text-xs text-gray-600 p-2 text-center">
            No moves yet
          </div>
        ) : (
          pairs.map((p) => (
            <div
              key={p.num}
              className="flex text-xs font-mono border-b border-gray-800 last:border-0"
            >
              <span className="w-8 text-gray-500 p-1 text-right">{p.num}.</span>
              <span className="w-20 p-1 text-green-300">{p.white}</span>
              <span className="w-20 p-1 text-orange-300">{p.black || ''}</span>
            </div>
          ))
        )}
        <div ref={endRef} />
      </div>
    </div>
  )
}
