import { describe, expect, it } from '@jest/globals';

import { meeraOnBreakProfile, meeraProfile } from '@/data/meera';

import { addOnsForTimeline, buildResume, careerBreakLine, resumeHtml } from '../resumeModel';

describe('career break line', () => {
  it('is built from her break activities (returning)', () => {
    expect(careerBreakLine(meeraProfile)).toBe(
      "Career break, 2020-2025: caregiving; ran the school PTA budget, taught a kids' coding club, built a website for a friend's bakery",
    );
  });

  it('says "2023-present" while on a break', () => {
    expect(careerBreakLine(meeraOnBreakProfile)).toMatch(/^Career break, 2023-present: caregiving; /);
  });

  it('grows as she logs new activities', () => {
    const p = { ...meeraOnBreakProfile, breakActivities: [...meeraOnBreakProfile.breakActivities, { activity: 'Organised the school fundraiser', loggedAt: '2026-11-28' }] };
    expect(careerBreakLine(p)).toMatch(/organised the school fundraiser$/);
  });

  it('never apologises or says "gap"', () => {
    expect(careerBreakLine(meeraProfile)).not.toMatch(/gap|sorry|unfortunately/i);
  });
});

describe('add-ons from her timeline', () => {
  it('upskill ~3 months: Playwright 4w, portfolio 3w, CI/CD 2w', () => {
    expect(addOnsForTimeline('upskill3', false).map((a) => `${a.title} ${a.weeks}w`)).toEqual([
      'Playwright course 4w',
      'Portfolio project 3w',
      'CI/CD refresher 2w',
    ]);
  });

  it('asap only keeps what fits in 4 weeks', () => {
    expect(addOnsForTimeline('asap', false).map((a) => a.id)).toEqual(['playwright']);
  });

  it('on break keeps them all, with no deadline', () => {
    expect(addOnsForTimeline(null, true)).toHaveLength(3);
  });
});

describe('resume', () => {
  it('marks the on-break version as a draft', () => {
    expect(buildResume(meeraOnBreakProfile).draft).toBe(true);
    expect(buildResume(meeraProfile).draft).toBe(false);
  });

  it('respects which add-ons she keeps', () => {
    expect(buildResume(meeraProfile, ['cicd']).learning.map((a) => a.id)).toEqual(['cicd']);
  });

  it('escapes text in the PDF html', () => {
    const m = buildResume({ ...meeraProfile, breakActivities: [{ activity: '<script>x</script>', loggedAt: '' }] });
    const html = resumeHtml(m);
    expect(html).not.toContain('<script>x');
    expect(html).toContain('&lt;script&gt;');
  });
});
