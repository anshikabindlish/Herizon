/** Run: cd server && npm test */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { describe, it } from 'node:test';

import { countSkills, monthRange, plainText, runSource, SNAPSHOT_DIR } from './common.js';

describe('market signals', () => {
  it('counts skills with word boundaries (JavaScript is not Java, PostgreSQL is not SQL)', () => {
    const c = Object.fromEntries(
      countSkills(['We use JavaScript and PostgreSQL', 'Java 21, SQL, Playwright and CI/CD', 'GitHub Actions; test automation']).map((s) => [s.skill, s.postsWithSkill]),
    );
    assert.equal(c.Java, 1);
    assert.equal(c.SQL, 1);
    assert.equal(c['JavaScript/TypeScript'], 1);
    assert.equal(c.Playwright, 1);
    assert.equal(c['CI/CD'], 1);
    assert.equal(c['GitHub Actions'], 1);
    assert.equal(c['test automation'], 1);
  });

  it('decodes HN/HTML text before matching', () => {
    assert.equal(plainText('CI&#x2F;CD <i>&amp;</i> Postman'), 'CI/CD & Postman');
  });

  it('labels month ranges', () => {
    assert.equal(monthRange(['2026-11', '2026-09', '2026-10']), 'Sep-Nov 2026');
  });

  it('falls back to the committed snapshot when a source fails and there is no cache', async () => {
    const r = await runSource('test-never-cached', async () => {
      throw new Error('offline');
    }, { roleId: 'qa-automation', field: 'momentum' });
    assert.equal(r.status, 'snapshot');
    assert.ok(r.source?.period);
  });

  it('snapshots hold aggregates only (no employer names, post text or links to postings)', async () => {
    for (const id of ['qa-automation', 'tech-ba', 'eng-project-coordinator']) {
      const raw = await readFile(path.join(SNAPSHOT_DIR, `${id}.json`), 'utf8');
      assert.doesNotMatch(raw, /companyName|applicationLink|"description"|"text":\s*"<|"author"/);
    }
  });
});
