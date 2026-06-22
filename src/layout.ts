// Responsive layout for the single Konva <Stage>.
//
// The app draws everything on one canvas sized to the window. This module is the
// single source of truth for *where things go* at any viewport — so every screen
// (menu, board, lessons, two-player) composes against the same zones and fills an
// iPad Pro properly in BOTH portrait and landscape instead of a phone-portrait strip.
//
// Coordinates are REAL on-screen pixels (no global scale group). Components take a
// `square` size and zone rects rather than assuming a fixed 600px design space.

import { BOARD_SIZE } from './constants';

export interface Viewport {
  width: number;
  height: number;
}

export interface Zone {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Layout {
  vw: number;
  vh: number;
  orientation: 'portrait' | 'landscape';
  isTablet: boolean;
  pad: number;
  /** Square board region. */
  board: Zone;
  /** Pixel size of one board square (board.width / 8). */
  square: number;
  /** Top bar: title, score, turn banner, pet. */
  header: Zone;
  /** Bottom bar: primary controls (back, hint, next). */
  footer: Zone;
  /**
   * Landscape-only side rail beside the board (character cast, info, big buttons).
   * Null in portrait so callers can branch cleanly.
   */
  side: Zone | null;
  /** Center of the whole viewport — handy for overlays/celebrations. */
  center: { x: number; y: number };
}

// A square is never smaller than this (small fingers) nor larger than this (so the
// board doesn't swallow an entire 12.9" iPad and starve the header/side panels).
const MIN_SQUARE = 34;
const MAX_SQUARE = 116;

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * Compute the layout for a viewport and a given board size (8×8 puzzles, 5×5
 * lessons/duel, etc.).
 *
 * Portrait: header on top, centered board, footer on the bottom.
 * Landscape: a side rail on the right, board centered in the remaining space,
 *            with slim header/footer.
 */
export function computeLayout(vp: Viewport, boardSize: number = BOARD_SIZE): Layout {
  const vw = vp.width;
  const vh = vp.height;
  const orientation: Layout['orientation'] = vw >= vh ? 'landscape' : 'portrait';
  // "Tablet" = roomy enough to spend pixels on chrome (iPad mini and up).
  const isTablet = Math.min(vw, vh) >= 700;
  const pad = isTablet ? 28 : 14;
  const center = { x: vw / 2, y: vh / 2 };

  if (orientation === 'portrait') {
    const headerH = Math.round(clamp(vh * 0.13, 84, 200));
    const footerH = Math.round(clamp(vh * 0.12, 84, 180));
    const availW = vw - pad * 2;
    const availH = vh - headerH - footerH - pad * 2;
    let board = Math.min(availW, availH);
    const square = clamp(Math.floor(board / boardSize), MIN_SQUARE, MAX_SQUARE);
    board = square * boardSize;

    const boardX = Math.round((vw - board) / 2);
    const boardY = Math.round(headerH + pad + (availH - board) / 2);

    return {
      vw, vh, orientation, isTablet, pad, square, center,
      board: { x: boardX, y: boardY, width: board, height: board },
      header: { x: 0, y: 0, width: vw, height: headerH },
      footer: { x: 0, y: vh - footerH, width: vw, height: footerH },
      side: null,
    };
  }

  // Landscape: reserve a side rail on the right.
  const headerH = Math.round(clamp(vh * 0.1, 60, 130));
  const footerH = Math.round(clamp(vh * 0.1, 56, 120));
  const railW = Math.round(clamp(vw * 0.26, 200, 380));
  const availW = vw - railW - pad * 3;
  const availH = vh - headerH - footerH - pad * 2;
  let board = Math.min(availW, availH);
  const square = clamp(Math.floor(board / boardSize), MIN_SQUARE, MAX_SQUARE);
  board = square * boardSize;

  const boardAreaW = vw - railW - pad * 2;
  const boardX = Math.round(pad + (boardAreaW - board) / 2);
  const boardY = Math.round(headerH + (availH - board) / 2 + pad);

  return {
    vw, vh, orientation, isTablet, pad, square, center,
    board: { x: boardX, y: boardY, width: board, height: board },
    header: { x: 0, y: 0, width: vw - railW, height: headerH },
    footer: { x: 0, y: vh - footerH, width: vw - railW, height: footerH },
    side: { x: vw - railW, y: 0, width: railW, height: vh },
  };
}

/** Pixel center of a board square, given the board zone and square size. */
export function squareCenter(
  board: Zone,
  square: number,
  row: number,
  col: number,
): { x: number; y: number } {
  return {
    x: board.x + col * square + square / 2,
    y: board.y + row * square + square / 2,
  };
}

/** Pixel top-left of a board square. */
export function squareOrigin(
  board: Zone,
  square: number,
  row: number,
  col: number,
): { x: number; y: number } {
  return {
    x: board.x + col * square,
    y: board.y + row * square,
  };
}

/** Which square (if any) a pixel point falls on. Returns null if off-board. */
export function pointToSquare(
  board: Zone,
  square: number,
  x: number,
  y: number,
  boardSize: number = BOARD_SIZE,
): { row: number; col: number } | null {
  const col = Math.floor((x - board.x) / square);
  const row = Math.floor((y - board.y) / square);
  if (row < 0 || row >= boardSize || col < 0 || col >= boardSize) return null;
  return { row, col };
}
