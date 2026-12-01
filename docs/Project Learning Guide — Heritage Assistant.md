# Project Learning Guide — Heritage Assistant

Dec 1, 2026 · @Tharindu

## Where your project stands

Your repo is a **frontend prototype with a mocked API**. There's no RAG backend in it yet. Everything below is based on the code analysis of the `development` branch.

| Area | Status | Where it lives |
| --- | --- | --- |
| React chat UI (desktop + mobile) | Built | `frontend/src/components/AppShell.tsx` |
| Chat state, retry, abort, saved history | Built | `frontend/src/hooks/useChat.ts` |
| Typed API contract (chat, ASR, TTS) | Built | `frontend/src/types/api.ts`, `frontend/src/api/client.ts` |
| Sinhala handling (NFC, ZWJ, grapheme titles, IME guard) | Built | `frontend/src/lib/sinhala.ts`, `lib/text.ts`, `Composer.tsx` |
| Mic recording and the ASR/TTS calls | Built (browser side) | `hooks/useRecorder.ts`, `hooks/useTts.ts` |
| Mock API (MSW) with E1–E4 scenarios | Built (fake answers) | `frontend/src/mocks/scenarios.ts`, `fixtures.ts` |
| Playwright and accessibility tests | Built | `frontend/tests/e2e/` |
| FastAPI backend | **Not built** | — |
| Knowledge base, chunking, embeddings, FAISS | **Not built** | — |
| BM25, RRF, LLM generation | **Not built** | — |
| Claim extraction, NLI verification, real abstention | **Not built** | — |
| Real ASR/TTS models, evaluation dataset and metrics | **Not built** | — |

In simple words: the "face" of the system is ready. The "brain" (the RAG pipeline, which is your actual research contribution) still has to be built. So this guide has two parts:

- **Part 1:** understand the code you already have.
- **Part 2:** learn RAG by building the backend yourself, step by step.

## How each lesson works

Every lesson follows the same 6-step loop, and takes about 30–45 minutes.

1. **Open the file.** Read it in VS Code first, before asking any AI.
2. **Guess.** Write 2–3 lines in your own words about what you think it does.
3. **Ask Claude to check.** Paste your guess, not the code. Claude corrects you.
4. **Answer the check question** in the module table.
5. **Break it on purpose.** Change one line, run the app or tests, and watch what fails.
6. **Fix it yourself**, then tick the lesson off.

**Rules for working with AI on this project:**

- AI builds → AI explains → **you read the diff** → you run it → you can explain it. If you can't explain a commit, don't merge it.
- Ask "why" questions, not "write it for me" questions, during lessons.
- Never claim a feature in your report or viva until you've seen it run.
- Keep a `docs/learning-log.md` in your repo with one line per lesson: what you learned and what confused you.

## Architecture map

&#91;embedded content: Architecture: built frontend layers and the planned backend\]

The API contract (highlighted) is the key idea. Because the mock and the future FastAPI backend both follow `types/api.ts`, you can build the backend later without changing the UI.

## Part 1 — Learn the code you have (Weeks 1–4)

Six modules and 18 lessons, all in `frontend/`. Tick each one off when you can answer its check question without looking.

### Module A — The big picture

- [ ] **A1 Architecture map** · Files: `frontend/` folder tree, `README.md` · Check: name the 5 layers (entry, shell, state, API client, mocks).
- [ ] **A2 Folder tour** · Files: `src/components`, `hooks`, `api`, `mocks`, `lib`, `types` · Check: which folder would you open to change how a source card looks?
- [ ] **A3 One message's journey** · Files: `main.tsx`, `App.tsx` · Check: what starts first, MSW or React, and why?

### Module B — React and TypeScript, using your own code

- [ ] **B1 Components and props** · Files: `components/ClaimBadge.tsx`, `SourceCard.tsx` · Check: what props does `SourceCard` need?
- [ ] **B2 State and the reducer** · Files: `hooks/useChat.ts` lines 21–67 · Check: what do the `exchange` and `assistant` actions each do?
- [ ] **B3 Context** · Files: `context/ChatProvider.tsx`, `chatContext.ts` · Check: why use context instead of passing props down 5 levels?
- [ ] **B4 Refs and cleanup** · Files: `useChat.ts` lines 109–173 (AbortController) · Check: what goes wrong if a request is never aborted?
- [ ] **B5 TypeScript types** · Files: `types/api.ts` · Check: what happens at compile time if the backend renames `abstained`?

