import { Rect, Group } from 'react-konva';
import { COLORS } from '../constants';
import { PALETTE } from '../theme';
import type { Zone } from '../layout';

interface BoardProps {
  board: Zone;
  square: number;
  boardSize: number;
}

export function Board({ board, square, boardSize }: BoardProps) {
  const framePad = square * 0.16;
  const lip = square * 0.07;

  const squares = [];
  for (let row = 0; row < boardSize; row++) {
    for (let col = 0; col < boardSize; col++) {
      const isLight = (row + col) % 2 === 0;
      squares.push(
        <Rect
          key={`${row}-${col}`}
          x={board.x + col * square}
          y={board.y + row * square}
          width={square}
          height={square}
          fill={isLight ? COLORS.lightSquare : COLORS.darkSquare}
          cornerRadius={square * 0.08}
        />
      );
    }
  }

  return (
    <Group>
      {/* Beveled frame */}
      <Rect
        x={board.x - framePad}
        y={board.y - framePad}
        width={board.width + framePad * 2}
        height={board.height + framePad * 2}
        cornerRadius={square * 0.34}
        fill={PALETTE.frameOuter}
        shadowColor="rgba(40,30,60,0.3)"
        shadowBlur={square * 0.28}
        shadowOffsetY={square * 0.12}
      />
      {/* Inner highlight lip */}
      <Rect
        x={board.x - lip}
        y={board.y - lip}
        width={board.width + lip * 2}
        height={board.height + lip * 2}
        cornerRadius={square * 0.24}
        fill={PALETTE.frameInner}
      />
      {/* Playfield backing so square gaps read warm, not white */}
      <Rect
        x={board.x}
        y={board.y}
        width={board.width}
        height={board.height}
        cornerRadius={square * 0.12}
        fill={COLORS.darkSquare}
      />
      {squares}
    </Group>
  );
}
