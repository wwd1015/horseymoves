import { Group, Rect, Text } from 'react-konva';
import { AVATARS, COLORS } from '../constants';
import type { Player } from '../state/gameState';

interface TurnBannerProps {
  players: Player[];
  currentPlayerIndex: number;
  stageWidth: number;
  y: number;
}

export function TurnBanner({ players, currentPlayerIndex, stageWidth, y }: TurnBannerProps) {
  if (players.length < 2) return null;

  const current = players[currentPlayerIndex];
  const other = players[currentPlayerIndex === 0 ? 1 : 0];
  const currentAvatar = AVATARS[current.avatarIndex];
  const otherAvatar = AVATARS[other.avatarIndex];

  const bannerWidth = 260;
  const bannerX = (stageWidth - bannerWidth) / 2;

  return (
    <Group>
      {/* Full-width color bar showing current player */}
      <Rect
        x={bannerX}
        y={y}
        width={bannerWidth}
        height={56}
        fill={currentAvatar.color}
        cornerRadius={28}
        shadowColor="rgba(0,0,0,0.15)"
        shadowBlur={10}
        shadowOffsetY={3}
      />
      {/* Current player (big, center) */}
      <Text
        text={currentAvatar.emoji}
        fontSize={32}
        x={stageWidth / 2 - 16}
        y={y + 10}
        listening={false}
      />
      {/* Waiting player (small, dimmed, left side) */}
      <Text
        text={otherAvatar.emoji}
        fontSize={18}
        x={bannerX + 16}
        y={y + 18}
        opacity={0.4}
        listening={false}
      />
      {/* Arrow showing "your turn" */}
      <Text
        text="👆"
        fontSize={18}
        x={stageWidth / 2 - 9}
        y={y + 40}
        listening={false}
      />
    </Group>
  );
}
