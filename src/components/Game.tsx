import { Stage, Layer, Rect, Text, Group, Circle } from 'react-konva';
import { useState, useCallback, useEffect, useMemo } from 'react';
import { Board } from './Board';
import { Piece } from './Piece';
import { MoveIndicators } from './MoveIndicators';
import { Star } from './Star';
import { HintPath } from './HintPath';
import { Celebration } from './Celebration';
import { UnlockCelebration } from './UnlockCelebration';
import { Collectible } from './Collectible';
import { Pet } from './Pet';
import { TurnBanner } from './TurnBanner';
import { PlayerSelect } from './PlayerSelect';
import { HomeScreen } from '../screens/HomeScreen';
import { BattleSetup } from '../screens/BattleSetup';
import { BattleScreen } from '../screens/BattleScreen';
import { LessonScreen } from '../screens/LessonScreen';
import { FadeIn } from './ui';
import { getValidMoves, isValidMove, findShortestPath, posEqual } from '../logic/pieces';
import type { Position, PieceType } from '../logic/pieces';
import { generatePuzzleSet } from '../logic/puzzleGenerator';
import type { GeneratedPuzzle } from '../logic/puzzleGenerator';
import { INITIAL_STATE, loadProgress, saveProgress, checkUnlock } from '../state/gameState';
import type { GameState, PlayerMode, SavedProgress } from '../state/gameState';
import { BOARD_SIZE, PET_THRESHOLDS } from '../constants';
import { PALETTE, FONT, verticalGradient } from '../theme';
import { useScreenLayout } from '../hooks/useScreenLayout';
import { pointToSquare } from '../layout';
import {
  playMoveSound, playBounceSound, playCelebrationSound,
  playTurnSwitchSound, playEggWiggleSound, playHatchSound, playPickupSound,
} from '../audio/sounds';

const PUZZLES_PER_SESSION = 8;

function spawnCollectibles(knightPos: Position, count: number): { pos: Position; treat: number }[] {
  const items: { pos: Position; treat: number }[] = [];
  const used = new Set<string>();
  used.add(`${knightPos.row},${knightPos.col}`);
  while (items.length < count) {
    const pos = {
      row: Math.floor(Math.random() * BOARD_SIZE),
      col: Math.floor(Math.random() * BOARD_SIZE),
    };
    const key = `${pos.row},${pos.col}`;
    if (used.has(key)) continue;
    used.add(key);
    items.push({ pos, treat: Math.floor(Math.random() * 8) });
  }
  return items;
}

