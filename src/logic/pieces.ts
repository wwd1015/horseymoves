import { BOARD_SIZE } from '../constants';

export interface Position {
  row: number;
  col: number;
}

export type PieceType = 'knight' | 'rook' | 'bishop' | 'queen' | 'king';

export const PIECE_INFO: Record<PieceType, { emoji: string; name: string; order: number }> = {
  knight: { emoji: '🐴', name: 'Horsey', order: 0 },
  rook:   { emoji: '🏰', name: 'Tower', order: 1 },
  bishop: { emoji: '🧙', name: 'Wizard', order: 2 },
  queen:  { emoji: '👑', name: 'Queen', order: 3 },
  king:   { emoji: '🤴', name: 'King', order: 4 },
};

export const PIECE_ORDER: PieceType[] = ['knight', 'rook', 'bishop', 'queen', 'king'];

// Unlock thresholds: cookies in sandbox OR puzzle rounds completed
export const UNLOCK_COOKIES = 15;  // per piece
export const UNLOCK_PUZZLES = 16;  // per piece (2 rounds of 8)

// Knight: L-shaped moves
const KNIGHT_OFFSETS: [number, number][] = [
  [-2, -1], [-2, 1], [-1, -2], [-1, 2],
  [1, -2],  [1, 2],  [2, -1],  [2, 1],
];

// King: one square in any direction
const KING_OFFSETS: [number, number][] = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1],           [0, 1],
  [1, -1],  [1, 0],  [1, 1],
];

function inBounds(row: number, col: number, size: number = BOARD_SIZE): boolean {
  return row >= 0 && row < size && col >= 0 && col < size;
}

// Sliding moves (rook, bishop, queen) — move along directions until edge
function getSlidingMoves(pos: Position, directions: [number, number][], size: number): Position[] {
  const moves: Position[] = [];
  for (const [dr, dc] of directions) {
    let r = pos.row + dr;
    let c = pos.col + dc;
    while (inBounds(r, c, size)) {
      moves.push({ row: r, col: c });
      r += dr;
      c += dc;
    }
  }
  return moves;
}

const ROOK_DIRS: [number, number][] = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const BISHOP_DIRS: [number, number][] = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const QUEEN_DIRS: [number, number][] = [...ROOK_DIRS, ...BISHOP_DIRS];

export function getValidMoves(pos: Position, piece: PieceType, size: number = BOARD_SIZE): Position[] {
  switch (piece) {
    case 'knight':
      return KNIGHT_OFFSETS
        .map(([dr, dc]) => ({ row: pos.row + dr, col: pos.col + dc }))
        .filter(p => inBounds(p.row, p.col, size));
    case 'rook':
      return getSlidingMoves(pos, ROOK_DIRS, size);
    case 'bishop':
      return getSlidingMoves(pos, BISHOP_DIRS, size);
    case 'queen':
      return getSlidingMoves(pos, QUEEN_DIRS, size);
    case 'king':
      return KING_OFFSETS
        .map(([dr, dc]) => ({ row: pos.row + dr, col: pos.col + dc }))
        .filter(p => inBounds(p.row, p.col, size));
  }
}

export function isValidMove(from: Position, to: Position, piece: PieceType, size: number = BOARD_SIZE): boolean {
  return getValidMoves(from, piece, size).some(m => m.row === to.row && m.col === to.col);
}

export function posEqual(a: Position, b: Position): boolean {
  return a.row === b.row && a.col === b.col;
}

// BFS shortest path (works for all pieces)
export function findShortestPath(from: Position, to: Position, piece: PieceType, size: number = BOARD_SIZE): Position[] {
  if (posEqual(from, to)) return [from];
  const visited = new Set<string>();
  const queue: { pos: Position; path: Position[] }[] = [{ pos: from, path: [from] }];
  visited.add(`${from.row},${from.col}`);

  while (queue.length > 0) {
    const { pos, path } = queue.shift()!;
    for (const next of getValidMoves(pos, piece, size)) {
      const key = `${next.row},${next.col}`;
      if (visited.has(key)) continue;
      visited.add(key);
      const newPath = [...path, next];
      if (posEqual(next, to)) return newPath;
      queue.push({ pos: next, path: newPath });
    }
  }
  return [];
}
