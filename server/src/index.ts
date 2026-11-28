import 'dotenv/config';
import express, { type ErrorRequestHandler } from 'express';
import cors from 'cors';
import os from 'node:os';
import { companion } from './routes/companion.js';
import { coach } from './routes/coach.js';
import { worth } from './routes/worth.js';
import { market } from './routes/market.js';
import { opportunities } from './routes/opportunities.js';
import { MODEL } from './lib/gemini.js';

const PORT = Number(process.env.PORT) || 8787;
const HOST = '0.0.0.0';

const app = express();
app.use(cors({ exposedHeaders: ['X-Response-Source', 'X-Response-Model'] }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => res.json({ ok: true, model: MODEL, gemini: Boolean(process.env.GEMINI_API_KEY) }));
app.use('/api/companion', companion);
app.use('/api/coach', coach);
app.use('/api/worth', worth);
app.use('/api/market', market);
app.use('/api/opportunities', opportunities);
app.use((_req, res) => res.status(404).json({ error: 'Not found' }));

const onError: ErrorRequestHandler = (err, _req, res, _next) => {
  const status = err?.status ?? err?.statusCode ?? (err?.name === 'MulterError' ? 400 : 500);
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Internal server error' : err.message });
};
app.use(onError);

function lanAddresses(): string[] {
  return Object.values(os.networkInterfaces())
    .flat()
    .filter((i): i is os.NetworkInterfaceInfo => !!i && i.family === 'IPv4' && !i.internal)
    .map((i) => i.address);
}

app.listen(PORT, HOST, () => {
  console.log(`\nHerizon server listening on ${HOST}:${PORT}`);
  console.log(`  Local:   http://localhost:${PORT}`);
  for (const ip of lanAddresses()) console.log(`  Network: http://${ip}:${PORT}   <- use this from phones on the same Wi-Fi`);
  console.log(`  Model:   ${MODEL}${process.env.GEMINI_API_KEY ? '' : '  (GEMINI_API_KEY not set: serving mock responses)'}\n`);
});
