import { Group, Text } from 'react-konva';
import type { Position } from '../logic/pieces';
import type { Zone } from '../layout';
import { squareCenter } from '../layout';
import { useEffect, useState } from 'react';

const TREATS = ['🍎', '🍪', '🍬', '🧁', '🍓', '🌈', '🍕', '🍩'];

interface CollectibleProps {
  pos: Position;
  treatIndex: number;
  board: Zone;
  square: number;
}

export function Collectible({ pos, treatIndex, board, square }: CollectibleProps) {
  const [scale, setScale] = useState(0);
  const emoji = TREATS[treatIndex % TREATS.length];

  // Pop-in spring
  useEffect(() => {
    let frame: number;
    const start = performance.now();
    const animate = (now: number) => {
      const t = Math.min((now - start) / 300, 1);
      const s = t < 1 ? 1.2 * t * t * (3 - 2 * t) : 1 + 0.2 * Math.sin((t - 1) * Math.PI);
      setScale(Math.min(s, 1.15));
      if (t < 1.2) frame = requestAnimationFrame(animate);
      else setScale(1);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, []);

  // Gentle float
  const [floatY, setFloatY] = useState(0);
  useEffect(() => {
    let frame: number;
    const start = performance.now();
    const offset = Math.random() * Math.PI * 2;
    const animate = (now: number) => {
      setFloatY(Math.sin((now - start) / 500 + offset) * 3);
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, []);

  const c = squareCenter(board, square, pos.row, pos.col);

  return (
    <Group x={c.x} y={c.y + floatY} scaleX={scale} scaleY={scale} listening={false}>
      <Text
        text={emoji}
        fontSize={square * 0.5}
        offsetX={square * 0.25}
        offsetY={square * 0.25}
        listening={false}
      />
    </Group>
  );
}
