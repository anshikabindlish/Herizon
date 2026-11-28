/** Owner: Ishika. HerCircle companions + offline reply rules. */
import { describe, expect, it } from '@jest/globals';

import { mockReply } from '../api';
import { COMPANIONS, getCompanion, sectionLabel } from '../companions';

describe('companions', () => {
  it('shows the real, consented companions first, with Dr. Neha featured', () => {
    expect(COMPANIONS.slice(0, 2).map((c) => c.id)).toEqual(['neha', 'priya']);
    expect(getCompanion('neha')!.featured).toBe(true);
    for (const c of COMPANIONS.slice(0, 2)) {
      expect(c.isSample).toBe(false);
      expect(c.tag).toBe('From a consented conversation');
    }
    expect(getCompanion('neha')!.name).toBe('Dr. Neha Vashisht');
    expect(getCompanion('neha')!.subtitle).toBe('PhD in Nanotechnology · came back after a 3-year break');
  });

  it('marks Madeline, Nova and Claire as sample personas with illustrated thumbnails', () => {
    const samples = COMPANIONS.filter((c) => c.isSample);
    expect(samples.map((c) => c.name)).toEqual(['Madeline', 'Nova', 'Claire']);
    for (const c of samples) {
      expect(c.tag).toBe('Sample persona');
      expect(c.face).toBeDefined(); // flat illustrations; Avatar falls back to initials if one fails
    }
    expect(new Set(samples.map((c) => c.accent)).size).toBe(3);
  });

  it('uses the agreed starter questions', () => {
    expect(getCompanion('neha')!.starter('returning')).toEqual({ text: "I'm scared my skills are outdated and I'll look stupid in interviews.", prefill: true });
    expect(getCompanion('neha')!.starter('onBreak').text).toBe("How do I keep my skills from going stale while I'm still at home?");
    expect(getCompanion('priya')!.starter('returning').text).toMatch(/^I've spent years looking after my family\./);
  });

  it("never names Priya's former employers in app data", () => {
    expect(JSON.stringify(COMPANIONS)).not.toMatch(/danfoss|emerson|alokozay/i);
  });

  it('labels source sections plainly', () => {
    expect(sectionLabel('the-fear-in-her-words')).toBe('The fear');
    expect(sectionLabel('advice-for-someone-still-at-home')).toBe('Advice for someone still at home');
  });
});

describe('offline reply', () => {
  it('is a general tip only: never a story or quote it cannot check', () => {
    const r = mockReply("I'm scared my skills are outdated", 'returning');
    expect(r.fromStory).toBeNull();
    expect(r.offline).toBe(true);
    expect(r.supportLine).toBeTruthy();
    expect(mockReply('How do I start?', 'onBreak').supportLine).toBeUndefined();
  });
});
