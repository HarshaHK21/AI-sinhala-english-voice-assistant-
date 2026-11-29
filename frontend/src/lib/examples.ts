/** Example questions shown in the empty state (2 Sinhala, 2 English). */

export const Q_SIGIRIYA_EN = 'Tell me about Sigiriya';
export const Q_SIGIRIYA_SI = 'සීගිරිය ගැන මට කියන්න පුළුවන්ද?';
/** Contains ZWJ (U+200D) in ක්‍රි.පූ. */
export const Q_ANURADHAPURA_SI = 'ක්‍රි.පූ. 300 දී අනුරාධපුරයේ ජනගහනය කීයද?';
export const Q_ABSTAIN_EN = 'What was the population of Anuradhapura in 300 BCE?';

export const EXAMPLE_QUESTIONS = [
  Q_SIGIRIYA_SI,
  Q_SIGIRIYA_EN,
  Q_ANURADHAPURA_SI,
  Q_ABSTAIN_EN,
] as const;
