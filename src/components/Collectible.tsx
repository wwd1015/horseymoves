import { Group, Text } from 'react-konva';
import { SQUARE_SIZE } from '../constants';
import type { Position } from '../logic/knightMoves';
import { useEffect, useState } from 'react';

const TREATS = ['🍎', '🍪', '🍬', '🧁', '🍓', '🌈', '🍕', '🍩'];

interface CollectibleProps {
  pos: Position;
  treatIndex: number;
  offsetX: number;
  offsetY: number;
}

export function Collectible({ pos, treatIndex, offsetX, offsetY }: CollectibleProps) {
  const [scale, setScale] = useState(0);
  const emoji = TREATS[treatIndex % TREATS.length];

  // Pop-in animation
  useEffect(() => {
    let frame: number;
    const start = performance.now();
    const animate = (now: number) => {
      const t = Math.min((now - start) / 300, 1);
      // Overshoot spring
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
    const offset = Math.random() * Math.PI * 2; // random phase so they don't all sync
    const animate = (now: number) => {
      setFloatY(Math.sin((now - start) / 500 + offset) * 3);
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, []);

  const cx = offsetX + pos.col * SQUARE_SIZE + SQUARE_SIZE / 2;
  const cy = offsetY + pos.row * SQUARE_SIZE + SQUARE_SIZE / 2 + floatY;

  return (
    <Group x={cx} y={cy} scaleX={scale} scaleY={scale}>
      <Text
        text={emoji}
        fontSize={SQUARE_SIZE * 0.5}
        offsetX={SQUARE_SIZE * 0.25}
        offsetY={SQUARE_SIZE * 0.25}
        listening={false}
      />
    </Group>
  );
}
