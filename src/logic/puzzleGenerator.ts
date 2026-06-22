import { getValidMoves, findShortestPath } from './pieces';
import type { Position, PieceType } from './pieces';
import { BOARD_SIZE } from '../constants';

export interface GeneratedPuzzle {
  start: Position;
  target: Position;
  difficulty: number;
}

function randomPos(size: number): Position {
  return {
    row: Math.floor(Math.random() * size),
    col: Math.floor(Math.random() * size),
  };
}

function generatePuzzleOfDifficulty(
  difficulty: number,
  piece: PieceType,
  size: number,
  maxAttempts = 80,
): GeneratedPuzzle | null {
  for (let i = 0; i < maxAttempts; i++) {
    const start = randomPos(size);
    let current = start;

    // Walk random valid moves to find a target at desired distance
    for (let step = 0; step < difficulty; step++) {
      const moves = getValidMoves(current, piece, size);
      if (moves.length === 0) break;
      current = moves[Math.floor(Math.random() * moves.length)];
    }

    const target = current;
    if (start.row === target.row && start.col === target.col) continue;

    // Verify shortest path is exactly the desired difficulty
    const path = findShortestPath(start, target, piece, size);
    if (path.length - 1 === difficulty) {
      return { start, target, difficulty };
    }
  }
  return null;
}

// Max difficulty varies by piece (sliding pieces reach anywhere in fewer moves)
function maxDifficulty(piece: PieceType): number {
  switch (piece) {
    case 'knight': return 4;
    case 'rook': return 3;   // 2 moves reaches almost anywhere
    case 'bishop': return 3;
    case 'queen': return 2;  // queen reaches anywhere in 1-2 moves
    case 'king': return 6;   // king is slow
  }
}

export function generatePuzzleSet(count: number, piece: PieceType, size: number = BOARD_SIZE): GeneratedPuzzle[] {
  const puzzles: GeneratedPuzzle[] = [];
  const maxDiff = maxDifficulty(piece);
  let difficulty = 1;
  let countAtDifficulty = 0;

  while (puzzles.length < count) {
    const puzzle = generatePuzzleOfDifficulty(difficulty, piece, size);
    if (puzzle) {
      puzzles.push(puzzle);
      countAtDifficulty++;
      if (countAtDifficulty >= 2 && difficulty < maxDiff) {
        difficulty++;
        countAtDifficulty = 0;
      }
    }
  }
  return puzzles;
}
