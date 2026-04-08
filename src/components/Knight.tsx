import { Group, Rect, Text } from 'react-konva';
import { SQUARE_SIZE } from '../constants';
import type { Position } from '../logic/knightMoves';
import { useRef, useEffect } from 'react';
import Konva from 'konva';

interface KnightProps {
  pos: Position;
  offsetX: number;
  offsetY: number;
  onDragStart: () => void;
  onDragEnd: (targetRow: number, targetCol: number) => void;
}

export function Knight({ pos, offsetX, offsetY, onDragStart, onDragEnd }: KnightProps) {
  const groupRef = useRef<Konva.Group>(null);
  const targetX = offsetX + pos.col * SQUARE_SIZE;
  const targetY = offsetY + pos.row * SQUARE_SIZE;

  // Sync position whenever pos changes (e.g. after valid move or new puzzle)
  useEffect(() => {
    if (groupRef.current) {
      groupRef.current.to({
        x: targetX,
        y: targetY,
        duration: 0.2,
        easing: Konva.Easings.EaseOut,
      });
    }
  }, [targetX, targetY]);

  // Set initial position immediately
  useEffect(() => {
    if (groupRef.current) {
      groupRef.current.x(targetX);
      groupRef.current.y(targetY);
    }
  }, []);

  return (
    <Group
      ref={groupRef}
      x={targetX}
      y={targetY}
      draggable
      onDragStart={() => {
        onDragStart();
      }}
      onDragEnd={(e) => {
        const dropX = e.target.x() - offsetX;
        const dropY = e.target.y() - offsetY;

        // Snap: find nearest square from the center of where the piece was dropped
        const col = Math.round((dropX + SQUARE_SIZE / 2) / SQUARE_SIZE - 0.5);
        const row = Math.round((dropY + SQUARE_SIZE / 2) / SQUARE_SIZE - 0.5);

        // Always reset Konva node position back to current logical position first
        // This prevents Konva's internal state from getting out of sync
        e.target.x(targetX);
        e.target.y(targetY);

        onDragEnd(row, col);
      }}
    >
      {/* Invisible hit area for reliable drag detection */}
      <Rect
        width={SQUARE_SIZE}
        height={SQUARE_SIZE}
        fill="transparent"
      />
      <Text
        text="🐴"
        fontSize={SQUARE_SIZE * 0.7}
        x={SQUARE_SIZE * 0.12}
        y={SQUARE_SIZE * 0.1}
        listening={false}
      />
    </Group>
  );
}
