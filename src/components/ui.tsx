// Shared canvas UI primitives (Konva) used across screens.
import { Group, Rect, Text, Circle } from 'react-konva';
import { useRef, useEffect } from 'react';
import type { ReactNode } from 'react';
import Konva from 'konva';
import { PALETTE, FONT, verticalGradient } from '../theme';

/** Fades + lifts its children in on mount — for soft screen transitions (no hard cuts). */
export function FadeIn({ children }: { children: ReactNode }) {
  const ref = useRef<Konva.Group>(null);
  useEffect(() => {
    const g = ref.current;
    if (!g) return;
    g.opacity(0);
    g.y(14);
    g.to({ opacity: 1, y: 0, duration: 0.28, easing: Konva.Easings.EaseOut });
  }, []);
  return <Group ref={ref}>{children}</Group>;
}

/** Full-bleed soft sky gradient background. */
export function Sky({ w, h }: { w: number; h: number }) {
  return <Rect x={0} y={0} width={w} height={h} {...verticalGradient(PALETTE.skyGradient, w, h)} />;
}

/** A big, friendly, springy button. */
export function BigButton({
  x, y, w, h, color, label, sub, onTap,
}: {
  x: number; y: number; w: number; h: number; color: string;
  label: string; sub?: string; onTap: () => void;
}) {
  const ref = useRef<Konva.Group>(null);
  const press = () => ref.current?.to({ scaleX: 0.94, scaleY: 0.94, duration: 0.08 });
  const release = () => {
    ref.current?.to({ scaleX: 1, scaleY: 1, duration: 0.12, easing: Konva.Easings.BackEaseOut });
    onTap();
  };
  return (
    <Group x={x + w / 2} y={y + h / 2}>
      <Group
        ref={ref}
        offsetX={w / 2}
        offsetY={h / 2}
        onMouseDown={press}
        onMouseUp={release}
        onTouchStart={press}
        onTouchEnd={release}
        onTap={onTap}
      >
        <Rect
          width={w}
          height={h}
          cornerRadius={h * 0.32}
          fill={color}
          shadowColor={PALETTE.cardShadow}
          shadowBlur={18}
          shadowOffsetY={6}
        />
        <Text
          text={label}
          fontSize={h * 0.4}
          fontFamily={FONT}
          fontStyle="600"
          fill="#FFFFFF"
          width={w}
          height={sub ? h * 0.6 : h}
          align="center"
          verticalAlign="middle"
          y={sub ? h * 0.12 : 0}
          listening={false}
        />
        {sub && (
          <Text
            text={sub}
            fontSize={h * 0.18}
            fontFamily={FONT}
            fill="#FFFFFF"
            opacity={0.92}
            width={w}
            align="center"
            y={h * 0.66}
            listening={false}
          />
        )}
      </Group>
    </Group>
  );
}

/** A round white icon button (back, home, sound, etc.). */
export function RoundButton({
  x, y, r = 34, icon, onTap,
}: {
  x: number; y: number; r?: number; icon: string; onTap: () => void;
}) {
  return (
    <Group x={x} y={y} onTap={onTap} onClick={onTap}>
      <Circle radius={r} fill="#FFFFFF" shadowColor={PALETTE.cardShadow} shadowBlur={12} shadowOffsetY={3} />
      <Text text={icon} fontSize={r} fontFamily={FONT} fill={PALETTE.ink}
        width={r * 2} height={r * 2} offsetX={r} offsetY={r}
        align="center" verticalAlign="middle" listening={false} />
    </Group>
  );
}

/** A pill badge: icon + value (e.g. "⭐ 12"). */
export function Badge({ x, y, icon, value }: { x: number; y: number; icon: string; value: number | string }) {
  const w = 120;
  const h = 56;
  return (
    <Group x={x} y={y}>
      <Rect width={w} height={h} cornerRadius={h / 2} fill="#FFFFFF"
        shadowColor={PALETTE.cardShadow} shadowBlur={12} shadowOffsetY={3} />
      <Text text={`${icon} ${value}`} fontSize={28} fontFamily={FONT} fontStyle="700"
        fill={PALETTE.ink} width={w} height={h} align="center" verticalAlign="middle" listening={false} />
    </Group>
  );
}