export function Game() {
  // The legacy puzzle/sandbox modes use the full 8×8 board.
  const layout = useScreenLayout(BOARD_SIZE);
  const { vw, vh, board, square, header, footer, side } = layout;

  // Persistent progress
  const [progress, setProgress] = useState<SavedProgress>(loadProgress);

  const [state, setState] = useState<GameState>(() => ({
    ...INITIAL_STATE,
    totalPuzzlesCompleted: progress.totalPuzzlesCompleted,
    petStage: progress.petStage,
  }));
  const [dragging, setDragging] = useState(false);
  const [validMoves, setValidMoves] = useState<Position[]>([]);
  const [petWiggle, setPetWiggle] = useState(false);
  const [puzzles, setPuzzles] = useState<GeneratedPuzzle[]>([]);
  const [collectibles, setCollectibles] = useState<{ pos: Position; treat: number }[]>([]);
  const [sandboxScore, setSandboxScore] = useState(0);
  const [battlePieces, setBattlePieces] = useState<{ p1: PieceType; p2: PieceType }>({ p1: 'knight', p2: 'knight' });

  const currentPuzzle = state.mode === 'puzzle' && puzzles.length > 0
    ? puzzles[state.currentPuzzleIndex] ?? null
    : null;

  const hintPath = useMemo(() => {
    if (!currentPuzzle || !state.showHint) return [];
    return findShortestPath(state.knightPos, currentPuzzle.target, state.activePiece, BOARD_SIZE);
  }, [currentPuzzle, state.showHint, state.knightPos, state.activePiece]);

  const updateProgress = useCallback((updater: (prev: SavedProgress) => SavedProgress) => {
    setProgress(prev => {
      const next = updater(prev);
      saveProgress(next);
      return next;
    });
  }, []);

  const handleDragStart = useCallback(() => {
    setDragging(true);
    setValidMoves(getValidMoves(state.knightPos, state.activePiece, BOARD_SIZE));
    playPickupSound();
  }, [state.knightPos, state.activePiece]);

  const handleMove = useCallback((target: Position | null) => {
    setDragging(false);
    setValidMoves([]);

    if (!target || !isValidMove(state.knightPos, target, state.activePiece, BOARD_SIZE)) {
      playBounceSound();
      return;
    }

    playMoveSound();

    // Sandbox: check collectible
    if (state.mode === 'sandbox') {
      const hitIndex = collectibles.findIndex(c => posEqual(c.pos, target));
      if (hitIndex >= 0) {
        playCelebrationSound();
        const newSandboxScore = sandboxScore + 1;
        setSandboxScore(newSandboxScore);
        setCollectibles(prev => {
          const next = prev.filter((_, i) => i !== hitIndex);
          const used = new Set(next.map(c => `${c.pos.row},${c.pos.col}`));
          used.add(`${target.row},${target.col}`);
          let newPos: Position;
          do {
            newPos = { row: Math.floor(Math.random() * BOARD_SIZE), col: Math.floor(Math.random() * BOARD_SIZE) };
          } while (used.has(`${newPos.row},${newPos.col}`));
          return [...next, { pos: newPos, treat: Math.floor(Math.random() * 8) }];
        });

        updateProgress(prev => {
          const pp = { ...(prev.pieceProgress[state.activePiece] || { cookiesCollected: 0, puzzlesCompleted: 0 }) };
          pp.cookiesCollected++;
          const next = {
            ...prev,
            totalPuzzlesCompleted: prev.totalPuzzlesCompleted + 1,
            pieceProgress: { ...prev.pieceProgress, [state.activePiece]: pp },
          };
          const newPetStage = PET_THRESHOLDS.reduce((stage, threshold, i) =>
            next.totalPuzzlesCompleted >= threshold ? i : stage, 0);
          next.petStage = newPetStage;
          return next;
        });

        setState(prev => {
          const newTotal = prev.totalPuzzlesCompleted + 1;
          const newPetStage = PET_THRESHOLDS.reduce((stage, threshold, i) =>
            newTotal >= threshold ? i : stage, 0);
          if (newPetStage > prev.petStage) setTimeout(() => playHatchSound(), 300);
          else setTimeout(() => playEggWiggleSound(), 200);

          const updated = { ...progress };
          const pp = { ...(updated.pieceProgress[state.activePiece] || { cookiesCollected: 0, puzzlesCompleted: 0 }) };
          pp.cookiesCollected = (pp.cookiesCollected || 0) + 1;
          updated.pieceProgress = { ...updated.pieceProgress, [state.activePiece]: pp };
          updated.totalPuzzlesCompleted = newTotal;
          const unlocked = checkUnlock(updated, state.activePiece);

          return {
            ...prev,
            knightPos: target,
            totalPuzzlesCompleted: newTotal,
            petStage: newPetStage,
            justUnlocked: unlocked,
          };
        });
        setPetWiggle(true);
        setTimeout(() => setPetWiggle(false), 600);
        return;
      }
    }

    setState(prev => {
      const next = { ...prev, knightPos: target, wrongAttempts: 0, showHint: false };

      if (prev.mode === 'puzzle' && currentPuzzle &&
          target.row === currentPuzzle.target.row && target.col === currentPuzzle.target.col) {
        next.celebrating = true;
        next.totalPuzzlesCompleted = prev.totalPuzzlesCompleted + 1;

        const newPetStage = PET_THRESHOLDS.reduce((stage, threshold, i) =>
          next.totalPuzzlesCompleted >= threshold ? i : stage, 0);
        if (newPetStage > prev.petStage) {
          next.petStage = newPetStage;
          setTimeout(() => playHatchSound(), 500);
        } else {
          setTimeout(() => playEggWiggleSound(), 300);
        }

        updateProgress(p => {
          const pp = { ...(p.pieceProgress[prev.activePiece] || { cookiesCollected: 0, puzzlesCompleted: 0 }) };
          pp.puzzlesCompleted++;
          return {
            ...p,
            totalPuzzlesCompleted: next.totalPuzzlesCompleted,
            petStage: newPetStage,
            pieceProgress: { ...p.pieceProgress, [prev.activePiece]: pp },
          };
        });

        if (prev.players.length > 0) {
          next.players = [...prev.players];
          next.players[prev.currentPlayerIndex] = {
            ...next.players[prev.currentPlayerIndex],
            puzzlesCompleted: next.players[prev.currentPlayerIndex].puzzlesCompleted + 1,
          };
        }
      } else if (prev.mode === 'puzzle') {
        const newAttempts = prev.wrongAttempts + 1;
        next.wrongAttempts = newAttempts;
        if (newAttempts >= 5) next.showHint = true;
      }

      return next;
    });

    if (currentPuzzle && target.row === currentPuzzle.target.row && target.col === currentPuzzle.target.col) {
      playCelebrationSound();
    }
  }, [state.knightPos, state.mode, state.activePiece, currentPuzzle, collectibles, sandboxScore, progress, updateProgress]);

  const handleCelebrationComplete = useCallback(() => {
    setState(prev => {
      const next = { ...prev, celebrating: false };
      const nextPuzzleIndex = prev.currentPuzzleIndex + 1;

      if (nextPuzzleIndex >= puzzles.length) {
        const unlocked = checkUnlock(progress, prev.activePiece);
        if (unlocked) next.justUnlocked = unlocked;

        const newPuzzles = generatePuzzleSet(PUZZLES_PER_SESSION, prev.activePiece, BOARD_SIZE);
        setPuzzles(newPuzzles);
        next.currentPuzzleIndex = 0;
        next.knightPos = newPuzzles[0].start;
        next.wrongAttempts = 0;
        next.showHint = false;

        if (prev.playerMode === 'duo' && prev.players.length === 2) {
          next.switchingTurns = true;
          next.currentPlayerIndex = prev.currentPlayerIndex === 0 ? 1 : 0;
          playTurnSwitchSound();
        }
        return next;
      }

      if (prev.playerMode === 'duo' && prev.players.length === 2) {
        next.switchingTurns = true;
        next.currentPlayerIndex = prev.currentPlayerIndex === 0 ? 1 : 0;
        playTurnSwitchSound();
      }

      next.currentPuzzleIndex = nextPuzzleIndex;
      next.knightPos = puzzles[nextPuzzleIndex].start;
      next.wrongAttempts = 0;
      next.showHint = false;
      return next;
    });

    setPetWiggle(true);
    setTimeout(() => setPetWiggle(false), 600);
  }, [puzzles, progress]);

  const handleUnlockDismiss = useCallback(() => {
    setState(prev => {
      if (prev.justUnlocked) {
        setProgress(p => {
          const already = p.unlockedPieces.includes(prev.justUnlocked!);
          const next = {
            ...p,
            unlockedPieces: already ? p.unlockedPieces : [...p.unlockedPieces, prev.justUnlocked!],
          };
          saveProgress(next);
          return next;
        });
      }
      return { ...prev, justUnlocked: null };
    });
  }, []);

  const handleStartGame = useCallback((mode: PlayerMode, avatarIndices: number[], gameMode: 'puzzle' | 'sandbox', piece: PieceType) => {
    const players = avatarIndices.map(i => ({ avatarIndex: i, puzzlesCompleted: 0 }));
    const prog = loadProgress();
    setProgress(prog);

    if (gameMode === 'sandbox') {
      const startPos: Position = { row: 4, col: 3 };
      setCollectibles(spawnCollectibles(startPos, 5));
      setSandboxScore(0);
      setState({
        ...INITIAL_STATE,
        mode: 'sandbox',
        playerMode: mode,
        players,
        activePiece: piece,
        knightPos: startPos,
        totalPuzzlesCompleted: prog.totalPuzzlesCompleted,
        petStage: prog.petStage,
      });
    } else {
      const newPuzzles = generatePuzzleSet(PUZZLES_PER_SESSION, piece, BOARD_SIZE);
      setPuzzles(newPuzzles);
      setState({
        ...INITIAL_STATE,
        mode: 'puzzle',
        playerMode: mode,
        players,
        activePiece: piece,
        knightPos: newPuzzles[0].start,
        totalPuzzlesCompleted: prog.totalPuzzlesCompleted,
        petStage: prog.petStage,
      });
    }
  }, []);

  useEffect(() => {
    if (state.switchingTurns) {
      const timer = setTimeout(() => {
        setState(prev => ({ ...prev, switchingTurns: false }));
      }, 1200);
      return () => clearTimeout(timer);
    }
  }, [state.switchingTurns]);

  const inGame = state.mode === 'puzzle' || state.mode === 'sandbox';

  // Chrome positions per orientation.
  const headerMidY = header.y + header.height * 0.52;
  const petPos = side
    ? { x: side.x + side.width / 2, y: side.y + 96 }
    : { x: vw - 56, y: headerMidY };
  const homePos = side
    ? { x: side.x + side.width / 2, y: side.y + side.height - 72 }
    : { x: 56, y: footer.y + footer.height * 0.5 };
  const boardCenterX = board.x + board.width / 2;

  return (
    <Stage width={vw} height={vh}>
      <Layer>
        <Rect x={0} y={0} width={vw} height={vh} {...verticalGradient(PALETTE.gameGradient, vw, vh)} />

        {state.mode === 'home' && (
          <FadeIn><HomeScreen
            stageWidth={vw}
            stageHeight={vh}
            progress={progress}
            onNavigate={(t) => setState(prev => ({ ...prev, mode: t }))}
            onLesson={(p) => setState(prev => ({ ...prev, activePiece: p, mode: 'lesson' }))}
          /></FadeIn>
        )}

        {state.mode === 'lesson' && (
          <FadeIn><LessonScreen
            piece={state.activePiece}
            onHome={() => setState(prev => ({ ...prev, mode: 'home' }))}
            onPlayPuzzle={(p) => handleStartGame('solo', [], 'puzzle', p)}
            onFreePlay={(p) => handleStartGame('solo', [], 'sandbox', p)}
          /></FadeIn>
        )}

        {state.mode === 'setup' && (
          <FadeIn><PlayerSelect
            stageWidth={vw}
            stageHeight={vh}
            unlockedPieces={progress.unlockedPieces}
            onStart={handleStartGame}
            onBack={() => setState(prev => ({ ...prev, mode: 'home' }))}
          /></FadeIn>
        )}

        {state.mode === 'duo-setup' && (
          <FadeIn><BattleSetup
            stageWidth={vw}
            stageHeight={vh}
            unlockedPieces={progress.unlockedPieces}
            onStart={(p1, p2) => { setBattlePieces({ p1, p2 }); setState(prev => ({ ...prev, mode: 'battle' })); }}
            onBack={() => setState(prev => ({ ...prev, mode: 'home' }))}
          /></FadeIn>
        )}

        {state.mode === 'battle' && (
          <FadeIn><BattleScreen
            p1Piece={battlePieces.p1}
            p2Piece={battlePieces.p2}
            onHome={() => setState(prev => ({ ...prev, mode: 'home' }))}
          /></FadeIn>
        )}

        {inGame && (
          <Group>
            <Board board={board} square={square} boardSize={BOARD_SIZE} />

            {state.mode === 'sandbox' && collectibles.map((c) => (
              <Collectible
                key={`${c.pos.row}-${c.pos.col}-${c.treat}`}
                pos={c.pos}
                treatIndex={c.treat}
                board={board}
                square={square}
              />
            ))}

            {currentPuzzle && !state.celebrating && (
              <Star pos={currentPuzzle.target} board={board} square={square} />
            )}

            {state.showHint && hintPath.length > 0 && (
              <HintPath path={hintPath} board={board} square={square} />
            )}

            {dragging && (
              <MoveIndicators validMoves={validMoves} board={board} square={square} />
            )}

            {!state.celebrating && (
              <Piece
                piece={state.activePiece}
                pos={state.knightPos}
                board={board}
                square={square}
                onDragStart={handleDragStart}
                onDragEnd={(dx, dy) => handleMove(pointToSquare(board, square, dx, dy, BOARD_SIZE))}
              />
            )}

            {/* HEADER chrome */}
            {state.playerMode === 'duo' && state.mode === 'puzzle' && (
              <TurnBanner
                players={state.players}
                currentPlayerIndex={state.currentPlayerIndex}
                stageWidth={header.width}
                y={header.y + header.height * 0.28}
              />
            )}

            {state.mode === 'sandbox' && (
              <Group x={(side ? side.x + side.width / 2 : header.width / 2) - 70} y={side ? side.y + 150 : header.y + header.height * 0.5 - 30}>
                <Rect width={140} height={60} cornerRadius={30} fill="#FFFFFF"
                  shadowColor={PALETTE.cardShadow} shadowBlur={12} shadowOffsetY={3} />
                <Text text={`🍪 ${sandboxScore}`} fontSize={32} fontFamily={FONT} fontStyle="700"
                  fill={PALETTE.ink} width={140} height={60} align="center" verticalAlign="middle" listening={false} />
              </Group>
            )}

            <Pet stage={state.petStage} x={petPos.x} y={petPos.y} wiggle={petWiggle} />

            {/* FOOTER chrome: puzzle progress dots */}
            {state.mode === 'puzzle' && puzzles.length > 0 && (
              <Group x={boardCenterX - (puzzles.length * 26) / 2} y={footer.y + footer.height * 0.3}>
                {puzzles.map((_, i) => (
                  <Circle
                    key={i}
                    x={i * 26 + 8}
                    y={8}
                    radius={i === state.currentPuzzleIndex ? 9 : 7}
                    fill={i < state.currentPuzzleIndex ? PALETTE.success :
                          i === state.currentPuzzleIndex ? PALETTE.accent : '#E7DEF0'}
                  />
                ))}
              </Group>
            )}

            {/* Home button */}
            <Group
              x={homePos.x}
              y={homePos.y}
              onTap={() => setState(prev => ({ ...prev, mode: 'home' }))}
              onClick={() => setState(prev => ({ ...prev, mode: 'home' }))}
            >
              <Circle radius={34} fill="#FFFFFF" shadowColor={PALETTE.cardShadow} shadowBlur={12} shadowOffsetY={3} />
              <Text text="🏠" fontSize={32} offsetX={16} offsetY={18} listening={false} />
            </Group>
          </Group>
        )}

        {state.celebrating && (
          <Celebration stageWidth={vw} stageHeight={vh} onComplete={handleCelebrationComplete} />
        )}

        {state.switchingTurns && state.players.length >= 2 && (
          <Group>
            <Rect x={0} y={0} width={vw} height={vh} fill={PALETTE.scrim} />
            <Text
              text={`${['🦋','🌟','🐱','🐰'][state.players[state.currentPlayerIndex].avatarIndex]}`}
              fontSize={80}
              x={vw / 2 - 40}
              y={vh / 2 - 50}
              listening={false}
            />
          </Group>
        )}

        {state.justUnlocked && (
          <UnlockCelebration
            piece={state.justUnlocked}
            stageWidth={vw}
            stageHeight={vh}
            onComplete={handleUnlockDismiss}
          />
        )}
      </Layer>
    </Stage>
  );
}
