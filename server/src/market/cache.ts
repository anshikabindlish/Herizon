/** Reads the committed per-role JSON (data/market/roles) once and keeps it in memory. Works offline. */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import type { RoleFile } from './extract.js';
import type { RoleMapping } from './roles.js';

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../data/market/roles');
const cache = new Map<string, RoleFile | null>();

export async function loadRole(role: RoleMapping): Promise<RoleFile | null> {
  if (!cache.has(role.slug)) {
    const file = await readFile(path.join(DIR, `${role.slug}.json`), 'utf8')
      .then((t) => JSON.parse(t) as RoleFile)
      .catch(() => null);
    cache.set(role.slug, file);
  }
  return cache.get(role.slug) ?? null;
}
