// LessonScreen — the guided "meet the piece" lesson (DESIGN.md §8).
//
// Three beats, all show-don't-tell, success guaranteed, no negative sound:
//   Meet  — the character greets you and strikes a pose.
//   Watch — it auto-glides its legal squares, leaving a glowing trail.
//   Try   — the legal squares glow; tap one and the character hops there.
//           Three hops → confetti, then play puzzles or go home.

import { Group, Rect, Text } from 'react-konva';
import { useState, useEffect, useRef } from 'react';
import Konva from 'konva';
import { Board } from '../components/Board';
import { MoveIndicators } from '../components/MoveIndicators';
import { CharacterPiece } from '../components/CharacterPiece';
import { Celebration } from '../components/Celebration';
import { Sky, RoundButton, BigButton } from '../components/ui';
import { useScreenLayout } from '../hooks/useScreenLayout';
import { squareCenter } from '../layout';
import { PALETTE, FONT } from '../theme';
import { getValidMoves, posEqual } from '../logic/pieces';
import type { Position, PieceType } from '../logic/pieces';
import { PIECE_INFO } from '../logic/pieces';
import { LESSONS } from '../logic/lessons';
import { playMoveSound, playCelebrationSound, playPickupSound } from '../audio/sounds';

const BOARD = 5;
const CENTER: Position = { row: 2, col: 2 };
const TRIES_TO_PASS = 3;

interface LessonScreenProps {
  piece: PieceType;
  onHome: () => void;
  onPlayPuzzle: (piece: PieceType) => void;
  onFreePlay: (piece: PieceType) => void;
}

