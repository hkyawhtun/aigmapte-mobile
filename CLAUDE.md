# AIGMA PTE Mobile

PTE exam preparation app for iOS and Android. Expo SDK 57, React Native 0.86, React 19.2, TypeScript 6 (strict). Node.js 24.3+ required.
Backend: existing AIGMA Laravel 9 API (Passport auth) — **read-only for this project; never modify it.**

Detailed how-to guides live in the `mobile-development` skill (`.claude/skills/mobile-development/`).
File-scoped rules live in `.claude/rules/`.

## Commands

```bash
npm start              # Expo dev server (scan QR with Expo Go)
npm run android        # / npm run ios
npm run typecheck      # tsc --noEmit — must pass before any task is reported done
```

npm is the package manager (`package-lock.json`). Install Expo-native packages with `npx expo install <pkg>` so versions match the SDK.
No test runner is configured yet — never claim tests passed unless you actually ran them.

## Target stack

Expo Router · TanStack Query · Zustand · Axios · React Hook Form + Zod · expo-secure-store · expo-sqlite (only when offline data is needed).
These are **not all installed yet**. Add a library only when the feature being built needs it, and say so in the summary.

## Architecture rules

- Feature-based structure. Business logic in `src/features/<feature>/`; Expo Router route files in `app/` (thin — they render a feature screen).
- Shared, feature-agnostic UI in `src/components/`; shared infrastructure (HTTP client, storage, query client, env) in `src/lib/` or `src/api/`.
- Layers inside a feature: `api/` (HTTP + DTO mapping) → `hooks/` (Query/mutation hooks) → `screens/` + `components/` (UI). UI never calls Axios directly.
- A feature exposes its public surface through `index.ts`; other features import only from there.
- Prefer simple code over abstractions. No generic repositories, base classes or wrappers without a second real use.

## Coding standards

- Strict TypeScript, no `any` (use `unknown` + narrowing). Explicit types for every API request and response.
- Functional components and custom hooks only. Keep components small; extract when a file passes ~200 lines or logic repeats.
- Naming: `PascalCase` components/types, `useCamelCase` hooks, `camelCase` functions, `kebab-case` route files, `SCREAMING_SNAKE` constants.
- Every data-driven screen handles **loading, error, empty and success** states.
- No duplicated code — reuse `src/components/` and feature hooks.
- Light and dark mode: read colours from `useTheme().colors` and build styles with `createStyles` (`src/lib/theme.tsx`). Never hard-code hex values or use the static `premium` palette in screens; add a semantic key to `Palette` in `src/theme.ts` instead. Exception: the brand Splash and Welcome screens are Midnight Navy in both modes and use `premium` directly.

## State management

| State | Tool |
|---|---|
| Server data (anything from the API) | TanStack Query |
| Global client state (session flags, preferences, in-progress mock test) | Zustand |
| Local UI state (inputs, toggles, modals) | `useState` / `useReducer` |
| Forms | React Hook Form + Zod |

Never copy server data into Zustand. Persist only what must survive a restart.

## API standards

- One Axios instance in `src/api/client.ts` with shared interceptors (auth header, error normalisation).
- The AIGMA API returns **HTTP 200 with `{ status: 0 }` on failure** — the client must normalise this into a typed `ApiError`.
- The backend issues long-lived Passport personal access tokens and has **no refresh endpoint today**. On 401: clear the session and send the user to sign-in. Implement single-flight token refresh only when a refresh endpoint exists.
- Do not invent endpoints. Check `../aigma/aigma-backend/routes/api.php` (read-only) or ask.

## Security

- Tokens and credentials only in `expo-secure-store`. Never in AsyncStorage, Zustand-persist, logs or URLs. Never store passwords.
- No secrets in the repo or bundle. `EXPO_PUBLIC_*` values are public by design.
- Validate all external input (API responses at the boundary, deep-link params, forms) with Zod.
- Sign-out and session expiry must clear the token, the Query cache and user-scoped stores.

## Workflow for every feature request

