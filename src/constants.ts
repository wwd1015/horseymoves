// Board dimensions
export const BOARD_SIZE = 8;
export const SQUARE_SIZE = 75; // px — large enough for small fingers
export const BOARD_PX = BOARD_SIZE * SQUARE_SIZE;

// Kid-friendly color palette.
// Back-compat shim: the real source of truth is src/theme.ts (DESIGN.md §2).
// Existing components read COLORS.* and get the warm storybook palette for free.
import { PALETTE } from './theme';

export const COLORS = {
  lightSquare: PALETTE.lightSquare, // honey
  darkSquare: PALETTE.darkSquare,   // caramel
  validMove: PALETTE.legalMove,     // mint
  invalidMove: '#FF9AA2',           // soft coral
  sparkle: PALETTE.sparkle,         // gold
  star: PALETTE.primary,            // rose
  background: PALETTE.gameGradient[0], // warm cream
  player1: PALETTE.player1,
  player2: PALETTE.player2,
  textDark: PALETTE.ink,
};

// Player avatars (emoji-based for MVP)
export const AVATARS = [
  { emoji: '🦋', color: COLORS.player1, name: 'Butterfly' },
  { emoji: '🌟', color: COLORS.player2, name: 'Star' },
  { emoji: '🐱', color: '#FFB7B2', name: 'Kitty' },
  { emoji: '🐰', color: '#C7CEEA', name: 'Bunny' },
];

// Pet evolution stages
export const PET_STAGES = [
  { emoji: '🥚', label: 'egg' },
  { emoji: '🐣', label: 'baby' },
  { emoji: '🐥', label: 'grown' },
];

// Puzzle milestones for pet evolution
export const PET_THRESHOLDS = [0, 2, 4]; // puzzles needed for each stage
