import { Rect, Group } from 'react-konva';
import { BOARD_SIZE, SQUARE_SIZE, COLORS } from '../constants';

interface BoardProps {
  offsetX: number;
  offsetY: number;
}

export function Board({ offsetX, offsetY }: BoardProps) {
  const squares = [];
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const isLight = (row + col) % 2 === 0;
      squares.push(
        <Rect
          key={`${row}-${col}`}
          x={offsetX + col * SQUARE_SIZE}
          y={offsetY + row * SQUARE_SIZE}
          width={SQUARE_SIZE}
          height={SQUARE_SIZE}
          fill={isLight ? COLORS.lightSquare : COLORS.darkSquare}
          cornerRadius={4}
        />
      );
    }
  }
  return <Group>{squares}</Group>;
}
