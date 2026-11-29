/**
 * SAMPLE DATA for the mock API. Not real retrieval output.
 *
 * Content is limited to widely documented facts (Sigiriya: UNESCO World Heritage
 * Site since 1982; capital of King Kashyapa / Kassapa I, 477–495 CE). Every excerpt
 * starts with a "Sample data" marker so it can't be mistaken for a real citation.
 */
import type { Claim, ChatResponse, Source } from '../types/api';

export const SAMPLE_PREFIX_EN = 'Sample data · ';
export const SAMPLE_PREFIX_SI = 'නියැදි දත්ත · ';

/* ------------------------------------------------------------------ */
/* Example questions (shown in the empty state)                        */
/* ------------------------------------------------------------------ */

export const Q_SIGIRIYA_EN = 'Tell me about Sigiriya';
/** Mock case (b). */
export const Q_SIGIRIYA_SI = 'සීගිරිය ගැන මට කියන්න පුළුවන්ද?';
/** Mock case (c). Contains ZWJ in ක්‍රි.පූ. */
export const Q_ANURADHAPURA_SI = 'ක්‍රි.පූ. 300 දී අනුරාධපුරයේ ජනගහනය කීයද?';
export const Q_ABSTAIN_EN = 'What was the population of Anuradhapura in 300 BCE?';
/** Mock case (e): the first attempt returns HTTP 500, a retry succeeds. */
export const Q_SERVER_ERROR = 'simulate server error';

/* ------------------------------------------------------------------ */
/* Sources                                                             */
/* ------------------------------------------------------------------ */

const SRC_UNESCO: Source = {
  id: 'unesco-sigiriya',
  title: 'Ancient City of Sigiriya',
  institution: 'UNESCO World Heritage Centre',
  language: 'en',
  excerpt: `${SAMPLE_PREFIX_EN}The ruins of the capital built by King Kassapa I (477–495 CE) lie on the slopes and summit of a granite peak. The site was inscribed on the World Heritage List in 1982.`,
  url: 'https://whc.unesco.org/en/list/202',
  used: true,
};

const SRC_SLTDA: Source = {
  id: 'sltda-sigiriya',
  title: 'Sigiriya Rock Fortress',
  institution: 'Sri Lanka Tourism Development Authority (SLTDA)',
  language: 'en',
  excerpt: `${SAMPLE_PREFIX_EN}Sigiriya is the 5th-century rock fortress of King Kashyapa, whose palace stood on top of the rock. It is one of the most visited cultural sites in Sri Lanka.`,
  used: true,
};

const SRC_ARCH_SI: Source = {
  id: 'archaeology-sigiriya-si',
  title: 'සීගිරිය',
  institution: 'පුරාවිද්‍යා දෙපාර්තමේන්තුව (Dept. of Archaeology)',
  language: 'si',
  excerpt: `${SAMPLE_PREFIX_SI}සීගිරිය කාශ්‍යප රජුගේ (ක්‍රි.ව. 477–495) අගනුවර විය. 1982 දී එය ලෝක උරුමයක් ලෙස නම් කරන ලදී.`,
  used: false,
};

/* ------------------------------------------------------------------ */
/* (a) English Sigiriya answer: 2 SUPPORTED + 1 NEI removed (E4)      */
/* ------------------------------------------------------------------ */

const CLAIMS_EN: Claim[] = [
  {
    text: 'Sigiriya was the capital of King Kashyapa (477–495 CE), whose palace stood on top of the rock.',
    label: 'SUPPORTED',
    source_ids: [SRC_UNESCO.id, SRC_SLTDA.id],
  },
  {
    text: 'Sigiriya was inscribed on the UNESCO World Heritage List in 1982.',
    label: 'SUPPORTED',
    source_ids: [SRC_UNESCO.id],
  },
  {
    text: 'The fortress was built in exactly seven years.',
    label: 'NEI',
    source_ids: [],
  },
];

const ANSWER_EN_VERIFIED =
  'Sigiriya is an ancient rock fortress in central Sri Lanka. It was built as the capital of King Kashyapa (477–495 CE), whose palace stood on top of the rock [1][2]. It was inscribed on the UNESCO World Heritage List in 1982 [1].';

/** Unverified RAG answer (E2/E3) still contains the unsupported sentence. */
const ANSWER_EN_UNVERIFIED = `${ANSWER_EN_VERIFIED} The fortress was built in exactly seven years.`;

/* ------------------------------------------------------------------ */
/* (b) Sinhala Sigiriya answer                                         */
/* ------------------------------------------------------------------ */

const CLAIMS_SI: Claim[] = [
  {
    text: 'සීගිරිය කාශ්‍යප රජුගේ (ක්‍රි.ව. 477–495) අගනුවර වූ අතර, ඔහුගේ මාළිගය පර්වතය මුදුනේ පිහිටියේය.',
    label: 'SUPPORTED',
    source_ids: [SRC_ARCH_SI.id, SRC_UNESCO.id],
  },
  {
    text: 'සීගිරිය 1982 දී යුනෙස්කෝ ලෝක උරුම ලැයිස්තුවට ඇතුළත් කරන ලදී.',
    label: 'SUPPORTED',
    source_ids: [SRC_UNESCO.id],
  },
  {
    text: 'බලකොටුව හරියටම වසර හතකින් ඉදිකරන ලදී.',
    label: 'NEI',
    source_ids: [],
  },
];

