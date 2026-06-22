# HorseyMoves — DESIGN.md

> **North star:** A warm, hand-felt *storybook chess world* where every piece is a living, squishy little friend. A parent hands an iPad to a 4–10-year-old (including pre-readers) and they learn to move chess pieces, then play a real shared game against their sibling — with zero reading, no losing screens, and a pet that grows with every success.

This document is the single source of truth. Where the four expert inputs conflicted, the decisions below are final. The most important resolved conflicts are called out in **§0**.

---

## 0. Resolved Decisions (read this first)

These are the conflicts between the curriculum, art, structure, and engineering inputs, and how we settle them:

1. **Board size: 5×5 for learning/duel, 8×8 only for free-roam puzzles.** The curriculum's lessons, Treat Race, and Crown Duel all assume a small board a kid can take in at once. The repo hardcodes `BOARD_SIZE = 8`. **Decision:** make board size a *per-screen parameter* (`boardSize`), defaulting lessons + two-player + early puzzles to **5×5**, keeping legacy 8×8 puzzle/sandbox available as "big board" later. This is the single most important refactor (see Roadmap #2).

2. **Teaching order vs. unlock order.** Curriculum teaches **Rook→Bishop→Queen→King→Knight** (motor difficulty); existing code unlocks **Knight→Rook→Bishop→Queen→King**. **Decision:** the *map/lesson learning order is Rook-first* (`LEARN_ORDER`), but **Horsey the knight remains the mascot/guide** who narrates every lesson. The knight is taught **last** as "the tricky magic move." We keep a separate `PIECE_ORDER` (data/unlock gates) and add `LEARN_ORDER` (curriculum sequence). The map renders in `LEARN_ORDER`.

3. **Two currencies.** ⭐ **Stars** = skill, gate piece/world unlocks. 🍪 **Treats** = effort, feed the pet, earned from *everything including losing*. The current single `totalPuzzlesCompleted` blob is split into these two. Effort is never punished.

4. **Pieces become characters, not bare emoji.** Keep the emoji (🐴🏰🧙👑🤴) but float them on a drawn "blob body" (squircle + belly gradient + eyes + smile + contact shadow). This is the headline visual upgrade and is fully Konva-buildable.

5. **Duo mode is rebuilt as a real shared board.** The current "duo = two alternating solos" is deleted. The twins get **one board, one shared goal, a visible turn-token**, with two tiers: **Treat Race** (no capture, first to 5 treats) and **Crown Duel** (capture, grab the crown). Ship Treat Race first.

6. **Home is an adventure-map hub, not a button menu.** Every flow launches from and returns to it. The eng input's "button grid home" is an acceptable *interim* (Roadmap #3) but the real deliverable is the winding-path island map (Roadmap #8).

7. **Sound stays Web Audio oscillators.** `howler` is installed but unused; we do **not** add audio files. Extend `src/audio/sounds.ts` with new oscillator cues (per-character signature tones, capture poof, turn whoosh).

---

## 1. Art Direction

**A warm, hand-felt storybook chess world — soft like felt toys, glowy like sunset, alive like a Saturday-morning cartoon.** Nothing is flat. Every character breathes, blinks, and bobs. The board has a beveled wooden frame and pieces cast soft contact shadows.

### Pieces are CHARACTERS (the core visual build)
Each piece = a drawn body, not a glyph:
- **Body:** rounded `Rect` (`cornerRadius` ~ squareSize*0.32), sized ~**78%** of the square, centered.
- **Belly:** `fillLinearGradientStartPoint`/`EndPoint` + `fillLinearGradientColorStops` using the piece's signature light→base colors (see §2).
- **Shadow (sits on board):** `shadowColor="rgba(40,30,60,0.28)"`, `shadowBlur=8`, `shadowOffsetY=4`.
- **Eyes:** two `Circle` (dark ink `#3A2E4D`), spaced ~30% apart; blink = squash to a 2px line for 120ms.
- **Smile:** `Line` with `tension={0.6}`, ink stroke, gentle upward curve.
- **Emoji motif on top:** the existing emoji floated as chest crest/hat (🐴 = Horsey's mane-crest, 🏰 = Tower's body emblem, 👑 literally crowns the Queen). `fontSize ≈ squareSize*0.42`, positioned upper-center.

