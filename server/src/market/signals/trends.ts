/**
 * "What's changing in this field": Gemini with Google Search grounding. Each note keeps only the
 * URLs Gemini's groundingMetadata ties to it; a note without a source is dropped. Notes carry no
 * figures (a number would need its own source + period) and no company names.
 */
import { FALLBACK_MODELS, FAST_MODEL, MODEL, getClient } from '../../lib/gemini.js';
import { runSource, type SourceResult } from './common.js';

export interface TrendsData {
  notes: { text: string; sources: { title: string; url: string }[] }[];
}

const ROLE_FIELD: Record<string, string> = {
  'qa-automation': 'QA automation / software test automation',
  'tech-ba': 'technical business analysis',
  'eng-project-coordinator': 'IT and software project coordination',
};

export function trendsSignal(roleId: string): Promise<SourceResult<TrendsData>> {
  const field = ROLE_FIELD[roleId] ?? ROLE_FIELD['qa-automation'];
  return runSource(
    `trends-${roleId}`,
    async (signal) => {
      const ai = getClient();
      if (!ai) throw new Error('GEMINI_API_KEY missing');
      // Grounded search has its own per-model quota: try each model until one answers.
      const prompt = `Using Google Search, write exactly 3 short notes (one sentence each, under 25 words) on what is changing right now in ${field}: tools, practices or skills employers ask for. Start each note on its own line with "- ". Do not include any numbers, percentages or statistics. Do not name any company or employer.`;
      let res: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
      let lastErr: unknown;
      for (const model of [...new Set([FAST_MODEL, ...FALLBACK_MODELS, MODEL])]) {
        try {
          res = await ai.models.generateContent({
            model,
            contents: prompt,
            config: { tools: [{ googleSearch: {} }], temperature: 0.3, abortSignal: signal, httpOptions: { timeout: 10_000, apiVersion: 'v1beta' } },
          });
          break;
        } catch (err) {
          lastErr = err;
          if (signal.aborted) throw err;
        }
      }
      if (!res) throw lastErr instanceof Error ? lastErr : new Error('no model answered');
      const text = res.text ?? '';
      const meta = res.candidates?.[0]?.groundingMetadata;
      const chunks = meta?.groundingChunks ?? [];
      const supports = meta?.groundingSupports ?? [];

      let offset = 0;
      const notes: TrendsData['notes'] = [];
      for (const line of text.split('\n')) {
        const start = text.indexOf(line, offset);
        offset = start + line.length;
        const note = line.replace(/^\s*[-*•]\s*/, '').trim();
        if (!note || !/^\s*[-*•]/.test(line)) continue;
        if (/\d/.test(note)) continue; // no figures without their own source + period
        // Sources: grounding supports whose segment falls inside this line.
        const idx = new Set(
          supports
            .filter((s) => (s.segment?.startIndex ?? -1) < offset && (s.segment?.endIndex ?? -1) > start)
            .flatMap((s) => s.groundingChunkIndices ?? []),
        );
        const sources = [...idx]
          .map((i) => chunks[i]?.web)
          .filter((w): w is { uri: string; title?: string } => !!w?.uri)
          .map((w) => ({ title: w.title ?? new URL(w.uri).host, url: w.uri }));
        if (sources.length) notes.push({ text: note, sources: sources.slice(0, 3) });
      }
      if (!notes.length) throw new Error('no grounded notes');
      return {
        data: { notes: notes.slice(0, 3) },
        source: { name: 'Gemini with Google Search grounding (cited web sources)', url: 'https://ai.google.dev/gemini-api/docs/grounding', period: `searched ${new Date().toISOString().slice(0, 10)}` },
      };
    },
    { roleId, field: 'trends' },
  );
}
