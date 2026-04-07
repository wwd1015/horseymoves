import { Circle, Group } from 'react-konva';
import type { Position } from '../logic/knightMoves';
import { SQUARE_SIZE, COLORS } from '../constants';
import { useEffect, useState } from 'react';

interface HintPathProps {
  path: Position[];
  offsetX: number;
  offsetY: number;
}

export function HintPath({ path, offsetX, offsetY }: HintPathProps) {
  const [opacity, setOpacity] = useState(0);

  useEffect(() => {
    let frame: number;
    const start = performance.now();
    const animate = (now: number) => {
      const t = (now - start) / 400;
      setOpacity(Math.min(t, 0.6));
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, []);

  // Skip first position (knight is there) and last (star is there)
  const dots = path.slice(1, -1);

  return (
    <Group opacity={opacity}>
      {dots.map((pos, i) => (
        <Circle
          key={i}
          x={offsetX + pos.col * SQUARE_SIZE + SQUARE_SIZE / 2}
          y={offsetY + pos.row * SQUARE_SIZE + SQUARE_SIZE / 2}
          radius={8}
          fill={COLORS.sparkle}
          shadowColor={COLORS.sparkle}
          shadowBlur={6}
        />
      ))}
    </Group>
  );
}
