/**
 * Save the committed offline snapshot for /api/market/signals (one file per role).
 *   cd server && SIGNALS_TIMEOUT_MS=30000 npx tsx scripts/snapshot-signals.ts
 * The longer timeout is only for this one-off capture; the API itself keeps 4 s per source.
 */
import 'dotenv/config';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { SNAPSHOT_DIR } from '../src/market/signals/common.js';
import { marketSignals } from '../src/market/signals/index.js';
import { ROLES } from '../src/market/roles.js';

await mkdir(SNAPSHOT_DIR, { recursive: true });
for (const role of ROLES) {
  const s = await marketSignals(role.appId, 'ON');
  if (!s) continue;
  await writeFile(path.join(SNAPSHOT_DIR, `${role.appId}.json`), JSON.stringify(s, null, 1) + '\n');
  console.log(`${role.appId}: ${Object.entries(s).filter(([, v]) => (v as { status?: string })?.status).map(([k, v]) => `${k}=${(v as { status: string }).status}`).join(' ')}`);
}
