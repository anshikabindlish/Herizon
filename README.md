# HERIZON

**Her + Horizon.** *Your experience never expired.*

![HERIZON welcome screen: the HERIZON wordmark, a glowing lotus on the horizon and "Come back stronger, better and on your own terms."](assets/readme/welcome.png)

HERIZON is a mobile-first app that helps women return to work after a career break, whether for caregiving, health, relocation or anything else. It treats the break as experience, not a gap.

Built at **HerHacks 2026, Waterloo** by Ishika, Anshika and Reva.

## What it does

1. **Finds the value in her experience**, including what she did during the break. Running a school budget, teaching a club or building a website for a friend all count.
2. **Matches her to today's roles**, showing what she already has and what to refresh.
3. **Supports her with AI companions** grounded in real, consented stories of women who've made the return. Every answer separates "from her story" from "general tip".
4. **Shows the money side honestly**, using transparent formulas, never AI guesses.

## Two modes, from the very first question

Right after Welcome, HERIZON asks **"Where are you right now?"**

* **"I've had a break and I'm ready to return"**: a 12-week return plan, roles to apply for now, a relaunched resume, and "Can I afford to come back?".
* **"I'm on a break right now"**: a light stay-ready plan with no end date, roles to watch, a living resume that grows as she logs break skills, and her break runway.

She can switch any time, and nothing she logged is lost.

## The app

| Pillar | Screens |
|---|---|
| **Get started** | Welcome · Experience intake · Goals & timeline |
| **See your worth** | Professional DNA (a 3D helix of career + break skills) · MarketBridge roles · Resume relaunch |
| **On your terms** | HerTerms profile: employers see an anonymous candidate and pitch why their offer fits her. No bidding. · Employer offers |
| **HerCircle** | AI companions built on consented conversations · Companion chat with cited sources |
| **HerWealth** | Return-to-work simulator · True take-home (including benefits that shrink as income rises) · Break runway · Money you might be missing |
| **Keep momentum** | Home · Daily refresh · Gap story coach (practise "tell me about the gap in your resume") · Opportunities |

### HERIZON for Employers

The other side of HerTerms is a separate employer web app built on Base44. Employers browse anonymous candidates and write a pitch against each of her terms. A **Pitch coach** flags language that penalises career breaks and suggests break-positive wording. A **Trust desk** keeps hand-curated opportunities with verified sources, plus a registry of which stories are consented and how they may be used.

## Principles

* **Private by default, at her own pace.** No guilt language, and missed days quietly roll forward.
* **Honest numbers.** Every money figure comes from a visible formula and is labelled as an estimate, not financial or tax advice. The app never decides benefit eligibility.
* **Consent first.** Companions only use stories their owners agreed to share, and never invent their words.
* **No fake data.** No real employer names and no invented statistics. The demo persona, Meera, is sample data.

## Built with

Expo (React Native + TypeScript + expo-router), running on phones through Expo Go and on the web. Gemini powers the AI features through a small server, so no keys ship in the app. Base44 powers the employer portal.

## Run it locally

```bash
npm install
```

```bash
cp .env.example .env
```

```bash
npx expo start
```

Press **w** for web or scan the QR code with Expo Go. If your phone can't connect, use `npx expo start --tunnel`. Run the tests with `npm test`.

Team conventions and the full product brief are in [AGENTS.md](./AGENTS.md).
