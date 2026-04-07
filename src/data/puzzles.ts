import type { Position } from '../logic/knightMoves';

export interface Puzzle {
  id: number;
  start: Position;
  target: Position;
  difficulty: number; // minimum moves needed
}

// 5 puzzles, increasing difficulty
// Difficulty = minimum number of knight moves to reach target
export const PUZZLES: Puzzle[] = [
  // Puzzle 1: 1 move — direct L-shape
  { id: 1, start: { row: 4, col: 3 }, target: { row: 2, col: 4 }, difficulty: 1 },
  // Puzzle 2: 1 move — different direction
  { id: 2, start: { row: 5, col: 1 }, target: { row: 3, col: 2 }, difficulty: 1 },
  // Puzzle 3: 2 moves
  { id: 3, start: { row: 7, col: 0 }, target: { row: 5, col: 4 }, difficulty: 2 },
  // Puzzle 4: 2 moves — center board
  { id: 4, start: { row: 6, col: 6 }, target: { row: 3, col: 3 }, difficulty: 2 },
  // Puzzle 5: 3 moves — needs planning
  { id: 5, start: { row: 7, col: 7 }, target: { row: 1, col: 4 }, difficulty: 3 },
];
