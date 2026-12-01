# Heritage Assistant — Codebase Deep Analysis and Learning Report

**Repository:** `HarshaHK21/AI-sinhala-english-voice-assistant-`

**Branch inspected:** `development`

**Scope inspected:** This repository currently contains the React frontend, mock API, documentation,
screenshots, and Playwright tests. No FastAPI/Python source or Jupyter notebooks were found.

**Worktree note:** `frontend/package-lock.json` was modified before this report was created.
No application source changes are included in this report.

---

## 1. Executive summary

This project is a **frontend prototype for a Sinhala-English heritage RAG assistant**, not a
complete RAG implementation. The real React application implements chat state, multilingual
text handling, voice recording and ASR/TTS API integration, evidence display, mock research
configurations, retry/error/offline states, and desktop/mobile accessibility.

The following are verified in source:

- React 19 + TypeScript with Vite and Tailwind CSS.
- Three API contracts for chat, ASR, and TTS.
- MSW mock responses for development and Playwright.
- E1–E4 UI and mock behavior.
- Claim labels and source-rank fields in the API response.
- Browser MediaRecorder capture and server `/api/asr` transcription.
- TTS returned as an MP3 blob and played through `HTMLAudioElement`.
- `localStorage` persistence of recent chats and settings.
- Desktop, mobile, Sinhala rendering, voice, error, and accessibility Playwright coverage.

The following are **not implemented or not verified** in this repository:

- Dense vector retrieval.
- BM25 retrieval.
- Reciprocal Rank Fusion.
- A real LLM answer generator.
- Claim-level NLI verification.
- A real ASR model or TTS model.
- A FastAPI backend.
- A vector database or document corpus.
- Real source ingestion or indexing.
- Retrieval and NLI evaluation datasets or metrics.

The E2, E3, and E4 labels are therefore **frontend/API demonstrations**. Mock fixture logic
adds rank fields and claim labels, but it does not run retrieval or verification algorithms.

---

## 2. What the repository actually does

At runtime, the application follows this data path:

1. `main.tsx` optionally starts MSW and then mounts `App`.
2. `App.tsx` installs an error boundary and `ChatProvider`.
3. `ChatProvider` obtains the controller created by `useChatController`.
4. `Composer` calls `send(text)`.
5. `useChatController` normalises the text, creates user/loading-assistant messages,
   dispatches them through a reducer, and calls `postChat`.
6. `postChat` sends `POST /api/chat` to `VITE_API_URL` or the same origin.
7. The real backend or MSW returns `ChatResponse`.
8. The response updates the loading assistant message.
9. `AssistantMessage` renders answer, citations, claims, abstention, copy, TTS, and source actions.
10. `EvidencePanel` shows ranked source cards and sample/real source metadata.

For voice input:

1. `VoiceModeOverlay` asks `useRecorder` to start browser recording.
2. `MediaRecorder` captures WebM/Opus or MP4.
3. The stop action creates a `Blob`.
4. `postAsr` uploads the blob with language to `POST /api/asr`.
5. The transcript is shown in an editable textarea.
6. Sending creates the normal chat request with `input_mode: "voice"`.

For voice output:

1. `TtsPlayer` calls `useTts.play`.
2. `postTts` sends text and language to `POST /api/tts`.
3. The returned MP3 blob is converted to an object URL.
4. `HTMLAudioElement` plays it. Starting another answer stops the previous audio.

Primary evidence:

- `frontend/src/main.tsx:7-25`
- `frontend/src/App.tsx:1-12`
- `frontend/src/context/ChatProvider.tsx:1-8`
- `frontend/src/hooks/useChat.ts:111-245`
- `frontend/src/api/client.ts:32-65`
- `frontend/src/components/VoiceModeOverlay.tsx:57-132`
- `frontend/src/hooks/useTts.ts:8-56`

---

## 3. Architecture

### 3.1 Component responsibilities

The architecture is intentionally lightweight:

- **Vite entry point:** starts mocks, mounts React.
- **App shell:** owns desktop/mobile layout and temporary UI state.
- **Chat context:** exposes one chat controller to descendants.
- **Chat hook/reducer:** owns chat history, settings, requests, loading, errors and retry.
- **API client:** performs typed fetch operations.
- **Mock resolver:** is the framework-free source of mock chat/ASR/TTS behavior.
- **Feature components:** render messages, evidence, voice mode and controls.
- **Utility modules:** handle Sinhala detection, NFC, citations and grapheme truncation.
- **Playwright helpers/specs:** verify behavior and accessibility.

