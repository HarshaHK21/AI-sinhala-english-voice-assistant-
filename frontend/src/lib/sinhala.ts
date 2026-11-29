import type { Lang } from '../types/api';

/** Sinhala Unicode block U+0D80–U+0DFF. */
const SINHALA_RE = /[඀-෿]/;
const SINHALA_GLOBAL_RE = /[඀-෿]/g;
const LATIN_GLOBAL_RE = /[A-Za-z]/g;

export const ZWJ = '‍';

/** True if the text contains any Sinhala character. */
export function isSinhala(text: string): boolean {
  return SINHALA_RE.test(text);
}

/** Dominant script of a string: Sinhala if it has at least as many Sinhala as Latin letters. */
export function detectLang(text: string): Lang {
  const si = text.match(SINHALA_GLOBAL_RE)?.length ?? 0;
  const en = text.match(LATIN_GLOBAL_RE)?.length ?? 0;
  return si > 0 && si >= en ? 'si' : 'en';
}

/**
 * Normalise user input for sending. NFC ONLY: it keeps ZWJ (U+200D), which Sinhala
 * conjuncts such as ක්‍රි (rakaransaya) and ව්‍ය (yansaya) depend on.
 * Never use NFKC/NFKD or strip zero-width characters here.
 */
export function normalizeInput(text: string): string {
  return text.normalize('NFC').trim();
}

export const LANG_NAMES: Record<Lang, { native: string; english: string }> = {
  si: { native: 'සිංහල', english: 'Sinhala' },
  en: { native: 'English', english: 'English' },
};
