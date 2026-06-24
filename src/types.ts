export interface MoveRecord {
  from: string
  to: string
  san: string
  promotion?: string
}

export interface EngineEval {
  score: number | null
  mate: number | null
  depth: number
  pv: string[]
}

export const PIECE_UNICODE: Record<string, string> = {
  wk: '♔', wq: '♕', wr: '♖', wb: '♗', wn: '♘', wp: '♙',
  bk: '♚', bq: '♛', br: '♜', bb: '♝', bn: '♞', bp: '♟',
}

export const FILES = 'abcdefgh'.split('')
export const RANKS = '87654321'.split('')

export function squareToCoords(sq: string): [number, number] {
  return [FILES.indexOf(sq[0]), RANKS.indexOf(sq[1])]
}
