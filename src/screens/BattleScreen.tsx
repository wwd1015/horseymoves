// BattleScreen — the two-player "Treat Race" (DESIGN.md §9, Tier A).
//
// One shared 5×5 board. Players take turns moving their character; landing on a 🍪
// collects it. First to 5 wins. No capturing in this tier, nobody loses a piece,
// and there is no "you lose" screen — the trailing kid gets engineered closeness
// (a bonus treat spawns near them at match point) and still earns a sticker.

import { Group, Rect, Text, Circle } from 'react-konva';
import { useState, useCallback } from 'react';
import { Board } from '../components/Board';
import { Piece } from '../components/Piece';
import { MoveIndicators } from '../components/MoveIndicators';
import { Collectible } from '../components/Collectible';
import { CharacterPiece } from '../components/CharacterPiece';
import { Sky, RoundButton, BigButton } from '../components/ui';
import { useScreenLayout } from '../hooks/useScreenLayout';
import { squareCenter, pointToSquare } from '../layout';
import { PALETTE, FONT } from '../theme';
import { posEqual } from '../logic/pieces';
import type { Position, PieceType } from '../logic/pieces';
import { legalMoves, pieceAt } from '../logic/board';
import type { Board as BoardModel, BoardPiece, Owner } from '../logic/board';
import {
  playMoveSound, playBounceSound, playCelebrationSound,
  playPickupSound, playTurnSwitchSound, playHatchSound,
} from '../audio/sounds';

const BOARD = 5;
const WIN = 5;
const TREATS_ON_BOARD = 3;

interface BattleScreenProps {
  p1Piece: PieceType;
  p2Piece: PieceType;
  onHome: () => void;
}

interface Treat { pos: Position; treat: number; }

// Empty reachable squares (no capturing — a treat is not a piece, so it doesn't block).
function legalNoCapture(board: BoardModel, piece: BoardPiece): Position[] {
  return legalMoves(board, piece).filter((m) => !pieceAt(board, m));
}

