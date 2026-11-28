/** Run: cd server && npm test */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { addDays, buildPrompt, cacheGet, cacheKey, cacheSet, extractJsonArray, filterEvents, groundedDomains } from './liveOpportunities.js';

const q = { city: 'Waterloo, ON', gapStatus: 'returning' as const, interests: ['QA Automation'], today: '2026-11-28', days: 45 };
const sources = [{ title: 'kpl.org', uri: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/abc' }, { title: 'uwaterloo.ca' }];
const ev = (over: Record<string, unknown> = {}) => ({
  title: 'Resume workshop for returners',
  organizer: 'Kitchener Public Library',
  type: 'Workshop',
  startDate: '2026-12-05',
  location: 'Central Library, Kitchener',
  online: false,
  whyRelevant: 'Hands-on help to update your resume.',
  url: 'https://www.kpl.org/events/resume-workshop',
  ...over,
});

describe('live opportunities', () => {
  it('builds a prompt with the city, window and mode', () => {
    const p = buildPrompt(q);
    assert.match(p, /Waterloo, ON/);
    assert.match(p, /2026-11-28 and 2027-01-12/);
    assert.match(p, /returning to work/);
    assert.match(buildPrompt({ ...q, gapStatus: 'onBreak' }), /on a career break/);
    assert.match(p, /Never invent/);
  });

  it('parses JSON arrays, with or without fences or prose', () => {
    assert.equal(extractJsonArray('[{"a":1}]').length, 1);
    assert.equal(extractJsonArray('```json\n[{"a":1},{"b":2}]\n```').length, 2);
    assert.equal(extractJsonArray('Here you go: [{"a":1}] hope that helps').length, 1);
    assert.deepEqual(extractJsonArray('no json here'), []);
  });

  it('reads grounded domains (titles, real hosts; not the redirect host)', () => {
    const d = groundedDomains(sources);
    assert.ok(d.has('kpl.org') && d.has('uwaterloo.ca'));
    assert.ok(![...d].some((x) => x.includes('vertexaisearch')));
  });

  it('keeps grounded, upcoming events and drops invented or past ones', () => {
    const out = filterEvents(
      [
        ev(),
        ev({ title: 'Made-up event', url: 'https://not-in-search.example.com/x' }),
        ev({ title: 'Past event', startDate: '2026-11-01' }),
        ev({ title: 'Too far out', startDate: '2027-03-01' }),
        ev({ title: 'Bad date', startDate: 'next Tuesday' }),
        ev({ title: 'Career fair', url: 'https://uwaterloo.ca/careers/fair', startDate: '2026-12-01', type: 'Mixer' }),
        ev(), // duplicate
      ],
      sources,
      q,
    );
    assert.deepEqual(out.map((e) => e.title), ['Career fair', 'Resume workshop for returners']);
    assert.equal(out[0].type, 'Other');
    assert.equal(out[1].sourceDomain, 'kpl.org');
  });

  it('returns nothing when the search returned no sources', () => {
    assert.deepEqual(filterEvents([ev()], [], q), []);
  });

  it('caches per city/mode/interests/day for 6 hours', () => {
    const key = cacheKey(q);
    assert.equal(key, cacheKey({ ...q, city: ' waterloo, on ', interests: ['qa automation'] }));
    cacheSet(key, { ok: 1 }, 1000);
    assert.deepEqual(cacheGet(key, 1000 + 60_000), { ok: 1 });
    assert.equal(cacheGet(key, 1000 + 7 * 3600_000), undefined);
  });

  it('adds days across months', () => {
    assert.equal(addDays('2026-12-20', 15), '2027-01-04');
  });
});
