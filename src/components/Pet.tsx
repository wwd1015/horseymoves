import { Group, Text, Circle } from 'react-konva';
import { PET_STAGES } from '../constants';
import { PALETTE } from '../theme';
import { useEffect, useState, useRef } from 'react';
import Konva from 'konva';

interface PetProps {
  stage: number; // 0=egg, 1=baby, 2=grown
  x: number;
  y: number;
  wiggle?: boolean;
}

export function Pet({ stage, x, y, wiggle = false }: PetProps) {
  const groupRef = useRef<Konva.Group>(null);
  const [scale, setScale] = useState(1);
  const clampedStage = Math.min(stage, PET_STAGES.length - 1);
  const { emoji } = PET_STAGES[clampedStage];

  // Wiggle animation when a puzzle is solved
  useEffect(() => {
    if (!wiggle || !groupRef.current) return;
    const node = groupRef.current;
    // Quick wiggle sequence
    node.to({
      rotation: -10,
      duration: 0.1,
      onFinish: () => {
        node.to({
          rotation: 10,
          duration: 0.1,
          onFinish: () => {
            node.to({
              rotation: -5,
              duration: 0.1,
              onFinish: () => {
                node.to({ rotation: 0, duration: 0.1 });
              },
            });
          },
        });
      },
    });
  }, [wiggle]);

  // Gentle idle breathing
  useEffect(() => {
    let frame: number;
    const start = performance.now();
    const animate = (now: number) => {
      setScale(1 + Math.sin((now - start) / 800) * 0.05);
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <Group ref={groupRef} x={x} y={y} scaleX={scale} scaleY={scale} offsetX={25} offsetY={25}>
      {/* Soft cushion so the pet reads as a companion, not a stray dot */}
      <Circle x={25} y={30} radius={34} fill="#FFFFFF" opacity={0.75}
        shadowColor={PALETTE.cardShadow} shadowBlur={12} shadowOffsetY={3} listening={false} />
      <Text
        text={emoji}
        fontSize={50}
        listening={false}
      />
    </Group>
  );
}
