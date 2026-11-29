# MASTER PROMPT — Chat Interface Frontend (Sinhala-English Heritage Assistant)

## 0. Context
I'm Harsha (BSIT231033, BCI Campus). My final-year research project is a
Sinhala–English voice + text RAG assistant that answers questions on Sri Lankan
tourism, history and cultural heritage. The backend (FastAPI: dense + BM25
retrieval with RRF, LLM generation, claim-level NLI verification, ASR/TTS)
will be built later. Your job now is the FRONTEND chat interface only. Build
it against a mocked API that matches the contract in section 4.

Research experiments use four configurations:
E1 = no retrieval baseline, E2 = dense RAG, E3 = hybrid RAG (dense + BM25 + RRF),
E4 = hybrid RAG + claim verification.
Claim labels: SUPPORTED, REFUTED, NEI (Not Enough Information).
When no claim is supported, the system abstains.

## 1. Git workflow (do this first)
1. Run `git status` and `git log --oneline -5`. Inspect the repo structure and
   any existing README or code. Do not delete existing files.
2. Create and switch to a new branch: `git checkout -b development`
   (if it already exists: `git checkout development`).
3. Commit after EVERY meaningful change (one feature or fix per commit) using
   Conventional Commits: `feat(chat): ...`, `test(e2e): ...`, `chore: ...`,
   `docs: ...`. Never commit node_modules, .env files, build output or
   Playwright reports. Add a proper .gitignore early.
4. At the end, push: `git push -u origin development`. Never push to main.

## 2. Research phase (before coding; use plan mode)
Briefly research and write your findings to `docs/frontend-research.md`:
- Sinhala text rendering on the web: the Noto Sans Sinhala font, and keeping
  ZWJ (U+200D) in conjuncts like ක්‍රි (never strip it; use NFC normalisation only).
- Browser voice capture: MediaRecorder (webm/opus) plus microphone permission
  UX. The Web Speech API's Sinhala support is unreliable, so audio goes to
  backend `/api/asr` and TTS comes from `/api/tts`.
- Accessibility basics for chat UIs: aria-live for new messages, keyboard
  send, focus management, 44px touch targets, WCAG AA contrast.
- Mocking with MSW (Mock Service Worker) for Vite + React.
Then show me a short implementation plan (folder structure, components,
milestones) and WAIT for my approval before coding.

## 3. Tech stack
- `frontend/` folder: Vite + React + TypeScript + Tailwind CSS.
- State: React hooks plus a small context; no heavy state library.
- API layer: `src/api/client.ts` (fetch, base URL from `VITE_API_URL`).
  Mocks in `src/mocks/` with MSW, enabled when `VITE_USE_MOCKS=true`
  (default in dev).
- Testing: Playwright (Chromium plus a mobile viewport such as iPhone 13),
  with `@axe-core/playwright` for accessibility checks.
- Lint/format: ESLint + Prettier.
- Add a `CLAUDE.md` at the repo root with these conventions so future
  sessions follow them.

## 4. API contract (mock exactly this)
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

Mock data must cover:
- (a) English Sigiriya answer: 2 SUPPORTED claims + 1 NEI claim removed,
  3 sources (UNESCO World Heritage Centre, SLTDA, Dept. of Archaeology
  Sinhala source marked used=false).
- (b) Sinhala answer to "සීගිරිය ගැන මට කියන්න පුළුවන්ද?".
- (c) Abstention for "ක්‍රි.පූ. 300 දී අනුරාධපුරයේ ජනගහනය කීයද?" with
  abstained=true and no claims.
- (d) E1 responses have no sources and no claims (baseline).
- (e) A 500 error case so the error UI can be tested.

Add realistic latency (600–1500 ms) so loading states show.

## 5. Design spec ("Sri Lankan heritage", calm and readable)
**Colours:** background #F7F4EE · sidebar #F1ECE3 · panels #FBF9F5 · cards #FFFFFF
· border #E4DDD1 · text #1C1917 · muted text #5C554C · primary (jungle green)
#1F5F4F, tint #E8F0ED.

**Badges:** SUPPORTED #1A6B45 on #E5F2EA · NEI #7A5200 on #FBF0D9 ·
REFUTED #9E2F28 on #F8E4E2. Each badge has an icon + text, never colour alone.

**Fonts:** Inter (body), Space Grotesk (headings), Noto Sans Sinhala (Sinhala),
loaded from Google Fonts. Font stack: 'Inter','Noto Sans Sinhala',sans-serif.
No emoji, no gradients; inline SVG stroke icons only.

**Desktop layout (≥1024px), 3 columns:**
1. Sidebar (260px): logo mark + "Heritage Assistant" / "ලංකා උරුම සහායක",
   "New chat" button, Recent chats list, an "About the answers" card stating
   the limitations (curated sources only, claims checked, voice may mishear names).