type Phase = 'meet' | 'watch' | 'try' | 'done';

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function LessonScreen({ piece, onHome, onPlayPuzzle, onFreePlay }: LessonScreenProps) {
  const layout = useScreenLayout(BOARD);
  const { vw, vh, board: boardZone, square, header } = layout;
  const lesson = LESSONS[piece];

  const [phase, setPhase] = useState<Phase>('meet');
  const [piecePos, setPiecePos] = useState<Position>(CENTER);
  const [trail, setTrail] = useState<Position[]>([]);
  const [tries, setTries] = useState(0);

  const pieceRef = useRef<Konva.Group>(null);
  const center = squareCenter(boardZone, square, piecePos.row, piecePos.col);

  // Glide the lesson piece to its square.
  useEffect(() => {
    pieceRef.current?.to({ x: center.x, y: center.y, duration: 0.42, easing: Konva.Easings.EaseInOut });
  }, [center.x, center.y]);

  // Meet auto-advances to Watch.
  useEffect(() => {
    if (phase !== 'meet') return;
    playPickupSound();
    const t = setTimeout(() => setPhase('watch'), 1900);
    return () => clearTimeout(t);
  }, [phase]);

  // Watch: glide through a few legal squares (and back), leaving a trail.
  useEffect(() => {
    if (phase !== 'watch') return;
    let alive = true;
    const demo = shuffle(getValidMoves(CENTER, piece, BOARD)).slice(0, 3);
    const seq: Position[] = [];
    demo.forEach((m) => { seq.push(m); seq.push(CENTER); });
    let i = 0;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const step = () => {
      if (!alive) return;
      if (i >= seq.length) { timers.push(setTimeout(() => alive && setPhase('try'), 700)); return; }
      const target = seq[i++];
      if (!posEqual(target, CENTER)) setTrail((t) => [...t, target]);
      setPiecePos(target);
      playMoveSound();
      timers.push(setTimeout(step, 820));
    };
    timers.push(setTimeout(step, 650));
    return () => { alive = false; timers.forEach(clearTimeout); };
  }, [phase, piece]);

  const tryMoves = phase === 'try' ? getValidMoves(piecePos, piece, BOARD) : [];

  const handleTap = (target: Position) => {
    if (phase !== 'try') return;
    if (!tryMoves.some((m) => posEqual(m, target))) return;
    playMoveSound();
    setPiecePos(target);
    setTrail((t) => [...t, target]);
    const n = tries + 1;
    setTries(n);
    if (n >= TRIES_TO_PASS) {
      setTimeout(() => { playCelebrationSound(); setPhase('done'); }, 480);
    }
  };

  const headerText =
    phase === 'meet' ? lesson.greeting :
    phase === 'watch' ? lesson.moveHint :
    phase === 'try' ? 'Your turn! Tap a glowing square ✨' :
    lesson.cheer;

  return (
    <Group>
      <Sky w={vw} h={vh} />
      <RoundButton x={56} y={56} icon="←" onTap={onHome} />

      {/* Title + coaching line */}
      <Text
        text={PIECE_INFO[piece].name}
        fontSize={Math.min(vw * 0.07, 40)} fontFamily={FONT} fontStyle="700" fill={PALETTE.ink}
        width={vw} align="center" y={header.y + header.height * 0.12} listening={false}
      />
      <Text
        text={headerText}
        fontSize={Math.min(vw * 0.045, 24)} fontFamily={FONT} fill={PALETTE.inkSoft}
        width={vw * 0.9} x={vw * 0.05} align="center" y={header.y + header.height * 0.55} listening={false}
      />

      {/* Board appears from the Watch beat onward */}
      {phase !== 'meet' && (
        <>
          <Board board={boardZone} square={square} boardSize={BOARD} />

          {/* Fading trail of visited squares */}
          {trail.map((p, i) => {
            const c = squareCenter(boardZone, square, p.row, p.col);
            return (
              <Rect
                key={i}
                x={c.x - square * 0.34} y={c.y - square * 0.34}
                width={square * 0.68} height={square * 0.68} cornerRadius={square * 0.2}
                fill={PALETTE.accent} opacity={0.16} listening={false}
              />
            );
          })}

          {phase === 'try' && <MoveIndicators validMoves={tryMoves} board={boardZone} square={square} />}

          {/* Tappable legal squares during Try */}
          {phase === 'try' && tryMoves.map((m) => {
            const c = squareCenter(boardZone, square, m.row, m.col);
            return (
              <Rect
                key={`tap-${m.row}-${m.col}`}
                x={c.x - square / 2} y={c.y - square / 2} width={square} height={square}
                fill="transparent"
                onTap={() => handleTap(m)} onClick={() => handleTap(m)}
              />
            );
          })}
        </>
      )}

      {/* The lesson character */}
      <Group ref={pieceRef} x={phase === 'meet' ? vw / 2 : center.x} y={phase === 'meet' ? vh * 0.5 : center.y}>
        <CharacterPiece piece={piece} size={phase === 'meet' ? Math.min(vw * 0.34, 230) : square} />
      </Group>

      {/* Try progress pips */}
      {phase === 'try' && (
        <Group x={vw / 2 - (TRIES_TO_PASS * 22) / 2} y={boardZone.y + boardZone.height + square * 0.35}>
          {Array.from({ length: TRIES_TO_PASS }).map((_, i) => (
            <Rect key={i} x={i * 22} y={0} width={16} height={16} cornerRadius={8}
              fill={i < tries ? PALETTE.success : '#E7DEF0'} listening={false} />
          ))}
        </Group>
      )}

      {/* Done */}
      {phase === 'done' && (
        <>
          <Celebration stageWidth={vw} stageHeight={vh} onComplete={() => { /* keep panel up */ }} />
          <Rect x={0} y={0} width={vw} height={vh} fill={PALETTE.scrim} listening={false} />
          <Group x={vw / 2} y={vh * 0.32}>
            <CharacterPiece piece={piece} size={Math.min(vw * 0.3, 180)} />
          </Group>
          <Text text="You did it! 🎉" fontSize={48} fontFamily={FONT} fontStyle="700" fill="#FFFFFF"
            width={vw} align="center" y={vh * 0.46} listening={false} />
          <Text text={lesson.cheer} fontSize={26} fontFamily={FONT} fill="#FFFFFF" opacity={0.92}
            width={vw} align="center" y={vh * 0.53} listening={false} />
          <BigButton x={vw / 2 - 230} y={vh * 0.64} w={220} h={100} color={PALETTE.accent}
            label="⭐ Puzzles" onTap={() => onPlayPuzzle(piece)} />
          <BigButton x={vw / 2 + 10} y={vh * 0.64} w={220} h={100} color={PALETTE.success}
            label="🍪 Free Play" onTap={() => onFreePlay(piece)} />
        </>
      )}
    </Group>
  );
}
