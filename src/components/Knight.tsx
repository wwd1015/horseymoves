import { Group, Text } from 'react-konva';
import { SQUARE_SIZE } from '../constants';
import type { Position } from '../logic/knightMoves';
import { useRef, useEffect, useState } from 'react';
import Konva from 'konva';

interface KnightProps {
  pos: Position;
  offsetX: number;
  offsetY: number;
  isDragging: boolean;
  onDragStart: () => void;
  onDragEnd: (targetRow: number, targetCol: number) => void;
}

export function Knight({ pos, offsetX, offsetY, isDragging, onDragStart, onDragEnd }: KnightProps) {
  const groupRef = useRef<Konva.Group>(null);
  const [animPos, setAnimPos] = useState({ x: 0, y: 0 });
  const targetX = offsetX + pos.col * SQUARE_SIZE;
  const targetY = offsetY + pos.row * SQUARE_SIZE;

  // Animate to new position when pos changes (not during drag)
  useEffect(() => {
    if (!isDragging && groupRef.current) {
      const node = groupRef.current;
      node.to({
        x: targetX,
        y: targetY,
        duration: 0.2,
        easing: Konva.Easings.EaseOut,
      });
    }
  }, [pos.row, pos.col, targetX, targetY, isDragging]);

  // Bounce animation for invalid moves
  const bounce = () => {
    if (groupRef.current) {
      const node = groupRef.current;
      node.to({
        x: targetX,
        y: targetY,
        duration: 0.4,
        easing: Konva.Easings.BounceEaseOut,
      });
    }
  };

  return (
    <Group
      ref={groupRef}
      x={isDragging ? animPos.x : targetX}
      y={isDragging ? animPos.y : targetY}
      draggable
      onDragStart={() => {
        onDragStart();
      }}
      onDragMove={(e) => {
        setAnimPos({ x: e.target.x(), y: e.target.y() });
      }}
      onDragEnd={(e) => {
        const x = e.target.x() - offsetX;
        const y = e.target.y() - offsetY;
        // Snap to nearest square center
        const col = Math.round((x + SQUARE_SIZE * 0.1) / SQUARE_SIZE);
        const row = Math.round((y + SQUARE_SIZE * 0.1) / SQUARE_SIZE);
        onDragEnd(row, col);
        // If move is invalid, the parent will keep same pos and we bounce back
        setTimeout(bounce, 10);
      }}
    >
      <Text
        text="🐴"
        fontSize={SQUARE_SIZE * 0.7}
        offsetX={-SQUARE_SIZE * 0.12}
        offsetY={-SQUARE_SIZE * 0.1}
        listening={false}
      />
    </Group>
  );
}
