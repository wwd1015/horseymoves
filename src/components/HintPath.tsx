import { Circle, Group } from 'react-konva';
import type { Position } from '../logic/pieces';
import type { Zone } from '../layout';
import { squareCenter } from '../layout';
import { PALETTE } from '../theme';
import { useEffect, useState } from 'react';

interface HintPathProps {
  path: Position[];
  board: Zone;
  square: number;
}

export function HintPath({ path, board, square }: HintPathProps) {
  const [opacity, setOpacity] = useState(0);

  useEffect(() => {
    let frame: number;
    const start = performance.now();
    const animate = (now: number) => {
      const t = (now - start) / 400;
      setOpacity(Math.min(t, 0.7));
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, []);

  // Skip first (piece is there) and last (star is there)
  const dots = path.slice(1, -1);

  return (
    <Group opacity={opacity} listening={false}>
      {dots.map((pos, i) => {
        const c = squareCenter(board, square, pos.row, pos.col);
        return (
          <Circle
            key={i}
            x={c.x}
            y={c.y}
            radius={square * 0.12}
            fill={PALETTE.sparkle}
            shadowColor={PALETTE.sparkle}
            shadowBlur={8}
          />
        );
      })}
    </Group>
  );
}
