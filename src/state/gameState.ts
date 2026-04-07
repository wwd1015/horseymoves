import type { Position } from '../logic/knightMoves';

export type GameMode = 'menu' | 'player-select' | 'sandbox' | 'puzzle';
export type PlayerMode = 'solo' | 'duo';

export interface Player {
  avatarIndex: number;
  puzzlesCompleted: number;
}

export interface GameState {
  mode: GameMode;
  playerMode: PlayerMode;
  players: Player[];
  currentPlayerIndex: number;
  currentPuzzleIndex: number;
  knightPos: Position;
  wrongAttempts: number;
  showHint: boolean;
  totalPuzzlesCompleted: number; // for pet evolution
  petStage: number; // 0=egg, 1=baby, 2=grown
  celebrating: boolean;
  switchingTurns: boolean;
}

export const INITIAL_STATE: GameState = {
  mode: 'menu',
  playerMode: 'solo',
  players: [],
  currentPlayerIndex: 0,
  currentPuzzleIndex: 0,
  knightPos: { row: 4, col: 3 },
  wrongAttempts: 0,
  showHint: false,
  totalPuzzlesCompleted: 0,
  petStage: 0,
  celebrating: false,
  switchingTurns: false,
};

// Load pet progress from localStorage
export function loadPetProgress(): { totalPuzzlesCompleted: number; petStage: number } {
  try {
    const saved = localStorage.getItem('horseymoves-pet');
    if (saved) return JSON.parse(saved);
  } catch { /* ignore */ }
  return { totalPuzzlesCompleted: 0, petStage: 0 };
}

// Save pet progress to localStorage
export function savePetProgress(totalPuzzlesCompleted: number, petStage: number) {
  try {
    localStorage.setItem('horseymoves-pet', JSON.stringify({ totalPuzzlesCompleted, petStage }));
  } catch { /* ignore */ }
}
