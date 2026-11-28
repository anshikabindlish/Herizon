/**
 * Meera: the demo persona (SAMPLE DATA, not a real person). Shared file: changes go through Anshika.
 * Content rules: no real employer names, no invented statistics, placeholders for pay/programs/dates.
 * All money figures are example figures from the context, not advice.
 */
import type {
  BreakActivity,
  NotificationsState,
  PlanState,
  ProfileState,
  TermsState,
  WealthState,
} from '../state/types';

export const meeraBio = {
  name: 'Meera',
  isSamplePersona: true,
  career: { role: 'Software Engineer', years: 4 },
  breakYears: 5,
  breakReason: 'Caregiving',
  goal: 'Upskill for about 3 months, then move into QA Automation: hybrid, part-time to start.',
} as const;

const breakActivities: BreakActivity[] = [
  { activity: 'Ran the school PTA budget', skill: 'Budget management', loggedAt: '2025-01-01' },
  { activity: "Taught a kids' coding club", skill: 'Teaching', loggedAt: '2025-01-01' },
  { activity: "Built a website for a friend's bakery", skill: 'Client delivery', loggedAt: '2025-01-01' },
];

export const meeraProfile: ProfileState = {
  gapStatus: 'returning',
  breakLength: '5 years',
  breakReasons: ['Caregiving'],
  breakActivities,
  expectedReturn: null,
  timeline: 'upskill3',
  stayReadyPace: null,
  directions: ['QA Automation'],
  workStyles: ['Hybrid', 'Part-time to start'],
  targetRoleId: 'qa-automation',
  experienceText:
    'Software engineer for 4 years (Java, SQL, REST APIs, test design, mentoring). ' +
    "5-year caregiving break: ran the school PTA budget, taught a kids' coding club, built a website for a friend's bakery.",
};

/** Same person, 2 years into her break, expecting to return in 3-12 months. */
export const meeraOnBreakProfile: ProfileState = {
  ...meeraProfile,
  gapStatus: 'onBreak',
  breakLength: '2 years',
  expectedReturn: '3to12',
  timeline: null,
  stayReadyPace: 'light',
};

/** Professional DNA (screen 4) */
export const meeraSkills = {
  career: ['Java', 'SQL', 'REST APIs', 'Test design', 'Mentoring'],
  fromBreak: breakActivities.map((a) => ({ skill: a.skill!, source: a.activity })),
};

/** MarketBridge roles (screen 5) */
export const meeraRoles = [
  { id: 'qa-automation', title: 'QA Automation Engineer', fit: 'Strong fit' },
  { id: 'tech-ba', title: 'Technical Business Analyst', fit: 'Good fit' },
  { id: 'eng-project-coordinator', title: 'Engineering Project Coordinator', fit: 'Adjacent path' },
] as const;

/** Resume relaunch add-ons (screen 6) */
export const meeraResumeAddOns = [
  { id: 'playwright', title: 'Playwright course', weeks: 4 },
  { id: 'portfolio', title: 'Portfolio project', weeks: 3 },
  { id: 'cicd', title: 'CI/CD refresher', weeks: 2 },
] as const;

/** HerWealth example figures (screens 11-12). Estimates, not financial or tax advice. */
export const meeraWealthExample = {
  savings: 18000,
  monthlyExpenses: 3000,
  /** Lowest point of savings per scenario (negative = short) */
  lowestPoint: { jobNow: 12000, upskill3: 5400, retrain6: -6000 },
  /** Estimated net take-home per month */
  netTakeHome: { fullTime: 3100, partTime: 2070, contract: 2800 },
} as const;

/** Benefits checker (screen 13). Curated by hand; the AI never decides eligibility. */
export const meeraBenefits = [
  { id: 'ctc', name: 'Canada Training Credit', status: 'possiblyEligible', verified: '[date]' },
  { id: 'cpp-crd', name: 'CPP child-rearing provision', status: 'possiblyEligible', verified: '[date]' },
  { id: 'on-ccfr', name: "Ontario's child care fee reduction", status: 'possiblyEligible', verified: '[date]' },
  { id: 'ccb', name: 'Canada Child Benefit', status: 'receiving', verified: '[date]' },
] as const;

/** Employer offers (screen 8). Never real company names. */
export const meeraOffers = [
  { id: 'employer-a', employer: 'Employer A' },
  { id: 'employer-b', employer: 'Employer B' },
  { id: 'employer-c', employer: 'Employer C' },
] as const;

export const meeraPlan: PlanState = {
  mode: 'return',
  weeks: [],
  today: [
    { id: 'refresh', title: '10-minute refresh', done: false, kind: 'refresh' },
    { id: 'gap-story', title: 'Practise your gap story', done: false, kind: 'gapStory' },
    { id: 'offer', title: 'Review a new offer', done: false, kind: 'offer' },
  ],
  currentWeek: 3, // "Week 3 of 12"
  keepWarmSessionsThisMonth: 0,
};

export const meeraOnBreakPlan: PlanState = {
  mode: 'stayReady',
  weeks: [],
  today: [],
  currentWeek: 0,
  keepWarmSessionsThisMonth: 0,
};

export const meeraWealth: WealthState = {
  savings: meeraWealthExample.savings,
  monthlyExpenses: meeraWealthExample.monthlyExpenses,
  selectedScenario: 'upskill3',
  selectedJobType: 'partTime',
};

export const meeraTerms: TermsState = {
  myTerms: {
    // Kept identical to Candidate #A27 in the Base44 employer portal, so pitches line up term by term.
    targetRoles: ['QA Automation Engineer', 'Technical Business Analyst'],
    pay: '[placeholder]',
    hours: 'Part-time to start, 24 h/week',
    location: 'Toronto, ON',
    mustHaves: [
      'Hybrid, 3 days a week',
      'Part-time for the first 3 months',
      'Learning budget',
      'Mentor in the first 90 days',
      'Flexible hours around school pickup',
    ],
    visibleToEmployers: true,
    hideNameUntilAccept: true,
  },
  published: false,
  candidateCode: 'A27',
};

export const defaultNotifications: NotificationsState = {
  enabled: false,
  hour: 9,
  minute: 0,
  frequency: 'daily',
  paused: false,
};
