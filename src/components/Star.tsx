import { Text, Group, Circle } from 'react-konva';
import type { Position } from '../logic/pieces';
import type { Zone } from '../layout';
import { squareCenter } from '../layout';
import { PALETTE } from '../theme';
import { useEffect, useState } from 'react';

interface StarProps {
  pos: Position;
  board: Zone;
  square: number;
}

export function Star({ pos, board, square }: StarProps) {
  const [scale, setScale] = useState(1);

  useEffect(() => {
    let frame: number;
    const start = performance.now();
    const animate = (now: number) => {
      const t = (now - start) / 600;
      setScale(1 + Math.sin(t) * 0.15);
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, []);

  const c = squareCenter(board, square, pos.row, pos.col);

  return (
    <Group x={c.x} y={c.y} scaleX={scale} scaleY={scale} listening={false}>
      {/* Soft glow halo under the star */}
      <Circle radius={square * 0.34} fill={PALETTE.targetGlow} opacity={0.28} />
      <Text
        text="⭐"
        fontSize={square * 0.55}
        offsetX={square * 0.27}
        offsetY={square * 0.27}
        listening={false}
      />
    </Group>
  );
}