This separation is visible in:

- `frontend/src/hooks/useChat.ts`
- `frontend/src/context/ChatProvider.tsx`
- `frontend/src/context/chatContext.ts`
- `frontend/src/components/AppShell.tsx`
- `frontend/src/api/client.ts`
- `frontend/src/mocks/scenarios.ts`

### 3.2 State ownership

The project does not use Redux or Zustand. It uses:

- `useReducer` for chat history and active chat selection.
- `useState` for settings and UI-only state.
- `useRef` for abort controllers, recorder objects and audio cleanup.
- `useMemo` for derived active chat and evidence message.
- `ChatContext` for sharing the controller.
- `UiContext` for evidence and voice-dialog interactions.

Chat state is persisted in `localStorage` under:

- `heritage.chats.v1`
- `heritage.settings.v1`

The code keeps at most 20 chats. Persisted loading messages become retryable errors after
reload because an interrupted network operation has no surviving result.

Evidence:

- `frontend/src/hooks/useChat.ts:9-10`
- `frontend/src/hooks/useChat.ts:21-67`
- `frontend/src/hooks/useChat.ts:111-132`
- `frontend/src/hooks/useChat.ts:206-245`

### 3.3 UI layout

`AppShell` uses media-query hooks to switch between:

- Desktop: sidebar + chat column + evidence aside.
- Mobile: chat column with drawer and bottom-sheet evidence dialog.

The evidence target is message-scoped, so citations from old chats highlight the corresponding
source instead of blindly opening the latest message.

Evidence:

- `frontend/src/components/AppShell.tsx:18-46`
- `frontend/src/components/AppShell.tsx:48-154`
- `frontend/src/hooks/useMediaQuery.ts`

---

## 4. Technology choices and why they fit

| Technology | Verified role | Why it is suitable here |
|---|---|---|
| React 19 | UI components and hooks | Re-renders derived UI from chat state |
| TypeScript strict config | API/component types | Catches contract and data-shape mistakes |
| Vite 8 | Dev server and build | Fast development and environment variables |
| Tailwind CSS v4 | Layout and theme utilities | Fast, consistent responsive styling |
| React Context | Chat/UI state sharing | Avoids a state library for this app size |
| MSW v3 | Browser API mocking | Makes frontend work before backend exists |
| Playwright | Desktop/mobile E2E | Tests real browser behavior |
| axe-core | Accessibility scan | Detects serious/critical WCAG problems |
| MediaRecorder | Microphone capture | Captures audio without a backend dependency |
| Web Audio | Microphone level meter | Gives visual feedback during recording |
| `fetch` | HTTP API calls | No unnecessary HTTP library |
| `localStorage` | Chat/settings persistence | Simple local-only prototype storage |

The package versions are declared in `frontend/package.json:1-40`. The project also pins
TypeScript to `~6.0.3`, based on repository conventions that typescript-eslint may not yet
support TypeScript 7.

---

## 5. API contract and request flow

The contract is defined in `frontend/src/types/api.ts:1-62` and is mirrored in
`README.md`.

### 5.1 Chat

Request:

```text
POST /api/chat
{
  question: string,
  language: "auto" | "si" | "en",
  config: "E1" | "E2" | "E3" | "E4",
  input_mode: "text" | "voice"
}
```

Response:

```text
answer: string
language: "si" | "en"
abstained: boolean
claims: { text, label, source_ids }[]
sources: { id, title, institution, language, excerpt, url?, dense_rank?, bm25_rank?, used }[]
latency_ms: number
```

The frontend sends one request and stores the complete response on the assistant message.
It does not perform streaming or multiple progressive response phases. The voice mode's
"Finding sources" and "Checking claims" labels are UI simulation of the backend pipeline.

Primary evidence:

- `frontend/src/types/api.ts:10-62`
- `frontend/src/hooks/useChat.ts:139-201`
- `frontend/src/api/client.ts:32-40`

### 5.2 ASR

`postAsr` builds `multipart/form-data`, adds `recording.webm` or `recording.m4a`, and adds
the chosen language. Safari/MP4 detection is based on `Blob.type`.

Evidence:

