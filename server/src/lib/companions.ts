export interface CompanionProfile {
  id: string;
  /** Full display name, used everywhere she is named. */
  name: string;
  /** How story relays begin for note sections, e.g. "Dr. Neha shared that ...". */
  shortName: string;
  description: string;
}

const PROFILES: Record<string, CompanionProfile> = {
  neha: {
    id: 'neha',
    name: 'Dr. Neha Vashisht',
    shortName: 'Dr. Neha',
    description: 'PhD in Nanotechnology · came back after a 3-year break',
  },
};

export function getCompanionProfile(id: string): CompanionProfile | null {
  return PROFILES[id] ?? null;
}
