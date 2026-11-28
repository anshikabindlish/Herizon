/** Run: cd server && npm test */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { describe, it } from 'node:test';

import { getCompanionProfile, mentionsBlocked } from './companions.js';
import { extractExcerpts, groundExcerpt, loadTranscript } from './rag.js';

describe('companion transcripts', () => {
  it('chunks Neha by "## " section; only "(in her words)" sections are direct quotes', async () => {
    const t = (await loadTranscript('neha'))!;
    assert.equal(t.chunks.length, 10);
    assert.deepEqual(t.chunks.filter((c) => c.isDirectQuote).map((c) => c.id), [
      'advice-for-someone-scared-of-interviews-in-her-words',
      'one-thing-she-wishes-shed-known-in-her-words',
    ]);
  });

  it('chunks Priya by section, every one in her words, and keeps her file unchanged', async () => {
    const t = (await loadTranscript('priya'))!;
    assert.equal(t.chunks.length, 10);
    assert.ok(t.chunks.every((c) => c.isDirectQuote));
    assert.equal(t.raw, await readFile(new URL('../../data/companions/priya/transcript.md', import.meta.url), 'utf8'));
  });

  it('grounds an excerpt to an exact substring of the transcript', async () => {
    const t = (await loadTranscript('priya'))!;
    const chunk = t.chunks.find((c) => c.id === 'the-fear-in-her-words')!;
    const g = groundExcerpt("My biggest concern wasn't whether I would perform well in an interview.", chunk);
    assert.ok(g && t.raw.includes(g));
    assert.equal(groundExcerpt('I always wanted to be an astronaut and never looked back.', chunk), null);
  });

  it("filters Priya's former employers out of excerpts", async () => {
    const priya = getCompanionProfile('priya')!;
    const excerpts = extractExcerpts((await loadTranscript('priya'))!, 50).filter((e) => !mentionsBlocked(e, priya));
    assert.ok(excerpts.length > 10);
    assert.ok(excerpts.every((e) => !/danfoss|emerson|alokozay/i.test(e)));
  });

  it('has no transcript for sample personas', async () => {
    for (const id of ['madeline', 'nova', 'claire']) {
      assert.equal(getCompanionProfile(id)!.isSample, true);
      assert.equal(await loadTranscript(id), null);
    }
  });
});
