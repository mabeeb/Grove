> **Every AI: read `docs/AI_RULES.md` at the project root first** (the owner's standing rules; they win over this file), then `docs/BUILD_STATE.md` and `docs/USER_PROFILE.md`. How to build and test this app: `Coding tasks/03 Build guide for an AI helper (24 Nov 2026).md`, section 6.

This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run the tests (`npx vitest run`) and the type check (`npx tsc --noEmit -p .`) before declaring any task done. There's no linter set up (`npx expo lint` would add one: ask the owner first).

## Navigation & Routing

- **This app uses React Navigation, not Expo Router** (owner decision, build guide section 3.1). The navigators are in `App.tsx`: a native stack (`@react-navigation/native-stack`) with bottom tabs (`@react-navigation/bottom-tabs`) for Today, Progress, Library and Me. Screens are in `screens/`, shared pieces in `components/`, logic in `utils/`. There is no `src/app/` folder.
- Don't switch to Expo Router or move files into `src/app/`.
- Docs: https://reactnavigation.org/docs/getting-started

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
