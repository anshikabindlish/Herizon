# HERIZON

*Your experience never expired.* A mobile-first app that helps women return to work after a career break.
HerHacks 2026 · Ishika, Anshika, Reva.

Expo SDK 58 · TypeScript · expo-router. **Read [AGENTS.md](./AGENTS.md) first.** It holds the folder ownership rules and the full product context.

## Run it

```bash
npm install
```

```bash
cp .env.example .env
```

```bash
npx expo start
```

* Press **w** to open the web version (used for the demo), or scan the QR code with **Expo Go** (iOS: Camera app; Android: Expo Go app). Expo Go must support SDK 58, so update it from the store if it complains.
* Phone can't connect (different Wi-Fi, campus network, VPN)? Use a tunnel:

```bash
npx expo start --tunnel
```

* Web only: `npm run web`. Typecheck before pushing: `npm run typecheck`.
* Stuck on a stale state? Open **My terms → Settings → Reset demo** (Meera returning / Meera on break / First launch).

## Environment variables (`.env`)

| Variable | What | Default |
|---|---|---|
| `EXPO_PUBLIC_API_URL` | Our Gemini proxy server in `server/` | `http://localhost:8787` |
| `EXPO_PUBLIC_BASE44_APP_ID` | Base44 "HERIZON for Employers" app id (from the Base44 editor URL) | empty, so Base44 calls use mock data |

* On a **phone**, `localhost` is the phone itself. Use your laptop's LAN IP instead, e.g. `EXPO_PUBLIC_API_URL=http://192.168.1.20:8787` (or a tunnel URL for the server).
* `EXPO_PUBLIC_*` values are baked in at bundle time. Restart `npx expo start` after editing `.env` (add `-c` to clear the cache if they don't update).
* Never put secrets in `EXPO_PUBLIC_*` vars: they ship inside the app. The Gemini key lives only in `server/.env`. Both `.env` files are git-ignored.
* Every network call falls back to mock data within 4 seconds, so the app works with neither value set.

## Git workflow: one branch per person

```bash
git checkout main && git pull
```

```bash
git checkout -b anshika   # or ishika / reva
```

Work only in your own folders (see AGENTS.md), commit small and often, then:

```bash
git pull origin main     # bring in teammates' work; should merge cleanly
```

```bash
git push -u origin anshika
```

Open a PR into `main` and merge it. Repeat often (every hour or so), so nobody drifts far from `main`.
Shared files (`src/theme`, `src/components/ui`, `src/state`, `src/data`, `src/config.ts`, shared layouts, `package.json`) change only through Anshika. Need a new dependency? Ask Anshika to add it with `npx expo install`.

## Layout

```
app/                  routes (expo-router)
  (tabs)/             Home · Grow · Circle · Wealth · My terms (floating glass tab bar)
  onboarding/ chat/ worth/ settings/   full-screen routes (no tab bar)
src/
  theme/              tokens + fonts
  components/ui/      GlassCard, Chip, PrimaryButton, SerifHeadline, AmbientBackground, Disclaimer, ModeBadge, Screen ...
  state/              Zustand store (persisted)
  data/meera.ts       demo persona
  features/<x>/       feature code, one folder per owner area
  lib/                base44 client, withFallback
server/               Gemini proxy (Ishika)
docs/                 (Reva)
design/               original designs: read only, never import
```
