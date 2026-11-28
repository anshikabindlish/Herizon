/** Run: cd server && npm test   (node:test via tsx; no extra packages) */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { findRole } from './roles.js';

describe('findRole: app role ids are aliases', () => {
  it('"qa-automation" -> QA Automation Engineer (NOC 22222)', () => {
    const r = findRole('qa-automation');
    assert.equal(r?.title, 'QA Automation Engineer');
    assert.equal(r?.noc, '22222');
  });

  it('"tech-ba" -> Technical Business Analyst (NOC 21221)', () => {
    const r = findRole('tech-ba');
    assert.equal(r?.title, 'Technical Business Analyst');
    assert.equal(r?.noc, '21221');
  });

  it('"eng-project-coordinator" -> Engineering Project Coordinator (NOC 21222)', () => {
    const r = findRole('eng-project-coordinator');
    assert.equal(r?.title, 'Engineering Project Coordinator');
    assert.equal(r?.noc, '21222');
  });

  it('still accepts display titles and slugs, and rejects unknown ids', () => {
    assert.equal(findRole('QA Automation Engineer')?.appId, 'qa-automation');
    assert.equal(findRole('technical-business-analyst')?.appId, 'tech-ba');
    assert.equal(findRole('Engineering-Manager'), undefined);
  });
});