### Module C — Trace a real request

- [ ] **C1 Typing to sending** · Files: `Composer.tsx`, `useChat.ts` `send` (lines 181–201) · Check: what 5 things does `send` do, in order?
- [ ] **C2 The API client** · Files: `api/client.ts` · Check: where does `VITE_API_URL` come in, and what is `ApiError`?
- [ ] **C3 The mock backend** · Files: `mocks/scenarios.ts` (`resolveChat`), `fixtures.ts`, `handlers.ts` · Check: why is the resolver shared by MSW and Playwright?
- [ ] **C4 Rendering the answer** · Files: `AssistantMessage.tsx`, `ClaimCheck.tsx`, `AbstentionCard.tsx`, `EvidencePanel.tsx` · Check: how does `[1]` in the answer become a clickable chip?

### Module D — Voice in and out

- [ ] **D1 Recording** · Files: `hooks/useRecorder.ts` · Check: what do `getUserMedia`, `MediaRecorder` and a `Blob` each do?
- [ ] **D2 Voice overlay and ASR** · Files: `VoiceModeOverlay.tsx`, `postAsr` in `client.ts` · Check: why is the transcript editable before sending?
- [ ] **D3 TTS playback** · Files: `hooks/useTts.ts` · Check: why revoke the object URL after playing?

### Module E — Sinhala text handling

- [ ] **E-1 NFC and ZWJ** · Files: `lib/sinhala.ts`, `tests/e2e/sinhala.spec.ts` · Check: why NFC and not NFKC? What breaks if ZWJ (U+200D) is removed from ක්‍රි?
- [ ] **E-2 Graphemes and IME** · Files: `lib/text.ts` (`Intl.Segmenter`), `Composer.tsx` lines 29–35 · Check: why ignore Enter while a Sinhala IME is composing?

### Module F — Testing and debugging

- [ ] **F1 Playwright setup** · Files: `playwright.config.ts`, `tests/e2e/helpers/mockApi.ts` · Check: why do route-mocked tests block service workers?
- [ ] **F2 Read a failing test** · Files: `chat.spec.ts`, `a11y.spec.ts` · Exercise: break one assertion, read the trace with `npx playwright show-report`, then fix it.

## Part 2 — Learn RAG by building the backend (Weeks 3–16)

The RAG pipeline is your research contribution, and none of it exists yet. The best way to learn it is to **build each piece yourself, in the week your research plan schedules it**. Use AI to explain and review, but write the core functions yourself. Every backend piece must return the existing contract in `frontend/src/types/api.ts`, so the UI works unchanged when you set `VITE_USE_MOCKS=false`.

### Module G — Build the pipeline

- [ ] **G1 FastAPI skeleton (W3)** · Build: `backend/` with `POST /api/chat` returning a hard-coded response that matches the contract, plus CORS · Check: what does Pydantic validate for you?
- [ ] **G2 Knowledge base and chunking (W3–W7)** · Build: load documents, clean them, chunk at 300–500 tokens with 10–15% overlap, and store the 7 metadata fields · Check: what goes wrong if chunks are too big? Too small?
- [ ] **G3 Embeddings and FAISS, i.e. E2 (W7–W11)** · Build: embed chunks with BGE-M3 or mE5, then a FAISS index and top-K search · Check: why does "Sigiriya" in Sinhala find an English passage?
- [ ] **G4 BM25 (W9–W11)** · Build: `rank_bm25` over the same chunks, with Sinhala tokenisation · Check: which query does BM25 win on, "Kashyapa" or "rock fortress"?
- [ ] **G5 RRF fusion, i.e. E3 (W11–W12)** · Build: `rrf(lists, k=60)`, by hand, about 10 lines · Check: why fuse ranks instead of adding scores?
- [ ] **G6 Prompt and generation, i.e. E1/E2 (W9–W11)** · Build: the prompt with evidence, source IDs and "answer in the question's language", at T=0 · Check: what's the only difference between E1 and E2?
- [ ] **G7 Claim extraction and NLI, i.e. E4 (W12–W14)** · Build: split the answer into claims, run XLM-R XNLI per claim, map to SUPPORTED/REFUTED/NEI · Check: why is NEI not the same as REFUTED?
- [ ] **G8 Abstention and attribution (W13–W14)** · Build: drop NEI/REFUTED claims, return `abstained: true` when nothing is supported, attach `source_ids` · Check: why must abstention be decided by the backend, not the UI?
- [ ] **G9 Real ASR/TTS (W8–W10 pilot)** · Build: wire the chosen services into `/api/asr` and `/api/tts` · Check: how could a misheard place name break BM25?

