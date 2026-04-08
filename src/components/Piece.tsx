import { Group, Rect, Text } from 'react-konva';
import { SQUARE_SIZE } from '../constants';
import { PIECE_INFO } from '../logic/pieces';
import type { Position, PieceType } from '../logic/pieces';
import { useRef, useEffect } from 'react';
import Konva from 'konva';

interface PieceProps {
  piece: PieceType;
  pos: Position;
  offsetX: number;
  offsetY: number;
  onDragStart: () => void;
  onDragEnd: (targetRow: number, targetCol: number) => void;
}

export function Piece({ piece, pos, offsetX, offsetY, onDragStart, onDragEnd }: PieceProps) {
  const groupRef = useRef<Konva.Group>(null);
  const targetX = offsetX + pos.col * SQUARE_SIZE;
  const targetY = offsetY + pos.row * SQUARE_SIZE;
  const { emoji } = PIECE_INFO[piece];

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
      onDragStart={() => onDragStart()}
      onDragEnd={(e) => {
        const dropX = e.target.x() - offsetX;
        const dropY = e.target.y() - offsetY;
        const col = Math.round((dropX + SQUARE_SIZE / 2) / SQUARE_SIZE - 0.5);
        const row = Math.round((dropY + SQUARE_SIZE / 2) / SQUARE_SIZE - 0.5);
        e.target.x(targetX);
        e.target.y(targetY);
        onDragEnd(row, col);
      }}
    >
      <Rect width={SQUARE_SIZE} height={SQUARE_SIZE} fill="transparent" />
      <Text
        text={emoji}
        fontSize={SQUARE_SIZE * 0.7}
        x={SQUARE_SIZE * 0.12}
        y={SQUARE_SIZE * 0.1}
        listening={false}
      />
    </Group>
  );
}
