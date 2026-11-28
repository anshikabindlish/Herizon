/** Shapes of the Base44 "HERIZON for Employers" entities (as built in the portal). */

export interface BreakSkill {
  skill: string;
  sourceActivity: string;
}

/** What employers see. NEVER contains her name. */
export interface CandidateProfileData {
  candidateCode: string;
  targetRoles: string[];
  hoursPerWeek: string;
  workStyle: string;
  location: string;
  mustHaves: string[];
  payRange: string;
  relevantSkills: string[];
  breakSkills: BreakSkill[];
  gapStatus: 'returning' | 'onBreak';
  visible: boolean;
}

export interface CandidateProfileRecord extends CandidateProfileData {
  id: string;
  updated_date?: string;
}

export type PitchStatus = 'pending' | 'accepted' | 'declined';

export interface TermResponse {
  term: string;
  howWeMeetIt: string;
}

export interface PitchRecord {
  id: string;
  candidateCode: string;
  /** Always "Employer A/B/C". Never a real company name. */
  employerAlias: string;
  roleTitle: string;
  whyItFits: string;
  termsResponses: TermResponse[];
  matchedTermsCount: number;
  pitchCoachScore?: number;
  status: PitchStatus;
  createdAt?: string;
  created_date?: string;
}

export type OpportunityType = 'Returnship' | 'Training' | 'Event' | 'Grant';

export interface OpportunityRecord {
  id: string;
  type: OpportunityType;
  /** Placeholder names only, e.g. "[Training course name]". */
  title: string;
  whyYouMatch: string;
  /** YYYY-MM-DD */
  deadline: string;
  sourceUrl: string;
  /** YYYY-MM-DD */
  verifiedDate: string;
  active: boolean;
}

/** Where data came from: the live Base44 app or the offline mocks. */
export type DataSource = 'live' | 'mock';
