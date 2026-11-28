import { Router } from 'express';
import { z } from 'zod';

import { asyncRoute, badRequest } from '../lib/common.js';
import { roleMarket } from '../market/signals.js';
import { findRole, PROVINCES, ROLES } from '../market/roles.js';

export const market = Router();

const Query = z.object({
  title: z.string().trim().min(1).max(120),
  province: z
    .string()
    .trim()
    .toUpperCase()
    .default('ON')
    .refine((p) => p in PROVINCES, `province must be one of ${Object.keys(PROVINCES).join(', ')}`),
});

/** GET /api/market/role?title=QA%20Automation%20Engineer&province=ON (aggregates only, offline) */
market.get(
  '/role',
  asyncRoute(async (req, res) => {
    const parsed = Query.safeParse(req.query);
    if (!parsed.success) return badRequest(res, parsed.error);
    const role = findRole(parsed.data.title);
    if (!role) return res.status(404).json({ error: 'Unknown role', roles: ROLES.map((r) => r.title) });
    res.json(await roleMarket(role, parsed.data.province));
  }),
);
