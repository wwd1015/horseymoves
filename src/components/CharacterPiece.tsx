// CharacterPiece — the squishy storybook chess piece (DESIGN.md §1, §5).
//
// A drawn body (squircle + belly gradient + contact shadow), a simple cartoon face
// (dot eyes that blink + a curved smile), and the piece's emoji worn as a crest on
// top. Reused on the board, in lessons, and on menus. Draws centered on its local
// origin inside a `size` box, so callers just position the wrapping Group.

import { Group, Rect, Circle, Line, Text } from 'react-konva';
import { useEffect, useRef } from 'react';
import Konva from 'konva';
import { CHARACTER_COLORS } from '../theme';
import { PIECE_INFO } from '../logic/pieces';
import type { PieceType } from '../logic/pieces';

interface CharacterPieceProps {
  piece: PieceType;
  size: number;
  /** Dim + desaturate (e.g. the off-turn player's pieces). */
  faded?: boolean;
  /** Set false on drag clones / static thumbnails to skip the idle loop. */
  alive?: boolean;
  /** Tint the contact shadow with the owner color, etc. (optional). */
  shadow?: boolean;
}

export function CharacterPiece({
  piece,
  size,
  faded = false,
  alive = true,
  shadow = true,
}: CharacterPieceProps) {
  const breatheRef = useRef<Konva.Group>(null);
  const eyesRef = useRef<Konva.Group>(null);

  const colors = CHARACTER_COLORS[piece];
  const { emoji } = PIECE_INFO[piece];

  // Geometry (all derived from size so it scales with the square).
  const bodyW = size * 0.74;
  const bodyH = size * 0.8;
  const eyeR = size * 0.05;
  const eyeDX = size * 0.135;
  const eyeY = size * 0.04;
  const emojiSize = size * 0.42;

  // Idle life: gentle breathing + occasional blink. Driven directly on the Konva
  // nodes (not React state) so many pieces stay cheap.
  useEffect(() => {
    if (!alive) return;
    const node = breatheRef.current;
    if (!node) return;
    const layer = node.getLayer();
    const phase = Math.random() * Math.PI * 2; // desync instances
    const anim = new Konva.Animation((frame) => {
      if (!frame) return;
      const t = frame.time / 1000;
      node.scaleY(1 + Math.sin(t * 2.5 + phase) * 0.02);
      node.scaleX(1 - Math.sin(t * 2.5 + phase) * 0.012);
    }, layer);
    anim.start();
    return () => { anim.stop(); };
  }, [alive]);

  useEffect(() => {
    if (!alive) return;
    let timer: ReturnType<typeof setTimeout>;
    const scheduleBlink = () => {
      const delay = 3000 + Math.random() * 3500;
      timer = setTimeout(() => {
        const eyes = eyesRef.current;
        if (eyes) {
          eyes.to({
            scaleY: 0.1,
            duration: 0.07,
            onFinish: () => eyes.to({ scaleY: 1, duration: 0.07 }),
          });
        }
        scheduleBlink();
      }, delay);
    };
    scheduleBlink();
    return () => clearTimeout(timer);
  }, [alive]);

  return (
    <Group ref={breatheRef} opacity={faded ? 0.55 : 1} listening={false}>
      {/* Body */}
      <Rect
        x={-bodyW / 2}
        y={-bodyH / 2}
        width={bodyW}
        height={bodyH}
        cornerRadius={size * 0.3}
        fillLinearGradientStartPoint={{ x: 0, y: -bodyH / 2 }}
        fillLinearGradientEndPoint={{ x: 0, y: bodyH / 2 }}
        fillLinearGradientColorStops={[0, colors.light, 1, colors.base]}
        shadowColor="rgba(40,30,60,0.28)"
        shadowBlur={shadow ? size * 0.11 : 0}
        shadowOffsetY={shadow ? size * 0.06 : 0}
        stroke="#FFFFFF"
        strokeWidth={size * 0.02}
        opacity={0.99}
      />
      {/* Soft top highlight for a glossy, squishy read */}
      <Rect
        x={-bodyW / 2 + size * 0.08}
        y={-bodyH / 2 + size * 0.07}
        width={bodyW - size * 0.16}
        height={bodyH * 0.32}
        cornerRadius={size * 0.18}
        fill="#FFFFFF"
        opacity={0.22}
      />
      {/* Emoji crest near the top — the piece's identity */}
      <Text
        text={emoji}
        fontSize={emojiSize}
        width={size}
        align="center"
        x={-size / 2}
        y={-size * 0.36}
      />
      {/* Rosy cheeks */}
      <Circle x={-eyeDX - size * 0.06} y={eyeY + size * 0.05} radius={size * 0.045} fill="#FF8FA8" opacity={0.5} />
      <Circle x={eyeDX + size * 0.06} y={eyeY + size * 0.05} radius={size * 0.045} fill="#FF8FA8" opacity={0.5} />
      {/* Eyes (blink as a group) */}
      <Group ref={eyesRef}>
        <Circle x={-eyeDX} y={eyeY} radius={eyeR} fill="#3A2E4D" />
        <Circle x={eyeDX} y={eyeY} radius={eyeR} fill="#3A2E4D" />
        {/* eye sparkle */}
        <Circle x={-eyeDX + eyeR * 0.4} y={eyeY - eyeR * 0.4} radius={eyeR * 0.32} fill="#FFFFFF" />
        <Circle x={eyeDX + eyeR * 0.4} y={eyeY - eyeR * 0.4} radius={eyeR * 0.32} fill="#FFFFFF" />
      </Group>
      {/* Smile */}
      <Line
        points={[
          -size * 0.1, eyeY + size * 0.12,
          0, eyeY + size * 0.17,
          size * 0.1, eyeY + size * 0.12,
        ]}
        stroke="#3A2E4D"
        strokeWidth={size * 0.028}
        lineCap="round"
        lineJoin="round"
        tension={0.6}
      />
    </Group>
  );
}
