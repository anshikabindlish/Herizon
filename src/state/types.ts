/** Shared state types. Shared file: changes go through Anshika. */

export type GapStatus = 'returning' | 'onBreak';
export type ExpectedReturn = 'notSure' | 'within3' | '3to12' | '1yearPlus';
export type Timeline = 'asap' | 'upskill3' | 'retrain6';
export type StayReadyPace = 'light' | 'steady';

export interface BreakActivity {
  activity: string;
  skill?: string;
  /** ISO date string */
  loggedAt: string;
}

export interface ProfileState {
  gapStatus: GapStatus | null;
  /** Free text, e.g. "5 years" */
  breakLength: string | null;
  breakReasons: string[];
  breakActivities: BreakActivity[];
  expectedReturn: ExpectedReturn | null;
  timeline: Timeline | null;
  stayReadyPace: StayReadyPace | null;
  directions: string[];
  workStyles: string[];
  targetRoleId: string | null;
  experienceText: string;
}

/** Plan slice: Ishika owns its contents (gap coach). Kept loose on purpose. */
export type PlanMode = 'return' | 'stayReady';

export interface PlanTask {
  id: string;
  title: string;
  done: boolean;
  kind?: string;
}

export interface PlanWeek {
  week: number;
  phase?: string;
  tasks: PlanTask[];
}

export interface PlanState {
  mode: PlanMode | null;
  weeks: PlanWeek[];
  today: PlanTask[];
  currentWeek: number;
  keepWarmSessionsThisMonth: number;
}

export type WealthScenario = 'jobNow' | 'upskill3' | 'retrain6';
export type JobType = 'fullTime' | 'partTime' | 'contract';

export interface WealthState {
  savings: number;
  monthlyExpenses: number;
  selectedScenario: WealthScenario;
  selectedJobType: JobType;
}

export interface MyTerms {
  targetRoles: string[];
  /** Placeholder until real ranges are agreed. Never invent figures. */
  pay: string;
  hours: string;
  location: string;
  mustHaves: string[];
  visibleToEmployers: boolean;
  hideNameUntilAccept: boolean;
}

export interface TermsState {
  myTerms: MyTerms;
  published: boolean;
  candidateCode: string | null;
}

export interface NotificationsState {
  enabled: boolean;
  hour: number;
  minute: number;
  frequency: 'daily' | '3week';
  paused: boolean;
}

export type Persona = 'meera' | 'meeraOnBreak' | 'blank';
