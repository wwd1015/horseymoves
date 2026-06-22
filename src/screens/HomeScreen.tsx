// HomeScreen — the Adventure Map (DESIGN.md §7). The hub every flow returns to.
//
// A winding journey of character "worlds": one node per piece from Horsey (start,
// bottom) climbing up to the King. State reads by appearance with zero text —
// unlocked nodes are full-color characters, the current node pulses with a glow
// ring + bouncing arrow ("what do I do next?"), locked nodes are grey padlocks.
// A always-available "Play Together" node launches the two-player race.

import { Group, Text, Circle, Line } from 'react-konva';
import { useState, useEffect } from 'react';
import { Sky, Badge } from '../components/ui';
import { CharacterPiece } from '../components/CharacterPiece';
import { Pet } from '../components/Pet';
import { PALETTE, FONT } from '../theme';
import { PIECE_ORDER } from '../logic/pieces';
import type { PieceType } from '../logic/pieces';
import type { SavedProgress } from '../state/gameState';

interface HomeScreenProps {
  stageWidth: number;
  stageHeight: number;
  progress: SavedProgress;
  onNavigate: (target: 'setup' | 'duo-setup') => void;
  onLesson: (piece: PieceType) => void;
}

export function HomeScreen({ stageWidth, stageHeight, progress, onNavigate, onLesson }: HomeScreenProps) {
  const cx = stageWidth / 2;
  const cy = stageHeight / 2;
  const landscape = stageWidth > stageHeight;

  const [pulse, setPulse] = useState(0);
  useEffect(() => {
    let f = 0;
    const s = performance.now();
    const a = (now: number) => { setPulse((Math.sin((now - s) / 430) + 1) / 2); f = requestAnimationFrame(a); };
    f = requestAnimationFrame(a);
    return () => cancelAnimationFrame(f);
  }, []);

  const n = PIECE_ORDER.length;
  const nodeR = Math.min(Math.min(stageWidth, stageHeight) * 0.075, 70);
  const amp = (landscape ? stageHeight : stageWidth) * 0.2;

  // Highest unlocked index = where the kid currently is on the journey.
  let currentIdx = 0;
  PIECE_ORDER.forEach((p, i) => { if (progress.unlockedPieces.includes(p)) currentIdx = Math.max(currentIdx, i); });

  const nodes = PIECE_ORDER.map((piece, i) => {
    const t = i / (n - 1);
    let x: number, y: number;
    if (!landscape) {
      y = stageHeight * (0.84 - t * 0.54);      // Horsey bottom → King up high
      x = cx + (i % 2 === 0 ? -amp : amp) * 0.92;
    } else {
      x = stageWidth * (0.2 + t * 0.6);
      y = cy + 30 + (i % 2 === 0 ? amp : -amp) * 0.8;
    }
    return { piece, x, y, i, unlocked: progress.unlockedPieces.includes(piece) };
  });

  // The winding path that links the worlds.
  const pathPoints = nodes.flatMap((nd) => [nd.x, nd.y]);

  // "Play Together" node sits at the top, distinct, never locked.
  const togetherPos = landscape
    ? { x: stageWidth * 0.86, y: stageHeight * 0.2 }
    : { x: cx, y: stageHeight * 0.13 };

  return (
    <Group>
      <Sky w={stageWidth} h={stageHeight} />

      {/* The journey path */}
      <Line points={pathPoints} stroke={PALETTE.frameInner} strokeWidth={nodeR * 0.34}
        opacity={0.5} tension={0.4} lineCap="round" lineJoin="round" listening={false} />
      <Line points={pathPoints} stroke="#FFFFFF" strokeWidth={nodeR * 0.1}
        opacity={0.6} tension={0.4} dash={[2, nodeR * 0.3]} lineCap="round" listening={false} />

      {/* Piece worlds */}
      {nodes.map((nd) => {
        const isCurrent = nd.i === currentIdx;
        return (
          <Group key={nd.piece} x={nd.x} y={nd.y}
            onTap={() => nd.unlocked && onLesson(nd.piece)}
            onClick={() => nd.unlocked && onLesson(nd.piece)}>
            {/* Pulsing glow ring on the current world */}
            {isCurrent && (
              <Circle radius={nodeR * (1.1 + pulse * 0.14)} stroke={PALETTE.accent}
                strokeWidth={6} opacity={0.5 + pulse * 0.4} listening={false} />
            )}
            <Circle radius={nodeR} fill="#FFFFFF" opacity={nd.unlocked ? 1 : 0.6}
              shadowColor={PALETTE.cardShadow} shadowBlur={14} shadowOffsetY={4} />
            {/* Transparent hit target (CharacterPiece is non-listening) */}
            <Circle radius={nodeR} fill="transparent" />
            {nd.unlocked ? (
              <CharacterPiece piece={nd.piece} size={nodeR * 1.7} alive={isCurrent} />
            ) : (
              <Text text="🔒" fontSize={nodeR * 0.8} offsetX={nodeR * 0.4} offsetY={nodeR * 0.46} opacity={0.7} listening={false} />
            )}
            {/* Bouncing "do this next" arrow */}
            {isCurrent && (
              <Text text="👆" fontSize={nodeR * 0.6} offsetX={nodeR * 0.3}
                y={nodeR * 1.05 - pulse * 8} listening={false} />
            )}
          </Group>
        );
      })}

      {/* Play Together world */}
      <Group x={togetherPos.x} y={togetherPos.y}
        onTap={() => onNavigate('duo-setup')} onClick={() => onNavigate('duo-setup')}>
        <Circle radius={nodeR} fill={PALETTE.secondary}
          shadowColor={PALETTE.cardShadow} shadowBlur={14} shadowOffsetY={4} />
        <Text text="🧒🧒" fontSize={nodeR * 0.7} width={nodeR * 2.4} align="center"
          offsetX={nodeR * 1.2} offsetY={nodeR * 0.36} listening={false} />
        <Text text="Together" fontSize={nodeR * 0.32} fontFamily={FONT} fontStyle="700" fill="#FFFFFF"
          width={nodeR * 3} align="center" offsetX={nodeR * 1.5} y={nodeR * 1.12} listening={false} />
      </Group>

      {/* Top chrome */}
      <Badge x={28} y={44} icon="⭐" value={progress.totalPuzzlesCompleted} />
      <Pet stage={progress.petStage} x={stageWidth - 64} y={84} />
    </Group>
  );
}
