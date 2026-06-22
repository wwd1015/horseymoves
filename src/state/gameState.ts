import type { Position, PieceType } from '../logic/pieces';
import { PIECE_ORDER, UNLOCK_COOKIES, UNLOCK_PUZZLES } from '../logic/pieces';

// Screens the app can show. `mode` is really "which screen" (kept the field name
// `mode` to avoid churn). home = hub, setup = solo character/mode picker,
// puzzle/sandbox = solo play, duo-setup/battle = the two-player Treat Race.
export type GameMode = 'home' | 'setup' | 'lesson' | 'puzzle' | 'sandbox' | 'duo-setup' | 'battle';
export type PlayerMode = 'solo' | 'duo';

export interface Player {
  avatarIndex: number;
  puzzlesCompleted: number;
}

export interface PieceProgress {
  cookiesCollected: number;
  puzzlesCompleted: number;
}

export interface GameState {
  mode: GameMode;
  playerMode: PlayerMode;
  players: Player[];
  currentPlayerIndex: number;
  currentPuzzleIndex: number;
  activePiece: PieceType;
  knightPos: Position;
  wrongAttempts: number;
  showHint: boolean;
  totalPuzzlesCompleted: number;
  petStage: number;
  celebrating: boolean;
  switchingTurns: boolean;
  justUnlocked: PieceType | null; // set when a new piece is unlocked
}

export const INITIAL_STATE: GameState = {
  mode: 'home',
  playerMode: 'solo',
  players: [],
  currentPlayerIndex: 0,
  currentPuzzleIndex: 0,
  activePiece: 'knight',
  knightPos: { row: 4, col: 3 },
  wrongAttempts: 0,
  showHint: false,
  totalPuzzlesCompleted: 0,
  petStage: 0,
  celebrating: false,
  switchingTurns: false,
  justUnlocked: null,
};

// --- Persistence ---

export interface SavedProgress {
  totalPuzzlesCompleted: number;
  petStage: number;
  pieceProgress: Record<string, PieceProgress>;
  unlockedPieces: PieceType[];
}

const STORAGE_KEY = 'horseymoves-progress';

export function loadProgress(): SavedProgress {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      // Ensure knight is always unlocked and deduplicate
      if (!parsed.unlockedPieces?.includes('knight')) {
        parsed.unlockedPieces = ['knight', ...(parsed.unlockedPieces || [])];
      }
      parsed.unlockedPieces = [...new Set(parsed.unlockedPieces)];
      return parsed;
    }
  } catch { /* ignore */ }
  return {
    totalPuzzlesCompleted: 0,
    petStage: 0,
    pieceProgress: { knight: { cookiesCollected: 0, puzzlesCompleted: 0 } },
    unlockedPieces: ['knight'],
  };
}

export function saveProgress(progress: SavedProgress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch { /* ignore */ }
}

// Check if a new piece should be unlocked based on current piece progress
export function checkUnlock(
  progress: SavedProgress,
  currentPiece: PieceType,
): PieceType | null {
  const currentIndex = PIECE_ORDER.indexOf(currentPiece);
  const nextPiece = PIECE_ORDER[currentIndex + 1];
  if (!nextPiece) return null; // all pieces unlocked
  if (progress.unlockedPieces.includes(nextPiece)) return null; // already unlocked

  const pp = progress.pieceProgress[currentPiece];
  if (!pp) return null;

  if (pp.cookiesCollected >= UNLOCK_COOKIES || pp.puzzlesCompleted >= UNLOCK_PUZZLES) {
    return nextPiece;
  }
  return null;
}
