import { BOARD_SIZE } from '../constants';

// All 8 possible L-shaped knight offsets
const OFFSETS: [number, number][] = [
  [-2, -1], [-2, 1],
  [-1, -2], [-1, 2],
  [1, -2],  [1, 2],
  [2, -1],  [2, 1],
];

export interface Position {
  row: number;
  col: number;
}

export function getValidMoves(pos: Position): Position[] {
  return OFFSETS
    .map(([dr, dc]) => ({ row: pos.row + dr, col: pos.col + dc }))
    .filter(p => p.row >= 0 && p.row < BOARD_SIZE && p.col >= 0 && p.col < BOARD_SIZE);
}

export function isValidMove(from: Position, to: Position): boolean {
  return getValidMoves(from).some(m => m.row === to.row && m.col === to.col);
}

export function posEqual(a: Position, b: Position): boolean {
  return a.row === b.row && a.col === b.col;
}

// BFS to find shortest path (for hint system)
export function findShortestPath(from: Position, to: Position): Position[] {
  if (posEqual(from, to)) return [from];

  const visited = new Set<string>();
  const queue: { pos: Position; path: Position[] }[] = [{ pos: from, path: [from] }];
  visited.add(`${from.row},${from.col}`);

  while (queue.length > 0) {
    const { pos, path } = queue.shift()!;
    for (const next of getValidMoves(pos)) {
      const key = `${next.row},${next.col}`;
      if (visited.has(key)) continue;
      visited.add(key);
      const newPath = [...path, next];
      if (posEqual(next, to)) return newPath;
      queue.push({ pos: next, path: newPath });
    }
  }
  return []; // no path (shouldn't happen on a standard board)
}
