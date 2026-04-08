import { Stage, Layer, Rect, Text, Group } from 'react-konva';
import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { Board } from './Board';
import { Knight } from './Knight';
import { MoveIndicators } from './MoveIndicators';
import { Star } from './Star';
import { HintPath } from './HintPath';
import { Celebration } from './Celebration';
import { Collectible } from './Collectible';
import { Pet } from './Pet';
import { TurnBanner } from './TurnBanner';
import { PlayerSelect } from './PlayerSelect';
import { getValidMoves, isValidMove, findShortestPath, posEqual } from '../logic/knightMoves';
import type { Position } from '../logic/knightMoves';
import { generatePuzzleSet, generateSinglePuzzle } from '../logic/puzzleGenerator';
import type { GeneratedPuzzle } from '../logic/puzzleGenerator';
import { INITIAL_STATE, loadPetProgress, savePetProgress } from '../state/gameState';
import type { GameState, PlayerMode } from '../state/gameState';
import { BOARD_SIZE, BOARD_PX, SQUARE_SIZE, COLORS, PET_THRESHOLDS } from '../constants';
import {
  playMoveSound, playBounceSound, playCelebrationSound,
  playTurnSwitchSound, playEggWiggleSound, playHatchSound, playPickupSound,
} from '../audio/sounds';

const PUZZLES_PER_SESSION = 8; // more puzzles per round now

