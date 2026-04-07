// Board dimensions
export const BOARD_SIZE = 8;
export const SQUARE_SIZE = 75; // px — large enough for small fingers
export const BOARD_PX = BOARD_SIZE * SQUARE_SIZE;

// Kid-friendly color palette
export const COLORS = {
  lightSquare: '#FFF3B0', // warm cream yellow
  darkSquare: '#7EC8E3',  // soft sky blue
  validMove: '#A8E6CF',   // mint green
  invalidMove: '#FF8B94', // soft coral
  sparkle: '#FFD700',     // gold
  star: '#FF6B6B',        // friendly red
  background: '#F0E6FF',  // lavender
  player1: '#FF9AA2',     // pink
  player2: '#B5EAD7',     // mint
  textDark: '#4A4A4A',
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
