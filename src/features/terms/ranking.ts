/**
 * Transparent pitch ranking: no AI. For a chosen priority, count how many of her terms in that
 * category the pitch meets. Ties go to the more specific pitch (Pitch-coach score), then to the
 * one meeting more terms overall.
 */
import type { PitchRecord } from './types';

export type Priority = 'flexibility' | 'learning' | 'pay';

export const PRIORITIES: { id: Priority; label: string }[] = [
  { id: 'flexibility', label: 'Flexibility' },
  { id: 'learning', label: 'Learning' },
  { id: 'pay', label: 'Pay' },
];

const CATEGORY: Record<Priority, RegExp> = {
  flexibility: /hybrid|remote|part[- ]time|flexib|hours|pickup|school|days a week/i,
  learning: /learn|mentor|training|course|coach|development/i,
  pay: /\bpay\b|salary|compensation|pay range|rate|bonus/i,
};

export function termCategory(term: string): Priority | null {
  for (const p of ['flexibility', 'learning', 'pay'] as Priority[]) if (CATEGORY[p].test(term)) return p;
  return null;
}

export interface TermCheck {
  term: string;
  met: boolean;
  howWeMeetIt?: string;
}

/** Each of her must-haves, with the employer's answer if they addressed it. */
export function checkTerms(pitch: PitchRecord, myTerms: string[]): TermCheck[] {
  const norm = (s: string) => s.trim().toLowerCase();
  return myTerms.map((term) => {
    const r = pitch.termsResponses?.find((x) => norm(x.term) === norm(term) && x.howWeMeetIt?.trim());
    return { term, met: !!r, howWeMeetIt: r?.howWeMeetIt };
  });
}

/** "Matches X of your 5 terms": counted from her terms, so it can't overstate. */
export function matchedCount(pitch: PitchRecord, myTerms: string[]): number {
  return checkTerms(pitch, myTerms).filter((t) => t.met).length;
}

/**
 * Priority score: terms in that category the pitch meets.
 * If she has no terms in that category (e.g. pay is still a placeholder), score 1 when the pitch
 * speaks to it openly at all.
 */
export function priorityScore(pitch: PitchRecord, myTerms: string[], priority: Priority): number {
  const inCategory = myTerms.filter((t) => termCategory(t) === priority);
  if (inCategory.length > 0) {
    return checkTerms(pitch, inCategory).filter((t) => t.met).length;
  }
  const text = [pitch.whyItFits, ...(pitch.termsResponses ?? []).map((r) => r.howWeMeetIt)].join(' ');
  return CATEGORY[priority].test(text) ? 1 : 0;
}

export function rankPitches(pitches: PitchRecord[], myTerms: string[], priority: Priority): PitchRecord[] {
  return [...pitches].sort(
    (a, b) =>
      priorityScore(b, myTerms, priority) - priorityScore(a, myTerms, priority) ||
      (b.pitchCoachScore ?? 0) - (a.pitchCoachScore ?? 0) ||
      matchedCount(b, myTerms) - matchedCount(a, myTerms) ||
      a.employerAlias.localeCompare(b.employerAlias),
  );
}
