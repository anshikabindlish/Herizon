# HERIZON: rules for humans and AI agents

Read this whole file before changing anything. Three people build in parallel; these rules keep merges painless.

## Stack

Expo SDK 58 · React Native · TypeScript (strict) · expo-router (file-based routes in `app/`) · Zustand + AsyncStorage · react-native-reanimated · expo-blur · @base44/sdk.
Import shared code with the `@/` alias (`@/components/ui`, `@/theme`, `@/state/store`, `@/data/meera`, `@/config`).

```bash
npx expo install <package>   # never plain npm install for Expo/RN packages (picks SDK-compatible versions)
npx expo start               # dev server (w = web)
npm run typecheck            # tsc --noEmit: run before every push
```

Expo changes every SDK. Check the versioned docs (https://docs.expo.dev/versions/v58.0.0/) instead of relying on memory. Only use libraries bundled in Expo Go (no custom native code).

## Folder ownership (mandatory)

| Owner | Folders / files |
|---|---|
| **Anshika** | `app/(tabs)/home`, `app/(tabs)/wealth`, `app/(tabs)/terms`, `app/settings`, `app/worth/roles.tsx`, `app/worth/resume.tsx`, `src/features/wealth`, `src/features/terms`, `src/features/notifications`, `src/features/opportunities`, `src/features/home`, `src/features/roles`, `src/features/resume`, `src/lib/base44.ts` |
| **Ishika** | `app/(tabs)/circle`, `app/(tabs)/grow`, `app/chat`, `src/features/circle`, `src/features/coach`, `server/` |
| **Reva** | `app/onboarding`, `app/worth/dna.tsx`, `src/features/onboarding`, `src/features/dna`, `docs/` (Reva also builds the Base44 employer portal outside this repo) |
| Anyone may READ | `design/` (the original screen designs, reference only; **never import from it**) |

* **Never edit another person's folder.** If you need something from someone else's area, ask them.
* **Shared files change only through Anshika:** `src/theme`, `src/components/ui`, `src/state`, `src/data`, `src/config.ts`, `src/lib/withFallback.ts`, plus the shared layouts `app/_layout.tsx`, `app/index.tsx`, `app/(tabs)/_layout.tsx`, `app/worth/_layout.tsx`, and root config (`package.json`, `app.json`, `tsconfig.json`). Need a new shared component, token or store field? Ask Anshika; until it lands, build it locally inside your own `src/features/<x>`.
* Put feature code (components, hooks, API calls, mock data) in your `src/features/<x>/` folder. Route files in `app/` should stay thin and import from there.
* Each tab folder has its own `_layout.tsx` Stack, so you can add sub-screens (e.g. `app/(tabs)/wealth/simulator.tsx`) with the tab bar still visible. Screens outside `app/(tabs)` (onboarding, chat, worth, settings) have no tab bar.
* Update your slice of the store with the generic setters (`setPlan`, `setWealth`, `setTerms`, `setNotifications`, `updateProfile`, `logBreakActivity`) instead of editing `store.ts`.
* Placeholders built with `<Placeholder>` are scaffolding. Replace them with the real screen.

## Mandatory product rules

* The **Content rules**, the **"Gap status"** rules and the **"Base44"** section in the context block below are mandatory.
* **Every screen must handle `gapStatus` `'returning'` and `'onBreak'`** (read it with `useGapStatus()`; show `<ModeBadge />` where it helps).
* **Every network call (our server or Base44) must fall back to mock data within 4 seconds.** Use `withFallback(call, mock)` from `src/lib/withFallback.ts` (timeout = `NETWORK_TIMEOUT_MS` in `src/config.ts`). The demo must work with no network.
* Gemini is called only from `server/`, never from the app. No API keys in the app.
* Every money screen shows `<Disclaimer />`. Every number comes from a transparent formula, not AI.
* **Exception (live opportunities):** Opportunities → "Happening near you" shows real, current workshops found by Gemini + Google Search on our server (`GET /api/opportunities/live`). These may name real organisations and events. They must always be labelled "Found online · not verified by HERIZON", link to their source, stay separate from the hand-verified Trust desk listings, and only include events whose link is on a page the search actually returned. Never substitute made-up events: if search fails, say so. This call may wait up to 30 s behind a visible "Searching…" state (instead of the 4 s rule); the server caches results for 6 h.
* Demo data comes from `src/data/meera.ts` (`meeraProfile`, `meeraOnBreakProfile`, ...). Never invent statistics, employer names, pay figures or Dr. Neha's words.

## Design update: dusk palette, new fonts + AR depth (overrides the colours and fonts in the context block)

* Colours (in `src/theme/tokens.ts`): dusk indigo background `#1A1530`, warm off-white text `#F4ECE6`, lavender muted `#B5A9C6`, **peach accent `#F5A877`** (token `colors.gold`), pale cream `#FBE3CB` (`colors.goldLight`), ember `#DE7F4F` (`colors.goldDeep`), soft rose `#E9A1B4` for on-break accents. Use tokens, never hex values or the old champagne `rgba(232, 201, 160, …)` tints.
* Fonts: **Fraunces** headlines (light) with its italic for the accent word (peach), **Plus Jakarta Sans** body. Use `fonts.*` tokens, never font names directly.
* Background: `<Screen>` / `<AmbientBackground>` draws drifting plum/peach/rose glows, light motes rising at three depths, and an AR floor (a perspective grid gliding towards you with a pulsing placement reticle). Every layer has depth and shifts with the pointer on web and with phone tilt (`useParallax`, expo-sensors). Keep important content off the bottom ~15% so the floor shows.

## Shared building blocks

* `src/theme/tokens.ts`: `colors`, `radius` (card = 20), `spacing`, `fonts`, `type`, `TAB_BAR_SPACE`.
* `src/components/ui`: `Screen` (ambient bg + safe area + scroll; pass `withTabBar` on tab screens), `GlassCard`, `Chip`, `PrimaryButton`, `SerifHeadline` (`accent` = italic gold word), `AmbientBackground`, `Disclaimer`, `ModeBadge`, `GlassTabBar`, `Placeholder`.
* `src/state/store.ts`: `useAppStore`, `useProfile`, `useGapStatus`, `usePlan`, `useWealth`, `useTerms`, `useNotifications`, `useActions` (`setGapStatus`, `switchToReturning`, `resetDemo('meera' | 'meeraOnBreak' | 'blank')`, setters).
* `src/lib/base44.ts`: `base44` client (null if no app id) and `listEntity(name, mock)`.

## Environment variables (`.env`, copy from `.env.example`)

* `EXPO_PUBLIC_API_URL`: our Gemini proxy in `server/` (default `http://localhost:8787`). On a phone, `localhost` is the phone itself, so use your laptop's LAN IP or a tunnel URL.
* `EXPO_PUBLIC_BASE44_APP_ID`: the Base44 employer app id (from the editor URL). Empty means Base44 calls use mock data.
* `EXPO_PUBLIC_*` values are baked in at bundle time: restart `npx expo start` (add `-c` if they don't update). Never put secrets in them; the Gemini key lives only in `server/.env`. Both `.env` files are git-ignored.

## Git workflow

One branch per person (`anshika`, `ishika`, `reva`). Commit small and often, pull `main` often, merge to `main` via PR. Because nobody edits anyone else's folders, merges should never conflict; if one does, it touched a shared file, so ask Anshika.

===== CONTEXT BLOCK =====

HERIZON: screen overview (context for the playbook)
What HERIZON is
HERIZON (Her + Horizon) is a mobile-first app that helps women return to work after a career
break (caregiving, health, relocation and so on). Tagline: "Your experience never expired."
It does four things:

* finds the value in her experience, including what she did during the break;
* matches her to today's roles;
* supports her with AI companions grounded in real, consented stories of women who've done
it;
* shows the money side honestly.
Hackathon: HerHacks 2026, Waterloo. The team is Ishika, Anshika and Reva. Gemini powers the AI
parts.
Demo persona (sample data, used on every screen): Meera. She was a software engineer for 4
years, then took a 5-year caregiving break. During the break she ran the school PTA budget,
taught a kids' coding club and built a website for a friend's bakery. Her goal is to upskill
for about 3 months and then move into QA Automation, hybrid, part-time to start.

Design direction

* Final style is dark premium. The background is deep aubergine-black (#140B1C) with soft
drifting plum, indigo and rose glows. Text is #F6EEF7, with muted #C9BBD6.
* Accents: champagne gold #E8C9A0 and rose #F3A7BF.
* Fonts: Instrument Serif for headlines (the italic gold accent word is a signature touch),
Inter for body text.
* Cards are frosted glass: translucent fill, thin light border, about 20px radius.
* Motion is calm and ambient everywhere, not one isolated spinning object. Things sway,
drift, shimmer and rise in. Several screens have a 3D moment (CSS 3D) and tilt with the
pointer.
* Layout: phone frame 390×844 with a floating glass bottom tab bar (Home · Grow · Circle ·
Wealth · My terms). The tab bar is hidden on the onboarding screens and in Chat.
* Status: the Welcome screen is finished in this style. The other 16 screens exist on the
design canvas in an earlier pastel style (blush, lilac, rose) and need restyling to match
Welcome. Their layout and interactions are final.

Screens (17), grouped by pillar
1 · Get started (build today)

1. Welcome: a gold wireframe "horizon sphere" with a glowing rose-pearl core sways above a
glowing horizon line. Around it: a light glint sweeping the horizon, a fading AR-style floor
grid, twinkling stars, rising light motes, and 3 frosted chips at different depths ("Your
skills, recognised", "Stories from women like you", "Offers on your terms"). The scene tilts
with the pointer. Headline: "Your experience / never expired." (shimmering gold italic).
Button: "Begin my return" (champagne pill with a sheen). "Sign in" sits at the top. Footer:
"Private by default · At your own pace".
2. Experience intake: three source options (Upload resume / Import LinkedIn / Type it in),
an uploaded-file confirmation, break length, reason chips (Caregiving / Health / Relocation /
Other), and "What did you do during it? (it all counts)".
3. Goals & timeline: three timeline cards (As soon as possible / Upskill ~3 months /
Retrain 6+ months). The selected card lifts in 3D, and a live "Your plan will include…" card
changes with the choice. Below are direction chips and work-style chips (Hybrid, Remote,
Part-time to start, Full-time).
2 · See your worth (build today)
4. Professional DNA: a spinning 3D double helix of skill beads (one colour for work skills,
another for break skills). Filter chips dim the other colour. Two cards follow: "From your
career" (Java, SQL, REST APIs, test design, mentoring) and "From your career break · we count
this" (budget management, teaching, client delivery, each with its source activity).
5. MarketBridge roles: a 3D stacked deck of 3 role cards that you arrow through: QA
Automation Engineer (strong fit), Technical Business Analyst (good fit), Engineering Project
Coordinator (adjacent path). Each card shows why it fits and skills split into **Already

[placeholder].
6. Resume relaunch: a floating, tilting resume preview with a confident career-break line,
plus timeline-based add-ons (Playwright course 4w, portfolio project 3w, CI/CD refresher 2w).
Buttons: Download PDF, Publish to HerTerms.
3 · On your terms (mockup only)
7. HerTerms profile: a dark card that flips in 3D between "My terms" (target roles, pay
[placeholder], hours, location, must-haves) and "What employers see" (an anonymous "Candidate
#A27" with name hidden). Toggles: visible to opted-in employers, hide my name until I accept.
Core idea: employers come to her and pitch why their offer fits her. Not "compete for her"
and not a bidding system.
8. Employer offers: pick a top priority (Flexibility / Learning / Pay) and the 3 offers
(Employer A/B/C, never real company names) re-rank with smooth animation. Each shows "Matches X
of your 5 terms".
4 · You're not alone, HerCircle (build today)
9. HerCircle companions: companion avatars orbit a central "You". Featured is "Dr. Neha's
story", a physics PhD based in Dubai, tagged "From a consented conversation". Coming soon:
Returning engineer, Career switcher, Founder after a break.
10. Companion chat: replies come in two labelled parts: "From Neha's story" (with a
source chip showing the exact excerpt) and "General tip". The footer says "An AI companion,
not Dr. Neha herself" plus a line pointing to support if overwhelmed. Her actual words are a
placeholder until the real transcript is added. Never invent her words or life details. The
demo question is "I'm scared my skills are outdated and I'll look stupid in interviews." It is
built as RAG over the consented conversation, with Gemini, citing sources.
5 · HerWealth: a money decision engine, not a budgeting app
11. Return-to-work simulator ("Can I afford to come back?"): switch between Job now /
Upskill 3 mo / Retrain 6 mo. Isometric 3D bars show the lowest point of savings; the selected
bar lifts. Example figures: savings $18,000, expenses $3,000/month. Results are $12,000, $5,400
and short $6,000. Includes a verdict line and course cost after credits.
12. True take-home: tabs for Full-time / Part-time / Contract. Shows a big net number and
an animated stacked bar: gross minus estimated taxes, child care, commute and reduced
benefits (income-tested benefits like the Canada Child Benefit drop as income rises, which
most calculators miss). Example nets: $3,100 / $2,070 / $2,800 per month.
13. Benefits checker ("Money you might be missing"): tabs for Possibly eligible /
Receiving. Covers the Canada Training Credit, the CPP child-rearing provision and Ontario's
child care fee reduction, with the Canada Child Benefit marked as receiving. Each has how to
apply, an official link and a "verified [date]". The list is curated by hand; the AI never
decides eligibility.
All money screens are labelled "Example figures / estimates, not financial or tax advice", and
every number comes from transparent formulas, not AI.
6 · Keep momentum (gap coach if time allows, the rest is pitch only)
14. Home: greeting, a 3D progress ring ("Week 3 of 12"), a "Today" checklist (10-minute
refresh, practise your gap story, review a new offer), and tiles linking to roles, offers, the
companion and opportunities.
15. Daily refresh: a streak calendar, a quick interactive quiz question (the test pyramid)
and progress bars for the skills she's rebuilding.
16. Gap story coach: a mock interview card asking "So, tell me about the gap in your
resume." A mic button shows a live waveform; feedback gives 2 strengths and 1 thing to try. The
unique hook: it practises the question returning women dread most.
17. Opportunities: filters (Returnships / Training / Events / Grants), with cards showing
"Why you match", a deadline and a verified source. Names are placeholders.
Demo path for the pitch
Welcome → Intake → Goals → DNA → Roles → Chat with Dr. Neha's story → HerWealth simulator →
HerTerms flip card.
Content rules for every screen

* Meera is a sample persona. Dr. Neha's name is used only with her consent; otherwise use "a
physics PhD".
* No real employer names. Use placeholders for pay ranges, program names and dates.
* No invented statistics.
* Every AI answer separates "her story" from "general tip".
Design canvas, with the screens laid out in rows by pillar (Ishika needs to share it from the
page): https://claude.ai/artifact/WTT9qZZWsAVg1UGANWQH9y

Decisions added on hackathon day (these override anything above)
It's a mobile app
Expo (React Native + TypeScript + expo-router). Runs on phones through Expo Go and on web for
the demo. Gemini is called only from our small server (server/), never from the app, so the key
stays secret.
Gap status: the first question HERIZON asks
Right after Welcome, HERIZON asks "Where are you right now?"

* "I've had a break and I'm ready to return" -> gapStatus = 'returning'
* "I'm on a break right now" -> gapStatus = 'onBreak'
Stored in store.profile.gapStatus. She can switch any time (Home card "I'm ready to return", or
My terms > Settings).
How each area adapts:
* Intake: returning asks "How long was your break?". onBreak asks "How long have you been on
break so far?" plus "When might you return?" (Not sure / Within 3 months / 3-12 months / 1
year+).
* Goals: returning picks a timeline (As soon as possible / Upskill ~3 months / Retrain 6+
months). onBreak picks a stay-ready pace (Light: 15 min, 3x a week / Steady: 15 min daily) and
can tap "I know when I'm returning" to set a target month.
* Professional DNA: returning = as designed. onBreak = "Growing as you go": she can log a break
activity any time and the new break skill appears on the helix.
* Roles: returning = roles to apply for now. onBreak = "Roles to watch" (what's changing in the
field, what to keep warm).
* Resume: returning = Relaunch + Publish to HerTerms. onBreak = "Living resume" draft that
updates as she logs skills; Publish stays locked until she switches to returning.
* Gap Coach: returning = 12-week return plan + Interview Sprint + full interview prep. onBreak
= Stay-ready plan: light, ongoing, no end date. It keeps skills warm, logs break skills, and
drafts her gap story early. Interview Sprint opens only if she books an interview.
* HerCircle: same companions for both. The chat sends gapStatus so general tips fit her
situation.
* HerWealth: returning = "Can I afford to come back?" simulator + True take-home. onBreak =
"Break runway": how many months her savings last on break, and what returning at month X would
look like. The benefits checker is shown in both modes.
* HerTerms: returning = active. onBreak = "Set up for later" preview; she is not visible to
employers.
* Notifications: daily in both modes. returning = return-focused. onBreak = lighter (keep-warm
task, break-skill reflection, "rest counts too"); she can choose to drop to 3 a week.
* Home: returning = "Week 3 of 12" ring + Today. onBreak = "Stay ready" ring (keep-warm
sessions this month) + Today + an "I'm ready to return" card.
* Switching onBreak -> returning: ask the Goals timeline question, then build the 12-week
return plan. Carry over every logged break skill and keep-warm progress, so nothing she did is
lost.
* Demo: a "Demo: switch mode" toggle in Settings flips gapStatus. In onBreak mode, Meera is 2
years into her break.

Gap Coach (short term + long term + interview prep)

* Long term: a 12-week return plan built from Goals. Refresh (weeks 1-4) -> Build a portfolio
project (5-8) -> Launch (9-12). 'asap' compresses it to 4 weeks; 'retrain6' extends it to 24.
Missed days quietly roll forward, with no guilt language. onBreak uses the Stay-ready plan

instead.

* Short term: a Today list (10-minute refresh, one gap-story rep, one plan task), Daily refresh
(streak calendar that never shames, a quiz question, skill bars), and Interview Sprint ("I have
an interview on [date] for [role]" -> a plan for each day until then).
* Interview prep: Gap Story Coach (record an answer, Gemini gives 2 strengths and 1 thing to
try, typing as a fallback); behavioural questions answered with STAR using her break
experiences; technical QA questions for her role; a confidence rating before and after; a saved
best version of her gap story.

Daily notifications
Local scheduled notifications (expo-notifications), one a day at a time she picks. Themes by
weekday: Mon refresh, Tue gap story, Wed HerCircle (real consented excerpts only), Thu
offer/opportunity, Fri money tip, weekend rest/reflection. Warm, no guilt, easy to pause. A
"Send test notification" button exists for the demo.
Base44: "HERIZON for Employers" (the other side of HerTerms)

* Reva builds a separate web app in Base44 for employers. Employers browse anonymous candidates
(e.g. Candidate #A27, never a name) and must write a pitch showing how their offer meets each
of her terms. There's no bidding.
* An AI "Pitch coach" inside Base44 flags language that penalises career breaks ("gap", "out of
the loop", "recent experience required") and suggests break-positive wording before the pitch
is sent.
* A "Trust desk" in the same app: hand-curated opportunities and benefits, each with a verified
date and source, plus a consent registry recording which companion stories are consented and
what they may be used for.
* Shared data lives in Base44 entities: CandidateProfile, Pitch, Opportunity, StoryConsent. The
Expo app talks to them with @base44/sdk: createClient({ appId: EXPO_PUBLIC_BASE44_APP_ID }).
* HerTerms "Publish" creates or updates her CandidateProfile.
* Employer offers (screen 8) reads her Pitch records; she can accept or decline.
* Opportunities (screen 17) reads Opportunity records.
* Every Base44 call falls back to mock data if it fails.
* Demo employers are always "Employer A/B/C". No real company names.

USP
"Other career tools help

===== END OF CONTEXT BLOCK (the USP line was cut off in the original message; complete it here) =====
