import { Group, Rect, Text, Circle } from 'react-konva';
import { PIECE_INFO } from '../logic/pieces';
import type { PieceType } from '../logic/pieces';
import { useEffect, useState } from 'react';

interface UnlockCelebrationProps {
  piece: PieceType;
  stageWidth: number;
  stageHeight: number;
  onComplete: () => void;
}

const SPARKLE_COLORS = ['#FFD700', '#FF6B6B', '#A8E6CF', '#7EC8E3', '#DCD3FF', '#FFE66D'];

export function UnlockCelebration({ piece, stageWidth, stageHeight, onComplete }: UnlockCelebrationProps) {
  const [scale, setScale] = useState(0);
  const [sparkles, setSparkles] = useState<{ x: number; y: number; r: number; color: string; angle: number }[]>([]);
  const { emoji, name } = PIECE_INFO[piece];

  useEffect(() => {
    // Generate sparkles in a ring
    const items = Array.from({ length: 16 }, (_, i) => {
      const angle = (i / 16) * Math.PI * 2;
      return {
        x: stageWidth / 2 + Math.cos(angle) * 100,
        y: stageHeight / 2 + Math.sin(angle) * 100,
        r: 6 + Math.random() * 6,
        color: SPARKLE_COLORS[Math.floor(Math.random() * SPARKLE_COLORS.length)],
        angle,
      };
    });
    setSparkles(items);

    // Animate scale in
    let frame: number;
    const start = performance.now();
    const animate = (now: number) => {
      const t = Math.min((now - start) / 600, 1);
      // Overshoot bounce
      const s = t < 0.6
        ? (t / 0.6) * 1.3
        : 1.3 - 0.3 * ((t - 0.6) / 0.4);
      setScale(Math.min(s, 1.3));

      // Expand sparkles
      setSparkles(prev => prev.map(sp => ({
        ...sp,
        x: stageWidth / 2 + Math.cos(sp.angle) * (100 + t * 60),
        y: stageHeight / 2 + Math.sin(sp.angle) * (100 + t * 60),
      })));

      if (t < 1) frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);

    // Auto-dismiss after 3 seconds
    const timer = setTimeout(onComplete, 3000);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [stageWidth, stageHeight, onComplete]);

  return (
    <Group>
      {/* Dark overlay */}
      <Rect x={0} y={0} width={stageWidth} height={stageHeight} fill="rgba(0,0,0,0.4)" />

      {/* Sparkle ring */}
      {sparkles.map((sp, i) => (
        <Circle key={i} x={sp.x} y={sp.y} radius={sp.r} fill={sp.color} opacity={0.8} />
      ))}

      {/* New piece — big centered emoji */}
      <Group x={stageWidth / 2} y={stageHeight / 2 - 30} scaleX={scale} scaleY={scale}>
        <Text
          text={emoji}
          fontSize={90}
          offsetX={45}
          offsetY={45}
          listening={false}
        />
      </Group>

      {/* "NEW!" indicator */}
      <Text
        text="🎉 ✨ 🎉"
        fontSize={36}
        x={stageWidth / 2 - 60}
        y={stageHeight / 2 + 60}
        listening={false}
      />

      {/* Tap to continue (subtle) */}
      <Rect
        x={0} y={0} width={stageWidth} height={stageHeight}
        fill="transparent"
        onTap={onComplete}
        onClick={onComplete}
      />
    </Group>
  );
}
