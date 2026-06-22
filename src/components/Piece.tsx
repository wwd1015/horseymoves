import { Group, Rect } from 'react-konva';
import type { Position, PieceType } from '../logic/pieces';
import type { Zone } from '../layout';
import { squareOrigin } from '../layout';
import { CharacterPiece } from './CharacterPiece';
import { useRef, useEffect } from 'react';
import Konva from 'konva';

interface PieceProps {
  piece: PieceType;
  pos: Position;
  board: Zone;
  square: number;
  onDragStart: () => void;
  /** Reports the pixel-center where the piece was dropped. */
  onDragEnd: (dropX: number, dropY: number) => void;
}

export function Piece({ piece, pos, board, square, onDragStart, onDragEnd }: PieceProps) {
  const groupRef = useRef<Konva.Group>(null);
  const charRef = useRef<Konva.Group>(null);
  const { x: targetX, y: targetY } = squareOrigin(board, square, pos.row, pos.col);

  // Glide to a new square.
  useEffect(() => {
    if (groupRef.current) {
      groupRef.current.to({
        x: targetX,
        y: targetY,
        duration: 0.32,
        easing: Konva.Easings.EaseInOut,
      });
    }
  }, [targetX, targetY]);

  useEffect(() => {
    if (groupRef.current) {
      groupRef.current.x(targetX);
      groupRef.current.y(targetY);
    }
  }, []);

  const pickUp = () => {
    charRef.current?.to({ scaleX: 1.12, scaleY: 1.12, duration: 0.14, easing: Konva.Easings.BackEaseOut });
    onDragStart();
  };

  const drop = (e: Konva.KonvaEventObject<DragEvent>) => {
    charRef.current?.to({ scaleX: 1, scaleY: 1, duration: 0.12 });
    // Pixel center of where the character landed.
    const dropX = e.target.x() + square / 2;
    const dropY = e.target.y() + square / 2;
    e.target.x(targetX);
    e.target.y(targetY);
    onDragEnd(dropX, dropY);
  };

  return (
    <Group
      ref={groupRef}
      x={targetX}
      y={targetY}
      draggable
      onDragStart={pickUp}
      onDragEnd={drop}
    >
      <Rect width={square} height={square} fill="transparent" />
      <Group ref={charRef} x={square / 2} y={square / 2}>
        <CharacterPiece piece={piece} size={square} />
      </Group>
    </Group>
  );
}