- `frontend/src/api/client.ts:43-55`
- `frontend/src/hooks/useRecorder.ts:25-27`
- `frontend/src/hooks/useRecorder.ts:78-84`

### 5.3 TTS

The frontend sends JSON and accepts the result as a blob. It does not synthesize speech
locally or concatenate a prebuilt voice.

Evidence:

- `frontend/src/api/client.ts:57-65`
- `frontend/src/hooks/useTts.ts:22-56`

---

## 6. Mock API and simulated RAG behavior

The mock architecture has an important design: **all scenario logic is in a pure resolver**
`resolveChat`, shared by MSW and Playwright.

This prevents the browser mock and test mock from drifting.

Evidence:

- `frontend/src/mocks/scenarios.ts:58-91`
- `frontend/src/mocks/handlers.ts:1-50`
- `frontend/tests/e2e/helpers/mockApi.ts`

### 6.1 Scenario classification

The resolver:

- normalises and lowercases the question;
- detects server-error phrases;
- detects Anuradhapura population/heritage questions;
- detects Sigiriya;
- otherwise abstains.

This is keyword/substring mock routing, not semantic retrieval.

Evidence:

- `frontend/src/mocks/scenarios.ts:44-52`
- `frontend/src/mocks/scenarios.ts:58-91`

### 6.2 E1–E4 mock behavior

| Config | Actual mock implementation |
|---|---|
| E1 | Returns a baseline Sigiriya/generic answer; no sources or claims |
| E2 | Sigiriya answer with dense rank fields; no mock claims |
| E3 | Sigiriya answer with dense and BM25 rank fields; no mock claims |
| E4 | Sigiriya answer with claim rows and simulated SUPPORTED/NEI results |

`E2` and `E3` use a mock that may still include an unsupported sentence. `E4` removes it.
This demonstrates UI behavior but does not implement RAG or NLI.

Evidence:

- `frontend/src/mocks/scenarios.ts:71-89`
- `frontend/src/mocks/fixtures.ts:38-75`
- `frontend/src/mocks/fixtures.ts:119-157`

### 6.3 Mock sources

All fixture sources are labelled sample data. The English Sigiriya fixture contains:

- UNESCO source
- Sri Lanka Tourism Development Authority source
- Sinhala Department of Archaeology source marked unused

Evidence:

- `frontend/src/mocks/fixtures.ts:1-36`
- `frontend/src/mocks/fixtures.ts:38-75`

---

## 7. Sinhala and multilingual implementation

### 7.1 Language detection

`detectLang` counts Sinhala Unicode characters and Latin letters. Sinhala wins when it has at
least as many characters. It is script heuristic, not language identification.

Evidence:

- `frontend/src/lib/sinhala.ts:1-18`

### 7.2 Unicode normalisation

The code uses `text.normalize('NFC')`, not NFKC or NFKD. It preserves ZWJ (U+200D).
This is important because ZWJ participates in Sinhala conjunct rendering.

Evidence:

- `frontend/src/lib/sinhala.ts:23-29`
- `frontend/tests/e2e/sinhala.spec.ts:13-43`

### 7.3 Grapheme-safe titles

Chat title truncation uses `Intl.Segmenter` at grapheme granularity rather than cutting UTF-16
code units or single Unicode characters. This protects Sinhala conjunct clusters.

Evidence:

- `frontend/src/lib/text.ts:1-13`

### 7.4 Rendering and wrapping

Sinhala text receives `lang="si"` and the app uses a text-wrap utility for message and source
text. The Playwright Sinhala test also verifies Noto Sans Sinhala and horizontal overflow
behavior.

Evidence:

- `frontend/src/components/AssistantMessage.tsx:43-67`
- `frontend/src/components/Composer.tsx:32-58`
- `frontend/tests/e2e/sinhala.spec.ts:24-55`

---

## 8. Chat state and request lifecycle

### 8.1 Reducer

The chat reducer supports:

- `new`
- `select`
- `exchange`
- `assistant`

An exchange appends the user and loading-assistant message atomically. An assistant action
patches only the matching assistant message.

Evidence:

- `frontend/src/hooks/useChat.ts:21-67`

### 8.2 Sending

`send`:

1. normalises text;
2. creates or reuses a chat ID;
3. builds the API request;
4. creates a unique assistant message ID;
5. dispatches user/loading messages;
6. starts `run`.

Evidence:

- `frontend/src/hooks/useChat.ts:181-201`

