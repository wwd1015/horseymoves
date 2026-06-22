// theme.ts — single source of truth for color, type, and motion.
// Values come straight from DESIGN.md §2 (palette), §3 (type), §4 (motion).
// constants.ts re-exports a COLORS shim from here for back-compat during migration.

export const FONT = 'Fredoka, "Baloo 2", system-ui, -apple-system, sans-serif';

export const PALETTE = {
  // Backgrounds (use as gradient stops)
  skyGradient: ['#FFF3E0', '#FFE0EC', '#E6F0FF'] as const, // peach → pink → sky
  gameGradient: ['#FBF7F0', '#F3E9DA'] as const,           // warm cream so the board pops
  scrim: 'rgba(40, 30, 60, 0.42)',

  // Board
  lightSquare: '#FFE8C2',
  darkSquare: '#E8A86B',   // honey caramel (not brown/green)
  frameOuter: '#B9743C',
  frameInner: '#D98E54',
  targetGlow: '#FFD23F',
  legalMove: '#7ED0A0',

  // Brand & UI
  primary: '#FF6F91',
  primaryPressed: '#E85A7C',
  secondary: '#5BC0EB',
  accent: '#FFB627',
  success: '#3DDC84',
  sparkle: '#FFD23F',
  ink: '#3A2E4D',          // the ONLY text color (never pure black)
  inkSoft: '#6B5E7E',

  // Players (board tints faintly toward the active one)
  player1: '#FF6F91',      // top, pink
  player2: '#5BC0EB',      // bottom, blue

  confetti: ['#FF6F91', '#FFB627', '#5BC0EB', '#9B6DFF', '#3DDC84'] as const,

  // Soft surfaces (cards, buttons backgrounds)
  cardWhite: '#FFFFFF',
  cardShadow: 'rgba(40, 30, 60, 0.18)',
} as const;

// Per-character signature gradients (light → base). Keyed by PieceType.
export const CHARACTER_COLORS = {
  knight: { light: '#FFE08A', base: '#FFB627', name: 'Horsey' },
  rook:   { light: '#B7C6FF', base: '#6C7BE0', name: 'Tower' },
  bishop: { light: '#D6BBFF', base: '#9B6DFF', name: 'Wizard' },
  queen:  { light: '#FFC0DA', base: '#FF6F91', name: 'Queen' },
  king:   { light: '#A8E6CF', base: '#3DDC84', name: 'King' },
} as const;

// Type scale (px @ design 1x — callers scale with the stage).
export const TYPE = {
  display: 64,
  title: 40,
  name: 26,
  button: 28,
  body: 22,
  badge: 24,
} as const;

// Motion timings (ms) and the easing names we lean on (mapped to Konva.Easings).
export const MOTION = {
  pickupMs: 140,
  moveMs: 320,
  captureMs: 220,
  transitionMs: 240,
  staggerMs: 80,
} as const;

/**
 * Konva gradient props for a vertical (top→bottom) fill over a w×h rect drawn at
 * its own local origin. Spreads directly onto a <Rect>.
 */
export function verticalGradient(
  stops: readonly string[],
  _w: number,
  h: number,
): {
  fillLinearGradientStartPoint: { x: number; y: number };
  fillLinearGradientEndPoint: { x: number; y: number };
  fillLinearGradientColorStops: (number | string)[];
} {
  const colorStops: (number | string)[] = [];
  const n = stops.length;
  stops.forEach((c, i) => {
    colorStops.push(n === 1 ? 0 : i / (n - 1), c);
  });
  return {
    fillLinearGradientStartPoint: { x: 0, y: 0 },
    fillLinearGradientEndPoint: { x: 0, y: h },
    fillLinearGradientColorStops: colorStops,
  };
}
