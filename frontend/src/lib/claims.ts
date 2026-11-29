import type { Claim } from '../types/api';

/** "3 claims · 2 supported · 1 not enough evidence" */
export function claimSummary(claims: Claim[]): string {
  const count = (l: Claim['label']) => claims.filter((c) => c.label === l).length;
  const parts = [`${claims.length} claim${claims.length === 1 ? '' : 's'}`];
  parts.push(`${count('SUPPORTED')} supported`);
  if (count('NEI')) parts.push(`${count('NEI')} not enough evidence`);
  if (count('REFUTED')) parts.push(`${count('REFUTED')} refuted`);
  return parts.join(' · ');
}
