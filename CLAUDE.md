# CLAUDE.md — project conventions

Sinhala–English voice and text RAG assistant for Sri Lankan tourism, history and heritage
(final-year research project). This repo holds the **frontend** (`frontend/`). The FastAPI
backend is built separately later. The full brief is in `MASTER_PROMPT_chat_frontend.md`,
and background research is in `docs/frontend-research.md`.

## Git
- Work on `development`. Never commit or push to `main`.
- One feature or fix per commit, using Conventional Commits: `feat(chat): …`,
  `fix(voice): …`, `test(e2e): …`, `chore: …`, `docs: …`.
- Never commit `node_modules`, `.env*` (except `.env.example`), `dist`,
  `playwright-report` or `test-results`.

## Stack (`frontend/`)
- Vite + React 19 + TypeScript (strict) + Tailwind CSS v4. Theme tokens live in
  `src/index.css` under `@theme`.
- **TypeScript is pinned to ~6.0.** typescript-eslint doesn't support TS 7 yet, so don't
  upgrade it until it does.
- State: React hooks and `ChatContext`. Don't add a state library.
- API: `src/api/client.ts`. It reads `VITE_API_URL`. Types are in `src/types/api.ts`, and the
  contract is in the README.
- Mocks: MSW v3 in `src/mocks/`.
  - Enabled when `VITE_USE_MOCKS=true`, and on by default in dev.
  - All scenario logic lives in the pure resolver `src/mocks/scenarios.ts`. Both the MSW
    handlers and the Playwright `mockApi` helper use it, so keep them in sync through it.
- Tests: Playwright (Chromium + iPhone 13) plus `@axe-core/playwright`, in `tests/e2e/`.
  - E2E projects block service workers and mock the API with `page.route`.
  - `msw-smoke.spec.ts` is the only spec that runs the real MSW worker.
- Ask before installing anything outside this stack.

## Commands (run in `frontend/`)
```
npm run dev          # http://localhost:5173 (mocks on)
npm run lint         # ESLint
npm run format       # Prettier
npm run build        # tsc -b && vite build
npm run test:e2e     # Playwright
npm run test:e2e:ui
```

## Sinhala text rules
- Normalise input with NFC only. Never NFKC/NFKD.
- **Never strip ZWJ (U+200D).** It forms conjuncts such as ක්‍රි. No zero-width-stripping
  regexes, and no `dangerouslySetInnerHTML` for answers.
- Put `lang="si"` on Sinhala text, as decided by `isSinhala()` in `src/lib/sinhala.ts`.
- Use the `text-wrap-safe` utility on message and source text.

## Design and accessibility rules
- Use only the palette tokens in `src/index.css`.
  - `line` (#E4DDD1) is for decorative borders.
  - `line-strong` is for input and control outlines, to meet 3:1 contrast.
- No emoji and no gradients. Icons are inline SVG stroke icons from `src/components/icons`.
- Claim badges always show an icon and text, never colour alone.
- Touch targets are at least 44 × 44 px, focus is visible, and dialogs use native
  `<dialog>`.
- Respect `prefers-reduced-motion`.
- Mock content is **sample data**. Don't invent facts beyond the brief, and label sources
  as sample data.

## Research configurations
- E1: no retrieval
- E2: dense RAG
- E3: hybrid (dense + BM25 + RRF)
- E4: hybrid + claim-level NLI verification

Claim labels are SUPPORTED, REFUTED and NEI. If no claim is supported, the system abstains.
