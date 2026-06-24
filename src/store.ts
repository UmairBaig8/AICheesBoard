import { create } from 'zustand'
import { Chess } from 'chess.js'
import type { MoveRecord, EngineEval } from './types'
import type { Color, Square } from 'chess.js'
import { initEngine, destroyEngine, sendCommand, stopEngine } from './engine'

interface GameState {
  game: Chess
  fen: string
  history: MoveRecord[]
  turn: Color
  playerColor: Color
  selectedSquare: Square | null
  legalMoves: Square[]
  lastMove: { from: string; to: string } | null
  isThinking: boolean
  isCheck: boolean
  isGameOver: boolean
  gameResult: string

  // Engine state
  engineReady: boolean
  evalScore: number | null
  evalMate: number | null
  depth: number
  bestMoveSan: string | null

  // Settings
  searchDepth: number
  engineEnabled: boolean

  // Actions
  selectSquare: (sq: Square) => void
  newGame: () => void
  undoMove: () => void
  triggerEngineMove: () => void
  setSearchDepth: (d: number) => void
  flipBoard: () => void
  toggleEngine: () => void

  // Internal
  _doMove: (from: Square, to: Square) => boolean
  _sendPosition: () => void
  _onEngineEval: (ev: EngineEval) => void
  _onEngineBestMove: (move: string) => void
  _onEngineReady: () => void
  _onEngineError: (err: string) => void
  _setupEngine: () => void
  _teardownEngine: () => void
}