### 8.3 Pending and abort behavior

Each chat response uses an `AbortController`. Retry repeats the original request stored on
the assistant message. The component cleanup aborts all active requests.

Evidence:

- `frontend/src/hooks/useChat.ts:109-118`
- `frontend/src/hooks/useChat.ts:134-173`
- `frontend/src/hooks/useChat.ts:206-217`

### 8.4 Error handling

The API client creates `ApiError` for HTTP failures and tries to read FastAPI-style
`detail` or `message`. Transport failures are converted to a generic offline/reachability
message.

Evidence:

- `frontend/src/api/client.ts:6-30`
- `frontend/src/hooks/useChat.ts:101-107`

---

## 9. Voice input implementation

### 9.1 Browser support

Recording is available only if:

- `navigator.mediaDevices.getUserMedia` exists;
- `window.MediaRecorder` exists.

The preferred MIME types are WebM/Opus first and MP4 for Safari.

Evidence:

- `frontend/src/hooks/useRecorder.ts:16-27`

### 9.2 Capture lifecycle

`useRecorder`:

- requests echo cancellation and noise suppression;
- assigns a session token to discard stale permission results;
- creates a 32 kbps MediaRecorder;
- collects data every 250 ms;
- creates an `AnalyserNode` for waveform feedback;
- stops and releases tracks on stop/cancel/unmount;
- maps permission and device errors to UI statuses.

Evidence:

- `frontend/src/hooks/useRecorder.ts:38-155`

### 9.3 ASR review workflow

The voice overlay:

- starts recording when opened;
- auto-stops after 60 seconds;
- sends audio to `/api/asr`;
- presents an editable transcript;
- lets the user rerecord or send;
- sends `input_mode: "voice"` and ASR language.

Evidence:

- `frontend/src/components/VoiceModeOverlay.tsx:12-132`
- `frontend/src/components/VoiceModeOverlay.tsx:271-305`

The real speech model is not in this repository. The mock ASR returns `Sigiriya` or a Sinhala
Sigiriya question.

Evidence:

- `frontend/src/mocks/scenarios.ts:94-101`
- `frontend/src/mocks/fixtures.ts:158-161`

---

## 10. TTS implementation

`useTts` maintains module-level `stopCurrent` so only one answer plays at a time. It aborts
the TTS request if playback is cancelled or replaced, revokes object URLs, clears audio source,
and pauses playback during cleanup.

The mock TTS is a short silent MP3 rather than speech synthesis.

Evidence:

- `frontend/src/hooks/useTts.ts:8-56`
- `frontend/src/mocks/scenarios.ts:103-114`

---

## 11. Evidence and claim UI

### 11.1 Citation parsing

Answers are split around `[n]` markers. Existing source numbers become clickable chips.
An invalid citation marker remains plain text. Citation parsing does not infer or calculate
which claim is supported.

Evidence:

- `frontend/src/lib/text.ts:15-36`
- `frontend/src/components/AssistantMessage.tsx:46-67`

### 11.2 Claim labels

The UI distinguishes:

- `SUPPORTED`
- `REFUTED`
- `NEI`

NEI and REFUTED claims are treated as removed; `removed` is the count of claims not labelled
SUPPORTED. The UI includes a summary and struck-through NEI/refuted claim text.

Evidence:

- `frontend/src/components/ClaimBadge.tsx`
- `frontend/src/components/ClaimCheck.tsx`
- `frontend/src/components/AssistantMessage.tsx:69-95`

### 11.3 Abstention

Abstention is a backend/mock response property. The frontend does not independently inspect
claims to decide whether it should abstain. It only renders `response.abstained`.

Evidence:

- `frontend/src/components/AssistantMessage.tsx:34-42`
- `frontend/src/components/AbstentionCard.tsx`

### 11.4 Evidence panel

The evidence panel:

- lists sources;
- highlights one source after citation click;
- scrolls and focuses the source;
- shows dense/BM25 ranks;
- marks unused sources visually.
- adds a mock-data label only when mocks are enabled.

Evidence:

- `frontend/src/components/EvidencePanel.tsx:23-82`
- `frontend/src/components/SourceCard.tsx`

---

## 12. Accessibility and responsive behavior

The implementation includes:

