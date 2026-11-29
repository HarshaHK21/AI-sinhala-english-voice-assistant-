# Frontend research notes

Background research for the chat frontend of the Sinhala–English heritage RAG
assistant. Each section ends with the decision it leads to in the implementation.

---

## 1. Sinhala text rendering

### Font
- **Noto Sans Sinhala** (Google Fonts) is a variable font (weights 100–900) with full
  OpenType shaping for Sinhala: vowel signs, al-lakuna (hal kirima), *yansaya*,
  *rakaransaya*, *repaya* and touching letters.
- Load it from Google Fonts with `display=swap`. The `sinhala` subset is served through
  `unicode-range`, so English-only pages don't download it.
- Font stack: `'Inter', 'Noto Sans Sinhala', sans-serif`. Inter has no Sinhala glyphs, so
  the browser falls back to Noto Sans Sinhala for each Sinhala character. This handles
  mixed-script answers without any script detection.
- Sinhala vowel signs extend above and below the base letter, so use a taller line height
  for Sinhala text (around 1.7 compared with 1.5 for English) so lines don't collide.
- Set `lang="si"` on Sinhala content. Screen readers then use the right voice, and the
  browser can pick the right font and line-breaking rules.

### ZWJ (U+200D) must be preserved
Sinhala conjuncts are encoded with the zero-width joiner:

| Form | Sequence | Example |
|---|---|---|
| Rakaransaya | consonant + ් U+0DCA + ZWJ + ර U+0DBB | ක්‍ර (in ක්‍රි.පූ.) |
| Yansaya | consonant + ් + ZWJ + ය U+0DBA | ව්‍ය |
| Repaya | ර + ් + ZWJ + consonant | ර්‍ය |

`ක්‍රි` = `U+0D9A U+0DCA U+200D U+0DBB U+0DD2`. If the ZWJ is removed, it renders as
ක්රි, which is wrong spelling, and an exact-match test for it will fail.

Common ways the ZWJ gets lost by accident:
- "Clean-up" regexes such as `/[​-‍﻿]/g` or `/\p{Cf}/gu`
- Some sanitisers and markdown processors that strip zero-width characters
- Truncating text by UTF-16 index, which can cut a conjunct in half

**Decision**
- Normalise user input with `String.prototype.normalize('NFC')` only. NFC keeps ZWJ.
  Never use NFKC/NFKD, and never strip format characters.
- Render answer text as plain React text nodes (no `dangerouslySetInnerHTML`). Citation
  markers `[n]` are parsed into chips by splitting on `/\[(\d+)\]/`, which doesn't touch
  any other characters.
- `sinhala.spec` compares the rendered `textContent` exactly, ZWJ included, and also
  checks that the string contains `‍`.
- Detect Sinhala with the Unicode block `U+0D80–U+0DFF`, using
  `/[඀-෿]/`, to set `lang`/`dir` and for "Auto" language display.

### Wrapping and direction
- Sinhala is a left-to-right script. "RTL-safe" here means wrapping and layout don't break
  with mixed scripts or long unbroken strings. It doesn't mean adding RTL support.
- Use `overflow-wrap: anywhere` on message bodies so long Sinhala compounds, URLs and
  identifiers wrap instead of overflowing the bubble. Browsers break at grapheme-cluster
  boundaries, so a conjunct is never split.
- Use `dir="auto"` on user-authored text, and CSS logical properties (`ms-*`, `me-*`,
  `text-start`) instead of left/right so the layout stays correct if direction changes.

---

## 2. Browser voice capture

### MediaRecorder
- `navigator.mediaDevices.getUserMedia({ audio: true })` works only in a secure context
  (HTTPS or `localhost`).
- Container and codec support differs by browser, so pick one at runtime with
  `MediaRecorder.isTypeSupported()`, in this order:
  1. `audio/webm;codecs=opus` (Chrome, Edge, Firefox)
  2. `audio/webm`
  3. `audio/mp4` (Safari/iOS)
  4. the browser default (no `mimeType` option)

  Send whatever type was recorded. The backend `/api/asr` must accept both webm/opus and
  mp4/aac (noted for the backend work).
