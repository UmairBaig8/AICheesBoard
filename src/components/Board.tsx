import { useGameStore } from '../store'
import { PIECE_UNICODE, FILES, RANKS } from '../types'
import type { Square } from 'chess.js'

const LIGHT = '#f0d9b5'
const DARK = '#b58863'

const files = FILES
const ranks = RANKS

function getSquareColor(file: number, rank: number) {
  return (file + rank) % 2 === 0 ? LIGHT : DARK
}

export function Board() {
  const fen = useGameStore((s) => s.fen)
  const selectedSquare = useGameStore((s) => s.selectedSquare)
  const legalMoves = useGameStore((s) => s.legalMoves)
  const lastMove = useGameStore((s) => s.lastMove)
  const isThinking = useGameStore((s) => s.isThinking)
  const playerColor = useGameStore((s) => s.playerColor)
  const selectSquare = useGameStore((s) => s.selectSquare)
  const isCheck = useGameStore((s) => s.isCheck)
  const game = useGameStore((s) => s.game)

  // Parse FEN to get piece placement
  const fenBoard = fen.split(' ')[0]
  const rows = fenBoard.split('/')

  // Board orientation: if player is black, flip the board
  const boardSquares: Square[] = []
  if (playerColor === 'w') {
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        boardSquares.push((files[f] + ranks[r]) as Square)
      }
    }
  } else {
    for (let r = 7; r >= 0; r--) {
      for (let f = 7; f >= 0; f--) {
        boardSquares.push((files[f] + ranks[r]) as Square)
      }
    }
  }

  function getPieceAt(sq: Square): string | null {
    const piece = game.get(sq)
    if (!piece) return null
    return PIECE_UNICODE[piece.color + piece.type]
  }

  function isSelected(sq: Square) {
    return selectedSquare === sq
  }

  function isLegalTarget(sq: Square) {
    return legalMoves.includes(sq)
  }

  function isLastMove(sq: Square) {
    return lastMove && (lastMove.from === sq || lastMove.to === sq)
  }

  function isKingInCheck(sq: Square) {
    if (!isCheck) return false
    const piece = game.get(sq)
    return piece && piece.type === 'k' && piece.color === game.turn()
  }

  // Build piece map from game for all squares
  const pieceMap = new Map<string, string>()
  for (let r = 0; r < 8; r++) {
    let col = 0
      for (const ch of rows[r]) {
      if (ch >= '1' && ch <= '8') {
        col += parseInt(ch)
      } else {
        col++
      }
    }
  }

  function renderFileLabel(f: number, orientation: 'w' | 'b') {
    const fileIndex = orientation === 'w' ? f : 7 - f
    return (
      <span className="text-[10px] font-semibold opacity-60">
        {files[fileIndex]}
      </span>
    )
  }

  function renderRankLabel(r: number, orientation: 'w' | 'b') {
    const rankIndex = orientation === 'w' ? r : 7 - r
    return (
      <span className="text-[10px] font-semibold opacity-60">
        {ranks[rankIndex]}
      </span>
    )
  }

  return (
    <div className="select-none">
      <div
        className="grid relative"
        style={{
          gridTemplateColumns: 'repeat(8, 1fr)',
          gridTemplateRows: 'repeat(8, 1fr)',
          width: 'min(80vw, 560px)',
          height: 'min(80vw, 560px)',
          boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
        }}
      >
        {boardSquares.map((sq, i) => {
          const r = Math.floor(i / 8)
          const f = i % 8
          const piece = getPieceAt(sq)
          const sel = isSelected(sq)
          const legal = isLegalTarget(sq)
          const lm = isLastMove(sq)
          const inCheck = isKingInCheck(sq)
          const bgColor = getSquareColor(f, r)

          return (
            <div
              key={sq}
              onClick={() => selectSquare(sq)}
              className="relative flex items-center justify-center cursor-pointer transition-colors duration-100"
              style={{
                backgroundColor: sel
                  ? '#7fc97f'
                  : legal
                    ? '#b8e6b8'
                    : lm
                      ? '#ddd26b'
                      : bgColor,
                fontSize: 'clamp(24px, 6vw, 56px)',
                lineHeight: 1,
              }}
            >
              {/* Legal move indicator */}
              {legal && !piece && (
                <div
                  className="absolute rounded-full opacity-50"
                  style={{
                    width: '28%',
                    height: '28%',
                    backgroundColor: sel ? '#fff' : '#333',
                  }}
                />
              )}
              {legal && piece && (
                <div
                  className="absolute rounded-full border-4 opacity-60"
                  style={{
                    width: '80%',
                    height: '80%',
                    borderColor: sel ? '#fff' : '#333',
                  }}
                />
              )}

              {/* Piece */}
              {piece && (
                <span
                  className="relative z-10 leading-none"
                  style={{
                    filter: inCheck ? 'drop-shadow(0 0 6px #ff4444)' : 'none',
                    textShadow: inCheck
                      ? '0 0 12px #ff4444, 0 0 24px #ff4444'
                      : '0 1px 2px rgba(0,0,0,0.3)',
                  }}
                >
                  {piece}
                </span>
              )}

              {/* File label (bottom row) */}
              {r === 7 && (
                <span className="absolute bottom-[1px] left-[3px] text-[10px] font-semibold opacity-60 leading-none">
                  {renderFileLabel(f, playerColor)}
                </span>
              )}

              {/* Rank label (left column) */}
              {f === 0 && (
                <span className="absolute top-[1px] left-[3px] text-[10px] font-semibold opacity-60 leading-none">
                  {renderRankLabel(r, playerColor)}
                </span>
              )}
            </div>
          )
        })}

        {/* Thinking overlay */}
        {isThinking && (
          <div
            className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none"
            style={{ backgroundColor: 'rgba(0,0,0,0.15)' }}
          >
            <div className="animate-pulse text-white text-sm font-bold px-3 py-1 rounded"
              style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}>
              Thinking...
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