This reads premium-cute (Sago Mini) while reusing shipped emoji. Implement as a new `<CharacterPiece>` that *replaces the Text-only render inside `Piece.tsx`* (keep the drag wiring).

---

## 2. Color Palette (exact hex — replaces `constants.ts` COLORS)

The current palette (`#FFF3B0` light / `#7EC8E3` dark / `#F0E6FF` bg) is replaced wholesale by the warmer system below. Put this in a new `src/theme.ts` (single import surface); keep `COLORS` re-exporting from it for back-compat during migration.

**Backgrounds (vertical soft gradients):**
- Sky (home/menu): `#FFF3E0` → `#FFE0EC` → `#E6F0FF` (3-stop peach→pink→sky)
- In-game canvas: `#FBF7F0` → `#F3E9DA` (warm cream — board pops)
- Modal scrim: `rgba(40, 30, 60, 0.42)`

**Board:**
- Light square: `#FFE8C2` · Dark square: `#E8A86B` (honey caramel, NOT brown/green)
- Frame bevel: `#B9743C` outer, `#D98E54` inner highlight
- Target ⭐ glow: `#FFD23F`
- Legal-move shimmer: `#7ED0A0` @ 55% opacity

**Brand & UI:**
- Primary (buttons/brand): `#FF6F91` · pressed `#E85A7C`
- Secondary: `#5BC0EB` · Accent: `#FFB627`
- Success: `#3DDC84` · confetti mix: `#FF6F91 #FFB627 #5BC0EB #9B6DFF #3DDC84`
- Sparkle (new unlock): `#FFD23F` core white
- Ink (only text color): `#3A2E4D` (never pure black)
- **Player tints:** Player 1 (top) `#FF6F91` pink · Player 2 (bottom) `#5BC0EB` blue (board tints faintly toward the active player)

**Per-character body gradients (light→base):**
| Character | Light | Base |
|---|---|---|
| Horsey (knight) | `#FFE08A` | `#FFB627` |
| Tower (rook) | `#B7C6FF` | `#6C7BE0` |
| Wizard (bishop) | `#D6BBFF` | `#9B6DFF` |
| Queen | `#FFC0DA` | `#FF6F91` |
| King | `#A8E6CF` | `#3DDC84` |

Store these on `PIECE_INFO` in `pieces.ts` as `signatureLight` / `signatureBase`.

---

## 3. Typography

**Font: Fredoka** (Google Fonts, weights 400/500/600/700), fallback **Baloo 2**. Load via `<link rel="preload">` in `index.html`; pass `fontFamily="Fredoka"` to **every** Konva `Text`. Preload before first canvas paint to avoid FOUT (Konva does not reflow on font load).

**Type scale (px @1x, scales with stage):**
- Display "Yay!": 64 / 700 · Title (screen name): 40 / 600 · Character name: 26 / 600
- Button label: 28 / 600 · Body/hint: 22 / 500 · Badge counter: 24 / 700

Text is **minimal and always icon-paired** for pre-readers. Gameplay shows almost no text — numbers, stars, faces. Names appear only on lesson/select screens.

---

## 4. Motion Language (exact timings)

Default entrance easing `Konva.Easings.BackEaseOut`; moves `EaseInOut`. Only shimmer loops are linear.

