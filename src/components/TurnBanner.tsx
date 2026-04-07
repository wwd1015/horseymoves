import { Group, Rect, Text } from 'react-konva';
import { AVATARS } from '../constants';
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
  const avatar = AVATARS[current.avatarIndex];
  const bannerWidth = 200;
  const bannerX = (stageWidth - bannerWidth) / 2;

  return (
    <Group>
      <Rect
        x={bannerX}
        y={y}
        width={bannerWidth}
        height={50}
        fill={avatar.color}
        cornerRadius={25}
        shadowColor="rgba(0,0,0,0.15)"
        shadowBlur={8}
        shadowOffsetY={2}
      />
      <Text
        text={`${avatar.emoji}  Player ${currentPlayerIndex + 1}  ${avatar.emoji}`}
        x={bannerX}
        y={y + 10}
        width={bannerWidth}
        align="center"
        fontSize={22}
        listening={false}
      />
    </Group>
  );
}