1. Analyse the requirement and inspect related files.
   **Before coding, check the legacy app in detail** (`../../Projects/aigma/AigmaPteMobile`, read-only): read that feature's screen/layout line by line (timers, event handlers, edge-case and restart logic, payload fields, error handling) and the backend controller it calls. Put a short comparison in the plan: same / different on purpose / gaps we would otherwise miss.
2. Identify affected feature modules.
3. Propose a short plan and explain any architectural decision.
4. Implement — without rewriting unrelated modules or adding unneeded dependencies.
5. Run `npm run typecheck` (and tests, when they exist); fix what you broke.
6. Summarise changed files and key decisions.

Ask only when an important requirement is genuinely unclear. Never invent APIs or requirements.

## Current state and known deviations (do not "fix" unprompted)

- Expo Router is not adopted yet. `App.tsx` switches tabs with `useState` and still contains `TaskScreen` and `Plans` (legacy `colors` styling). Tab screens live in `src/features/{home,practice,mock-test,courses,profile}`; shared Concept 01 primitives in `src/components/premium.tsx` and `TabBar.tsx`. The auth flow uses a small custom stack (`src/features/auth/AuthFlow.tsx`).
- `TaskScreen` and `Plans` in `App.tsx` are not themed yet (always light).
- Tab screens read sample content from `src/data.ts` (marked "Demo content"); only the dashboard summary goes through `src/api/client.ts`.
- `src/api/auth.ts` and `src/api/client.ts` are **demo** services (no network). Each auth method documents its real endpoint.
- Study tools (`src/features/study-tools`) call **live public endpoints** (`/api/download-materials`, `material-types`, `download-user-guide`, `blogs-frontend`, `blogs/{id}`, `student-feedback-list`) through an interim `src/api/http.ts` (`fetch`, `status: 0` → `ApiError`) + `src/lib/useResource.ts` cache + `src/api/guards.ts` validators. Replace with Axios + TanStack Query + Zod when those are installed. Base URLs only in `src/lib/env.ts` (`EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_STT_URL`). Production servers are the default **only** in a release build with `EXPO_PUBLIC_APP_ENV=production`; development, preview and tests must set both to non-production servers or the app refuses to start (see `.env.example`). `.env.development.local` applies to the local dev server only; EAS builds take `env` from `eas.json`, and the `preview` placeholders in `eas.json` must be replaced with staging URLs before building. Device QA steps: `deliverables/AIGMA_PTE_ReadAloud_Device_QA.md`.
- Student practice / scoring / mock-test APIs live in the backend's `routes/admin.php` under `/admin` (not `api.php`).
- **Speaking (all 7 tasks) is live and works in Expo Go**: one screen, `screens/SpeakingTaskScreen.tsx`, driven by `tasks/speaking.ts` (ra, rs, di, rl, asq, rts, sgd — timings from the legacy app + website). Flow: audio prompt (`speech/usePromptAudio.ts`, plays once) or passage/image → prepare → tone → `expo-audio` recording (16 kHz mono; WAV iOS, M4A Android — `speech/recording.ts`) → AIGMA Python STT (`api/stt.api.ts`: `POST {EXPO_PUBLIC_STT_URL}/transcribe`, multipart `audio` → `{ text }`, public; production is `https://vosk-st.aigmapte.com`) → on-device scoring (`scoring/speaking.ts`, ported from the **website's** `CalculatorScore.js`, newer than the legacy app's) → `admin/scores-ra` for every task (`category` field), as the website does. Order (`hooks/attemptSubmitter.ts`): transcribe → nothing heard = stop (no score spent) → spend quota → score → save. Only di/rts are stored as PTE Core for Core students (`storedAsCore`, website rule). Do not add native speech modules or `expo-dev-client`.
- `src/features/auth/AuthContext.tsx` persists a **demo** session in AsyncStorage. This must move to SecureStore + Zustand when the backend is connected.
- `src/features/auth/ui.tsx` holds form components that belong in `src/components/` once a second feature needs them.
- `src/theme.ts` also keeps the legacy `colors` palette (old `App.tsx` screens) and the earlier prototype `brand` palette (unused by new UI). New UI uses `useTheme().colors` (Concept 01 light/dark palettes).
- `design/` (prototype, concept PDFs) and `deliverables/` are documentation, not app code.
