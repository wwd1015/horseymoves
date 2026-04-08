import { Group, Rect, Text, Circle } from 'react-konva';
import { AVATARS, COLORS } from '../constants';
import { useState } from 'react';

interface PlayerSelectProps {
  stageWidth: number;
  stageHeight: number;
  onStart: (mode: 'solo' | 'duo', avatarIndices: number[], gameMode: 'puzzle' | 'sandbox') => void;
}

export function PlayerSelect({ stageWidth, stageHeight, onStart }: PlayerSelectProps) {
  const [step, setStep] = useState<'mode' | 'avatar-solo' | 'avatar-duo'>('mode');
  const [selected, setSelected] = useState<number[]>([]);

  const centerX = stageWidth / 2;
  const btnW = 160;
  const btnH = 100;

  // Step 1: Choose player count
  if (step === 'mode') {
    return (
      <Group>
        <Rect x={0} y={0} width={stageWidth} height={stageHeight} fill={COLORS.background} />
        <Text text="🐴" fontSize={80} x={centerX - 40} y={stageHeight * 0.06} listening={false} />

        {/* Solo */}
        <Group x={centerX - btnW / 2} y={stageHeight * 0.28}
          onTap={() => setStep('avatar-solo')} onClick={() => setStep('avatar-solo')}>
          <Rect width={btnW} height={btnH} fill={COLORS.player1} cornerRadius={24}
            shadowColor="rgba(0,0,0,0.12)" shadowBlur={10} shadowOffsetY={3} />
          <Text text="🧒" fontSize={50} x={btnW / 2 - 25} y={22} listening={false} />
        </Group>

        {/* Duo */}
        <Group x={centerX - btnW / 2} y={stageHeight * 0.50}
          onTap={() => setStep('avatar-duo')} onClick={() => setStep('avatar-duo')}>
          <Rect width={btnW} height={btnH} fill={COLORS.player2} cornerRadius={24}
            shadowColor="rgba(0,0,0,0.12)" shadowBlur={10} shadowOffsetY={3} />
          <Text text="🧒🧒" fontSize={50} x={btnW / 2 - 50} y={22} listening={false} />
        </Group>
      </Group>
    );
  }

  // Step 2: Pick avatar(s)
  const needCount = step === 'avatar-solo' ? 1 : 2;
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

  const canStart = selected.length >= needCount;
  const playerMode = step === 'avatar-solo' ? 'solo' : 'duo' as const;

  return (
    <Group>
      <Rect x={0} y={0} width={stageWidth} height={stageHeight} fill={COLORS.background} />

      {/* Back button */}
      <Group x={20} y={20} onTap={() => { setStep('mode'); setSelected([]); }}
        onClick={() => { setStep('mode'); setSelected([]); }}>
        <Rect width={50} height={50} fill="rgba(0,0,0,0.08)" cornerRadius={25} />
        <Text text="◀" fontSize={24} x={15} y={12} listening={false} />
      </Group>

      {/* Header */}
      <Text
        text={step === 'avatar-solo' ? '🧒 👇' : '🧒🧒 👇👇'}
        fontSize={36}
        x={centerX - (step === 'avatar-solo' ? 40 : 70)}
        y={stageHeight * 0.06}
        listening={false}
      />

      {/* Avatar options */}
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

      {/* Game mode buttons — Puzzle (⭐) and Sandbox (🍪) */}
      {canStart && (
        <Group>
          {/* Puzzle mode button */}
          <Group
            x={centerX - btnW - 10}
            y={stageHeight * 0.45}
            onTap={() => onStart(playerMode, selected, 'puzzle')}
            onClick={() => onStart(playerMode, selected, 'puzzle')}
          >
            <Rect width={btnW} height={btnH} fill="#FFE66D" cornerRadius={24}
              shadowColor="rgba(0,0,0,0.12)" shadowBlur={10} shadowOffsetY={3} />
            <Text text="⭐" fontSize={44} x={btnW / 2 - 22} y={26} listening={false} />
          </Group>

          {/* Sandbox mode button */}
          <Group
            x={centerX + 10}
            y={stageHeight * 0.45}
            onTap={() => onStart(playerMode, selected, 'sandbox')}
            onClick={() => onStart(playerMode, selected, 'sandbox')}
          >
            <Rect width={btnW} height={btnH} fill="#A8E6CF" cornerRadius={24}
              shadowColor="rgba(0,0,0,0.12)" shadowBlur={10} shadowOffsetY={3} />
            <Text text="🍪" fontSize={44} x={btnW / 2 - 22} y={26} listening={false} />
          </Group>
        </Group>
      )}
    </Group>
  );
}
