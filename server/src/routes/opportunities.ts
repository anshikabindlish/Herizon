/**
 * GET /api/opportunities/live?city=Waterloo,%20ON&gapStatus=returning&interests=QA%20Automation,Data%20analysis
 *
 * Live workshops/events near her, found with Gemini + Google Search grounding.
 * Added by Anshika (Opportunities feature). Results are real but unverified: the app labels them
 * "Found online · not verified by HERIZON" and links to the source. Never returns made-up events:
 * without a key, or on failure, it returns an empty list with a reason.
 */
import { GoogleGenAI } from '@google/genai';
import { Router } from 'express';
import { z } from 'zod';

import { asyncRoute, badRequest } from '../lib/common.js';
import { FALLBACK_MODELS, MODEL } from '../lib/gemini.js';
import {
  buildPrompt,
  cacheGet,
  cacheKey,
  cacheSet,
  extractJsonArray,
  filterEvents,
  type GroundingSource,
  type LiveEvent,
  type LiveQuery,
} from '../lib/liveOpportunities.js';

export const opportunities = Router();

const Query = z.object({
  city: z.string().trim().min(2).max(80),
  gapStatus: z.enum(['returning', 'onBreak']).default('returning'),
  interests: z
    .string()
    .optional()
    .transform((v) => (v ?? '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 6)),
  /** YYYY-MM-DD from the device, so "upcoming" uses her own calendar day */
  today: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  days: z.coerce.number().int().min(7).max(90).default(45),
});

export interface LiveResponse {
  city: string;
  fetchedAt: string;
  source: 'gemini' | 'unavailable';
  events: LiveEvent[];
  note?: string;
}

const TIMEOUT_MS = Number(process.env.GEMINI_SEARCH_TIMEOUT_MS) || 25_000;

async function searchWithGemini(q: LiveQuery): Promise<{ events: LiveEvent[]; model: string } | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  const ai = new GoogleGenAI({ apiKey });
  for (const model of [MODEL, ...FALLBACK_MODELS]) {
    try {
      const res = await ai.models.generateContent({
        model,
        contents: [{ role: 'user', parts: [{ text: buildPrompt(q) }] }],
        config: { tools: [{ googleSearch: {} }], temperature: 0.2, httpOptions: { timeout: TIMEOUT_MS } },
      });
      const sources: GroundingSource[] = (res.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [])
        .map((c) => c.web ?? {})
        .map((w) => ({ uri: w.uri, title: w.title, domain: (w as { domain?: string }).domain }));
      const events = filterEvents(extractJsonArray(res.text ?? ''), sources, q);
      return { events, model };
    } catch (err) {
      console.warn(`[opportunities/live] ${model} failed: ${(err instanceof Error ? err.message : String(err)).slice(0, 200)}`);
    }
  }
  throw new Error('all models failed');
}

opportunities.get(
  '/live',
  asyncRoute(async (req, res) => {
    const parsed = Query.safeParse(req.query);
    if (!parsed.success) return badRequest(res, parsed.error);
    const { city, gapStatus, interests, days } = parsed.data;
    const today = parsed.data.today ?? new Date().toISOString().slice(0, 10);
    const q: LiveQuery = { city, gapStatus, interests, today, days };

    const key = cacheKey(q);
    const cached = cacheGet<LiveResponse>(key);
    if (cached) {
      res.setHeader('X-Response-Source', 'cache');
      return res.json(cached);
    }

    let body: LiveResponse;
    try {
      const found = await searchWithGemini(q);
      body = found
        ? { city, fetchedAt: new Date().toISOString(), source: 'gemini', events: found.events }
        : { city, fetchedAt: new Date().toISOString(), source: 'unavailable', events: [], note: 'Live search is off: the server has no Gemini key.' };
      if (found) {
        res.setHeader('X-Response-Model', found.model);
        cacheSet(key, body);
      }
    } catch {
      body = { city, fetchedAt: new Date().toISOString(), source: 'unavailable', events: [], note: "Couldn't search the web just now." };
    }
    res.setHeader('X-Response-Source', body.source);
    res.json(body);
  }),
);
