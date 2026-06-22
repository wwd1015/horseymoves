// BattleSetup — pick the two characters for a Treat Race (DESIGN.md §9).
// Player 1 (pink, bottom) and Player 2 (blue, top) each tap their character to
// cycle through the unlocked pieces. One big "Start" button begins the race.

import { Group, Text, Circle } from 'react-konva';
import { Sky, BigButton, RoundButton } from '../components/ui';
import { CharacterPiece } from '../components/CharacterPiece';
import { PALETTE, FONT, TYPE } from '../theme';
import { PIECE_INFO } from '../logic/pieces';
import type { PieceType } from '../logic/pieces';
import { useState } from 'react';

interface BattleSetupProps {
  stageWidth: number;
  stageHeight: number;
  unlockedPieces: PieceType[];
  onStart: (p1: PieceType, p2: PieceType) => void;
  onBack: () => void;
}

function PlayerSlot({
  x, y, size, color, label, piece, onCycle,
}: {
  x: number; y: number; size: number; color: string; label: string;
  piece: PieceType; onCycle: () => void;
}) {
  return (
    <Group x={x} y={y} onTap={onCycle} onClick={onCycle}>
      {/* Colored platform ring */}
      <Circle radius={size * 0.62} fill={color} opacity={0.18} />
      <Circle radius={size * 0.62} stroke={color} strokeWidth={5} />
      <CharacterPiece piece={piece} size={size} />
      <Text
        text={label}
        fontSize={size * 0.2}
        fontFamily={FONT}
        fontStyle="700"
        fill={color}
        width={size * 2}
        align="center"
        offsetX={size}
        y={size * 0.66}
        listening={false}
      />
      <Text
        text={`${PIECE_INFO[piece].name}  ↻`}
        fontSize={size * 0.15}
        fontFamily={FONT}
        fill={PALETTE.inkSoft}
        width={size * 2}
        align="center"
        offsetX={size}
        y={size * 0.92}
        listening={false}
      />
    </Group>
  );
}

export function BattleSetup({ stageWidth, stageHeight, unlockedPieces, onStart, onBack }: BattleSetupProps) {
  const [p1, setP1] = useState<PieceType>('knight');
  const [p2, setP2] = useState<PieceType>('knight');

  const cycle = (cur: PieceType): PieceType => {
    const i = unlockedPieces.indexOf(cur);
    return unlockedPieces[(i + 1) % unlockedPieces.length];
  };

  const cx = stageWidth / 2;
  const landscape = stageWidth > stageHeight;
  const slotSize = Math.min(stageWidth * (landscape ? 0.16 : 0.26), 170);
  const btnW = Math.min(stageWidth * 0.6, 420);
  const btnH = Math.min(stageHeight * 0.12, 128);

  return (
    <Group>
      <Sky w={stageWidth} h={stageHeight} />
      <RoundButton x={56} y={56} icon="←" onTap={onBack} />

      <Text
        text="Two Players!"
        fontSize={Math.min(stageWidth * 0.08, TYPE.title)}
        fontFamily={FONT} fontStyle="700" fill={PALETTE.ink}
        width={stageWidth} align="center" y={stageHeight * 0.1} listening={false}
      />
      <Text
        text="🍪 First to grab 5 treats wins!"
        fontSize={Math.min(stageWidth * 0.04, TYPE.body)}
        fontFamily={FONT} fill={PALETTE.inkSoft}
        width={stageWidth} align="center" y={stageHeight * 0.1 + Math.min(stageWidth * 0.08, TYPE.title) + 8} listening={false}
      />

      <PlayerSlot
        x={cx - stageWidth * 0.2} y={stageHeight * 0.42} size={slotSize}
        color={PALETTE.player1} label="Player 1" piece={p1}
        onCycle={() => setP1(cycle(p1))}
      />
      <PlayerSlot
        x={cx + stageWidth * 0.2} y={stageHeight * 0.42} size={slotSize}
        color={PALETTE.player2} label="Player 2" piece={p2}
        onCycle={() => setP2(cycle(p2))}
      />

      <BigButton
        x={cx - btnW / 2} y={stageHeight * 0.72} w={btnW} h={btnH}
        color={PALETTE.success} label="Start Race!  🏁"
        onTap={() => onStart(p1, p2)}
      />
    </Group>
  );
}
