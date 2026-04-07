import { Circle, Group, Text } from 'react-konva';
import { useEffect, useState } from 'react';

interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
}

interface CelebrationProps {
  stageWidth: number;
  stageHeight: number;
  onComplete: () => void;
}

const CONFETTI_COLORS = ['#FF6B6B', '#FFE66D', '#A8E6CF', '#7EC8E3', '#FF9AA2', '#DCD3FF'];

export function Celebration({ stageWidth, stageHeight, onComplete }: CelebrationProps) {
  const [particles, setParticles] = useState<Particle[]>([]);
  const [showText, setShowText] = useState(true);

  useEffect(() => {
    // Create initial particles
    const initial: Particle[] = Array.from({ length: 30 }, (_, i) => ({
      id: i,
      x: stageWidth / 2,
      y: stageHeight / 2,
      vx: (Math.random() - 0.5) * 12,
      vy: (Math.random() - 0.8) * 10,
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      size: 6 + Math.random() * 8,
    }));
    setParticles(initial);

    let frame: number;
    const start = performance.now();
    const animate = (now: number) => {
      const elapsed = now - start;
      if (elapsed > 2000) {
        setParticles([]);
        setShowText(false);
        onComplete();
        return;
      }
      setParticles(prev =>
        prev.map(p => ({
          ...p,
          x: p.x + p.vx,
          y: p.y + p.vy,
          vy: p.vy + 0.3, // gravity
          size: p.size * 0.98,
        }))
      );
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [stageWidth, stageHeight, onComplete]);

  return (
    <Group>
      {particles.map(p => (
        <Circle
          key={p.id}
          x={p.x}
          y={p.y}
          radius={p.size}
          fill={p.color}
          opacity={0.8}
        />
      ))}
      {showText && (
        <Text
          text="🎉"
          fontSize={80}
          x={stageWidth / 2 - 40}
          y={stageHeight / 2 - 60}
          listening={false}
        />
      )}
    </Group>
  );
}
