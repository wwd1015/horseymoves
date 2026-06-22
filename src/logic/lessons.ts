// Lesson copy per piece (DESIGN.md §8). Kept tiny and declarative so the
// LessonScreen is a data-driven player. Pre-readers get the voice/animation;
// the text is a fallback for grown-ups reading along.

import type { PieceType } from './pieces';

export interface LessonData {
  greeting: string;   // "Meet" beat
  moveHint: string;   // "Watch" beat — how it moves, in kid words
  cheer: string;      // "Try" success
}

export const LESSONS: Record<PieceType, LessonData> = {
  knight: {
    greeting: "Hi! I'm Horsey!",
    moveHint: 'I hop in an L — two steps, then one!',
    cheer: 'You can hop like Horsey! 🐴',
  },
  rook: {
    greeting: "Hi! I'm Tower!",
    moveHint: 'I slide straight — up, down, or across!',
    cheer: 'Choo choo! Great sliding! 🏰',
  },
  bishop: {
    greeting: "Hi! I'm Wizard!",
    moveHint: 'I zoom diagonally — corner to corner!',
    cheer: 'Magical moves! ✨',
  },
  queen: {
    greeting: "Hi! I'm the Queen!",
    moveHint: 'I can go any way — straight AND diagonal!',
    cheer: 'You move like royalty! 👑',
  },
  king: {
    greeting: "Hi! I'm the King!",
    moveHint: 'I take one little step, any direction.',
    cheer: 'One careful step at a time! 🤴',
  },
};
