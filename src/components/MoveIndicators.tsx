import { Circle, Group } from 'react-konva';
import type { Position } from '../logic/knightMoves';
import { SQUARE_SIZE, COLORS } from '../constants';
import { useEffect, useState } from 'react';

interface MoveIndicatorsProps {
  validMoves: Position[];
  offsetX: number;
  offsetY: number;
}

export function MoveIndicators({ validMoves, offsetX, offsetY }: MoveIndicatorsProps) {
  const [pulse, setPulse] = useState(0);

  useEffect(() => {
    let frame: number;
    let start = performance.now();
    const animate = (now: number) => {
      setPulse(Math.sin((now - start) / 300) * 0.3 + 0.7);
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <Group>
      {validMoves.map((pos) => (
        <Circle
          key={`${pos.row}-${pos.col}`}
          x={offsetX + pos.col * SQUARE_SIZE + SQUARE_SIZE / 2}
          y={offsetY + pos.row * SQUARE_SIZE + SQUARE_SIZE / 2}
          radius={SQUARE_SIZE * 0.3 * pulse}
          fill={COLORS.validMove}
          opacity={0.7}
          shadowColor={COLORS.sparkle}
          shadowBlur={10}
          shadowOpacity={0.5}
        />
      ))}
    </Group>
  );
}
