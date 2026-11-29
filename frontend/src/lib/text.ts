/**
 * Truncate by grapheme cluster (not UTF-16 unit) so Sinhala conjuncts such as
 * ක්‍රි (consonant + al-lakuna + ZWJ + ra + vowel sign) are never cut in half.
 */
export function truncateGraphemes(text: string, max: number): string {
  const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
  const parts = Array.from(segmenter.segment(text), (s) => s.segment);
  if (parts.length <= max) return text;
  return `${parts.slice(0, max).join('').trimEnd()}…`;
}

export type AnswerPart = { kind: 'text'; text: string } | { kind: 'cite'; n: number };

/** Split an answer into text and `[n]` citation markers. Other characters are untouched. */
export function parseCitations(answer: string): AnswerPart[] {
  const parts: AnswerPart[] = [];
  const re = /\[(\d{1,2})\]/g;
  let last = 0;
  for (const m of answer.matchAll(re)) {
    const idx = m.index;
    if (idx > last) parts.push({ kind: 'text', text: answer.slice(last, idx) });
    parts.push({ kind: 'cite', n: Number(m[1]) });
    last = idx + m[0].length;
  }
  if (last < answer.length) parts.push({ kind: 'text', text: answer.slice(last) });
  return parts;
}

/** Answer text without citation markers (for copy and TTS). */
export function stripCitations(answer: string): string {
  return answer.replace(/\s*\[\d{1,2}\]/g, '');
}

export function uid(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}
