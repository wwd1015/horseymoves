import { Group, Rect, Text, Circle } from 'react-konva';
import { AVATARS, COLORS } from '../constants';
import { PIECE_INFO, PIECE_ORDER } from '../logic/pieces';
import type { PieceType } from '../logic/pieces';
import { useState } from 'react';

interface PlayerSelectProps {
  stageWidth: number;
  stageHeight: number;
  unlockedPieces: PieceType[];
  onStart: (mode: 'solo' | 'duo', avatarIndices: number[], gameMode: 'puzzle' | 'sandbox', piece: PieceType) => void;
}

export function PlayerSelect({ stageWidth, stageHeight, unlockedPieces, onStart }: PlayerSelectProps) {
  const [step, setStep] = useState<'mode' | 'avatar' | 'piece'>('mode');
  const [playerMode, setPlayerMode] = useState<'solo' | 'duo'>('solo');
  const [selected, setSelected] = useState<number[]>([]);
  const [selectedPiece, setSelectedPiece] = useState<PieceType>('knight');

  const centerX = stageWidth / 2;
  const btnW = 160;
  const btnH = 100;

  // Step 1: Choose player count
  if (step === 'mode') {
    return (
      <Group>
        <Rect x={0} y={0} width={stageWidth} height={stageHeight} fill={COLORS.background} />
        <Text text="🐴" fontSize={80} x={centerX - 40} y={stageHeight * 0.06} listening={false} />

        <Group x={centerX - btnW / 2} y={stageHeight * 0.28}
          onTap={() => { setPlayerMode('solo'); setStep('avatar'); }}
          onClick={() => { setPlayerMode('solo'); setStep('avatar'); }}>
          <Rect width={btnW} height={btnH} fill={COLORS.player1} cornerRadius={24}
            shadowColor="rgba(0,0,0,0.12)" shadowBlur={10} shadowOffsetY={3} />
          <Text text="🧒" fontSize={50} x={btnW / 2 - 25} y={22} listening={false} />
        </Group>

        <Group x={centerX - btnW / 2} y={stageHeight * 0.50}
          onTap={() => { setPlayerMode('duo'); setStep('avatar'); }}
          onClick={() => { setPlayerMode('duo'); setStep('avatar'); }}>
          <Rect width={btnW} height={btnH} fill={COLORS.player2} cornerRadius={24}
            shadowColor="rgba(0,0,0,0.12)" shadowBlur={10} shadowOffsetY={3} />
          <Text text="🧒🧒" fontSize={50} x={btnW / 2 - 50} y={22} listening={false} />
        </Group>
      </Group>
    );
  }

  // Step 2: Pick avatar(s)
  if (step === 'avatar') {
    const needCount = playerMode === 'solo' ? 1 : 2;
    const avatarSize = 70;
    const avatarSpacing = 90;
    const startX = centerX - ((AVATARS.length - 1) * avatarSpacing) / 2;

    const handleAvatarTap = (index: number) => {
      setSelected(prev => {
        if (prev.includes(index)) return prev.filter(i => i !== index);
        if (prev.length >= needCount) return [...prev.slice(1), index];
        return [...prev, index];
      });
    };

    const canProceed = selected.length >= needCount;

    return (
      <Group>
        <Rect x={0} y={0} width={stageWidth} height={stageHeight} fill={COLORS.background} />

        {/* Back */}
        <Group x={20} y={20} onTap={() => { setStep('mode'); setSelected([]); }}
          onClick={() => { setStep('mode'); setSelected([]); }}>
          <Rect width={50} height={50} fill="rgba(0,0,0,0.08)" cornerRadius={25} />
          <Text text="◀" fontSize={24} x={15} y={12} listening={false} />
        </Group>

        <Text
          text={playerMode === 'solo' ? '🧒 👇' : '🧒🧒 👇👇'}
          fontSize={36}
          x={centerX - (playerMode === 'solo' ? 40 : 70)}
          y={stageHeight * 0.06}
          listening={false}
        />

        {AVATARS.map((avatar, i) => {
          const isSelected = selected.includes(i);
          const selIndex = selected.indexOf(i);
          return (
            <Group key={i} x={startX + i * avatarSpacing} y={stageHeight * 0.2}
              onTap={() => handleAvatarTap(i)} onClick={() => handleAvatarTap(i)}>
              <Circle radius={avatarSize / 2 + 8}
                fill={isSelected ? avatar.color : 'transparent'}
                stroke={isSelected ? avatar.color : '#ddd'} strokeWidth={3}
                shadowColor={isSelected ? avatar.color : 'transparent'}
                shadowBlur={isSelected ? 12 : 0} />
              <Text text={avatar.emoji} fontSize={40} offsetX={20} offsetY={20} listening={false} />
              {isSelected && needCount === 2 && (
                <Text text={`${selIndex + 1}`} fontSize={20} fontStyle="bold"
                  fill={COLORS.textDark} x={-7} y={avatarSize / 2} listening={false} />
              )}
            </Group>
          );
        })}

        {/* Next button */}
        {canProceed && (
          <Group x={centerX - 60} y={stageHeight * 0.48}
            onTap={() => setStep('piece')} onClick={() => setStep('piece')}>
            <Rect width={120} height={70} fill="#A8E6CF" cornerRadius={24}
              shadowColor="rgba(0,0,0,0.12)" shadowBlur={10} shadowOffsetY={3} />
            <Text text="▶️" fontSize={36} x={40} y={16} listening={false} />
          </Group>
        )}
      </Group>
    );
  }

  // Step 3: Pick piece + game mode
  const pieceSpacing = 80;
  const piecesStartX = centerX - ((unlockedPieces.length - 1) * pieceSpacing) / 2;

  return (
    <Group>
      <Rect x={0} y={0} width={stageWidth} height={stageHeight} fill={COLORS.background} />

      {/* Back */}
      <Group x={20} y={20} onTap={() => setStep('avatar')}
        onClick={() => setStep('avatar')}>
        <Rect width={50} height={50} fill="rgba(0,0,0,0.08)" cornerRadius={25} />
        <Text text="◀" fontSize={24} x={15} y={12} listening={false} />
      </Group>

      {/* Piece selection */}
      <Text text="👇" fontSize={30} x={centerX - 15} y={stageHeight * 0.05} listening={false} />

      {unlockedPieces.map((piece, i) => {
        const info = PIECE_INFO[piece];
        const isSelected = selectedPiece === piece;
        return (
          <Group key={piece} x={piecesStartX + i * pieceSpacing} y={stageHeight * 0.14}
            onTap={() => setSelectedPiece(piece)} onClick={() => setSelectedPiece(piece)}>
            <Circle
              radius={32}
              fill={isSelected ? '#FFE66D' : 'transparent'}
              stroke={isSelected ? '#FFD700' : '#ddd'}
              strokeWidth={3}
              shadowColor={isSelected ? '#FFD700' : 'transparent'}
              shadowBlur={isSelected ? 10 : 0}
            />
            <Text text={info.emoji} fontSize={36} offsetX={18} offsetY={18} listening={false} />
          </Group>
        );
      })}

      {/* Locked pieces (shown as grey locks) */}
      {PIECE_ORDER.filter(p => !unlockedPieces.includes(p)).map((piece, i) => {
        const idx = unlockedPieces.length + i;
        return (
          <Group key={piece} x={piecesStartX + idx * pieceSpacing} y={stageHeight * 0.14}>
            <Circle radius={32} fill="transparent" stroke="#ccc" strokeWidth={2} />
            <Text text="🔒" fontSize={24} offsetX={12} offsetY={12} listening={false} opacity={0.5} />
          </Group>
        );
      })}

      {/* Game mode buttons */}
      <Group
        x={centerX - btnW - 10}
        y={stageHeight * 0.38}
        onTap={() => onStart(playerMode, selected, 'puzzle', selectedPiece)}
        onClick={() => onStart(playerMode, selected, 'puzzle', selectedPiece)}
      >
        <Rect width={btnW} height={btnH} fill="#FFE66D" cornerRadius={24}
          shadowColor="rgba(0,0,0,0.12)" shadowBlur={10} shadowOffsetY={3} />
        <Text text="⭐" fontSize={44} x={btnW / 2 - 22} y={26} listening={false} />
      </Group>

      <Group
        x={centerX + 10}
        y={stageHeight * 0.38}
        onTap={() => onStart(playerMode, selected, 'sandbox', selectedPiece)}
        onClick={() => onStart(playerMode, selected, 'sandbox', selectedPiece)}
      >
        <Rect width={btnW} height={btnH} fill="#A8E6CF" cornerRadius={24}
          shadowColor="rgba(0,0,0,0.12)" shadowBlur={10} shadowOffsetY={3} />
        <Text text="🍪" fontSize={44} x={btnW / 2 - 22} y={26} listening={false} />
      </Group>
    </Group>
  );
}