- skip-to-composer link;
- native `<dialog>` wrapper;
- visible focus styles;
- 44px controls;
- live-region announcements;
- keyboard Enter/Shift+Enter behavior;
- language attributes;
- offline status;
- reduced-motion-aware evidence scrolling;
- fake mic and mobile viewport tests;
- axe accessibility tests.

Evidence:

- `frontend/src/components/AppShell.tsx:72-81`
- `frontend/src/components/Composer.tsx:19-70`
- `frontend/src/components/Dialog.tsx`
- `frontend/src/hooks/useChat.ts:118-136`
- `frontend/tests/e2e/a11y.spec.ts`

The code has a deliberate IME guard: Enter is ignored for composition and key code 229,
so Sinhala IME commits are not mistakenly sent.

Evidence:

- `frontend/src/components/Composer.tsx:29-35`

---

## 13. Testing

### 13.1 Playwright projects

The Playwright configuration defines:

- `chromium`: desktop at 1440×900;
- `mobile`: iPhone 13-style Chromium;
- `msw-smoke`: real service-worker mock.

It blocks service workers in route-mocked projects because Playwright routes cannot observe
MSW-handled requests.

Evidence:

- `frontend/playwright.config.ts:1-55`

### 13.2 Test areas

The test suite covers chat answers, citations, recent chats, retry, Sinhala, configuration
switching, language, voice, mobile dialogs, errors, accessibility and screenshots.

Representative evidence:

- `frontend/tests/e2e/chat.spec.ts:1-65`
- `frontend/tests/e2e/sinhala.spec.ts:1-55`
- `frontend/tests/e2e/config.spec.ts`
- `frontend/tests/e2e/voice.spec.ts`
- `frontend/tests/e2e/error.spec.ts`
- `frontend/tests/e2e/a11y.spec.ts`

### 13.3 Testing trade-off

Tests run serially on Windows because Chromium fake microphone contention can make parallel
voice tests slow or time out.

Evidence:

- `frontend/playwright.config.ts:12-19`
- `README.md`

---

## 14. Implementation status matrix

| Feature | Status | Evidence |
|---|---|---|
| React chat UI | Implemented | `frontend/src/components/AppShell.tsx` |
| Sinhala NFC/ZWJ handling | Implemented | `frontend/src/lib/sinhala.ts:23-29` |
| Recent chat persistence | Implemented | `frontend/src/hooks/useChat.ts:72-98` |
| Typed API client | Implemented | `frontend/src/api/client.ts` |
| Mock chat API | Implemented | `frontend/src/mocks/scenarios.ts` |
| Mock ASR API | Implemented | `frontend/src/mocks/scenarios.ts:94-101` |
| Mock TTS API | Implemented / silent audio | `frontend/src/mocks/scenarios.ts:103-114` |
| Browser audio recording | Implemented | `frontend/src/hooks/useRecorder.ts` |
| ASR backend | Not implemented | only API contract and mock |
| TTS backend | Not implemented | only API contract and mock |
| Dense RAG | Not implemented | no Python/vector index source |
| BM25 | Not implemented | no Python/index source |
| RRF | Not implemented | no Python/source |
| LLM generation | Not implemented | mock fixture answers only |
| Claim NLI verification | Not implemented | mock claim labels only |
| Abstention logic | Mocked/contract | frontend consumes `abstained` |
| Source ingestion | Not implemented | no backend/corpus |
| E1–E4 experiment framework | Partially implemented | UI and mock configs; no real retrieval |
| Evaluation metrics/datasets | Not verified | no evaluation source found |
| Desktop/mobile UI | Implemented | `frontend/src/components/AppShell.tsx` |
| Playwright/a11y tests | Implemented | `frontend/tests/e2e/` |

---

## 15. Architecture of the intended future backend

The README and master prompt describe the intended backend as FastAPI with:

1. Document loading and preprocessing.
2. Dense embeddings and vector search.
3. BM25 keyword search.
4. Reciprocal Rank Fusion.
5. LLM answer generation.
6. Claim extraction.
7. Natural Language Inference for supported/refuted/NEI labels.
8. Abstention if no claim is supported.
9. ASR and TTS endpoints.

Do not describe these as existing implementation. A future backend should use the frontend
contract in `frontend/src/types/api.ts:10-62` or have a deliberate versioned migration.

Recommended backend boundaries:

