import { getValidMoves, findShortestPath } from './knightMoves';
import type { Position } from './knightMoves';
import { BOARD_SIZE } from '../constants';

export interface GeneratedPuzzle {
  start: Position;
  target: Position;
  difficulty: number; // minimum moves to solve
}

function randomPos(): Position {
  return {
    row: Math.floor(Math.random() * BOARD_SIZE),
    col: Math.floor(Math.random() * BOARD_SIZE),
  };
}

function generatePuzzleOfDifficulty(difficulty: number, maxAttempts = 50): GeneratedPuzzle | null {
  for (let i = 0; i < maxAttempts; i++) {
    const start = randomPos();
    // Walk random valid moves to find a target at exact distance
    let current = start;
    for (let step = 0; step < difficulty; step++) {
      const moves = getValidMoves(current);
      current = moves[Math.floor(Math.random() * moves.length)];
    }
    const target = current;

    // Verify the shortest path is exactly the desired difficulty
    // (random walk might loop back, making it closer)
    if (start.row === target.row && start.col === target.col) continue;
    const path = findShortestPath(start, target);
    if (path.length - 1 === difficulty) {
      return { start, target, difficulty };
    }
  }
  return null;
}

// Generate a sequence of puzzles with increasing difficulty
// Pattern: 1, 1, 2, 2, 3, 3, 4, 4, ... (two of each difficulty)
export function generatePuzzleSet(count: number): GeneratedPuzzle[] {
  const puzzles: GeneratedPuzzle[] = [];
  let difficulty = 1;
  let countAtDifficulty = 0;

  while (puzzles.length < count) {
    const puzzle = generatePuzzleOfDifficulty(difficulty);
    if (puzzle) {
      puzzles.push(puzzle);
      countAtDifficulty++;
      if (countAtDifficulty >= 2 && difficulty < 4) {
        difficulty++;
        countAtDifficulty = 0;
      }
    }
  }

  return puzzles;
}

// Generate a single puzzle at a given difficulty
export function generateSinglePuzzle(difficulty: number): GeneratedPuzzle {
  const clampedDiff = Math.max(1, Math.min(4, difficulty));
  // Keep trying until we get one
  while (true) {
    const puzzle = generatePuzzleOfDifficulty(clampedDiff);
    if (puzzle) return puzzle;
  }
}