/** Contains ZWJ in මධ්‍යම, ශ්‍රී, කාශ්‍යප and ක්‍රි.ව. Asserted exactly in sinhala.spec. */
export const ANSWER_SI_VERIFIED =
  'සීගිරිය මධ්‍යම ශ්‍රී ලංකාවේ පිහිටි පුරාණ පර්වත බලකොටුවකි. එය කාශ්‍යප රජුගේ (ක්‍රි.ව. 477–495) අගනුවර ලෙස ඉදිකරන ලද අතර, ඔහුගේ මාළිගය පර්වතය මුදුනේ පිහිටියේය [1][2]. 1982 දී එය යුනෙස්කෝ ලෝක උරුම ලැයිස්තුවට ඇතුළත් කරන ලදී [2].';

const ANSWER_SI_UNVERIFIED = `${ANSWER_SI_VERIFIED} බලකොටුව හරියටම වසර හතකින් ඉදිකරන ලදී.`;

/* ------------------------------------------------------------------ */
/* (c) Abstention                                                      */
/* ------------------------------------------------------------------ */

export const ABSTAIN_SI =
  'කණගාටුයි, මෙම ප්‍රශ්නයට පිළිතුරු දීමට අප සතු මූලාශ්‍රවල ප්‍රමාණවත් සාක්ෂි නොමැත. අනුමාන කිරීම වෙනුවට මම පිළිතුර නවතා තබමි.';
export const ABSTAIN_EN =
  "I couldn't find enough support in the curated sources to answer this, so I'm withholding an answer rather than guessing.";

/* ------------------------------------------------------------------ */
/* (d) E1 baseline answers: no sources, no claims                      */
/* ------------------------------------------------------------------ */

const E1_SIGIRIYA_EN =
  'Sigiriya is an ancient rock fortress in Sri Lanka associated with King Kashyapa. (Baseline answer generated without retrieval; it is not checked against sources.)';
const E1_SIGIRIYA_SI =
  'සීගිරිය කාශ්‍යප රජු හා සම්බන්ධ ශ්‍රී ලංකාවේ පුරාණ පර්වත බලකොටුවකි. (මූලාශ්‍ර නොමැතිව ජනනය කළ මූලික පිළිතුරකි.)';
export const E1_GENERIC_EN =
  'This is a mock baseline (E1) response. The mock API only contains sample answers about Sigiriya.';
export const E1_GENERIC_SI =
  'මෙය ව්‍යාජ මූලික (E1) ප්‍රතිචාරයකි. ව්‍යාජ API හි ඇත්තේ සීගිරිය පිළිබඳ නියැදි පිළිතුරු පමණි.';

/* ------------------------------------------------------------------ */
/* Builders                                                            */
/* ------------------------------------------------------------------ */

type Body = Omit<ChatResponse, 'latency_ms'>;

/** Rank fields depend on the retrieval method of the configuration. */
function ranked(src: Source, dense: number, bm25: number, mode: 'dense' | 'hybrid'): Source {
  return mode === 'dense'
    ? { ...src, dense_rank: dense }
    : { ...src, dense_rank: dense, bm25_rank: bm25 };
}

export function sigiriyaEn(mode: 'dense' | 'hybrid', verified: boolean): Body {
  return {
    answer: verified ? ANSWER_EN_VERIFIED : ANSWER_EN_UNVERIFIED,
    language: 'en',
    abstained: false,
    claims: verified ? CLAIMS_EN : [],
    sources: [
      ranked(SRC_UNESCO, 1, 2, mode),
      ranked(SRC_SLTDA, 2, 1, mode),
      ranked(SRC_ARCH_SI, 4, 3, mode),
    ],
  };
}

export function sigiriyaSi(mode: 'dense' | 'hybrid', verified: boolean): Body {
  return {
    answer: verified ? ANSWER_SI_VERIFIED : ANSWER_SI_UNVERIFIED,
    language: 'si',
    abstained: false,
    claims: verified ? CLAIMS_SI : [],
    sources: [
      ranked({ ...SRC_ARCH_SI, used: true }, 1, 1, mode),
      ranked(SRC_UNESCO, 2, 3, mode),
      ranked({ ...SRC_SLTDA, used: false }, 3, 2, mode),
    ],
  };
}

export function e1Sigiriya(lang: 'si' | 'en'): Body {
  return {
    answer: lang === 'si' ? E1_SIGIRIYA_SI : E1_SIGIRIYA_EN,
    language: lang,
    abstained: false,
    claims: [],
    sources: [],
  };
}

export function abstention(lang: 'si' | 'en'): Body {
  return {
    answer: lang === 'si' ? ABSTAIN_SI : ABSTAIN_EN,
    language: lang,
    abstained: true,
    claims: [],
    sources: [],
  };
}

export const ASR_TRANSCRIPTS = {
  si: Q_SIGIRIYA_SI,
  en: Q_SIGIRIYA_EN,
} as const;