- When recording stops, call `track.stop()` on every track so the browser's microphone
  indicator turns off. Do the same when the user cancels or the component unmounts.
- `AudioContext` must be created or resumed after a user gesture, especially on Safari.
  Create it in the "start recording" click handler.

### Mic level and waveform
- `AudioContext.createMediaStreamSource(stream)` feeds an `AnalyserNode` (`fftSize` 256).
  On each `requestAnimationFrame`, read `getByteTimeDomainData`, compute an RMS level, and
  draw bars.
- If `prefers-reduced-motion: reduce` is set, show a static level meter that updates a few
  times per second instead of the animated waveform.

### Permission UX
- Ask only after an explicit user action (opening voice mode and pressing record), never
  on page load.
- Before asking, explain why: "Your voice is sent to a speech service to convert it to text."
- Handle these errors from `getUserMedia`:
  - `NotAllowedError`: permission denied. Explain how to re-enable it in the browser's
    site settings, and offer typing instead.
  - `NotFoundError`: no microphone found.
  - `NotReadableError`: the microphone is in use by another app.
  - No `mediaDevices` or no `MediaRecorder`: unsupported browser.
- `navigator.permissions.query({ name: 'microphone' })` is not supported everywhere. Use it
  only as an optional hint, inside try/catch.

### Why not the Web Speech API
- `SpeechRecognition` is effectively Chromium-only, is server-backed (by Google), and its
  `si-LK` recognition quality is unreliable. Firefox has no implementation.
- `speechSynthesis` Sinhala voices are almost never installed on user devices.
- Our research also needs controlled, logged ASR and TTS for evaluation.

**Decision:** Record with MediaRecorder and send the audio as multipart to `/api/asr`
together with the selected language. Fetch TTS audio from `/api/tts` (`audio/mpeg`) and
play it in an `<audio>` element. The mock `/api/tts` returns a short silent MP3 so the
playback flow can be tested.

---

## 3. Accessibility for chat UIs

**New messages and status**
- The message list uses `role="log"`, which implies `aria-live="polite"`.
- Long answers are noisy when read in full, so a separate visually hidden
  `aria-live="polite"` region announces short status updates: "Sending…", "Checking claims…",
  "Answer received, 3 sources", "Answer withheld".
- Errors are announced through `role="alert"`.

**Keyboard**
- Enter sends the message, Shift+Enter adds a newline.
- Don't send while `event.nativeEvent.isComposing` is true. Sinhala IME users (for example
  Google Input Tools or Helakuru on desktop) press Enter to commit a composition.
- Every control is reachable with Tab and has a visible `:focus-visible` ring.

**Focus management**
- After sending, keep focus in the textarea.
- Clicking a citation chip scrolls to the source card and moves focus to it
  (`tabindex="-1"`).
- The voice modal, mobile drawer and bottom sheet use native `<dialog>` with
  `showModal()`. This gives a focus trap, Escape to close and an inert background, and
  focus returns to the control that opened it.

**Targets and contrast**
- Interactive targets are at least 44 × 44 px. This is WCAG 2.5.5, the AAA level; AA only
  requires 24 px (2.5.8), so this is deliberately stricter.
- Text contrast ratios for the spec palette, all of which pass AA:

| Pair | Ratio |
|---|---|
| Text #1C1917 on background #F7F4EE | 15.93 |
| Muted text #5C554C on sidebar #F1ECE3 (the worst case) | 6.24 |
| White on primary #1F5F4F | 7.48 |
| SUPPORTED badge | 5.64 |
| NEI badge | 6.12 |
| REFUTED badge | 5.94 |

- **Problem:** the border colour #E4DDD1 is only 1.35:1 against white. WCAG 1.4.11 requires
  3:1 for the boundaries of interactive controls.

  **Decision:** keep #E4DDD1 for decorative card and section borders, and use #857C6F
  (4.11 on cards, 3.49 on the sidebar) for input, textarea and segmented-control
  outlines. The amber dashed border on the abstention card is #B07A1A (3.72).

