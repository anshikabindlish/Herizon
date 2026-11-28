export interface CompanionProfile {
  id: string;
  /** Full display name, used everywhere she is named. */
  name: string;
  /** How story relays begin for note sections, e.g. "Dr. Neha shared that ...". */
  shortName: string;
  description: string;
  /** Fictional demo persona: no transcript, never a backstory or quotes, general tips only. */
  isSample: boolean;
  /** What her transcript is, for the prompt (real companions only). */
  sourceDescription?: string;
  /** Names that must never reach the UI outside the exact source excerpt (e.g. former employers). */
  blockedTerms?: string[];
}

const PROFILES: Record<string, CompanionProfile> = {
  neha: {
    id: 'neha',
    name: 'Dr. Neha Vashisht',
    shortName: 'Dr. Neha',
    description: 'PhD in Nanotechnology · came back after a 3-year break',
    isSample: false,
    sourceDescription: 'notes from a consented conversation with her',
  },
  priya: {
    id: 'priya',
    name: 'Priya Bhatnagar',
    shortName: 'Priya',
    description: 'From corporate professional to wellness entrepreneur',
    isSample: false,
    sourceDescription: 'her own written answers, shared with consent (every section is in her words)',
    // Former employers named in her Background section: no real employer names in the app (AGENTS.md).
    blockedTerms: ['Danfoss', 'Emerson', 'Alokozay'],
  },
  madeline: { id: 'madeline', name: 'Madeline', shortName: 'Madeline', description: 'Returning engineer', isSample: true },
  nova: { id: 'nova', name: 'Nova', shortName: 'Nova', description: 'Career switcher', isSample: true },
  claire: { id: 'claire', name: 'Claire', shortName: 'Claire', description: 'Part-time returner', isSample: true },
};

export function getCompanionProfile(id: string): CompanionProfile | null {
  return PROFILES[id] ?? null;
}

export const mentionsBlocked = (text: string, p: CompanionProfile) =>
  !!p.blockedTerms?.some((t) => text.toLowerCase().includes(t.toLowerCase()));
