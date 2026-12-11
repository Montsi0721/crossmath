# CrossMath

A CrossMath-style number puzzle for Android and iOS, built with React Native (Expo) and TypeScript.

Fill the empty squares with the tiles from the tray so every row and column equation is true
(`a op b = c`). Place tiles freely, tap a placed tile to take it back, then press Submit. A wrong
board costs a mistake; three mistakes and the level restarts.

## Run it

```bash
npm install
npx expo install @react-native-async-storage/async-storage react-native-safe-area-context react-native-svg expo-linear-gradient expo-splash-screen
npx expo start
```

The `expo install` line makes sure the native modules match your Expo SDK version.
Then scan the QR code with Expo Go, or press `a` (Android emulator) / `i` (iOS simulator).

## Test the engine

```bash
npm test          # Jest: equations, generator, uniqueness, gameplay
npx tsc --noEmit  # typecheck
```

## How it works

```
src/engine/        pure TypeScript, no React — easy to test
  equations.ts       applyOp / solveSlot / enumerateTriples
  generator.ts       builds a crossing-equation board, hides cells, guarantees one solution
  solver.ts          counts solutions using only the tray tiles (backtracking)
  game.ts            game state: placeTile, removeTile, submit, revealHint, win/lose
  levels.ts          difficulty ramp; level N always gives the same puzzle
src/components/    Board, Cell, Tray, Icon, IconButton, Sheets (levels, settings, result)
src/screens/       GameScreen (top bar, timer, board, tray, submit bar)
src/storage.ts     saves progress and settings with AsyncStorage
src/theme.ts       charcoal, ivory and champagne palette
```

**Level generation.** Start with one equation, then repeatedly attach a new equation that crosses an
existing number cell, rejecting placements that would touch other equations. Hide some numbers, then
run the solver: if more than one way to fill the board exists, reveal a cell and try again until
exactly one solution remains.

**Tuning difficulty.** Edit `levelConfig` in `src/engine/levels.ts`: number of equations, operators
per level, largest number, and the fraction of cells to hide.

## Release (Android)

```bash
npm install --global eas-cli
eas login
eas init                                          # links the project to your Expo account
eas build --platform android --profile preview    # installable .apk for testing on your phone
eas build --platform android --profile production # .aab for Google Play
eas submit --platform android                     # uploads to the Play internal testing track
```

The Android package name is set in `app.json` (`android.package`). It can't be changed after the
first upload to Google Play, so settle on it before your first production build.

## Ideas for next steps

- Drag-and-drop from tray to board (react-native-gesture-handler + reanimated)
- Sound effects and haptics per action
- Daily puzzle: seed the generator with today's date
- Longer equations like `5 + 12 - 1 = 16` (the engine currently uses `a op b = c`)
- Themes