- `POST /api/chat`: orchestration endpoint.
- `POST /api/asr`: audio upload and transcription.
- `POST /api/tts`: text synthesis.
- Retrieval service: dense and BM25 search.
- Fusion service: RRF merge.
- Generation service: LLM prompt and output parsing.
- Verification service: claim extraction and NLI.
- Evidence service: source metadata and citation mapping.

---

## 16. Understanding the RAG concepts

### 16.1 Dense retrieval

Dense retrieval converts a question and passages into embedding vectors and searches by
vector similarity. It usually finds semantically related text even when exact words differ.

In this project, `dense_rank` is only a fixture field. It is not a computed vector rank.

### 16.2 BM25

BM25 is a keyword-ranking algorithm that scores documents using term frequency and inverse
document frequency. It is good for exact terms and can complement dense retrieval.

In this project, `bm25_rank` is only mock data.

### 16.3 Hybrid retrieval

Hybrid retrieval executes two search methods and combines their outputs. The intended E3
pipeline is dense + BM25 + RRF.

### 16.4 Reciprocal Rank Fusion

RRF combines ranked lists using:

```text
RRF(d) = sum(1 / (k + rank(d)))
```

This repository does not calculate RRF. `E3` only supplies both rank fields in mock sources.

### 16.5 Claim verification

The intended E4 process is:

1. generate an answer;
2. split it into claims;
3. retrieve evidence for each claim;
4. classify entailment/contradiction/unrelated evidence;
5. map to SUPPORTED/REFUTED/NEI;
6. remove unsupported/refuted text;
7. abstain if no supported claim remains.

The frontend implements labels and UI rendering only. The backend algorithm is absent.

---

## 17. Beginner implementation guide

### 17.1 Change a chat response

1. Open `frontend/src/mocks/fixtures.ts`.
2. Change or add a fixture.
3. If scenario routing must change, update `resolveChat` in
   `frontend/src/mocks/scenarios.ts`.
4. Keep MSW and Playwright behavior shared.
5. Add or update a focused Playwright test.

### 17.2 Add a new question

Add a topic type to `classify`, a fixture builder, and a test. Avoid adding unrelated facts
because mock content is sample-only.

### 17.3 Switch to a real backend

Set:

```text
VITE_USE_MOCKS=false
VITE_API_URL=http://localhost:8000
```

The backend must implement CORS and the contract in `frontend/src/types/api.ts`.

### 17.4 Add a backend citation field

Before editing:

- update `Source` in `frontend/src/types/api.ts`;
- update fixture source objects;
- update evidence rendering;
- add a Playwright response fixture.

### 17.5 Debug a failed chat request

Start in this order:

1. Browser Network panel: check `/api/chat`.
2. Verify request JSON in `useChat`.
3. Verify `ensureOk` and `ApiError`.
4. Verify mock resolver or backend response shape.
5. Check assistant message status and retry state.

### 17.6 Debug Sinhala text

Check:

- NFC output;
- ZWJ remains in the request;
- `lang="si"` is set;
- Noto Sans Sinhala has loaded;
- grapheme segmentation for titles.

Do not remove ZWJ or switch to NFKC.

---

## 18. Debugging and common failure modes

| Symptom | Likely area | Check |
|---|---|---|
| Mock API not used | `USE_MOCKS`, dev mode, service worker | `frontend/src/config.ts`, `main.tsx` |
| Fetch reaches wrong host | `VITE_API_URL` | `frontend/src/api/client.ts:4-16` |
| Chat spinner never ends | abort/request/error lifecycle | `frontend/src/hooks/useChat.ts:134-173` |
| Sinhala conjunct changes | Unicode normalisation | `normalizeInput`, ZWJ test |
| Citation does nothing | source index or source list | `parseCitations`, `AssistantMessage` |
| Evidence opens wrong chat | target message ID | `AppShell` evidence state |
| Voice starts after close | cleanup/session token | `useRecorder`, `VoiceModeOverlay` |
| TTS keeps playing | global stop handler/object URL cleanup | `useTts.ts` |
| Mobile evidence missing | desktop/mobile state split | `AppShell.tsx:104-146` |

---

## 19. Risks and technical debt

1. **Prototype/backend mismatch:** Mock answers appear production-like without retrieval.
2. **No source grounding:** Chat answer text and claim/source arrays are independent contract
   fields; the frontend cannot prove consistency.
