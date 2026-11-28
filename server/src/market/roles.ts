/**
 * Our 3 roles -> NOC 2021 unit groups. Found by searching the downloaded data:
 * Job Bank's own NOC coding of postings whose job title matches the role (Aug-Oct 2026),
 * cross-checked against the occupation titles in the Wages file.
 */
export interface RoleMapping {
  title: string;
  slug: string;
  /** The app's role id (src/data/meera.ts meeraRoles), accepted as an alias by /api/market/role. */
  appId: string;
  noc: string;
  nocTitle: string;
  confidence: 'high' | 'medium' | 'low';
  evidence: string;
}

export const ROLES: RoleMapping[] = [
  {
    title: 'QA Automation Engineer',
    slug: 'qa-automation-engineer',
    appId: 'qa-automation',
    noc: '22222',
    nocTitle: 'Information systems testing technicians',
    confidence: 'medium',
    evidence:
      'Job Bank coded 3 of 5 postings titled QA/test automation/software tester (Aug-Oct 2026) as 22222; the others were 21231 and 21222. Few postings, so medium confidence.',
  },
  {
    title: 'Technical Business Analyst',
    slug: 'technical-business-analyst',
    appId: 'tech-ba',
    noc: '21221',
    nocTitle: 'Business systems specialists',
    confidence: 'high',
    evidence: 'Job Bank coded 92 of 107 postings titled "business analyst" or "business systems analyst" (Aug-Oct 2026) as 21221.',
  },
  {
    title: 'Engineering Project Coordinator',
    slug: 'engineering-project-coordinator',
    appId: 'eng-project-coordinator',
    // A tech/software project coordinator (Meera is a returning QA/software engineer), not construction.
    noc: '21222',
    nocTitle: 'Information systems specialists',
    confidence: 'medium',
    evidence:
      'Job Bank\'s standardised title "project coordinator - information technology (IT)" was used by all 3 matching postings (Aug-Oct 2026), all coded 21222. No posting used "software project coordinator" or "technical project coordinator". Generic "project coordinator" postings (coded 70010, Construction managers) were rejected as construction roles. Few postings, so medium confidence.',
  },
];

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** Match by display title (any case/spacing), slug, or the app's role id (e.g. "qa-automation"). */
export function findRole(title: string): RoleMapping | undefined {
  const t = norm(title);
  const id = title.trim().toLowerCase();
  return ROLES.find((r) => norm(r.title) === t || r.slug === id || r.appId === id);
}

export const PROVINCES: Record<string, string> = {
  NL: 'Newfoundland and Labrador',
  PE: 'Prince Edward Island',
  NS: 'Nova Scotia',
  NB: 'New Brunswick',
  QC: 'Quebec',
  ON: 'Ontario',
  MB: 'Manitoba',
  SK: 'Saskatchewan',
  AB: 'Alberta',
  BC: 'British Columbia',
  YT: 'Yukon',
  NT: 'Northwest Territories',
  NU: 'Nunavut',
};