- **Pickup:** scale `1.0→1.12`, shadowBlur `8→18`, offsetY `4→12`. 140ms BackEaseOut. Held bob ±3px / 900ms yoyo.
- **Legal-move shimmer:** `#7ED0A0` `Circle` opacity `0.25↔0.6` + scale `0.9↔1.05`, 1100ms sine yoyo, **staggered 60ms** so they ripple outward.
- **Move:** travel with slight arc (tween x/y + −16px mid-path y dip), 320ms EaseInOut, land with 90ms squash (scaleY `0.85→1.0`) + soft "tok" oscillator.
- **Capture poof:** captured char scale `1→1.25→0` + spin 20° over 220ms → expanding ring + 6 `✨`; rising sine 400→900Hz; piece flies to capturer's tray.
- **Celebration:** screen-wide confetti (gravity-fall 1.4s), pet 3-bounce hop, display text scales in BackEaseOut overshoot, chord arpeggio.
- **Screen transitions:** outgoing layer slides+fades 240ms EaseIn; incoming characters **drop in staggered 80ms** with BackEaseOut. No hard cuts.
- **Idle life:** every character breathes (scaleY ±2% / 2.5s yoyo), blinks (120ms every 4–7s randomized), occasional sway. The board is never static.
- **Button press:** scale `1→0.92` (80ms) → BackEaseOut back, color→pressed, soft "blip."
- **Turn handoff (2P):** turn-token avatar physically slides edge-to-edge with a "whoosh," board tint cross-fades 400ms.

---

## 5. Character Cast (each animation IS the movement lesson)

| Piece | Name | Personality | Color | Signature animation (= "watch how it moves") |
|---|---|---|---|---|
| 🏰 Rook | **Tower** | Sturdy, calm big sibling | Periwinkle `#6C7BE0` | **Steam-Slide:** glides in a straight line like a train, puff clouds at start/stop, low "choo." |
| 🧙 Bishop | **Wizard** | Curious, sparkly, mischievous | Violet `#9B6DFF` | **Twinkle-Glide:** slides diagonally leaving a fading sparkle trail, hat-tip, chimes. |
| 👑 Queen | **Queen** | Graceful showstopper | Rose `#FF6F91` | **Royal Swoosh:** sweeps any direction with a ribbon-streak + rotating crown shimmer. |
| 🤴 King | **King** | Gentle, wise, must be protected | Mint-jade `#3DDC84` | **Cozy Shuffle:** waddles one square; when threatened, worried wide-eye blink + heartbeat pulse (teaches "check"). |
| 🐴 Knight | **Horsey** (mascot/guide) | Bouncy, brave, goofy | Golden `#FFB627` | **The Hop-Hop:** crouches, springs in an L-arc, mane flaps, joyful "neigh-blip." |

Horsey narrates every lesson even though the knight is *learned last*.

---

## 6. Screen Architecture (hub-and-spoke; replaces flat GameMode)

Replace `GameMode = 'menu' | 'player-select' | 'puzzle' | 'sandbox'` with a screen tree driven by a `currentScreen` field + a lightweight `<ScreenRouter>` (NOT react-router — a switch on canvas).

```
SPLASH (2s) → WHO'S PLAYING (profile picker)
     │                    └── [+] add kid (pick animal+color = whole signup)
     ▼
  HOME / ADVENTURE MAP  ◄──────────── always return here
   │   │     │     │      │
   ▼   ▼     ▼     ▼      ▼
 LESSON PUZZLE FREE  PET   PLAY TOGETHER (campfire node, never locked)
  │     │     │   CORNER        │
  └──── CELEBRATION/REWARD ─────┴─► back to map (node lights up)

PARENT GATE: long-press corner gear → SETTINGS (sound, reset, add/remove kid)
```

`Screen = 'splash' | 'profiles' | 'home' | 'lesson' | 'puzzle' | 'sandbox' | 'duo-setup' | 'battle' | 'pet' | 'celebrate' | 'parent'`.

**Key rule:** a locked piece's map node opens its **Lesson**, not the puzzle. Lesson gates Puzzle per piece.

---

## 7. The HOME Adventure-Map

A winding path of island stepping-stones (a `Line`/curve + `Circle` nodes), scrollable vertically in portrait / horizontally in landscape, read bottom→top.