3. **No real evaluation:** E1–E4 cannot support academic claims until real experiments exist.
4. **Client-only persistence:** `localStorage` is not a database or cross-device account store.
5. **Sensitive voice data:** Real ASR sends speech to a server, but privacy controls and retention
   are not implemented in this repository.
6. **No authentication:** The API contract has no identity or authorization model.
7. **No streaming:** Long answers wait for the complete response.
8. **Script-level language detection:** `detectLang` is not multilingual language ID.
9. **Mock-only RRF/rank fields:** no real ranking algorithm or fusion evidence.
10. **Voice browser limits:** MediaRecorder formats and permission behavior vary by browser.

---

## 20. Academic viva: how to explain the system

**What did you build?**

A responsive React frontend that demonstrates a Sinhala-English heritage assistant workflow,
including chat, evidence, claim verification states, voice input/output, and research
configurations. It is backed by mocks until the FastAPI RAG backend is completed.

**Why React?**

The UI is event-driven and stateful. Components and hooks are sufficient for chat history,
loading states and UI modes, avoiding a larger state framework for this scale.

**Why MSW?**

It lets the frontend behave like it has an API while backend development is separate.
The shared pure resolver ensures development and tests use the same scenarios.

**Why E1–E4?**

They represent experiment conditions from baseline through verification. The current
implementation simulates them; real backend implementations are still required for research
results.

**What is dense retrieval?**

A semantic vector-search method that compares embeddings by similarity.

**What is hybrid retrieval?**

A combination of semantic dense retrieval and BM25 keyword retrieval.

**What is RRF?**

A rank aggregation method that combines rankings from multiple retrieval systems.

**What is NLI?**

A task that decides whether a premise supports, contradicts or is neutral relative to a claim.

**How does the UI abstain?**

Currently, it trusts `response.abstained`. In a real E4 backend, abstention should be derived
from the claim-verification result.

**What are the main limitations?**

No real backend, corpus, embeddings, BM25 index, RRF fusion, LLM generation, NLI model,
ASR model, TTS model or evaluation dataset is present.

---

## 21. Recommended learning sequence

1. Study React rendering and hooks.
2. Follow `App -> ChatProvider -> useChatController`.
3. Understand `send`, `run`, reducer actions and retry.
4. Read `api/client.ts` and the API types.
5. Trace the mock resolver and fixtures.
6. Learn citation parsing and claim rendering.
7. Study `MediaRecorder`, `getUserMedia`, Blob and multipart upload.
8. Study TTS blob playback and cleanup.
9. Learn Sinhala Unicode, NFC and ZWJ.
10. Learn Playwright route mocking and service-worker behavior.
11. Implement a minimal FastAPI `/api/chat` backend.
12. Add a real document corpus and retrieval.
13. Add embeddings and dense search.
14. Add BM25 and RRF.
15. Add LLM generation.
16. Add claim extraction and NLI.
17. Add datasets and evaluation metrics.
18. Replace mocks with integration tests against the real backend.

---

## 22. Rebuild checklist

Before rebuilding from scratch, a student should be able to explain:

- the reason for a TypeScript API contract;
- how context differs from local component state;
- how `AbortController` prevents stale requests;
- why a mock resolver should be framework-free;
- why Playwright route mocks block service workers;
- why `normalizeInput` uses NFC rather than NFKC;
- why ZWJ must never be stripped;
- why chat history uses IDs rather than array position;
- how citation `[n]` maps to `sources[n-1]`;
- the difference between mock rank fields and actual ranking;
- the difference between claim labels and NLI implementation;
- why abstention is a backend decision, not just a UI card;
- how MediaRecorder chunks become an ASR multipart request;
- how TTS responses become object URLs;
- why cleanup matters for microphone tracks and audio.

---

## 23. Final evidence-based conclusion

The repository demonstrates **strong frontend engineering for a research prototype**:

- clear separation of state and UI;
- a typed API boundary;
- shared development/test mock logic;
- robust browser voice capture;
- Sinhala-specific text handling;
- evidence and abstention presentation;
- substantial responsive and accessibility test coverage.

It does **not yet demonstrate a working RAG/AI backend**. Any final-year report or viva claim
about retrieval accuracy, hybrid retrieval, NLI verification, or abstention should distinguish
the implemented frontend/mock behavior from planned backend experiments. The next engineering
milestone is a minimal real FastAPI backend that returns the existing contract, followed by
the real E1→E4 implementation and evaluation pipeline.
