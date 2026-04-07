import { Stage, Layer, Rect, Text, Group } from 'react-konva';
import { useState, useCallback, useEffect, useMemo } from 'react';
import { Board } from './Board';
import { Knight } from './Knight';
import { MoveIndicators } from './MoveIndicators';
import { Star } from './Star';
import { HintPath } from './HintPath';
import { Celebration } from './Celebration';
import { Pet } from './Pet';
import { TurnBanner } from './TurnBanner';
import { PlayerSelect } from './PlayerSelect';
import { getValidMoves, isValidMove, findShortestPath } from '../logic/knightMoves';
import type { Position } from '../logic/knightMoves';
import { PUZZLES } from '../data/puzzles';
import { INITIAL_STATE, loadPetProgress, savePetProgress } from '../state/gameState';
import type { GameState, PlayerMode } from '../state/gameState';
import { BOARD_PX, COLORS, PET_THRESHOLDS } from '../constants';
import {
  playMoveSound, playBounceSound, playCelebrationSound,
  playTurnSwitchSound, playEggWiggleSound, playHatchSound, playPickupSound,
} from '../audio/sounds';

function useWindowSize() {
  const [size, setSize] = useState({ width: window.innerWidth, height: window.innerHeight });
  useEffect(() => {
    const onResize = () => setSize({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return size;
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

  // Responsive sizing
  const maxBoardSize = Math.min(winW - 40, winH - 180);
  const scale = maxBoardSize / BOARD_PX;
  const stageWidth = winW;
  const stageHeight = winH;
  const boardOffsetX = (stageWidth / scale - BOARD_PX) / 2;
  const boardOffsetY = 80 / scale;

  const currentPuzzle = state.mode === 'puzzle' ? PUZZLES[state.currentPuzzleIndex] : null;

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

    if (!isValidMove(state.knightPos, target)) {
      playBounceSound();
      return;
    }

    playMoveSound();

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

    // Celebration sound
    if (currentPuzzle && row === currentPuzzle.target.row && col === currentPuzzle.target.col) {
      playCelebrationSound();
    }
  }, [state.knightPos, currentPuzzle]);

  const handleCelebrationComplete = useCallback(() => {
    setState(prev => {
      const next = { ...prev, celebrating: false };
      const nextPuzzleIndex = prev.currentPuzzleIndex + 1;

      if (nextPuzzleIndex >= PUZZLES.length) {
        // All puzzles done — back to menu
        next.mode = 'menu';
        next.currentPuzzleIndex = 0;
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
      next.knightPos = PUZZLES[nextPuzzleIndex].start;
      next.wrongAttempts = 0;
      next.showHint = false;

      return next;
    });

    // Trigger pet wiggle
    setPetWiggle(true);
    setTimeout(() => setPetWiggle(false), 600);
  }, []);

  const handleStartGame = useCallback((mode: PlayerMode, avatarIndices: number[]) => {
    const players = avatarIndices.map(i => ({ avatarIndex: i, puzzlesCompleted: 0 }));
    const pet = loadPetProgress();
    setState({
      ...INITIAL_STATE,
      mode: 'puzzle',
      playerMode: mode,
      players,
      currentPlayerIndex: 0,
      knightPos: PUZZLES[0].start,
      totalPuzzlesCompleted: pet.totalPuzzlesCompleted,
      petStage: pet.petStage,
    });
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
            {state.playerMode === 'duo' && (
              <TurnBanner
                players={state.players}
                currentPlayerIndex={state.currentPlayerIndex}
                stageWidth={stageWidth / scale}
                y={15 / scale}
              />
            )}

            {/* Board */}
            <Board offsetX={boardOffsetX} offsetY={boardOffsetY} />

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
                isDragging={dragging}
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
            {state.mode === 'puzzle' && (
              <Group x={boardOffsetX} y={boardOffsetY + BOARD_PX + 15}>
                {PUZZLES.map((_, i) => (
                  <Rect
                    key={i}
                    x={i * 30 + (BOARD_PX - PUZZLES.length * 30) / 2}
                    y={0}
                    width={20}
                    height={20}
                    cornerRadius={10}
                    fill={i < state.currentPuzzleIndex ? COLORS.validMove :
                          i === state.currentPuzzleIndex ? COLORS.sparkle : '#ddd'}
                  />
                ))}
              </Group>
            )}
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
