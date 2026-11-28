import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../data/companions');
const ID_RE = /^[a-z0-9-]{1,64}$/;
const DIRECT_QUOTE_RE = /\(in her words\)/i;

export interface Chunk {
  /** Slug of the "## " heading, e.g. "the-fear". */
  id: string;
  heading: string;
  /** Section body exactly as it appears in the transcript file (no heading). */
  text: string;
  /** True only for sections whose heading is marked "(in her words)". */
  isDirectQuote: boolean;
}

export interface Transcript {
  companionId: string;
  isPlaceholder: boolean;
  /** The whole file, verbatim, for exact-substring checks. */
  raw: string;
  chunks: Chunk[];
}

export function isValidCompanionId(id: unknown): id is string {
  return typeof id === 'string' && ID_RE.test(id);
}

/** Load and chunk a companion transcript. Returns null if the companion doesn't exist. */
export async function loadTranscript(companionId: string): Promise<Transcript | null> {
  if (!isValidCompanionId(companionId)) return null;
  let raw: string;
  try {
    raw = await readFile(path.join(DATA_DIR, companionId, 'transcript.md'), 'utf8');
  } catch {
    return null;
  }
  const isPlaceholder = raw.trim() === '' || /^\[PLACEHOLDER\b/i.test(raw.trim());
  return { companionId, isPlaceholder, raw, chunks: isPlaceholder ? [] : chunkSections(raw) };
}

export function slugify(heading: string): string {
  return heading
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** One chunk per "## " section. Text before the first "## " (title, source note) is not a chunk. */
export function chunkSections(raw: string): Chunk[] {
  const chunks: Chunk[] = [];
  const seen = new Map<string, number>();
  for (const part of raw.split(/^## /m).slice(1)) {
    const nl = part.indexOf('\n');
    const heading = (nl < 0 ? part : part.slice(0, nl)).trim();
    const text = (nl < 0 ? '' : part.slice(nl + 1)).trim();
    if (!heading || !text) continue;
    let id = slugify(heading) || 'section';
    const n = seen.get(id) ?? 0;
    seen.set(id, n + 1);
    if (n) id = `${id}-${n + 1}`;
    chunks.push({ id, heading, text, isDirectQuote: DIRECT_QUOTE_RE.test(heading) });
  }
  return chunks;
}

const STOPWORDS = new Set(
  'a an the and or but if so of to in on at for with by from as is are was were be been being it its this that these those i me my we our you your he she her his they them their what which who how when where why do does did have has had can could would should will just not no yes very really about into than then there here also too more most some any all am im ive dont'.split(' '),
);

function tokenize(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[’']/g, '')
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 2 && !STOPWORDS.has(t))
    .map((t) => t.replace(/(ing|ed|es|s)$/, ''))
    .filter((t) => t.length > 2);
}

/** BM25 keyword scoring over sections (heading + body). Returns top-k chunks with score > 0. */
export function retrieve(chunks: Chunk[], query: string, k = 3): (Chunk & { score: number })[] {
  if (!chunks.length) return [];
  const qTerms = [...new Set(tokenize(query))];
  if (!qTerms.length) return [];

  const docs = chunks.map((c) => tokenize(`${c.heading.replace(DIRECT_QUOTE_RE, '')}\n${c.text}`));
  const avgLen = docs.reduce((n, d) => n + d.length, 0) / docs.length || 1;
  const df = new Map<string, number>();
  for (const d of docs) for (const t of new Set(d)) df.set(t, (df.get(t) ?? 0) + 1);

  const k1 = 1.4;
  const b = 0.75;
  const N = docs.length;
  return chunks
    .map((c, i) => {
      const d = docs[i];
      let score = 0;
      for (const q of qTerms) {
        const tf = d.filter((t) => t === q).length;
        if (!tf) continue;
        const idf = Math.log(1 + (N - (df.get(q) ?? 0) + 0.5) / ((df.get(q) ?? 0) + 0.5));
        score += (idf * tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * d.length) / avgLen));
      }
      return { ...c, score };
    })
    .filter((c) => c.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

/** Straighten curly quotes/apostrophes and collapse whitespace (typography only, never wording). */
export const straighten = (s: string) =>
  s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();

const words = (s: string) =>
  s
    .toLowerCase()
    .replace(/[’']/g, '')
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2);

/** Sentences (and list items) of a section body, with their exact offsets in it. */
function sentenceSpans(body: string): { start: number; end: number }[] {
  const spans: { start: number; end: number }[] = [];
  for (const m of body.matchAll(/[^.!?\n]+(?:[.!?]+|$)/gm)) {
    let start = m.index;
    let end = m.index + m[0].length;
    while (start < end && /[\s"\-]/.test(body[start])) start++;
    while (end > start && /[\s"]/.test(body[end - 1])) end--;
    if (end > start) spans.push({ start, end });
  }
  return spans;
}

/**
 * Grounding guard. Returns an excerpt that is an EXACT substring of the chunk body, or null.
 * Accepts the model's excerpt if it is already exact (after straightening typography);
 * otherwise snaps it to the contiguous run of the chunk's own sentences it was taken from.
 */
export function groundExcerpt(excerpt: string, chunk: Chunk | undefined): string | null {
  if (!chunk) return null;
  const e = straighten(excerpt).replace(/^"+|"+$/g, '').trim();
  if (e.length >= 12 && chunk.text.includes(e)) return e;

  const eWords = new Set(words(e));
  if (eWords.size < 3) return null;
  const spans = sentenceSpans(chunk.text);
  const hit = spans.map(({ start, end }) => {
    const w = words(chunk.text.slice(start, end));
    return w.length >= 3 && w.filter((x) => eWords.has(x)).length / w.length >= 0.85;
  });
  const first = hit.indexOf(true);
  const last = hit.lastIndexOf(true);
  if (first < 0 || last - first > 2) return null; // at most 3 sentences
  return chunk.text.slice(spans[first].start, spans[last].end);
}

/**
 * Short direct quotes from "(in her words)" sections only: the sentences inside quotation marks,
 * or, when a whole section is her own first-person words without quotation marks, its sentences.
 */
export function extractExcerpts(t: Transcript, limit = 10): string[] {
  const out: string[] = [];
  for (const c of t.chunks.filter((ch) => ch.isDirectQuote)) {
    const quoted = [...c.text.matchAll(/"([^"]+)"/g)].map((q) => q[1]);
    const spans = quoted.length ? quoted : c.text.split(/\n+/).map((l) => l.replace(/^[-*]\s+/, ''));
    for (const span of spans) {
      for (const s of span.split(/(?<=[.!?])\s+/)) {
        const sentence = s.trim();
        if (sentence.length < 20 || sentence.length > 180 || out.includes(sentence)) continue;
        out.push(sentence);
        if (out.length >= limit) return out;
      }
    }
  }
  return out;
}