function emptySquares(board: BoardModel, treats: Treat[]): Position[] {
  const out: Position[] = [];
  for (let row = 0; row < BOARD; row++) {
    for (let col = 0; col < BOARD; col++) {
      const p = { row, col };
      if (pieceAt(board, p)) continue;
      if (treats.some((t) => posEqual(t.pos, p))) continue;
      out.push(p);
    }
  }
  return out;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function spawnTreat(board: BoardModel, treats: Treat[], scores: Record<Owner, number>): Treat | null {
  const empties = emptySquares(board, treats);
  if (empties.length === 0) return null;
  // Anti-tears: at match point, bias the new treat toward the trailing player.
  if (Math.max(scores.p1, scores.p2) >= WIN - 1 && scores.p1 !== scores.p2) {
    const trailing: Owner = scores.p1 < scores.p2 ? 'p1' : 'p2';
    const tp = board.find((p) => p.owner === trailing);
    if (tp) {
      const reach = legalNoCapture(board, tp).filter((m) => empties.some((e) => posEqual(e, m)));
      if (reach.length) return { pos: pick(reach), treat: Math.floor(Math.random() * 8) };
    }
  }
  return { pos: pick(empties), treat: Math.floor(Math.random() * 8) };
}

function freshGame(p1Piece: PieceType, p2Piece: PieceType): {
  board: BoardModel; treats: Treat[]; scores: Record<Owner, number>; turn: Owner;
} {
  const board: BoardModel = [
    { id: 'p1', type: p1Piece, owner: 'p1', pos: { row: BOARD - 1, col: 2 } },
    { id: 'p2', type: p2Piece, owner: 'p2', pos: { row: 0, col: 2 } },
  ];
  const treats: Treat[] = [];
  for (let i = 0; i < TREATS_ON_BOARD; i++) {
    const t = spawnTreat(board, treats, { p1: 0, p2: 0 });
    if (t) treats.push(t);
  }
  return { board, treats, scores: { p1: 0, p2: 0 }, turn: 'p1' };
}

const OWNER_COLOR: Record<Owner, string> = { p1: PALETTE.player1, p2: PALETTE.player2 };

export function BattleScreen({ p1Piece, p2Piece, onHome }: BattleScreenProps) {
  const layout = useScreenLayout(BOARD);
  const { vw, vh, board: boardZone, square, header, footer } = layout;

  const [game, setGame] = useState(() => freshGame(p1Piece, p2Piece));
  const [dragging, setDragging] = useState(false);
  const [validMoves, setValidMoves] = useState<Position[]>([]);
  const [winner, setWinner] = useState<Owner | null>(null);

  const { board, treats, scores, turn } = game;
  const activePiece = board.find((p) => p.owner === turn)!;

  const onPickup = useCallback(() => {
    setDragging(true);
    setValidMoves(legalNoCapture(board, activePiece));
    playPickupSound();
  }, [board, activePiece]);

  const onDrop = useCallback((dropX: number, dropY: number) => {
    setDragging(false);
    setValidMoves([]);
    const target = pointToSquare(boardZone, square, dropX, dropY, BOARD);

    if (!target || !legalNoCapture(board, activePiece).some((m) => posEqual(m, target))) {
      playBounceSound();
      return;
    }

    playMoveSound();
    const newBoard: BoardModel = board.map((p) =>
      p.id === activePiece.id ? { ...p, pos: target } : p);

    const tIdx = treats.findIndex((t) => posEqual(t.pos, target));
    let newTreats = treats;
    const newScores = { ...scores };

    if (tIdx >= 0) {
      playCelebrationSound();
      newScores[turn] = scores[turn] + 1;
      newTreats = treats.filter((_, i) => i !== tIdx);
      const extra = spawnTreat(newBoard, newTreats, newScores);
      if (extra) newTreats = [...newTreats, extra];
    }

    if (newScores[turn] >= WIN) {
      setGame({ board: newBoard, treats: newTreats, scores: newScores, turn });
      setWinner(turn);
      setTimeout(() => playHatchSound(), 200);
      return;
    }

    setGame({ board: newBoard, treats: newTreats, scores: newScores, turn: turn === 'p1' ? 'p2' : 'p1' });
    if (tIdx < 0) setTimeout(() => playTurnSwitchSound(), 80);
  }, [board, activePiece, treats, scores, turn, boardZone, square]);

  const rematch = () => {
    setWinner(null);
    setGame(freshGame(p1Piece, p2Piece));
  };

  // Player panel (P2 sits at the top, rotated 180° so it reads from across the table).
  const Panel = ({ cx, cy, owner, piece, score, rotated }: {
    cx: number; cy: number; owner: Owner; piece: PieceType; score: number; rotated: boolean;
  }) => {
    const active = turn === owner && !winner;
    const color = OWNER_COLOR[owner];
    const w = 230, h = 78;
    return (
      <Group x={cx} y={cy} rotation={rotated ? 180 : 0}>
        <Rect
          x={-w / 2} y={-h / 2} width={w} height={h} cornerRadius={h / 2}
          fill="#FFFFFF" opacity={active ? 1 : 0.78}
          stroke={active ? color : 'transparent'} strokeWidth={5}
          shadowColor={active ? color : PALETTE.cardShadow}
          shadowBlur={active ? 22 : 10} shadowOffsetY={3}
        />
        <Group x={-w / 2 + h / 2} y={0}>
          <Circle radius={h * 0.42} fill={color} opacity={0.2} />
          <CharacterPiece piece={piece} size={h * 0.78} alive={active} />
        </Group>
        <Text
          text={`🍪 ${score}/${WIN}`}
          fontSize={30} fontFamily={FONT} fontStyle="700" fill={PALETTE.ink}
          width={w * 0.6} x={-w * 0.1} y={-15} listening={false}
        />
        {active && (
          <Text
            text="your turn!" fontSize={15} fontFamily={FONT} fill={color}
            width={w * 0.6} x={-w * 0.1} y={16} listening={false}
          />
        )}
      </Group>
    );
  };

  return (
    <Group>
      <Sky w={vw} h={vh} />

      <Board board={boardZone} square={square} boardSize={BOARD} />

      {/* Faint board tint toward the active player */}
      {!winner && (
        <Rect
          x={boardZone.x} y={boardZone.y} width={boardZone.width} height={boardZone.height}
          cornerRadius={square * 0.12}
          fill={OWNER_COLOR[turn]} opacity={0.08} listening={false}
        />
      )}

      {treats.map((t) => (
        <Collectible key={`${t.pos.row}-${t.pos.col}-${t.treat}`} pos={t.pos} treatIndex={t.treat} board={boardZone} square={square} />
      ))}

      {/* Owner rings under both pieces (so two identical characters stay distinct) */}
      {board.map((p) => {
        const c = squareCenter(boardZone, square, p.pos.row, p.pos.col);
        return (
          <Circle
            key={`ring-${p.id}`} x={c.x} y={c.y} radius={square * 0.46}
            fill={OWNER_COLOR[p.owner]} opacity={0.28}
            stroke={OWNER_COLOR[p.owner]} strokeWidth={square * 0.05}
            listening={false}
          />
        );
      })}

      {/* Inactive piece (dimmed, static) */}
      {board.filter((p) => p.owner !== turn).map((p) => {
        const c = squareCenter(boardZone, square, p.pos.row, p.pos.col);
        return (
          <Group key={`static-${p.id}`} x={c.x} y={c.y}>
            <CharacterPiece piece={p.type} size={square} faded alive={false} />
          </Group>
        );
      })}

      {dragging && <MoveIndicators validMoves={validMoves} board={boardZone} square={square} />}

      {/* Active piece — draggable */}
      {!winner && (
        <Piece
          key={activePiece.id}
          piece={activePiece.type}
          pos={activePiece.pos}
          board={boardZone}
          square={square}
          onDragStart={onPickup}
          onDragEnd={onDrop}
        />
      )}

      {/* Player panels */}
      <Panel cx={boardZone.x + boardZone.width / 2} cy={header.y + header.height * 0.5} owner="p2" piece={p2Piece} score={scores.p2} rotated />
      <Panel cx={boardZone.x + boardZone.width / 2} cy={footer.y + footer.height * 0.5} owner="p1" piece={p1Piece} score={scores.p1} rotated={false} />

      <RoundButton x={56} y={vh / 2} icon="🏠" onTap={onHome} />

      {/* Win celebration */}
      {winner && (
        <Group>
          <Rect x={0} y={0} width={vw} height={vh} fill={PALETTE.scrim} />
          <Text text="🏆" fontSize={110} width={vw} align="center" y={vh * 0.2} listening={false} />
          <Group x={vw / 2} y={vh * 0.42}>
            <CharacterPiece piece={winner === 'p1' ? p1Piece : p2Piece} size={Math.min(vw * 0.3, 180)} />
          </Group>
          <Text
            text={`${winner === 'p1' ? 'Player 1' : 'Player 2'} wins!`}
            fontSize={44} fontFamily={FONT} fontStyle="700" fill="#FFFFFF"
            width={vw} align="center" y={vh * 0.54} listening={false}
          />
          <Text
            text="Great racing, both of you! 🌟"
            fontSize={24} fontFamily={FONT} fill="#FFFFFF" opacity={0.92}
            width={vw} align="center" y={vh * 0.61} listening={false}
          />
          <BigButton x={vw / 2 - 230} y={vh * 0.7} w={210} h={96} color={PALETTE.success} label="Rematch  🔄" onTap={rematch} />
          <BigButton x={vw / 2 + 20} y={vh * 0.7} w={210} h={96} color={PALETTE.secondary} label="Home  🏠" onTap={onHome} />
        </Group>
      )}
    </Group>
  );
}