2. Chat column: header with the chat title, a segmented E1–E4 config switcher
   (labelled "Research mode", hideable via a settings toggle), and a language
   segmented control (Auto / සිංහල / English).
   - Messages: user bubbles right (green), assistant cards left.
   - Assistant card: answer with inline citation chips [1][2] that scroll to and
     highlight the source; an uncertainty note if NEI claims were removed;
     a "Claim check" summary ("3 claims · 2 supported · 1 not enough evidence")
     with a per-claim list and badges (removed NEI/REFUTED claims shown
     struck-through, muted); actions: Listen (TTS), Copy, "N sources".
   - Voice messages show a small "Voice · සිංහල" label above the bubble.
   - Abstention card: dashed amber border, "Answer withheld · no supporting
     source" badge, the message in the question's language, plus a hint to rephrase.
3. Evidence panel (360px): "Evidence for this answer", a retrieval method line
   (e.g. "Hybrid · dense + BM25 · RRF · top 5"), source cards with number,
   title, institution · language, excerpt, "Dense rank N" / "BM25 rank N" chips;
   unused sources dashed and muted. Collapsible.

**Composer (bottom):** label "Ask in Sinhala or English · සිංහලෙන් හෝ
ඉංග්‍රීසියෙන් අසන්න", auto-growing textarea (Enter sends, Shift+Enter adds a
newline), mic button, send button, and a footnote that answers are limited to
curated sources.

**Mobile (<768px):** single column; the sidebar becomes a drawer; evidence opens
as a bottom sheet from the "N sources" button; large mic button in the composer.

**Voice mode** (full-screen overlay on mobile, modal on desktop):
- Language toggle සිංහල | English (sets the ASR language).
- Animated waveform from the mic input level (Web Audio AnalyserNode;
  respect prefers-reduced-motion).
- Status steps: Listening → Transcribing → Finding sources → Checking claims.
- The editable transcript appears before sending, so users can fix misheard names.
- Stop/Cancel buttons; a note that voice is sent to a speech service to
  convert it to text.
- Handle mic permission denied and unsupported-browser states gracefully.

**States to implement:** empty state (welcome + 4 example questions, 2 Sinhala
and 2 English), loading (typing indicator + "Checking claims…" for E4),
error with retry, offline, long answers, and RTL-safe wrapping of long
Sinhala words.

## 6. Component list (suggested)
AppShell, Sidebar, ChatHeader, ConfigSwitcher, LanguageToggle, MessageList,
UserMessage, AssistantMessage, CitationChip, ClaimCheck, ClaimBadge,
AbstentionCard, EvidencePanel, SourceCard, Composer, VoiceModeOverlay,
Waveform, TtsPlayer, EmptyState, ErrorBanner.
Hooks: useChat, useRecorder, useTts. Types in src/types/api.ts.

## 7. Playwright tests (tests/e2e/)
- **chat.spec:** send an English question → answer, 3 claim rows and 3 source
  cards visible; clicking citation [1] highlights source 1.
- **sinhala.spec:** Sinhala question renders Sinhala text correctly (assert the
  exact string including ZWJ).
- **abstention.spec:** the Anuradhapura question shows the abstention card, with
  no claim list.
- **config.spec:** switching to E1 shows no sources or claims; E4 shows the claim check.
- **language.spec:** the toggle changes the request's `language` (intercept the request).
- **voice.spec:** fake mic permission (Chromium flags
  `--use-fake-ui-for-media-stream`, `--use-fake-device-for-media-stream`);
  open voice mode, stop, mocked transcript appears, editable, sends.
- **error.spec:** a 500 response shows the error banner and retry works.
- **mobile.spec** (mobile viewport): drawer opens, evidence bottom sheet opens.
- **a11y.spec:** axe scan of the empty, answer and abstention states with no
  serious or critical violations; keyboard-only send works.
- Save full-page screenshots of each key state to `docs/screenshots/`
  (desktop + mobile).

Scripts: `"test:e2e": "playwright test"`, `"test:e2e:ui": "playwright test --ui"`.
Run all tests and fix failures until green. Commit after the tests pass.

## 8. Show me the local demo
1. Run `npm install` and `npm run dev` in `frontend/` (mocks on) and give me the URL.
2. Run `npx playwright test --headed --project=chromium` so I can watch the
   flows, then open the HTML report (`npx playwright show-report`).
3. Update README.md with: setup, scripts, env vars, mock vs real API,
   screenshots, and the API contract.

## 9. Rules
- Ask before installing anything outside the stack above.
- Don't invent facts in mock answers beyond the examples given. Keep mock
  sources clearly marked as sample data.
- No secrets in code; use `.env.example` for VITE_API_URL and VITE_USE_MOCKS.
- After each milestone, give me a 3-line summary: what changed, the commit
  hash, what's next.
