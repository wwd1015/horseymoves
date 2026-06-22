import { Circle, Group } from 'react-konva';
import type { Position } from '../logic/pieces';
import type { Zone } from '../layout';
import { squareCenter } from '../layout';
import { PALETTE } from '../theme';
import { useEffect, useState } from 'react';

interface MoveIndicatorsProps {
  validMoves: Position[];
  board: Zone;
  square: number;
}

export function MoveIndicators({ validMoves, board, square }: MoveIndicatorsProps) {
  const [pulse, setPulse] = useState(0.7);

  useEffect(() => {
    let frame: number;
    const start = performance.now();
    const animate = (now: number) => {
      setPulse(Math.sin((now - start) / 300) * 0.3 + 0.7);
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <Group listening={false}>
      {validMoves.map((pos, i) => {
        const c = squareCenter(board, square, pos.row, pos.col);
        // Stagger the shimmer so legal squares ripple outward (DESIGN.md §4).
        const stagger = Math.sin((i * 0.6) + pulse * 3) * 0.12 + 1;
        return (
          <Circle
            key={`${pos.row}-${pos.col}`}
            x={c.x}
            y={c.y}
            radius={square * 0.26 * pulse * stagger}
            fill={PALETTE.legalMove}
            opacity={0.62}
            shadowColor={PALETTE.legalMove}
            shadowBlur={12}
            shadowOpacity={0.5}
          />
        );
      })}
    </Group>
  );
}
