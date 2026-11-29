# Heritage Assistant · ලංකා උරුම සහායක

Chat frontend for a Sinhala–English voice and text RAG assistant. It answers questions on
Sri Lankan tourism, history and cultural heritage. Every answer shows its retrieved
evidence and a claim-level verification check, and the assistant abstains when no source
supports an answer.

The FastAPI backend (dense + BM25 retrieval with RRF, LLM generation, NLI claim
verification, ASR/TTS) is built separately. Until then the frontend runs against a mock API
that implements the [API contract](#api-contract) below.

> **Mock content is sample data.** Mock answers use only widely documented facts about
> Sigiriya. Every mock source excerpt is labelled "Sample data", and the UI shows a
> "Mock API · sample data" badge while mocks are on.

![Desktop: English answer with claim check and evidence panel](docs/screenshots/desktop-03-answer-en.png)

## Contents
- [Setup](#setup)
- [Scripts](#scripts)
- [Environment variables](#environment-variables)
- [Mock API vs real API](#mock-api-vs-real-api)
- [Research configurations](#research-configurations)
- [Testing](#testing)
- [Screenshots](#screenshots)
- [API contract](#api-contract)
- [Project structure](#project-structure)

## Setup

Requires **Node.js 22 or later** (MSW 3 is ESM-only and needs Node 22+). Tested with Node 24.

```bash
cd frontend
npm install
npx playwright install chromium   # first time only, for e2e tests
npm run dev                       # http://localhost:5173 (mock API on)
```

## Scripts

Run these in `frontend/`.

| Script | What it does |
|---|---|
| `npm run dev` | Vite dev server on http://localhost:5173 (mocks on by default) |
| `npm run build` | Type-check (`tsc -b`) and production build to `dist/` |
| `npm run preview` | Serve the production build on http://localhost:4173 |
| `npm run lint` | ESLint |
| `npm run format` / `format:check` | Prettier |
| `npm run typecheck` | TypeScript project build (app, config, e2e) |
| `npm run test:e2e` | Playwright tests (all projects) |
| `npm run test:e2e:ui` | Playwright UI mode |

Useful Playwright commands:

```bash
npx playwright test --headed --project=chromium   # watch the desktop flows
npx playwright test --project=mobile              # iPhone 13 viewport
npx playwright show-report                        # open the HTML report
```

## Environment variables

Copy `frontend/.env.example` to `frontend/.env.local`. Never commit real `.env` files.

| Variable | Default | Meaning |
|---|---|---|
| `VITE_API_URL` | empty (same origin) | Base URL of the FastAPI backend, e.g. `http://localhost:8000` |
| `VITE_USE_MOCKS` | `true` in `npm run dev`, otherwise `false` | `true` serves `/api/*` from Mock Service Worker |

## Mock API vs real API

**Mock API.** This is the default in development.
- [MSW](https://mswjs.io) (v3) intercepts `/api/chat`, `/api/asr` and `/api/tts` in the
  browser through `public/mockServiceWorker.js`, with 600–1500 ms of latency.
- All scenario logic is in one pure resolver, `src/mocks/scenarios.ts`. Both the MSW
  handlers and the Playwright tests use it.

| Question | Response |
|---|---|
| "Tell me about Sigiriya" (or any question mentioning Sigiriya) | English answer: 2 SUPPORTED claims, 1 NEI claim removed, 3 sources (the Sinhala Dept. of Archaeology source is marked unused) |
| "සීගිරිය ගැන මට කියන්න පුළුවන්ද?" | Sinhala answer |
| "ක්‍රි.පූ. 300 දී අනුරාධපුරයේ ජනගහනය කීයද?" | Abstention (`abstained: true`, no claims) |
| Any question in **E1** mode | Baseline answer with no sources and no claims |
| "simulate server error" | HTTP 500 on the first attempt; Retry succeeds |
| `?mock=error` in the page URL | Every `/api/chat` call returns 500 |
| Anything else | Abstention: the mock never invents content |

Configuration also changes the mock response:
- **E2** returns dense ranks only. **E3** and **E4** return dense and BM25 ranks.
- Only **E4** returns verified claims. E2 and E3 answers still contain the unsupported
  sentence, because nothing removes it without verification.

**Real API.** To switch to the backend:
1. Set `VITE_USE_MOCKS=false` and `VITE_API_URL=http://localhost:8000` in
   `frontend/.env.local`.
2. Restart `npm run dev`.

The backend must allow CORS from the dev origin. `/api/asr` must accept `audio/webm`
(Opus) and `audio/mp4`, because Safari/iOS records MP4. Production builds leave MSW out
unless they are built with `VITE_USE_MOCKS=true`, which is useful for a static demo.

## Research configurations

The "Research mode" switcher in the header sets `config` on each request. It can be hidden
in Settings.

| Config | Pipeline | What the UI shows |
|---|---|---|
| E1 | No retrieval (baseline) | Answer only: no sources, no claims |
| E2 | Dense RAG | Sources with dense ranks |
| E3 | Hybrid RAG (dense + BM25 + RRF) | Sources with dense and BM25 ranks |
| E4 | Hybrid RAG + claim verification | Claim check (SUPPORTED / REFUTED / NEI); unsupported claims are removed and shown struck through; abstains if nothing is supported |

## Testing

Playwright tests are in `frontend/tests/e2e/` and run on three projects:
- **chromium**: Desktop Chrome at 1440×900.
- **mobile**: iPhone 13 viewport on Chromium.
- **msw-smoke**: runs the real MSW worker.

| Spec | Covers |
|---|---|
| `chat.spec` | English answer → 3 claim rows and 3 source cards; citation [1] highlights source 1; Enter / Shift+Enter; recent chats; Listen (TTS); collapsing the evidence panel |
| `sinhala.spec` | Exact Sinhala text including ZWJ (U+200D); NFC-only request body; long words wrap |
| `abstention.spec` | Anuradhapura question → abstention card with no claim list |
| `config.spec` | E1 has no sources or claims; E4 shows "Checking claims…" and the claim check; E2/E3 ranks; hiding research mode; arrow keys |
| `language.spec` | The toggle changes the request's `language` (request intercepted) |
| `voice.spec` | Fake mic → stop → mocked transcript, edited, sent as `input_mode: "voice"`; ASR language; cancel; permission denied; unsupported browser |
| `error.spec` | 500 → error banner → Retry works; offline banner |
| `mobile.spec` | Drawer; evidence bottom sheet; large mic button; full-screen voice mode |
| `a11y.spec` | axe scan (WCAG 2.2 AA tags) of the empty, answer, abstention and voice states with no serious or critical violations; keyboard-only send; aria-live log; 44 px targets |
| `screenshots.spec` | Saves desktop and mobile screenshots to `docs/screenshots/` |

Notes:
- **Mocking in tests.** MSW is a service worker, and Playwright's `page.route` can't see
  requests a service worker answers. The e2e projects block service workers and mock the
  API with `page.route` using the same resolver as MSW (`tests/e2e/helpers/mockApi.ts`).
  `msw-smoke.spec` checks the real worker.
- **Fake microphone.** Chromium runs with `--use-fake-ui-for-media-stream` and
  `--use-fake-device-for-media-stream`.
- **Tests run serially (`workers: 1`).** On Windows, Chromium's fake media device is heavily
  contended across parallel browsers (getUserMedia took about 0.3 s alone and about 25 s
  with three browsers), which made the voice tests time out. The whole suite takes about
  3 minutes.
- **Fonts.** Fonts load from Google Fonts. Offline runs fall back to system fonts.

## Screenshots

| Desktop | Mobile |
|---|---|
| ![Empty state](docs/screenshots/desktop-01-empty.png) | ![Empty state](docs/screenshots/mobile-01-empty.png) |
| ![Sinhala answer](docs/screenshots/desktop-05-answer-si.png) | ![Evidence sheet](docs/screenshots/mobile-04-evidence-sheet.png) |
| ![Abstention](docs/screenshots/desktop-06-abstention.png) | ![Abstention](docs/screenshots/mobile-06-abstention.png) |
| ![Voice transcript](docs/screenshots/desktop-09-voice-transcript.png) | ![Voice mode](docs/screenshots/mobile-09-voice-transcript.png) |
| ![Error](docs/screenshots/desktop-07-error.png) | ![Drawer](docs/screenshots/mobile-10-drawer.png) |

All screenshots are in [docs/screenshots/](docs/screenshots/).

## API contract

TypeScript types are in [`frontend/src/types/api.ts`](frontend/src/types/api.ts).

```
POST /api/chat
  req:  { question: string, language: "auto"|"si"|"en",
          config: "E1"|"E2"|"E3"|"E4", input_mode: "text"|"voice" }
  res:  { answer: string, language: "si"|"en", abstained: boolean,
          claims: [{ text: string, label: "SUPPORTED"|"REFUTED"|"NEI",
                     source_ids: string[] }],
          sources: [{ id: string, title: string, institution: string,
                      language: "si"|"en", excerpt: string, url?: string,
                      dense_rank?: number, bm25_rank?: number, used: boolean }],
          latency_ms: number }

POST /api/asr   multipart { audio: Blob, language: "si"|"en" }
  res:  { transcript: string, language: "si"|"en" }

POST /api/tts   { text: string, language: "si"|"en" }  -> audio/mpeg
```

How the frontend uses these fields:
- **Citations.** Markers `[n]` in `answer` refer to `sources[n-1]` (1-based) and render as
  citation chips.
- **Claims.** Claims with label `NEI` or `REFUTED` are treated as removed from the answer.
  `source_ids` refer to `sources[].id`.
- **Errors.** Error responses may include `{ "detail": string }` (FastAPI style).
- **Sinhala text** is sent and expected in NFC with ZWJ (U+200D) preserved. The backend must
  not strip zero-width characters.
- **Audio.** `/api/asr` receives `recording.webm` (Opus, 32 kbps) or `recording.m4a` on
  Safari.

## Project structure

```
frontend/
  public/mockServiceWorker.js     MSW worker (generated by `msw init`)
  src/
    api/client.ts                 fetch client (VITE_API_URL)
    types/                        API contract and chat types
    mocks/                        fixtures (sample data), scenarios (shared resolver), MSW handlers
    hooks/                        useChat, useRecorder, useTts, useMediaQuery, useUi
    context/                      ChatProvider, UI context
    lib/                          Sinhala helpers (NFC, detection), citations, examples
    components/                   AppShell, Sidebar, ChatHeader, MessageList, AssistantMessage,
                                  ClaimCheck, AbstentionCard, EvidencePanel, SourceCard, Composer,
                                  VoiceModeOverlay, Waveform, TtsPlayer, …
  tests/e2e/                      Playwright specs and helpers
docs/
  frontend-research.md            Research notes (Sinhala rendering, voice capture, a11y, MSW)
  screenshots/
CLAUDE.md                         Conventions for future Claude Code sessions
```
