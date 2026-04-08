import { Stage, Layer, Rect, Text, Group } from 'react-konva';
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
import { getValidMoves, isValidMove, findShortestPath, posEqual } from '../logic/pieces';
import type { Position, PieceType } from '../logic/pieces';
import { generatePuzzleSet } from '../logic/puzzleGenerator';
import type { GeneratedPuzzle } from '../logic/puzzleGenerator';
import { INITIAL_STATE, loadProgress, saveProgress, checkUnlock } from '../state/gameState';
import type { GameState, PlayerMode, SavedProgress } from '../state/gameState';
import { BOARD_SIZE, BOARD_PX, COLORS, PET_THRESHOLDS } from '../constants';
import {
  playMoveSound, playBounceSound, playCelebrationSound,
  playTurnSwitchSound, playEggWiggleSound, playHatchSound, playPickupSound,
} from '../audio/sounds';

const PUZZLES_PER_SESSION = 8;

function useWindowSize() {
  const [size, setSize] = useState({ width: window.innerWidth, height: window.innerHeight });
  useEffect(() => {
    const onResize = () => setSize({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return size;
}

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
  const { width: winW, height: winH } = useWindowSize();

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

  // Responsive sizing
  const maxBoardSize = Math.min(winW - 40, winH - 180);
  const scale = maxBoardSize / BOARD_PX;
  const stageWidth = winW;
  const stageHeight = winH;
  const boardOffsetX = (stageWidth / scale - BOARD_PX) / 2;
  const boardOffsetY = 80 / scale;

  const currentPuzzle = state.mode === 'puzzle' && puzzles.length > 0
    ? puzzles[state.currentPuzzleIndex] ?? null
    : null;

  const hintPath = useMemo(() => {
    if (!currentPuzzle || !state.showHint) return [];
    return findShortestPath(state.knightPos, currentPuzzle.target, state.activePiece);
  }, [currentPuzzle, state.showHint, state.knightPos, state.activePiece]);

  // Helper to update progress and check for unlock
  const updateProgress = useCallback((updater: (prev: SavedProgress) => SavedProgress) => {
    setProgress(prev => {
      const next = updater(prev);
      saveProgress(next);
      return next;
    });
  }, []);

  const handleDragStart = useCallback(() => {
    setDragging(true);
    setValidMoves(getValidMoves(state.knightPos, state.activePiece));
    playPickupSound();
  }, [state.knightPos, state.activePiece]);

  const handleDragEnd = useCallback((row: number, col: number) => {
    setDragging(false);
    setValidMoves([]);
    const target: Position = { row, col };

    if (row < 0 || row > 7 || col < 0 || col > 7 || !isValidMove(state.knightPos, target, state.activePiece)) {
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

        // Update progress
        updateProgress(prev => {
          const pp = { ...(prev.pieceProgress[state.activePiece] || { cookiesCollected: 0, puzzlesCompleted: 0 }) };
          pp.cookiesCollected++;
          const next = {
            ...prev,
            totalPuzzlesCompleted: prev.totalPuzzlesCompleted + 1,
            pieceProgress: { ...prev.pieceProgress, [state.activePiece]: pp },
          };
          // Pet evolution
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

          // Check unlock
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

        // Update progress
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

    if (currentPuzzle && row === currentPuzzle.target.row && col === currentPuzzle.target.col) {
      playCelebrationSound();
    }
  }, [state.knightPos, state.mode, state.activePiece, currentPuzzle, collectibles, sandboxScore, progress, updateProgress]);

  const handleCelebrationComplete = useCallback(() => {
    setState(prev => {
      const next = { ...prev, celebrating: false };
      const nextPuzzleIndex = prev.currentPuzzleIndex + 1;

      if (nextPuzzleIndex >= puzzles.length) {
        // Check unlock at end of round
        const unlocked = checkUnlock(progress, prev.activePiece);
        if (unlocked) {
          next.justUnlocked = unlocked;
        }

        const newPuzzles = generatePuzzleSet(PUZZLES_PER_SESSION, prev.activePiece);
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
        // Add to unlocked pieces
        setProgress(p => {
          const next = {
            ...p,
            unlockedPieces: [...p.unlockedPieces, prev.justUnlocked!],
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
      const newPuzzles = generatePuzzleSet(PUZZLES_PER_SESSION, piece);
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

  return (
    <Stage width={stageWidth} height={stageHeight}>
      <Layer>
        <Rect x={0} y={0} width={stageWidth} height={stageHeight} fill={COLORS.background} />

        {state.mode === 'menu' || state.mode === 'player-select' ? (
          <PlayerSelect
            stageWidth={stageWidth}
            stageHeight={stageHeight}
            unlockedPieces={progress.unlockedPieces}
            onStart={handleStartGame}
          />
        ) : (
          <Group scaleX={scale} scaleY={scale}>
            {state.playerMode === 'duo' && state.mode === 'puzzle' && (
              <TurnBanner
                players={state.players}
                currentPlayerIndex={state.currentPlayerIndex}
                stageWidth={stageWidth / scale}
                y={15 / scale}
              />
            )}

            {state.mode === 'sandbox' && (
              <Group x={20 / scale} y={20 / scale}>
                <Text text={`🍪 ${sandboxScore}`} fontSize={28} listening={false} />
              </Group>
            )}

            <Board offsetX={boardOffsetX} offsetY={boardOffsetY} />

            {state.mode === 'sandbox' && collectibles.map((c) => (
              <Collectible
                key={`${c.pos.row}-${c.pos.col}-${c.treat}`}
                pos={c.pos}
                treatIndex={c.treat}
                offsetX={boardOffsetX}
                offsetY={boardOffsetY}
              />
            ))}

            {currentPuzzle && !state.celebrating && (
              <Star pos={currentPuzzle.target} offsetX={boardOffsetX} offsetY={boardOffsetY} />
            )}

            {state.showHint && hintPath.length > 0 && (
              <HintPath path={hintPath} offsetX={boardOffsetX} offsetY={boardOffsetY} />
            )}

            {dragging && (
              <MoveIndicators validMoves={validMoves} offsetX={boardOffsetX} offsetY={boardOffsetY} />
            )}

            {!state.celebrating && (
              <Piece
                piece={state.activePiece}
                pos={state.knightPos}
                offsetX={boardOffsetX}
                offsetY={boardOffsetY}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
              />
            )}

            <Pet
              stage={state.petStage}
              x={(stageWidth / scale) - 70}
              y={20 / scale}
              wiggle={petWiggle}
            />

            {state.mode === 'puzzle' && puzzles.length > 0 && (
              <Group x={boardOffsetX} y={boardOffsetY + BOARD_PX + 15}>
                {puzzles.map((_, i) => (
                  <Rect
                    key={i}
                    x={i * 25 + (BOARD_PX - puzzles.length * 25) / 2}
                    y={0}
                    width={16}
                    height={16}
                    cornerRadius={8}
                    fill={i < state.currentPuzzleIndex ? COLORS.validMove :
                          i === state.currentPuzzleIndex ? COLORS.sparkle : '#ddd'}
                  />
                ))}
              </Group>
            )}

            {/* Back to menu */}
            <Group
              x={boardOffsetX - 5}
              y={boardOffsetY + BOARD_PX + 40}
              onTap={() => setState(prev => ({ ...prev, mode: 'menu' }))}
              onClick={() => setState(prev => ({ ...prev, mode: 'menu' }))}
            >
              <Rect width={50} height={40} fill="rgba(0,0,0,0.08)" cornerRadius={12} />
              <Text text="◀" fontSize={20} x={17} y={9} listening={false} />
            </Group>
          </Group>
        )}

        {state.celebrating && (
          <Celebration
            stageWidth={stageWidth}
            stageHeight={stageHeight}
            onComplete={handleCelebrationComplete}
          />
        )}

        {state.switchingTurns && state.players.length >= 2 && (
          <Group>
            <Rect x={0} y={0} width={stageWidth} height={stageHeight} fill="rgba(0,0,0,0.3)" />
            <Text
              text={`${['🦋','🌟','🐱','🐰'][state.players[state.currentPlayerIndex].avatarIndex]}`}
              fontSize={80}
              x={stageWidth / 2 - 40}
              y={stageHeight / 2 - 50}
              listening={false}
            />
          </Group>
        )}

        {state.justUnlocked && (
          <UnlockCelebration
            piece={state.justUnlocked}
            stageWidth={stageWidth}
            stageHeight={stageHeight}
            onComplete={handleUnlockDismiss}
          />
        )}
      </Layer>
    </Stage>
  );
}
