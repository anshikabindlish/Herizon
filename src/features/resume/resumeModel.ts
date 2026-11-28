/**
 * Resume builder: pure, unit-tested. Everything comes from her profile (no AI).
 * The career-break line is written with confidence: what she did, not an apology.
 */
import { meeraBio, meeraResumeAddOns, meeraSkills } from '@/data/meera';
import type { ProfileState, Timeline } from '@/state/types';

import { roleById } from '../roles/roles';

/** Sample dates for Meera: returning (5-year break, now over) / on break (still on it). */
export const BREAK_YEARS = { returning: '2020-2025', onBreak: '2023-present' } as const;

export const TIMELINE_WEEKS: Record<Timeline, number> = { asap: 4, upskill3: 12, retrain6: 24 };

export interface AddOn {
  id: string;
  title: string;
  weeks: number;
}

export interface ResumeModel {
  name: string;
  headline: string;
  summary: string;
  draft: boolean;
  experience: { title: string; detail: string }[];
  breakLine: string;
  careerSkills: string[];
  breakSkills: { skill: string; source: string }[];
  learning: AddOn[];
}

const lowerFirst = (s: string) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s);

/** "Career break, 2020-2025: caregiving; ran the school PTA budget, taught a kids' coding club, ..." */
export function careerBreakLine(profile: Pick<ProfileState, 'gapStatus' | 'breakReasons' | 'breakActivities'>): string {
  const years = profile.gapStatus === 'onBreak' ? BREAK_YEARS.onBreak : BREAK_YEARS.returning;
  const reasons = (profile.breakReasons ?? []).map((r) => r.toLowerCase()).join(' and ');
  const acts = [...new Set((profile.breakActivities ?? []).map((a) => lowerFirst(a.activity.trim())).filter(Boolean))];
  const parts = [reasons, acts.join(', ')].filter(Boolean);
  return `Career break, ${years}${parts.length ? `: ${parts.join('; ')}` : ''}`;
}

/**
 * Add-ons that fit her timeline, in order (Playwright course 4w, portfolio project 3w, CI/CD refresher 2w).
 * Returning: keep adding while the total fits the timeline (asap 4w, upskill ~12w, retrain 24w).
 * On break: all of them, at a keep-warm pace with no deadline.
 */
export function addOnsForTimeline(timeline: Timeline | null | undefined, onBreak: boolean): AddOn[] {
  const all: AddOn[] = meeraResumeAddOns.map((a) => ({ id: a.id, title: a.title, weeks: a.weeks }));
  if (onBreak) return all;
  const budget = TIMELINE_WEEKS[timeline ?? 'upskill3'];
  const out: AddOn[] = [];
  let used = 0;
  for (const a of all) {
    if (used + a.weeks > budget) continue;
    out.push(a);
    used += a.weeks;
  }
  return out;
}

export function buildResume(profile: ProfileState, includedAddOnIds?: string[]): ResumeModel {
  const onBreak = profile.gapStatus === 'onBreak';
  const role = roleById(profile.targetRoleId)?.title ?? 'QA Automation Engineer';
  const breakSkills = (profile.breakActivities ?? []).length
    ? profile.breakActivities.map((a) => ({ skill: a.skill ?? a.activity, source: a.activity }))
    : meeraSkills.fromBreak.map((b) => ({ skill: b.skill, source: b.source }));
  const offered = addOnsForTimeline(profile.timeline, onBreak);
  const learning = includedAddOnIds ? offered.filter((a) => includedAddOnIds.includes(a.id)) : offered;
  const breakSkillNames = breakSkills.map((b) => lowerFirst(b.skill)).slice(0, 3).join(', ');

  return {
    name: meeraBio.name,
    headline: onBreak ? `Software engineer · building toward ${role}` : `${role} · software engineer`,
    summary: onBreak
      ? `Software engineer with ${meeraBio.career.years} years of Java, REST API and test design experience, currently on a ${meeraBio.breakReason.toLowerCase()} break and keeping skills warm for a move into ${role} roles.`
      : `Software engineer with ${meeraBio.career.years} years of Java, REST API and test design experience, returning from a ${meeraBio.breakReason.toLowerCase()} break with fresh ${breakSkillNames} experience and a clear focus on ${role} work.`,
    draft: onBreak,
    experience: [{ title: meeraBio.career.role, detail: `${meeraBio.career.years} years · Java, SQL, REST APIs, test design, mentoring` }],
    breakLine: careerBreakLine(profile),
    careerSkills: [...meeraSkills.career],
    breakSkills,
    learning,
  };
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Print-ready HTML for "Download PDF". */
export function resumeHtml(m: ResumeModel): string {
  const li = (xs: string[]) => xs.map((x) => `<li>${esc(x)}</li>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(m.name)} - Resume</title>
<style>
  @page { margin: 18mm; }
  body { font-family: Georgia, 'Times New Roman', serif; color: #1f1622; line-height: 1.45; }
  h1 { font-size: 28px; margin: 0; }
  .headline { font-family: Helvetica, Arial, sans-serif; color: #6b5a72; margin: 4px 0 14px; font-size: 13px; }
  h2 { font-family: Helvetica, Arial, sans-serif; font-size: 11px; letter-spacing: 1.5px; text-transform: uppercase; color: #9a7a4e; border-bottom: 1px solid #e8dcc8; padding-bottom: 3px; margin-top: 18px; }
  p, li { font-family: Helvetica, Arial, sans-serif; font-size: 12.5px; }
  .break { background: #fbf6ef; border-left: 3px solid #c9a274; padding: 8px 10px; }
  .draft { display: inline-block; font-family: Helvetica, Arial, sans-serif; font-size: 10px; letter-spacing: 1px; text-transform: uppercase; border: 1px solid #c9a274; color: #9a7a4e; padding: 2px 6px; border-radius: 4px; margin-left: 8px; vertical-align: middle; }
</style></head><body>
  <h1>${esc(m.name)}${m.draft ? '<span class="draft">Draft</span>' : ''}</h1>
  <div class="headline">${esc(m.headline)}</div>
  <p>${esc(m.summary)}</p>
  <h2>Experience</h2>
  ${m.experience.map((e) => `<p><strong>${esc(e.title)}</strong><br>${esc(e.detail)}</p>`).join('')}
  <p class="break"><strong>${esc(m.breakLine)}</strong></p>
  <h2>Skills</h2>
  <ul>${li(m.careerSkills)}</ul>
  <h2>From my career break</h2>
  <ul>${li(m.breakSkills.map((b) => `${b.skill}: ${b.source}`))}</ul>
  ${m.learning.length ? `<h2>Currently learning</h2><ul>${li(m.learning.map((a) => `${a.title} (${a.weeks} weeks)`))}</ul>` : ''}
</body></html>`;
}
