/**
 * Our 3 roles -> NOC 2021 unit groups. Found by searching the downloaded data:
 * Job Bank's own NOC coding of postings whose job title matches the role (Aug-Oct 2026),
 * cross-checked against the occupation titles in the Wages file.
 */
export interface RoleMapping {
  title: string;
  slug: string;
  noc: string;
  nocTitle: string;
  confidence: 'high' | 'medium' | 'low';
  evidence: string;
}

export const ROLES: RoleMapping[] = [
  {
    title: 'QA Automation Engineer',
    slug: 'qa-automation-engineer',
    noc: '22222',
    nocTitle: 'Information systems testing technicians',
    confidence: 'medium',
    evidence:
      'Job Bank coded 3 of 5 postings titled QA/test automation/software tester (Aug-Oct 2026) as 22222; the others were 21231 and 21222. Few postings, so medium confidence.',
  },
  {
    title: 'Technical Business Analyst',
    slug: 'technical-business-analyst',
    noc: '21221',
    nocTitle: 'Business systems specialists',
    confidence: 'high',
    evidence: 'Job Bank coded 92 of 107 postings titled "business analyst" or "business systems analyst" (Aug-Oct 2026) as 21221.',
  },
  {
    title: 'Engineering Project Coordinator',
    slug: 'engineering-project-coordinator',
    noc: '70010',
    nocTitle: 'Construction managers',
    confidence: 'low',
    evidence:
      'No posting is titled "engineering project coordinator". Job Bank coded 95 of 102 "project coordinator" postings as 70010 (mostly construction projects); "engineering project manager" postings were coded 20010 (Engineering managers). Please check this one.',
  },
];

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export function findRole(title: string): RoleMapping | undefined {
  const t = norm(title);
  return ROLES.find((r) => norm(r.title) === t || r.slug === title.toLowerCase());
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
