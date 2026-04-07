import { Group, Rect, Text, Circle } from 'react-konva';
import { AVATARS, COLORS } from '../constants';
import { useState } from 'react';

interface PlayerSelectProps {
  stageWidth: number;
  stageHeight: number;
  onStart: (mode: 'solo' | 'duo', avatarIndices: number[]) => void;
}

export function PlayerSelect({ stageWidth, stageHeight, onStart }: PlayerSelectProps) {
  const [selected, setSelected] = useState<number[]>([]);

  const handleAvatarTap = (index: number) => {
    setSelected(prev => {
      if (prev.includes(index)) return prev.filter(i => i !== index);
      if (prev.length >= 2) return [prev[1], index]; // replace oldest
      return [...prev, index];
    });
  };

  const centerX = stageWidth / 2;
  const avatarSize = 70;
  const avatarSpacing = 90;
  const startX = centerX - ((AVATARS.length - 1) * avatarSpacing) / 2;

  return (
    <Group>
      {/* Background */}
      <Rect x={0} y={0} width={stageWidth} height={stageHeight} fill={COLORS.background} />

      {/* Title — horse emoji instead of text */}
      <Text
        text="🐴"
        fontSize={60}
        x={centerX - 30}
        y={stageHeight * 0.08}
        listening={false}
      />

      {/* "Who's playing?" — just show two hand emojis pointing down */}
      <Text
        text="👇 👇"
        fontSize={36}
        x={centerX - 50}
        y={stageHeight * 0.2}
        listening={false}
      />

      {/* Avatar options */}
      {AVATARS.map((avatar, i) => {
        const isSelected = selected.includes(i);
        const selIndex = selected.indexOf(i);
        return (
          <Group
            key={i}
            x={startX + i * avatarSpacing}
            y={stageHeight * 0.35}
            onTap={() => handleAvatarTap(i)}
            onClick={() => handleAvatarTap(i)}
          >
            {/* Selection ring */}
            <Circle
              radius={avatarSize / 2 + 8}
              fill={isSelected ? avatar.color : 'transparent'}
              stroke={isSelected ? avatar.color : '#ddd'}
              strokeWidth={3}
              shadowColor={isSelected ? avatar.color : 'transparent'}
              shadowBlur={isSelected ? 12 : 0}
            />
            {/* Avatar emoji */}
            <Text
              text={avatar.emoji}
              fontSize={40}
              offsetX={20}
              offsetY={20}
              listening={false}
            />
            {/* Player number indicator */}
            {isSelected && (
              <Text
                text={`${selIndex + 1}`}
                fontSize={18}
                fontStyle="bold"
                fill={COLORS.textDark}
                x={-6}
                y={avatarSize / 2 - 5}
                listening={false}
              />
            )}
          </Group>
        );
      })}

      {/* Solo play button — one finger emoji */}
      <Group
        x={centerX - 100}
        y={stageHeight * 0.6}
        onTap={() => selected.length >= 1 && onStart('solo', [selected[0]])}
        onClick={() => selected.length >= 1 && onStart('solo', [selected[0]])}
      >
        <Rect
          width={90}
          height={70}
          fill={selected.length >= 1 ? COLORS.player1 : '#ddd'}
          cornerRadius={20}
          shadowColor="rgba(0,0,0,0.1)"
          shadowBlur={6}
          shadowOffsetY={2}
        />
        <Text text="☝️" fontSize={36} x={25} y={16} listening={false} />
      </Group>

      {/* Duo play button — two finger emoji */}
      <Group
        x={centerX + 10}
        y={stageHeight * 0.6}
        onTap={() => selected.length >= 2 && onStart('duo', [selected[0], selected[1]])}
        onClick={() => selected.length >= 2 && onStart('duo', [selected[0], selected[1]])}
      >
        <Rect
          width={90}
          height={70}
          fill={selected.length >= 2 ? COLORS.player2 : '#ddd'}
          cornerRadius={20}
          shadowColor="rgba(0,0,0,0.1)"
          shadowBlur={6}
          shadowOffsetY={2}
        />
        <Text text="✌️" fontSize={36} x={25} y={16} listening={false} />
      </Group>

      {/* Sandbox play button — free explore mode */}
      <Group
        x={centerX - 45}
        y={stageHeight * 0.78}
        onTap={() => onStart('solo', selected.length > 0 ? [selected[0]] : [0])}
        onClick={() => onStart('solo', selected.length > 0 ? [selected[0]] : [0])}
      >
        <Rect
          width={90}
          height={60}
          fill={COLORS.darkSquare}
          cornerRadius={20}
          opacity={0.6}
          shadowColor="rgba(0,0,0,0.1)"
          shadowBlur={6}
        />
        <Text text="🐴" fontSize={30} x={28} y={14} listening={false} />
      </Group>
    </Group>
  );
}
