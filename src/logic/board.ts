// Board-of-pieces model with capture + blocking semantics.
//
// pieces.ts answers "where can ONE lone piece go on an empty board" (used by the
// puzzle/lesson trainer). This module answers "where can a piece go when the board
// has OTHER pieces" — friendly pieces block, enemy pieces can be captured. That's
// what the two-player "Pass & Play" battle and any real-chess mode need.

import { posEqual } from './pieces';
import type { Position, PieceType } from './pieces';
import { BOARD_SIZE } from '../constants';

export type Owner = 'p1' | 'p2';

export interface BoardPiece {
  id: string;
  type: PieceType;
  owner: Owner;
  pos: Position;
}

export type Board = BoardPiece[];

const KNIGHT_OFFSETS: [number, number][] = [
  [-2, -1], [-2, 1], [-1, -2], [-1, 2],
  [1, -2],  [1, 2],  [2, -1],  [2, 1],
];

const KING_OFFSETS: [number, number][] = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1],           [0, 1],
  [1, -1],  [1, 0],  [1, 1],
];

const ROOK_DIRS: [number, number][] = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const BISHOP_DIRS: [number, number][] = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const QUEEN_DIRS: [number, number][] = [...ROOK_DIRS, ...BISHOP_DIRS];

function inBounds(row: number, col: number): boolean {
  return row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE;
}

export function pieceAt(board: Board, pos: Position): BoardPiece | undefined {
  return board.find((p) => posEqual(p.pos, pos));
}

function stepMoves(board: Board, piece: BoardPiece, offsets: [number, number][]): Position[] {
  const out: Position[] = [];
  for (const [dr, dc] of offsets) {
    const row = piece.pos.row + dr;
    const col = piece.pos.col + dc;
    if (!inBounds(row, col)) continue;
    const occupant = pieceAt(board, { row, col });
    // Empty square, or an enemy we can capture. A friendly piece blocks.
    if (!occupant || occupant.owner !== piece.owner) out.push({ row, col });
  }
  return out;
}

function slideMoves(board: Board, piece: BoardPiece, dirs: [number, number][]): Position[] {
  const out: Position[] = [];
  for (const [dr, dc] of dirs) {
    let row = piece.pos.row + dr;
    let col = piece.pos.col + dc;
    while (inBounds(row, col)) {
      const occupant = pieceAt(board, { row, col });
      if (!occupant) {
        out.push({ row, col });
      } else {
        // Capture the first enemy in the ray, then stop. Friendly piece just stops.
        if (occupant.owner !== piece.owner) out.push({ row, col });
        break;
      }
      row += dr;
      col += dc;
    }
  }
  return out;
}

/** Legal destinations for `piece` on `board`, honoring blocking and capture. */
export function legalMoves(board: Board, piece: BoardPiece): Position[] {
  switch (piece.type) {
    case 'knight': return stepMoves(board, piece, KNIGHT_OFFSETS);
    case 'king':   return stepMoves(board, piece, KING_OFFSETS);
    case 'rook':   return slideMoves(board, piece, ROOK_DIRS);
    case 'bishop': return slideMoves(board, piece, BISHOP_DIRS);
    case 'queen':  return slideMoves(board, piece, QUEEN_DIRS);
  }
}

export function isLegalMove(board: Board, piece: BoardPiece, to: Position): boolean {
  return legalMoves(board, piece).some((m) => posEqual(m, to));
}

export interface MoveResult {
  board: Board;
  captured: BoardPiece | null;
}

/**
 * Apply a move: relocate `pieceId` to `to`, removing any enemy that was there.
 * Returns a NEW board (immutable) plus the captured piece, if any. No-op-safe:
 * if the move isn't legal, returns the board unchanged with captured=null.
 */
export function applyMove(board: Board, pieceId: string, to: Position): MoveResult {
  const mover = board.find((p) => p.id === pieceId);
  if (!mover || !isLegalMove(board, mover, to)) {
    return { board, captured: null };
  }
  const captured = pieceAt(board, to) ?? null;
  const next = board
    .filter((p) => p.id !== captured?.id)
    .map((p) => (p.id === pieceId ? { ...p, pos: to } : p));
  return { board: next, captured };
}

export function piecesOf(board: Board, owner: Owner): BoardPiece[] {
  return board.filter((p) => p.owner === owner);
}

/** Any legal move available to `owner`? (used to detect a stuck player). */
export function hasAnyMove(board: Board, owner: Owner): boolean {
  return piecesOf(board, owner).some((p) => legalMoves(board, p).length > 0);
}
