/**
 * MarketBridge role cards for Meera (sample persona). Written by hand from her profile:
 * no AI, no invented statistics, no employer names, and pay stays "[placeholder]".
 */
import { meeraRoles } from '@/data/meera';

export type RoleId = (typeof meeraRoles)[number]['id'];

export type SkillGroupId = 'relevant' | 'refresh' | 'learn';

/** Text labels (plus a symbol) so the groups never rely on colour alone. */
export const SKILL_GROUPS: { id: SkillGroupId; label: string; symbol: string }[] = [
  { id: 'relevant', label: 'Already relevant', symbol: '✓' },
  { id: 'refresh', label: 'Needs a refresh', symbol: '↻' },
  { id: 'learn', label: 'To learn', symbol: '+' },
];

export interface RoleCard {
  id: RoleId;
  title: string;
  /** "Strong fit" | "Good fit" | "Adjacent path" */
  fit: string;
  whyItFits: string;
  skills: Record<SkillGroupId, string[]>;
  pay: string;
  /** On break: one small habit that keeps this door open. */
  keepWarm: string;
}

const fitOf = (id: RoleId) => meeraRoles.find((r) => r.id === id)!;

export const ROLE_CARDS: RoleCard[] = [
  {
    id: 'qa-automation',
    title: fitOf('qa-automation').title,
    fit: fitOf('qa-automation').fit,
    whyItFits:
      'Four years of Java, REST APIs and test design is the core of automation work. Teaching a kids’ coding club shows the patience and clarity good test reviews need.',
    skills: {
      relevant: ['Test design', 'REST APIs', 'Mentoring'],
      refresh: ['Java', 'SQL'],
      learn: ['Playwright', 'CI/CD pipelines'],
    },
    pay: '[placeholder]',
    keepWarm: 'A 15-min Playwright session a week keeps this open.',
  },
  {
    id: 'tech-ba',
    title: fitOf('tech-ba').title,
    fit: fitOf('tech-ba').fit,
    whyItFits:
      'She can read an API and query a database, so she can talk to engineers in their language. Running the PTA budget and building a website for a friend’s bakery is requirements work with real clients.',
    skills: {
      relevant: ['REST APIs', 'Client delivery', 'Budget management'],
      refresh: ['SQL'],
      learn: ['Writing user stories', 'Process mapping'],
    },
    pay: '[placeholder]',
    keepWarm: 'Writing one short user story a week keeps this open.',
  },
  {
    id: 'eng-project-coordinator',
    title: fitOf('eng-project-coordinator').title,
    fit: fitOf('eng-project-coordinator').fit,
    whyItFits:
      'An adjacent path: her engineering background plus the budget, scheduling and people skills from her break. It uses less code day to day and more planning.',
    skills: {
      relevant: ['Budget management', 'Teaching', 'Client delivery'],
      refresh: ['Software delivery lifecycle'],
      learn: ['Agile planning', 'Risk tracking'],
    },
    pay: '[placeholder]',
    keepWarm: 'Planning one small community project keeps this open.',
  },
];

export const roleById = (id: string | null | undefined) => ROLE_CARDS.find((r) => r.id === id);
