import { z } from 'zod';
import type { Request, Response, NextFunction } from 'express';
import type { Source } from './gemini.js';

export const GapStatus = z.enum(['returning', 'onBreak']).default('returning');
export type GapStatus = z.infer<typeof GapStatus>;

/** Accept activities as an array or a comma/newline-separated string. */
export const Activities = z
  .union([z.array(z.string()), z.string()])
  .optional()
  .transform((v) =>
    (Array.isArray(v) ? v : (v ?? '').split(/[,\n]/))
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 20),
  );

export function gapContext(status: GapStatus): string {
  return status === 'onBreak'
    ? 'She is currently ON A CAREER BREAK (e.g. caregiving, health, family, study). She is not job-hunting yet. Be unhurried and low-pressure: frame everything as early exploration and gentle preparation, never as urgent, and never imply the break is a problem to fix.'
    : 'She is RETURNING TO WORK after a career break and is actively preparing to re-enter. Be practical and encouraging: focus on concrete next steps and on framing her break as a strength with confidence, not apology.';
}

export function send<T>(res: Response, result: { data: T; source: Source; model?: string }) {
  res.setHeader('X-Response-Source', result.source);
  if (result.model) res.setHeader('X-Response-Model', result.model);
  res.json(result.data);
}

export function badRequest(res: Response, error: z.ZodError) {
  res.status(400).json({ error: 'Invalid request', details: z.flattenError(error).fieldErrors });
}

export const asyncRoute =
  (fn: (req: Request, res: Response) => Promise<unknown>) => (req: Request, res: Response, next: NextFunction) =>
    fn(req, res).catch(next);
