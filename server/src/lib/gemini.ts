import { GoogleGenAI, type Part } from '@google/genai';
import { z } from 'zod';

export const MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
/** Tried in order when the primary model is overloaded (503/429) or times out. */
export const FALLBACK_MODELS = (process.env.GEMINI_FALLBACK_MODELS ?? 'gemini-3-flash-preview,gemini-3.5-flash-lite')
  .split(',')
  .map((m) => m.trim())
  .filter((m) => m && m !== MODEL);
const ATTEMPT_TIMEOUT_MS = Number(process.env.GEMINI_TIMEOUT_MS) || 15_000;

/** Errors worth switching model for, rather than re-asking the same one. */
function isCapacityError(err: unknown): boolean {
  const msg = err instanceof Error ? `${err.name} ${err.message}` : String(err);
  return /\b(503|429|UNAVAILABLE|RESOURCE_EXHAUSTED|high demand|overloaded|timeout|timed out|aborted)\b/i.test(msg);
}

let client: GoogleGenAI | null = null;
export function getClient(): GoogleGenAI | null {
  if (!process.env.GEMINI_API_KEY) return null;
  client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  return client;
}

export type Source = 'gemini' | 'mock';

/** Gemini's structured output accepts a JSON Schema subset; drop keys it doesn't need. */
function toGeminiSchema(schema: z.ZodType): unknown {
  const json = z.toJSONSchema(schema, { target: 'draft-7' }) as Record<string, unknown>;
  delete json.$schema;
  return json;
}

/** Pull the first JSON object out of a reply, tolerating ```json fences. */
function parseJson(text: string): unknown {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) return JSON.parse(cleaned.slice(start, end + 1));
    throw new Error('No JSON object in model reply');
  }
}

interface GenerateOptions<T> {
  label: string;
  system: string;
  parts: Part[];
  schema: z.ZodType<T>;
  mock: () => T;
  temperature?: number;
  /**
   * For screens that wait on the reply (the app falls back to mock after 4 s): try the fast
   * model first with a short per-attempt timeout, then the usual chain.
   */
  preferFast?: boolean;
}

/** Low-latency model for interactive replies. */
export const FAST_MODEL = process.env.GEMINI_FAST_MODEL || 'gemini-3.5-flash-lite';
const FAST_ATTEMPT_TIMEOUT_MS = 3_500;

/**
 * Ask Gemini for JSON matching `schema`. Validates with zod. On a bad/invalid reply
 * it re-asks once with a correction; on overload (503/429) or timeout it moves to the
 * next model in [MODEL, ...FALLBACK_MODELS]. If everything fails, returns `mock()`.
 */
export async function generateJson<T>(
  opts: GenerateOptions<T>,
): Promise<{ data: T; source: Source; model?: string }> {
  const ai = getClient();
  if (!ai) {
    console.warn(`[${opts.label}] GEMINI_API_KEY missing; using mock response`);
    return { data: opts.mock(), source: 'mock' };
  }

  const responseJsonSchema = toGeminiSchema(opts.schema);
  const models = opts.preferFast ? [...new Set([FAST_MODEL, MODEL, ...FALLBACK_MODELS])] : [MODEL, ...FALLBACK_MODELS];
  let invalidReply: string | null = null; // set when the last reply parsed but failed validation
  let corrections = 0;

  for (let i = 0; i < models.length; ) {
    const model = models[i];
    try {
      const parts = invalidReply
        ? [
            ...opts.parts,
            {
              text: `Your previous reply was invalid (${invalidReply.slice(0, 300)}). Reply again with ONLY a JSON object that matches the schema exactly.`,
            },
          ]
        : opts.parts;
      const res = await ai.models.generateContent({
        model,
        contents: [{ role: 'user', parts }],
        config: {
          systemInstruction: opts.system,
          responseMimeType: 'application/json',
          responseJsonSchema,
          temperature: opts.temperature ?? 0.6,
          // Gemini rejects request deadlines under 10 s, so a short wait is enforced with an abort signal.
          // apiVersion is pinned: per-request httpOptions otherwise drop preview models to v1 (404).
          httpOptions: { timeout: Math.max(ATTEMPT_TIMEOUT_MS, 10_000), apiVersion: 'v1beta' },
          ...(opts.preferFast && model === FAST_MODEL ? { abortSignal: AbortSignal.timeout(FAST_ATTEMPT_TIMEOUT_MS) } : {}),
        },
      });
      const parsed = opts.schema.safeParse(parseJson(res.text ?? ''));
      if (parsed.success) {
        if (model !== MODEL && !(opts.preferFast && model === FAST_MODEL)) console.warn(`[${opts.label}] served by fallback model ${model}`);
        return { data: parsed.data, source: 'gemini', model };
      }
      invalidReply = z.prettifyError(parsed.error);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[${opts.label}] ${model} failed: ${msg.slice(0, 300)}`);
      if (isCapacityError(err)) {
        i++; // overloaded or slow: try the next model
        continue;
      }
      invalidReply = msg; // e.g. reply wasn't JSON
    }
    console.warn(`[${opts.label}] ${model} gave an invalid reply: ${String(invalidReply).slice(0, 300)}`);
    if (++corrections > 1) i++; // one correction retry overall, then move on
  }

  console.warn(`[${opts.label}] all models failed (${models.join(', ')}); falling back to mock response`);
  return { data: opts.mock(), source: 'mock' };
}