export const useGameStore = create<GameState>((set, get) => ({
  game: new Chess(),
  fen: new Chess().fen(),
  history: [],
  turn: 'w',
  playerColor: 'w',
  selectedSquare: null,
  legalMoves: [],
  lastMove: null,
  isThinking: false,
  isCheck: false,
  isGameOver: false,
  gameResult: '',

  engineReady: false,
  evalScore: null,
  evalMate: null,
  depth: 0,
  bestMoveSan: null,

  searchDepth: 14,
  engineEnabled: true,

  selectSquare(sq: Square) {
    const state = get()
    if (state.isGameOver || state.playerColor !== state.turn || state.isThinking) return

    if (state.selectedSquare === null) {
      // Select a piece
      const piece = state.game.get(sq)
      if (!piece || piece.color !== state.playerColor) return
      const moves = state.game.moves({ square: sq, verbose: true })
      set({
        selectedSquare: sq,
        legalMoves: moves.map((m: any) => m.to),
      })
    } else if (state.selectedSquare === sq) {
      // Deselect
      set({ selectedSquare: null, legalMoves: [] })
    } else if (state.legalMoves.includes(sq)) {
      // Make move
      state._doMove(state.selectedSquare, sq)
      set({ selectedSquare: null, legalMoves: [] })
    } else {
      // Try to select another piece
      const piece = state.game.get(sq)
      if (piece && piece.color === state.playerColor) {
        const moves = state.game.moves({ square: sq, verbose: true })
        set({
          selectedSquare: sq,
          legalMoves: moves.map((m: any) => m.to),
        })
      } else {
        set({ selectedSquare: null, legalMoves: [] })
      }
    }
  },

  _doMove(from: Square, to: Square) {
    const state = get()
    try {
      const move = state.game.move({
        from,
        to,
        promotion: 'q',
      })
      if (!move) return false

      const rec: MoveRecord = {
        from: move.from,
        to: move.to,
        san: move.san,
      }

      set({
        fen: state.game.fen(),
        history: [...state.history, rec],
        turn: state.game.turn() as Color,
        lastMove: { from: move.from, to: move.to },
        isCheck: state.game.isCheck(),
        isGameOver: state.game.isGameOver(),
      })

      if (state.game.isGameOver()) {
        let result = ''
        if (state.game.isCheckmate()) result = state.game.turn() === 'w' ? '0-1' : '1-0'
        else if (state.game.isDraw()) result = '½–½'
        set({ gameResult: result })
      }

      // Send position to engine
      if (state.engineEnabled) {
        state._sendPosition()
      }

      return true
    } catch {
      return false
    }
  },

  triggerEngineMove() {
    const state = get()
    if (!state.engineEnabled || !state.engineReady || state.isGameOver) return
    if (state.turn === state.playerColor) return

    set({ isThinking: true, evalScore: null, evalMate: null, bestMoveSan: null })
    // Clear any previous search
    sendCommand('stop')
    sendCommand(`go depth ${state.searchDepth}`)
  },

  _sendPosition() {
    const state = get()
    const moves = state.history.map((m) => m.san)
    sendCommand('ucinewgame')
    sendCommand(`position startpos moves ${moves.join(' ')}`)

    // If it's engine's turn, start search
    if (state.turn !== state.playerColor && state.engineEnabled && !state.isGameOver) {
      set({ isThinking: true, evalScore: null, evalMate: null, bestMoveSan: null })
      sendCommand(`go depth ${state.searchDepth}`)
    }
  },

  _onEngineEval(ev: EngineEval) {
    const state = get()
    if (!state.isThinking) return
    set({
      evalScore: ev.score,
      evalMate: ev.mate,
      depth: ev.depth,
    })
  },

  _onEngineBestMove(moveStr: string) {
    const state = get()
    stopEngine()

    try {
      const move = state.game.move(moveStr)
      if (move) {
        const rec: MoveRecord = {
          from: move.from,
          to: move.to,
          san: move.san,
        }
        set({
          game: state.game,
          fen: state.game.fen(),
          history: [...state.history, rec],
          turn: state.game.turn() as Color,
          lastMove: { from: move.from, to: move.to },
          isCheck: state.game.isCheck(),
          isGameOver: state.game.isGameOver(),
          isThinking: false,
          selectedSquare: null,
          legalMoves: [],
        })

        if (state.game.isGameOver()) {
          let result = ''
          if (state.game.isCheckmate()) result = state.game.turn() === 'w' ? '0-1' : '1-0'
          else if (state.game.isDraw()) result = '½–½'
          set({ gameResult: result })
        }
      } else {
        set({ isThinking: false })
      }
    } catch {
      set({ isThinking: false })
    }
  },

  _onEngineReady() {
    set({ engineReady: true })
    const state = get()
    if (state.engineEnabled && state.turn !== state.playerColor && !state.isGameOver) {
      state._sendPosition()
    }
  },

  _onEngineError(err: string) {
    console.error('Engine error:', err)
    set({ engineEnabled: false, engineReady: false, isThinking: false })
  },

  _setupEngine() {
    initEngine({
      onEval: get()._onEngineEval,
      onBestMove: get()._onEngineBestMove,
      onReady: get()._onEngineReady,
      onError: get()._onEngineError,
    })
  },

  _teardownEngine() {
    destroyEngine()
    set({ engineReady: false })
  },

  newGame() {
    const state = get()
    stopEngine()
    const game = new Chess()
    set({
      game,
      fen: game.fen(),
      history: [],
      turn: 'w',
      selectedSquare: null,
      legalMoves: [],
      lastMove: null,
      isThinking: false,
      isCheck: false,
      isGameOver: false,
      gameResult: '',
      evalScore: null,
      evalMate: null,
      depth: 0,
      bestMoveSan: null,
    })
    if (state.engineEnabled && state.engineReady) {
      state._sendPosition()
    }
  },

  undoMove() {
    const state = get()
    if (state.history.length === 0 || state.isThinking) return
    stopEngine()

    const game = new Chess()
    const newHistory = [...state.history]

    // Undo last two moves (player + engine) or one move
    const movesToUndo = state.history.length >= 2 && state.playerColor !== state.turn ? 2 : 1
    for (let i = 0; i < movesToUndo; i++) {
      newHistory.pop()
    }

    // Replay all remaining moves
    for (const m of newHistory) {
      game.move(m.san)
    }

    set({
      game,
      fen: game.fen(),
      history: newHistory,
      turn: game.turn() as Color,
      selectedSquare: null,
      legalMoves: [],
      lastMove: newHistory.length > 0
        ? { from: newHistory[newHistory.length - 1].from, to: newHistory[newHistory.length - 1].to }
        : null,
      isCheck: game.isCheck(),
      isGameOver: game.isGameOver(),
      gameResult: '',
      evalScore: null,
      evalMate: null,
      depth: 0,
      bestMoveSan: null,
      isThinking: false,
    })

    if (state.engineEnabled && state.engineReady && game.turn() !== state.playerColor && !game.isGameOver()) {
      state._sendPosition()
    }
  },

  setSearchDepth(d: number) {
    set({ searchDepth: d })
  },

  flipBoard() {
    set((s) => ({ playerColor: s.playerColor === 'w' ? 'b' : 'w' }))
  },

  toggleEngine() {
    const state = get()
    set({ engineEnabled: !state.engineEnabled, isThinking: false })
  },
}))
