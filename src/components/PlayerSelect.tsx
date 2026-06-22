import { Group, Text, Circle } from 'react-konva';
import { AVATARS } from '../constants';
import { PALETTE, FONT, TYPE } from '../theme';
import { PIECE_INFO, PIECE_ORDER } from '../logic/pieces';
import type { PieceType } from '../logic/pieces';
import { CharacterPiece } from './CharacterPiece';
import { Sky, BigButton, RoundButton } from './ui';
import { useState } from 'react';

interface PlayerSelectProps {
  stageWidth: number;
  stageHeight: number;
  unlockedPieces: PieceType[];
  onStart: (mode: 'solo' | 'duo', avatarIndices: number[], gameMode: 'puzzle' | 'sandbox', piece: PieceType) => void;
  onBack: () => void;
}

export function PlayerSelect({ stageWidth, stageHeight, unlockedPieces, onStart, onBack }: PlayerSelectProps) {
  const [step, setStep] = useState<'avatar' | 'piece'>('avatar');
  const [selected, setSelected] = useState<number[]>([]);
  const [selectedPiece, setSelectedPiece] = useState<PieceType>('knight');

  const cx = stageWidth / 2;
  const btnW = Math.min(stageWidth * 0.66, 460);
  const btnH = Math.min(stageHeight * 0.12, 132);

  // Step 1: pick a buddy
  if (step === 'avatar') {
    const avatarSpacing = Math.min(stageWidth / (AVATARS.length + 1), 130);
    const startX = cx - ((AVATARS.length - 1) * avatarSpacing) / 2;
    const canProceed = selected.length >= 1;

    return (
      <Group>
        <Sky w={stageWidth} h={stageHeight} />
        <RoundButton x={56} y={56} icon="←" onTap={onBack} />

        <Text
          text="Pick your buddy!"
          fontSize={Math.min(stageWidth * 0.06, TYPE.title)}
          fontFamily={FONT} fontStyle="600" fill={PALETTE.ink}
          width={stageWidth} align="center" y={stageHeight * 0.16} listening={false}
        />

        {AVATARS.map((avatar, i) => {
          const isSelected = selected.includes(i);
          const r = Math.min(avatarSpacing * 0.42, 58);
          return (
            <Group key={i} x={startX + i * avatarSpacing} y={stageHeight * 0.4}
              onTap={() => setSelected([i])} onClick={() => setSelected([i])}>
              <Circle radius={r + 10}
                fill={isSelected ? avatar.color : '#FFFFFF'}
                stroke={isSelected ? avatar.color : '#E7DEF0'} strokeWidth={4}
                shadowColor={isSelected ? avatar.color : PALETTE.cardShadow}
                shadowBlur={isSelected ? 20 : 8} shadowOffsetY={3} />
              <Text text={avatar.emoji} fontSize={r * 1.1} offsetX={r * 0.55} offsetY={r * 0.62} listening={false} />
            </Group>
          );
        })}

        {canProceed && (
          <BigButton
            x={cx - btnW * 0.4} y={stageHeight * 0.6} w={btnW * 0.8} h={btnH * 0.9}
            color={PALETTE.success} label="Next  →"
            onTap={() => setStep('piece')}
          />
        )}
      </Group>
    );
  }

  // Step 2: pick a piece + game mode
  const pieceSpacing = Math.min(stageWidth / 6, 110);
  const piecesStartX = cx - ((PIECE_ORDER.length - 1) * pieceSpacing) / 2;

  return (
    <Group>
      <Sky w={stageWidth} h={stageHeight} />
      <RoundButton x={56} y={56} icon="←" onTap={() => setStep('avatar')} />

      <Text
        text="Who plays today?"
        fontSize={Math.min(stageWidth * 0.06, TYPE.title)}
        fontFamily={FONT} fontStyle="600" fill={PALETTE.ink}
        width={stageWidth} align="center" y={stageHeight * 0.1} listening={false}
      />

      {/* Big preview of the selected character */}
      <Group x={cx} y={stageHeight * 0.32}>
        <CharacterPiece piece={selectedPiece} size={Math.min(stageWidth * 0.3, 200)} />
      </Group>
      <Text
        text={PIECE_INFO[selectedPiece].name}
        fontSize={Math.min(stageWidth * 0.05, TYPE.name)}
        fontFamily={FONT} fontStyle="600" fill={PALETTE.ink}
        width={stageWidth} align="center" y={stageHeight * 0.43} listening={false}
      />

      {/* Piece picker row */}
      {PIECE_ORDER.map((piece, i) => {
        const unlocked = unlockedPieces.includes(piece);
        const isSelected = selectedPiece === piece;
        const r = Math.min(pieceSpacing * 0.38, 42);
        return (
          <Group key={piece} x={piecesStartX + i * pieceSpacing} y={stageHeight * 0.55}
            onTap={() => unlocked && setSelectedPiece(piece)}
            onClick={() => unlocked && setSelectedPiece(piece)}>
            <Circle radius={r + 8}
              fill={isSelected ? '#FFFFFF' : 'rgba(255,255,255,0.5)'}
              stroke={isSelected ? PALETTE.accent : '#E7DEF0'} strokeWidth={4}
              shadowColor={isSelected ? PALETTE.accent : 'transparent'} shadowBlur={14} />
            {unlocked ? (
              <Text text={PIECE_INFO[piece].emoji} fontSize={r * 1.1} offsetX={r * 0.55} offsetY={r * 0.62} listening={false} />
            ) : (
              <Text text="🔒" fontSize={r * 0.9} offsetX={r * 0.45} offsetY={r * 0.5} opacity={0.6} listening={false} />
            )}
          </Group>
        );
      })}

      {/* Game mode buttons */}
      <BigButton
        x={cx - btnW * 0.5 - 12} y={stageHeight * 0.68} w={btnW * 0.5} h={btnH}
        color={PALETTE.accent} label="⭐" sub="Puzzles"
        onTap={() => onStart('solo', selected, 'puzzle', selectedPiece)}
      />
      <BigButton
        x={cx + 12} y={stageHeight * 0.68} w={btnW * 0.5} h={btnH}
        color={PALETTE.success} label="🍪" sub="Free Play"
        onTap={() => onStart('solo', selected, 'sandbox', selectedPiece)}
      />
    </Group>
  );
}
