import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../data/companions');
const ID_RE = /^[a-z0-9-]{1,64}$/;

export interface Chunk {
  id: string;
  text: string;
}

export interface Transcript {
  companionId: string;
  isPlaceholder: boolean;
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
  const body = raw.trim();
  const isPlaceholder = body === '' || /^\[PLACEHOLDER\b/i.test(body);
  return { companionId, isPlaceholder, chunks: isPlaceholder ? [] : chunkText(body) };
}

/**
 * Paragraph-aware chunking: pack paragraphs up to ~700 chars, carrying the last
 * paragraph over as overlap so an answer split across a boundary is still findable.
 */
export function chunkText(text: string, maxChars = 700): Chunk[] {
  const paras = text
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let current: string[] = [];
  let len = 0;
  for (const p of paras) {
    if (len + p.length > maxChars && current.length) {
      chunks.push(current.join('\n\n'));
      const overlap = current[current.length - 1];
      current = overlap.length < maxChars / 2 ? [overlap] : [];
      len = current.reduce((n, s) => n + s.length, 0);
    }
    current.push(p);
    len += p.length;
  }
  if (current.length) chunks.push(current.join('\n\n'));
  return chunks.map((t, i) => ({ id: `c${i}`, text: t }));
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

/** BM25 keyword scoring over chunks. Returns top-k chunks with score > 0. */
export function retrieve(chunks: Chunk[], query: string, k = 3): (Chunk & { score: number })[] {
  if (!chunks.length) return [];
  const qTerms = [...new Set(tokenize(query))];
  if (!qTerms.length) return [];

  const docs = chunks.map((c) => tokenize(c.text));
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

const norm = (s: string) => s.toLowerCase().replace(/[“”"’'.,!?;:()\-–—…]/g, '').replace(/\s+/g, ' ').trim();

/**
 * Grounding guard: the excerpt must appear (near-)verbatim in the cited chunk.
 * Accepts an exact normalized substring, or ≥85% of the excerpt's words appearing in order-insensitive form.
 */
export function excerptIsGrounded(excerpt: string, chunk: Chunk | undefined): boolean {
  if (!chunk || !excerpt.trim()) return false;
  const e = norm(excerpt);
  const c = norm(chunk.text);
  if (e.length >= 12 && c.includes(e)) return true;
  const words = e.split(' ').filter((w) => w.length > 2);
  if (words.length < 4) return false;
  const chunkWords = new Set(c.split(' '));
  return words.filter((w) => chunkWords.has(w)).length / words.length >= 0.85;
}

/**
 * Short, real sentences from the transcript for notifications. If the transcript
 * uses speaker labels ("Neha: ..."), only the companion's own lines are used.
 */
export function extractExcerpts(t: Transcript, limit = 10): string[] {
  const label = new RegExp(`^\\**\\s*([A-Za-z][A-Za-z .'-]{0,30}?)\\s*\\**\\s*:\\s*\\**\\s*`);
  const lines = t.chunks.flatMap((c) => c.text.split('\n\n'));
  const hasLabels = lines.some((l) => label.test(l));
  const own = lines
    .map((l) => {
      const m = l.match(label);
      if (!hasLabels) return l;
      if (!m || m[1].trim().toLowerCase() !== t.companionId.toLowerCase()) return null;
      return l.slice(m[0].length);
    })
    .filter((l): l is string => !!l);

  const seen = new Set<string>();
  const out: string[] = [];
  for (const line of own) {
    for (const s of line.split(/(?<=[.!?])\s+/)) {
      const sentence = s.trim();
      if (sentence.length < 40 || sentence.length > 180 || seen.has(sentence)) continue;
      seen.add(sentence);
      out.push(sentence);
      if (out.length >= limit) return out;
    }
  }
  return out;
}
