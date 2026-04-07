import { Text, Group } from 'react-konva';
import { SQUARE_SIZE } from '../constants';
import type { Position } from '../logic/knightMoves';
import { useEffect, useState } from 'react';

interface StarProps {
  pos: Position;
  offsetX: number;
  offsetY: number;
}

export function Star({ pos, offsetX, offsetY }: StarProps) {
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

  const cx = offsetX + pos.col * SQUARE_SIZE + SQUARE_SIZE / 2;
  const cy = offsetY + pos.row * SQUARE_SIZE + SQUARE_SIZE / 2;

  return (
    <Group x={cx} y={cy} scaleX={scale} scaleY={scale}>
      <Text
        text="⭐"
        fontSize={SQUARE_SIZE * 0.55}
        offsetX={SQUARE_SIZE * 0.27}
        offsetY={SQUARE_SIZE * 0.27}
        listening={false}
      />
    </Group>
  );
}