**Colour is never the only signal (WCAG 1.4.1)**
- Every claim badge has an icon and a text label.
- Removed claims are struck through and also labelled "Removed" in visually hidden text.

**Other details**
- Segmented controls are `role="radiogroup"` with arrow-key navigation, or grouped buttons
  using `aria-pressed`.
- Typing indicator dots respect `prefers-reduced-motion`.

**Testing:** `@axe-core/playwright` with tags `wcag2a`, `wcag2aa`, `wcag21aa` and `wcag22aa`.
Tests fail on `serious` or `critical` violations.

---

## 4. Mocking with MSW (v3) in Vite + React

**Setup**
- MSW 3.0 is ESM-only and needs Node 22 or later. This machine has Node 24.18.
- Root `msw` imports still work. The new dedicated entry points are `msw/http` and
  `msw/browser`.
- `npx msw init public/ --save` copies `mockServiceWorker.js` into `public/`. Commit that
  file.

**Starting the worker conditionally**
Start MSW before rendering, and only when mocks are enabled:
```ts
async function enableMocking() {
  if (import.meta.env.VITE_USE_MOCKS !== 'true') return;
  const { worker } = await import('./mocks/browser');
  await worker.start({ onUnhandledFrame: 'bypass' });
}
enableMocking().then(() => createRoot(root).render(<App />));
```
In MSW 3 the v2 option `onUnhandledRequest` was renamed to `onUnhandledFrame`. This was
confirmed from the 3.0.8 type definitions.
The dynamic import keeps MSW out of the production bundle.

**Handlers**
- Use `http.post('/api/chat', …)` with `await delay(600–1500)` and `HttpResponse.json(...)`.
- `/api/asr` parses the body with `request.formData()`.
- `/api/tts` returns a `Blob` with `Content-Type: audio/mpeg`.

**Playwright limitation**
- Playwright's `page.route()` can't see requests that a service worker answers, and MSW
  answers requests from a service worker.

**Decision**
- The mock logic lives in a pure, framework-free resolver, `src/mocks/scenarios.ts`:
  `(request) => { status, body, delayMs }`. MSW handlers (dev) and a Playwright helper
  `mockApi(page)` both use it.
- E2E projects set `serviceWorkers: 'block'` and use `page.route` with the same resolver.
  This makes request interception (language.spec) and failure injection (error.spec)
  deterministic.
- One smoke spec runs with service workers allowed, to check that the real MSW dev setup
  works end to end.

---

## 5. Toolchain versions (checked 2026-11-29 with `npm view`)

| Package | Version | Note |
|---|---|---|
| vite | 8.4 | |
| react | 19.3 | |
| tailwindcss + @tailwindcss/vite | 4.3 | CSS-first config through `@theme` |
| msw | 3.0 | |
| @playwright/test | 1.65 | |
| @axe-core/playwright | 4.14 | |
| eslint | 10 | |
| prettier | 3.10 | |
| typescript | **6.0.x** (pinned) | 7.0 is the latest, but typescript-eslint's peer range doesn't allow it yet (`<6.1`), so `npm install` / ESLint breaks. |

---

## Sources
- MSW v3.0.0 release notes: https://newreleases.io/project/github/mswjs/msw/release/v3.0.0
- Playwright, Service Workers: https://playwright.dev/docs/service-workers
- typescript-eslint and TS 7 peer-range issue: https://github.com/typescript-eslint/typescript-eslint/issues/12518
- Unicode Sinhala block chart (U+0D80–U+0DFF): https://www.unicode.org/charts/PDF/U0D80.pdf
- WCAG 2.2 Understanding docs: 1.4.1, 1.4.3, 1.4.11, 2.5.5, 2.5.8 (https://www.w3.org/WAI/WCAG22/Understanding/)
- MDN: MediaRecorder, AnalyserNode, `<dialog>`, `prefers-reduced-motion`