- **Each node = one piece's world** in `LEARN_ORDER` (Tower Hill 🏰 → Wizard Woods 🧙 → Queen's Court 👑 → King's Castle 🤴 → Horsey Meadow 🐴). A node clusters a lesson badge, 3–5 puzzle stars, and a free-play icon.
- **State by appearance, zero text:** unlocked = full color + idle bounce; **current/next = big pulsing glow ring + bouncing arrow** (the single answer to "what do I do next"); locked = grey silhouette + 🔒.
- **Progress fills the path:** completed nodes leave a glowing colored trail; the avatar token **physically walks** to the newest node on return.
- **Play Together** = a permanent campfire/tent node off to the side, color-distinct, never locked.
- The kid's **pet floats beside the avatar token**, tying reward into navigation.

---

## 8. Learning Curriculum Ladder (the build spine)

**Principles:** Show-don't-tell (moving picture → touch; text is fallback). One new idea per lesson. The board teaches itself (legal squares glow *before* the kid thinks). **Always end on a win** — no lesson can be failed; difficulty adapts down, never locks out. Wrong taps do **nothing bad** — they don't light up or gently wiggle; **no negative sound ever.**

**Stage 0 — The World (5×5, no pieces)**
- L0.1 The Board: tap squares → light + sparkle + xylophone note up the rows. Win: tap 5 squares.
- L0.2 Light & Dark: "tap the green ones," bloom like lily pads. Win: 3 same-color taps.

**Stage 1 — Meet the Pieces** (in `LEARN_ORDER`: Rook→Bishop→Queen→King→Knight). Each piece = identical 3-beat lesson so cognitive load goes entirely to the new movement shape:
1. **Meet** — character walks on, says its name (TTS/voice), strikes a pose. Auto-advances. Signature sound + idle anim.
2. **Watch** — piece auto-glides its legal squares leaving glowing trails (the signature animation from §5). Watch 2 demo moves.
3. **Try** — legal squares pulse; kid taps; piece tweens with a happy hop. 3 successful moves → confetti + per-piece sticker badge.

**Stage 2 — Go Somewhere** (reuses existing BFS puzzle engine, gated behind Stage 1): reach the ⭐ in 1→3 moves; legal squares pulse, path-to-star pulses brighter. Star pops into a treat for the pet.

**Stage 3 — Capturing** ("land on it = it's yours," never "attack/kill"):
- L3.1 Hungry Horsey: a 🍪 sits on a reachable square; move onto it → chomp → drops in basket. Same motor skill as "reach the star," only the story changes (one-line rule delta).
- L3.2 Pick the Tasty One: two cookies, only the reachable one wiggles. Capture 3.

**Stage 4 — There's Another Player**
- L4.1 Taking Turns: you + gentle bot; big YOUR TURN / HORSEY'S TURN banner, board tints toward whose turn. Taps during off-turn just shake gently.
- L4.2 Protect the King: king in danger flashes red + shakes, gentle siren, only king-saving moves light. Checkmate = king wobbles, can't move, takes a bow. The visual *is* the lesson — no notation.

**Stage 5 — A Real Tiny Game (Crown Quest):** 5×5, each side King + 2 pieces. Win = capture enemy king.

Define this declaratively in `src/logic/lessons.ts` as a `LessonStep[]` per piece so `<LessonScreen>` is a data-driven player.

---

## 9. Two-Player Pass-and-Play (the twins — headline feature)

One shared board, one shared goal, a visible turn-token. The iPad **never needs to be picked up or rotated mid-turn** — the turn-token + side-dimming do all the work. Parent toggles tiers.