function useWindowSize() {
  const [size, setSize] = useState({ width: window.innerWidth, height: window.innerHeight });
  useEffect(() => {
    const onResize = () => setSize({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return size;
}

// Generate random collectible positions (not on the knight's square)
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
  const [state, setState] = useState<GameState>(() => {
    const pet = loadPetProgress();
    return { ...INITIAL_STATE, ...pet };
  });
  const [dragging, setDragging] = useState(false);
  const [validMoves, setValidMoves] = useState<Position[]>([]);
  const [petWiggle, setPetWiggle] = useState(false);

  // Dynamic puzzles
  const [puzzles, setPuzzles] = useState<GeneratedPuzzle[]>([]);

  // Sandbox collectibles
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
    return findShortestPath(state.knightPos, currentPuzzle.target);
  }, [currentPuzzle, state.showHint, state.knightPos]);

  const handleDragStart = useCallback(() => {
    setDragging(true);
    setValidMoves(getValidMoves(state.knightPos));
    playPickupSound();
  }, [state.knightPos]);

  const handleDragEnd = useCallback((row: number, col: number) => {
    setDragging(false);
    setValidMoves([]);
    const target: Position = { row, col };

    if (row < 0 || row > 7 || col < 0 || col > 7 || !isValidMove(state.knightPos, target)) {
      playBounceSound();
      return;
    }

    playMoveSound();

    // Sandbox: check if we landed on a collectible
    if (state.mode === 'sandbox') {
      const hitIndex = collectibles.findIndex(c => posEqual(c.pos, target));
      if (hitIndex >= 0) {
        playCelebrationSound();
        setSandboxScore(prev => prev + 1);
        setCollectibles(prev => {
          const next = prev.filter((_, i) => i !== hitIndex);
          // Spawn a new one to replace it
          const used = new Set(next.map(c => `${c.pos.row},${c.pos.col}`));
          used.add(`${target.row},${target.col}`);
          let newPos: Position;
          do {
            newPos = {
              row: Math.floor(Math.random() * BOARD_SIZE),
              col: Math.floor(Math.random() * BOARD_SIZE),
            };
          } while (used.has(`${newPos.row},${newPos.col}`));
          return [...next, { pos: newPos, treat: Math.floor(Math.random() * 8) }];
        });

        // Pet progress in sandbox too
        setState(prev => {
          const newTotal = prev.totalPuzzlesCompleted + 1;
          const newPetStage = PET_THRESHOLDS.reduce((stage, threshold, i) =>
            newTotal >= threshold ? i : stage, 0);
          if (newPetStage > prev.petStage) {
            setTimeout(() => playHatchSound(), 300);
          } else {
            setTimeout(() => playEggWiggleSound(), 200);
          }
          savePetProgress(newTotal, newPetStage);
          return { ...prev, knightPos: target, totalPuzzlesCompleted: newTotal, petStage: newPetStage };
        });
        setPetWiggle(true);
        setTimeout(() => setPetWiggle(false), 600);
        return;
      }
    }

    setState(prev => {
      const next = { ...prev, knightPos: target, wrongAttempts: 0, showHint: false };

      // Check puzzle completion
      if (prev.mode === 'puzzle' && currentPuzzle &&
          target.row === currentPuzzle.target.row && target.col === currentPuzzle.target.col) {
        next.celebrating = true;
        next.totalPuzzlesCompleted = prev.totalPuzzlesCompleted + 1;

        // Update pet stage
        const newPetStage = PET_THRESHOLDS.reduce((stage, threshold, i) =>
          next.totalPuzzlesCompleted >= threshold ? i : stage, 0);
        if (newPetStage > prev.petStage) {
          next.petStage = newPetStage;
          setTimeout(() => playHatchSound(), 500);
        } else {
          setTimeout(() => playEggWiggleSound(), 300);
        }
        savePetProgress(next.totalPuzzlesCompleted, next.petStage);

        // Update current player's puzzle count
        if (prev.players.length > 0) {
          next.players = [...prev.players];
          next.players[prev.currentPlayerIndex] = {
            ...next.players[prev.currentPlayerIndex],
            puzzlesCompleted: next.players[prev.currentPlayerIndex].puzzlesCompleted + 1,
          };
        }
      } else if (prev.mode === 'puzzle') {
        // Wrong square in puzzle mode (valid knight move but not the target)
        const newAttempts = prev.wrongAttempts + 1;
        next.wrongAttempts = newAttempts;
        if (newAttempts >= 5) {
          next.showHint = true;
        }
      }

      return next;
    });

    // Celebration sound for puzzle mode
    if (currentPuzzle && row === currentPuzzle.target.row && col === currentPuzzle.target.col) {
      playCelebrationSound();
    }
  }, [state.knightPos, state.mode, currentPuzzle, collectibles]);

  const handleCelebrationComplete = useCallback(() => {
    setState(prev => {
      const next = { ...prev, celebrating: false };
      const nextPuzzleIndex = prev.currentPuzzleIndex + 1;

      if (nextPuzzleIndex >= puzzles.length) {
        // All puzzles done — generate a fresh set and continue
        const newPuzzles = generatePuzzleSet(PUZZLES_PER_SESSION);
        setPuzzles(newPuzzles);
        next.currentPuzzleIndex = 0;
        next.knightPos = newPuzzles[0].start;
        next.wrongAttempts = 0;
        next.showHint = false;

        // Still switch turns in duo
        if (prev.playerMode === 'duo' && prev.players.length === 2) {
          next.switchingTurns = true;
          next.currentPlayerIndex = prev.currentPlayerIndex === 0 ? 1 : 0;
          playTurnSwitchSound();
        }
        return next;
      }

      // Duo mode — switch turns
      if (prev.playerMode === 'duo' && prev.players.length === 2) {
        next.switchingTurns = true;
        next.currentPlayerIndex = prev.currentPlayerIndex === 0 ? 1 : 0;
        playTurnSwitchSound();
      }

      // Next puzzle
      next.currentPuzzleIndex = nextPuzzleIndex;
      next.knightPos = puzzles[nextPuzzleIndex].start;
      next.wrongAttempts = 0;
      next.showHint = false;

      return next;
    });

    // Trigger pet wiggle
    setPetWiggle(true);
    setTimeout(() => setPetWiggle(false), 600);
  }, [puzzles]);

  const handleStartGame = useCallback((mode: PlayerMode, avatarIndices: number[], gameMode: 'puzzle' | 'sandbox') => {
    const players = avatarIndices.map(i => ({ avatarIndex: i, puzzlesCompleted: 0 }));
    const pet = loadPetProgress();

    if (gameMode === 'sandbox') {
      const startPos: Position = { row: 4, col: 3 };
      const items = spawnCollectibles(startPos, 5);
      setCollectibles(items);
      setSandboxScore(0);
      setState({
        ...INITIAL_STATE,
        mode: 'sandbox',
        playerMode: mode,
        players,
        currentPlayerIndex: 0,
        knightPos: startPos,
        totalPuzzlesCompleted: pet.totalPuzzlesCompleted,
        petStage: pet.petStage,
      });
    } else {
      const newPuzzles = generatePuzzleSet(PUZZLES_PER_SESSION);
      setPuzzles(newPuzzles);
      setState({
        ...INITIAL_STATE,
        mode: 'puzzle',
        playerMode: mode,
        players,
        currentPlayerIndex: 0,
        knightPos: newPuzzles[0].start,
        totalPuzzlesCompleted: pet.totalPuzzlesCompleted,
        petStage: pet.petStage,
      });
    }
  }, []);

  // Turn switch overlay auto-dismiss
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
      <Layer scaleX={1} scaleY={1}>
        {/* Background */}
        <Rect x={0} y={0} width={stageWidth} height={stageHeight} fill={COLORS.background} />

        {state.mode === 'menu' || state.mode === 'player-select' ? (
          <PlayerSelect
            stageWidth={stageWidth}
            stageHeight={stageHeight}
            onStart={handleStartGame}
          />
        ) : (
          <Group scaleX={scale} scaleY={scale}>
            {/* Turn banner for duo mode */}
            {state.playerMode === 'duo' && state.mode === 'puzzle' && (
              <TurnBanner
                players={state.players}
                currentPlayerIndex={state.currentPlayerIndex}
                stageWidth={stageWidth / scale}
                y={15 / scale}
              />
            )}

            {/* Sandbox score */}
            {state.mode === 'sandbox' && (
              <Group x={20 / scale} y={20 / scale}>
                <Text text={`🍪 ${sandboxScore}`} fontSize={28} listening={false} />
              </Group>
            )}

            {/* Board */}
            <Board offsetX={boardOffsetX} offsetY={boardOffsetY} />

            {/* Sandbox collectibles */}
            {state.mode === 'sandbox' && collectibles.map((c, i) => (
              <Collectible
                key={`${c.pos.row}-${c.pos.col}-${c.treat}`}
                pos={c.pos}
                treatIndex={c.treat}
                offsetX={boardOffsetX}
                offsetY={boardOffsetY}
              />
            ))}

            {/* Star target in puzzle mode */}
            {currentPuzzle && !state.celebrating && (
              <Star pos={currentPuzzle.target} offsetX={boardOffsetX} offsetY={boardOffsetY} />
            )}

            {/* Hint path */}
            {state.showHint && hintPath.length > 0 && (
              <HintPath path={hintPath} offsetX={boardOffsetX} offsetY={boardOffsetY} />
            )}

            {/* Valid move indicators */}
            {dragging && (
              <MoveIndicators validMoves={validMoves} offsetX={boardOffsetX} offsetY={boardOffsetY} />
            )}

            {/* Knight */}
            {!state.celebrating && (
              <Knight
                pos={state.knightPos}
                offsetX={boardOffsetX}
                offsetY={boardOffsetY}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
              />
            )}

            {/* Pet */}
            <Pet
              stage={state.petStage}
              x={(stageWidth / scale) - 70}
              y={20 / scale}
              wiggle={petWiggle}
            />

            {/* Puzzle progress dots */}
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

            {/* Back to menu button */}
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

        {/* Celebration overlay */}
        {state.celebrating && (
          <Celebration
            stageWidth={stageWidth}
            stageHeight={stageHeight}
            onComplete={handleCelebrationComplete}
          />
        )}

        {/* Turn switch overlay */}
        {state.switchingTurns && state.players.length >= 2 && (
          <Group>
            <Rect
              x={0} y={0}
              width={stageWidth} height={stageHeight}
              fill="rgba(0,0,0,0.3)"
            />
            <Text
              text={`${['🦋','🌟','🐱','🐰'][state.players[state.currentPlayerIndex].avatarIndex]}`}
              fontSize={80}
              x={stageWidth / 2 - 40}
              y={stageHeight / 2 - 50}
              listening={false}
            />
          </Group>
        )}
      </Layer>
    </Stage>
  );
}