### Module H — Research evaluation

- [ ] **H1 Dataset (W5–W9)** · 120 Sinhala-English pairs with gold passage IDs and claims · Check: why freeze the test set before building E2–E4?
- [ ] **H2 Retrieval metrics** · Write `recall_at_k()` and `mrr()` yourself and test them on 3 hand-made examples · Check: is MRR higher or lower if the right passage is ranked 2nd?
- [ ] **H3 Answer metrics** · Accuracy (1 / 0.5 / 0), faithfulness, UCR, abstention rate, bilingual consistency · Check: why does Faithfulness + UCR = 1?
- [ ] **H4 Statistics** · McNemar, Wilcoxon, paired bootstrap, Cohen's kappa · Check: why paired tests, not unpaired?
- [ ] **H5 Limitations** · Small dataset, verifier not validated on Sinhala, hosted LLM drift, speech errors · Check: name 3 threats to validity in your own words.

## Part 3 — Become independent

Do these without AI first. Give yourself 30 minutes before you ask for help.

- [ ] **X1** Add a 4th mock topic (e.g. Temple of the Tooth) to `classify` and `fixtures.ts`, plus a Playwright test.
- [ ] **X2** Add a `published_date` field to `Source`: update the type, the fixtures and `SourceCard`, and keep the tests green.
- [ ] **X3** Show `latency_ms` under each answer, with a test.
- [ ] **X4** Make the E1–E4 switcher hidden by default and shown only with a URL flag `?research=1`.
- [ ] **X5** Find and fix a planted bug: ask a friend (or AI) to break one line in `useChat.ts` without telling you where.
- [ ] **X6** Point the UI at your G1 FastAPI stub (`VITE_USE_MOCKS=false`) and fix any CORS error yourself.
- [ ] **X7** Change K from 5 to 3 in your retriever and compare Recall@K on the dev set.
- [ ] **X8** Change one line of the generation prompt and compare the unsupported-claim rate on 10 dev questions.

## What you can honestly say in a viva today

Until the backend exists, describe the project like this:

> "I built a tested React frontend with a typed API contract for the full pipeline: chat, evidence, claim checks, abstention and Sinhala voice. It currently runs on a mock API. The RAG backend (hybrid retrieval with RRF, and claim verification with NLI) is being built next, and E1–E4 results will come from that backend, not from the mock."

**Don't say yet:** that retrieval, RRF, NLI or abstention "works", or quote any accuracy number. The E1–E4 switcher in the UI only changes which mock answer you see.

As each Part 2 lesson is finished, update this paragraph.

## Weekly rhythm

| Day | Activity | Time |
| --- | --- | --- |
| Mon | One new lesson (read, guess, check) | 45 min |
| Tue | Break-and-fix exercise on that lesson | 30 min |
| Wed | Second lesson | 45 min |
| Thu | Build work from the research plan, using the Part 2 lesson for that week | 2 h |
| Fri | Explain the week's 2 lessons out loud in 2 minutes each (record yourself) | 20 min |
| Sat | Update `docs/learning-log.md` and tick lessons here | 15 min |

**Order:** Part 1 in Weeks 1–4, alongside literature review and source collection. Part 2 then runs in step with the research plan: you learn each RAG piece in the week you build it.