**Tier A — Treat Race (~4–6, NO capturing of each other) — ship FIRST:**
- Shared 5×5 board, top tinted pink (P1 🦄), bottom blue (P2 🐉). Each kid has ONE already-learned piece.
- 🍪 treats scatter. **Win = first to collect 5 treats.** Pure parallel goal — nobody loses a piece, nobody cries.
- **Turn fairness:** a giant turn-token (active kid's avatar) sits center; the inactive side **dims** and literally cannot light a square; active player's legal squares pulse. After a move the token **slides** to the other side with a whoosh.
- **Anti-tears:** when one kid hits 4, a **bonus treat spawns nearer the trailing kid** (engineered closeness). No "you lost" screen — winner gets a crown, the other gets "Great racing!" + their own sticker. **Both pets grow.**

**Tier B — Crown Duel (~6+, real capturing):**
- Landing on the other kid's piece captures it (chomp poof → flies to your tray, framed as **"borrowed," returnable next game** to soften loss).
- **Win = capture the opponent's 👑 crown** (one special piece). Simpler than checkmate, instantly graspable.
- **Anti-frustration:** drag → see move **preview** → release to confirm; an always-available "oops/undo" before lift-off; 3-strike take-back per game.

**Phasing toward real chess:** Phase 1 = Treat Race + capture race (no check). Phase 2 = add check (king glows red). Phase 3 = checkmate/full game. **Ship Phase 1 only first.**

**Loser always earns treats. Two huge buttons after a game: Rematch · Home.**

---

## 10. iPad Layout (portrait + landscape)

Safe content frame inset **24pt** all edges; **44pt** top inset. Every tap target **≥ 72pt** (small hands). Generous breathing room — don't fill every pixel. Drive all of this from a `useScreenLayout()` hook returning `{ boardX, boardY, scale, orientation, regions }` per screen — never compute offsets inline (the current `boardOffsetX/Y` math at Game.tsx:74–79 moves here).

**Portrait (~1024×1366):** Header band (12% h): pet avatar + progress dots left, big round Home/Back (88pt) right. Board centered ~min(width−48, 64% h). Below: a **character stage-shelf** — active piece large (140pt) + name, flanked by Hint 💡 / Sound 🔊 (88pt round).

**Landscape (~1366×1024):** Three columns. **Left rail (22%):** character roster / lesson steps as big cards. **Center:** board maximized to height. **Right rail (22%):** the buddy — pet + progress + Hint/Sound stacked. This finally uses iPad width.

**Two-player:** board centered; **mirrored control bars top + bottom** (each kid's color, name, captured tray). Bottom kid's UI upright; **top kid's UI rotated 180°** (`rotation={180}` on the Konva Group) so each child reads their own side.

---

## 11. Progression & Rewards

- **Two currencies (§0.3):** ⭐ Stars gate worlds/pieces (skill, earned). 🍪 Treats feed the pet (effort, earned from everything incl. losing).
- **Reward stack on every win:** instant juice (confetti+sound) → treat drops, pet visibly eats/grows a notch → star lights on map node → occasional "new piece!" sparkle ceremony. Small-every-time + big-sometimes builds the loop.
- **Never punishing:** no timers, no score loss, no fail screen. Wrong moves bounce with a soft sound; hint path auto-appears (sooner for younger profiles). Re-walk to earlier nodes anytime to farm treats.
- **Pet evolution** (extend `PET_STAGES`/`PET_THRESHOLDS`): keep egg→baby→grown arc; the **first hatch is front-loaded** as the 90-second onboarding hook.
- **Come back tomorrow:** pet shows hungry/sleepy after ~a day; a **once-a-day surprise egg / daily treat** on the map. One free reward on open = the retention hook for this age.

**Onboarding (first 90s):** Splash → "Who's playing?" with one wiggling empty avatar → tap to pick (no typing) → map appears with only the first lesson lit + giant bouncing arrow → Lesson: Horsey says hi, "watch me!" auto-move, "your turn!" two huge pulsing squares (success guaranteed) → first treat drops, pet hatches from egg, confetti → back to map, next node pulses. A chess piece moved and a pet earned in 90 seconds with zero reading.

---

## 12. Multi-Kid Profiles (no logins)

Profiles = avatars, not accounts. "Who's playing?" = row of big avatar tiles + a "+" tile. Adding a friend's kid = tap "+", pick animal + color (auto-named "Fox"/"Bear"). Store `profiles: Profile[]` in localStorage, each its own `SavedProgress` (generalize the current single-blob schema to keyed-by-profile-id). Each tile shows that profile's pet stage (pre-readers recognize their pet, not text). Rename/delete/reset live behind the parent gate.

---

## 13. Engineering Foundations (so we never hit a dead end)

These refactors are sequenced *early* in the roadmap because everything depends on them:

- **`src/theme.ts`** — the §2/§3/§4 system as exported tokens; `constants.ts COLORS` re-exports during migration.
- **`src/utils/boardUtils.ts`** — centralize the fragile pixel↔grid math currently duplicated in `Piece.tsx:49–55` and inline in `Game.tsx`: `gridToPixel(row,col,layout)`, `pixelToGrid(px,py,layout)`. Takes `boardSize` so 5×5 and 8×8 both work.
- **`src/hooks/useScreenLayout.ts`** — replaces `useWindowSize` + the `maxBoardSize/scale/boardOffsetX/Y` block at `Game.tsx:74–79`; orientation-aware; returns per-screen regions.
- **Parametric board size** — `BOARD_SIZE` constant → a `boardSize` arg threaded through `Board`, `Piece`, `MoveIndicators`, `pieces.ts inBounds()`, `puzzleGenerator`. Default 5×5 for new screens.
- **Board-of-pieces model — `src/logic/boardModel.ts`** (unblocks all of two-player + capturing):
  ```ts
  interface OwnedPiece { pos: Position; type: PieceType; owner: 'p1' | 'p2'; }
  interface BoardState { size: number; pieces: OwnedPiece[]; turn: 'p1'|'p2'; capturedBy: Record<'p1'|'p2', PieceType[]>; }
  function legalMoves(board, piece): Position[]   // getValidMoves + occupancy/blocking
  function applyMove(board, from, to): BoardState // handles capture
  ```
  Extend `getValidMoves` with an occupancy map so sliders stop at blockers and capture enemies (today they slide through everything). Single-piece `knightPos` puzzles become a 1-piece `BoardState`.
- **`<ScreenRouter>` + `currentScreen`** — split the 469-line `Game.tsx` into a thin orchestrator + `src/screens/*` components before it grows past 1500 lines.
- **Sound:** extend `src/audio/sounds.ts` with oscillator cues for per-character tones, capture poof (rising 400→900Hz), turn whoosh. Do not add audio files; `howler` stays unused.

**Reuse as-is:** movement logic, BFS path, puzzle generator (all board-agnostic), Web Audio, pet evolution, Konva `.to()` tweens, confetti/unlock celebrations.


---

## Appendix A — Build Roadmap (synthesized)

> One-line product vision: HorseyMoves is a warm, storybook chess world where pre-readers meet five squishy character-pieces, learn to move them through guided show-don't-tell lessons, and play real shared-board games with a sibling on one iPad — all wrapped in an adventure-map hub that turns progress into a pet they love.

### 1. Visual reskin: theme tokens + character-piece bodies (instant 'real app' feel)
**Effort:** M · **Needs state-model change:** no

Highest delight-per-effort and zero architectural risk: it makes the app *look* like the storybook vision immediately, before any structural work. Create src/theme.ts with the exact §2/§3 palette and Fredoka, swap the cold MVP colors (#7EC8E3/#F0E6FF) for warm honey/cream, add the board bevel frame, and replace the bare-emoji render inside Piece.tsx with a drawn blob body (squircle Rect + belly gradient + Circle eyes + Line smile + contact shadow + emoji motif on top). Load Fredoka via index.html and pass fontFamily to every Text. Kids see a premium-cute board the same day; the drag wiring is untouched.

Files: `src/theme.ts`, `src/constants.ts`, `index.html`, `src/components/Piece.tsx`, `src/components/Board.tsx`, `src/logic/pieces.ts`

### 2. Foundational refactor: parametric board size + boardUtils + useScreenLayout (no dead-ends)
**Effort:** L · **Needs state-model change:** no

Everything downstream (5x5 lessons, two-player, landscape) is blocked by three hardcoded assumptions: BOARD_SIZE=8, pixel/grid math duplicated in Piece.tsx:49-55, and the portrait-only scale block at Game.tsx:74-79. Thread a boardSize argument through Board/Piece/MoveIndicators/pieces.ts(inBounds)/puzzleGenerator; extract gridToPixel/pixelToGrid into src/utils/boardUtils.ts; replace useWindowSize + offset math with an orientation-aware useScreenLayout() hook returning {boardX,boardY,scale,orientation,regions}. Visibly better: the existing puzzle now renders correctly in iPad landscape and at a generous size, proving the layout system before we build new screens on it.

Files: `src/utils/boardUtils.ts`, `src/hooks/useScreenLayout.ts`, `src/constants.ts`, `src/components/Board.tsx`, `src/components/Piece.tsx`, `src/components/MoveIndicators.tsx`, `src/logic/pieces.ts`, `src/logic/puzzleGenerator.ts`, `src/components/Game.tsx`

### 3. Screen router + interim Home hub (split the monolith before it grows)
**Effort:** L · **Needs state-model change:** yes

Game.tsx mixes menu, select, and gameplay in one component; adding lessons + battle will push it past 1500 lines. Introduce currentScreen on GameState (replacing flat GameMode), a lightweight <ScreenRouter> switch, and move PlayerSelect/Puzzle/Sandbox into src/screens/*. Ship an interim HomeScreen (big warm island-ish buttons: Learn, Puzzles, Play Together, Pet) that everything launches from and returns to. Kids immediately get the cohesive 'home base' loop; the full winding-path map (#8) drops into this same slot later with no rework.

Files: `src/state/gameState.ts`, `src/components/ScreenRouter.tsx`, `src/screens/HomeScreen.tsx`, `src/screens/PuzzleScreen.tsx`, `src/screens/SandboxScreen.tsx`, `src/screens/PlayerSelectScreen.tsx`, `src/components/Game.tsx`

### 4. Per-piece guided Lesson flow (Meet / Watch / Try) on a 5x5 board
**Effort:** L · **Needs state-model change:** yes

The biggest onboarding fix and the heart of 'teach from absolute basics.' Build a data-driven src/logic/lessons.ts (LessonStep[] per piece) and a <LessonScreen> that plays Meet (character walks on, signature sound), Watch (auto-glides legal squares leaving glowing trails = the §5 signature animation), and Try (legal squares pulse, kid taps, happy hop, 3 successes -> sticker badge). Uses the boardModel single-piece state and 5x5 board from #2. Wire LEARN_ORDER (Rook-first) into gameState; a locked piece opens its lesson, not its puzzle. Success is guaranteed, no negative sound. This is the show-don't-tell core that makes a 5-year-old able to play.

Files: `src/logic/lessons.ts`, `src/screens/LessonScreen.tsx`, `src/logic/pieces.ts`, `src/state/gameState.ts`, `src/audio/sounds.ts`

### 5. Board-of-pieces model + occupancy-aware moves (unblocks all two-player)
**Effort:** M · **Needs state-model change:** yes

The single knightPos variable cannot represent two pieces or capturing, and getValidMoves currently slides through everything. Add src/logic/boardModel.ts (BoardState with pieces/owner/turn/capturedBy), extend getValidMoves with an occupancy map so sliders stop at blockers and can capture enemies, and add applyMove (handles capture). Migrate the existing single-piece puzzle to a 1-piece BoardState so the same engine powers solo and duo. No new screen yet -> ship by proving the existing puzzle still works on top of boardModel. This is the keystone refactor for the twins' feature.

Files: `src/logic/boardModel.ts`, `src/logic/pieces.ts`, `src/state/gameState.ts`, `src/screens/PuzzleScreen.tsx`

### 6. Two-Player Treat Race (the twins' real shared-board game) + juicy capture/celebration polish
**Effort:** L · **Needs state-model change:** yes

The creator's explicit must-have. Delete the fake 'two alternating solos' duo. Build duo-setup (two character pickers, top+bottom) and a <BattleScreen> Treat Race: one shared 5x5 board, mirrored control bars (top kid rotated 180deg), a giant center turn-token that slides edge-to-edge with a whoosh, board tint cross-fade toward the active player, inactive side dimmed and non-interactive, first to 5 treats wins, bonus treat spawns near the trailing kid (engineered closeness), both pets grow, loser still earns treats, Rematch/Home buttons. Layer in the juicy capture poof + trophy-fly + pet-eats-treat animations (cheap, huge payoff). This is the headline deliverable -> ship Phase 1 only (no check rules).

Files: `src/screens/DuoSetupScreen.tsx`, `src/screens/BattleScreen.tsx`, `src/logic/boardModel.ts`, `src/components/TurnBanner.tsx`, `src/components/Celebration.tsx`, `src/audio/sounds.ts`, `src/state/gameState.ts`

### 7. Two currencies (Stars vs Treats) + multi-profile picker + daily-treat retention
**Effort:** M · **Needs state-model change:** yes

Make progress feel fair and personal across kids. Split the single totalPuzzlesCompleted blob into Stars (skill, gate piece/world unlocks) and Treats (effort, feed pet, earned from everything incl. losing). Generalize SavedProgress to per-profile keyed-by-id and build the 'Who's Playing?' picker (avatar tiles + '+' = pick animal+color, auto-named) showing each profile's pet stage. Add a once-a-day surprise-egg/daily-treat on home. Retention + sharing with friends' kids, and effort is never punished. Builds cleanly on the router and reward stack already in place.

Files: `src/state/gameState.ts`, `src/screens/ProfilesScreen.tsx`, `src/screens/HomeScreen.tsx`, `src/components/Pet.tsx`, `src/constants.ts`

### 8. Adventure-Map home (winding island path) + parent gate/settings
**Effort:** L · **Needs state-model change:** yes

Replace the interim button-grid Home (#3) with the real storybook spine: a winding Line/curve of Circle island nodes in LEARN_ORDER, scrollable (vertical portrait / horizontal landscape), zero-text state-by-appearance (unlocked=color+bounce, current=pulsing glow ring + bouncing arrow, locked=grey+padlock), a glowing trail that fills as the avatar token walks to the newest node, pet floating beside it, and a permanent never-locked Play Together campfire node. Add the long-press-corner parent gate -> settings (sound, reset, add/remove kid, progress). This seals the cohesive whole-app feeling and is the natural last big piece since it ties together every screen built above.

Files: `src/components/AdventureMap.tsx`, `src/screens/HomeScreen.tsx`, `src/screens/ParentScreen.tsx`, `src/components/Pet.tsx`, `src/state/gameState.ts`

### 9. Crown Duel (Tier B capturing) + gentle check visuals — path toward real chess
**Effort:** M · **Needs state-model change:** yes

Once the twins love Treat Race, grow it: a parent-toggled Crown Duel on the same shared board where landing on the opponent's piece captures it (poof -> flies to tray as 'borrowed', returnable next game), win = grab the enemy crown. Add move-preview-before-commit (drag, see it, release to confirm) and a 3-strike take-back to defuse meltdowns. Layer in Phase-2 check visuals (king glows red + heartbeat pulse when threatened, only king-saving moves light) reusing the King's signature worried-blink animation. Deliberately last among the kid-facing builds because it depends on the full boardModel + battle screen and is the oldest-kid feature.

Files: `src/screens/BattleScreen.tsx`, `src/logic/boardModel.ts`, `src/components/Piece.tsx`, `src/audio/sounds.ts`, `src/state/gameState.ts`

