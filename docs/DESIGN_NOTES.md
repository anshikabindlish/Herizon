# HERIZON design notes: Reva's screens

Screens: **1 Welcome · 1b Where are you right now? · 2 Experience intake · 3 Goals & timeline · 4 Professional DNA**

> **Source.** The original design zip is not in `design/` yet, so these notes are based on
> `AGENTS.md` (the context block and the hackathon-day decisions), the shared UI kit and the store.
> Check them against the real designs when the zip lands.

## Copy legend

Copy is marked so that nobody mistakes a draft for the spec:

| Mark | Meaning |
|---|---|
| **Copy (spec)** | Quoted word for word in `AGENTS.md`. Use as written. |
| *Copy (proposed)* | Drafted here because the spec doesn't give the wording. Check it against the designs or the team, and keep the same tone: warm, no guilt, no statistics, no real names. |

## Shared foundations (all five screens)

### Style: dark premium (from `AGENTS.md`, already in `src/theme/tokens.ts`)

| Use | Token |
|---|---|
| Background, deep aubergine-black, with drifting plum, indigo and rose glows | `colors.bg` (#140B1C), drawn by `<AmbientBackground />` inside `<Screen>` |
| Text, muted text | `colors.text` #F6EEF7, `colors.muted` #C9BBD6 |
| Accents | `colors.gold` #E8C9A0 (champagne), `colors.rose` #F3A7BF |
| Headlines | Instrument Serif via `<SerifHeadline>`. The `accent` word is italic gold, the signature touch. |
| Body text | Inter (`type.body`, `type.bodyMuted`, `type.label`, `type.caption`) |
| Cards | `<GlassCard>`: frosted, thin light border, `radius.card` = 20 |
| Primary action | `<PrimaryButton>`: champagne pill with a sweeping sheen |
| Selections | `<Chip>`. When selected it gets a gold border and gold-light text. |

The earlier screen designs (2, 3, 4) were pastel (blush, lilac, rose). Translate them like this:

| Pastel original | Dark premium |
|---|---|
| Blush or lilac page background | `<Screen>` (aubergine plus ambient glows). Never a flat light fill. |
| White or pastel cards | `<GlassCard>`. Use `strong` for the focused or selected card. |
| Rose-filled selected state | Gold border, `rgba(232,201,160,0.16)` fill and `goldLight` text (the same as a selected `Chip`) |
| Dark text on light | `colors.text` for primary, `colors.muted` for secondary |
| Pastel accent colours (two skill types) | Gold = career, rose = break (DNA helix and the legend) |
| Drop shadows | Soft coloured glow: `shadowColor: colors.gold`, low opacity, large radius |

### Layout rules

* **No tab bar** on any of these screens. Onboarding and `worth/` sit outside `app/(tabs)`, so don't pass `withTabBar`.
* Design frame is 390×844. `<Screen>` gives `padding: spacing.xl` (24) and `gap: spacing.lg` (16).
* Route files stay thin:

| Route | Screen | Feature component |
|---|---|---|
| `app/onboarding/index.tsx` | 1 Welcome | `src/features/onboarding/WelcomeScreen.tsx` |
| `app/onboarding/status.tsx` | 1b Where are you right now? | `src/features/onboarding/StatusScreen.tsx` |
| `app/onboarding/intake.tsx` | 2 Experience intake | `src/features/onboarding/IntakeScreen.tsx` |
| `app/onboarding/goals.tsx` | 3 Goals & timeline | `src/features/onboarding/GoalsScreen.tsx` |
| `app/worth/dna.tsx` | 4 Professional DNA | `src/features/dna/DnaScreen.tsx` |

* **Flow:** Welcome → Status → Intake → Goals → DNA → `/worth/roles`, following the demo path.
* **Contract with Home (Anshika):** `src/features/home/useStartReturn.ts` already pushes to
  `/onboarding/goals?mode=return` when she switches from onBreak to returning. It calls
  `switchToReturning()` first and expects Goals to send her back to Home afterwards. In that mode,
  Goals must show only the timeline question and then call `router.replace('/home')`.
* **Gap status:** onboarding *sets* `gapStatus` (on 1b) and every screen after that reads it with
  `useGapStatus()`. Welcome comes before the choice and is the same for everyone.

### Build these locally (they're not in `src/components/ui`)

Put shared onboarding pieces in `src/features/onboarding/components/`. The DNA-only pieces go in `src/features/dna/`.

| Local component | Purpose | Used on |
|---|---|---|
| `useTilt()` | Pointer or touch tilt shared values (see below) | Welcome, Goals, DNA |
| `SelectCard` | Large glass option card that lifts in 3D when selected | 1b, Intake sources, Goals timeline and pace |
| `GlassInput` | Multiline `TextInput` styled as glass | Intake, DNA log sheet |
| `Stepper` | − / value / + control for break length | Intake |
| `StepHeader` | `‹ Back` plus "Step n of 3" dots | 1b, Intake, Goals |
| `RiseIn` | `FadeInDown.duration(600).delay(d)` entering wrapper | Everywhere |

`RiseIn` copies the idea of `src/features/wealth/components/RiseIn.tsx`. Don't import it from
Anshika's folder; make our own copy. If any of these turn out to be useful to the whole team, ask
Anshika to promote them to `src/components/ui`.

### Motion principles

Motion is calm and ambient. Things sway, drift, shimmer and rise in, and there's no one isolated
spinning object.

| Kind | Timing |
|---|---|
| Ambient loops | `withRepeat(withTiming(1, { duration: 4000–18000, easing: Easing.inOut(Easing.sin) }), -1, true)` |
| Selection | `withSpring(v, { damping: 16, stiffness: 120 })`, the same feel as Anshika's `FlipCard` |
| Rise-ins | 600 ms `FadeInDown`, staggered about 80 ms per block |

Two rules for every animated screen:

* **Reduced motion.** Check `useReducedMotion()` from reanimated. When it's true, skip the loops
  (stars, motes, sway, helix spin) and keep only the static scene plus the rise-ins.
* **Performance.** Keep animated SVG nodes under about 40 per screen. Drive each scene from one
  or two shared values and derive the rest in `useAnimatedProps` or `useAnimatedStyle`.

### Recreating the web-only effects in React Native

The designs use CSS 3D (`perspective`, `preserve-3d`, `translateZ`) and pointer tilt. React Native
has **no `preserve-3d`**: children don't keep their own Z inside a rotated parent. So we fake depth
with five recipes, used on all the screens below.

**1. Perspective tilt.** Use reanimated transforms with `perspective` **first** in the array:
```ts
transform: [{ perspective: 900 }, { rotateX: `${-ty.value * 8}deg` }, { rotateY: `${tx.value * 10}deg` }]
```
This works on iOS, Android and web (react-native-web passes it through to CSS).

**2. Depth through parallax, in place of `translateZ`.** Give each layer a `depth` factor (0 =
far, 1 = near). Each layer moves `translateX: tx.value * depth * 14` and
`translateY: ty.value * depth * 10`, and is scaled by `0.9 + depth * 0.15`. Nearer layers also get
higher opacity and a little more blur. This reads as true 3D, and it's how the Welcome chips sit
"at different depths".

**3. Pointer and touch tilt, in a local `useTilt()` hook.** No new packages are needed.

* **State:** `tx` and `ty` shared values in [-1, 1].
* **Web:** `onPointerMove` on the scene `View`, normalised against `onLayout` width and height.
  `onPointerLeave` springs both values back to 0.
* **Native:** `onTouchMove` / `onTouchEnd` on the same `View`, or a `PanResponder` from
  `react-native` core. `react-native-gesture-handler` isn't installed and isn't needed. Don't let
  the scene take the gesture away from the `ScrollView`: either keep the tilt scene outside the
  scroll area, or only respond to touches on it.
* **Idle drift:** when there's no pointer, add a slow automatic sway
  (`sin(t)·0.25`, about 9 s period) so the scene still moves on a phone nobody is touching.
* **Optional gyroscope:** tilting with the device needs `expo-sensors`. It's in Expo Go, but adding
  it changes `package.json`, so ask Anshika (`npx expo install expo-sensors`). Treat it as a
  nice-to-have, not a requirement.

**4. SVG 3D math, used for the sphere and the helix.** Compute 3D points in a worklet, project
them with `scale = f / (f + z)`, and feed them to animated SVG nodes:
```ts
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const props = useAnimatedProps(() => ({ cx, cy, r: baseR * scale, opacity: 0.35 + 0.65 * depth }));
```
SVG has no z-index, so render back-facing elements first at lower opacity and front-facing ones
second. With two strands or two hemispheres, a split into two `<G>` layers is enough.

**5. Gradient text shimmer.** `MaskedView` isn't installed. There are two options:

* **(a) Use now.** Render `<SerifHeadline>` and lay a second copy of the accent phrase on top in
  `colors.goldLight`, with its opacity looping 0 → 0.6 → 0 over about 3.5 s. It reads as a soft
  shimmer and works everywhere.
* **(b) True sweep.** Ask Anshika to add `@react-native-masked-view/masked-view`, then mask an
  `expo-linear-gradient` sweep with the text.

Start with (a).

---

## 1 · Welcome

**Status:** final dark premium design. Recreate it faithfully.
**Route:** `app/onboarding/index.tsx`. **gapStatus:** not set yet, so the screen is the same for everyone.

### Layout, top to bottom

1. **Top bar.** Right-aligned **"Sign in"** text link (`type.label`, `colors.muted`).
2. **Scene**, about 55% of the screen height, tilts with the pointer:
   * twinkling stars behind everything;
   * a gold wireframe **horizon sphere** with a glowing **rose-pearl core**, swaying;
   * a glowing **horizon line** across the scene below the sphere, with a **light glint** sweeping along it;
   * a fading AR-style **floor grid** below the horizon line;
   * **rising light motes**;
   * **3 frosted chips** at different depths around the sphere.
3. **Headline**, which shimmers.
4. **Primary button.**
5. **Footer.**

### Copy

| Element | Text | Mark |
|---|---|---|
| Top link | **Sign in** | Copy (spec) |
| Chip 1 | **Your skills, recognised** | Copy (spec) |
| Chip 2 | **Stories from women like you** | Copy (spec) |
| Chip 3 | **Offers on your terms** | Copy (spec) |
| Headline | **Your experience / never expired.** (line break after "experience"; "never expired." is the shimmering gold italic) | Copy (spec) |
| Button | **Begin my return** | Copy (spec) |
| Footer | **Private by default · At your own pace** | Copy (spec) |

### Components

* `Screen` with `scroll={false}`. Put `justifyContent: 'space-between'` in `contentStyle` so the
  whole screen fits without scrolling.
* `SerifHeadline`: `text={'Your experience\nnever expired.'}`, `accent="never expired."`,
  `size={44}`, `align="center"`, plus the shimmer overlay (recipe 5a).
* `PrimaryButton`: `label="Begin my return"`. It already has the champagne pill and sheen.
* `GlassCard` for each chip, as a small pill: `padded={false}`, `borderRadius: radius.pill`,
  inner padding `spacing.md` × `spacing.sm`, and `type.label` text.
* Local: `WelcomeScene`, `HorizonSphere`, `FloorGrid`, `Stars`, `Motes`, `useTilt`.

### Behaviour

* **Begin my return** → `router.push('/onboarding/status')`.
* **Sign in** has no account system. *Proposed:* it loads the Meera demo (`resetDemo('meera')`,
  then `router.replace('/home')`). This replaces the scaffold's "Skip: load Meera demo" link, so
  judges have a one-tap way in. Confirm this with the team.

### Motion and 3D, and how to build each piece

**Horizon sphere** (react-native-svg, about 220 px across)
* Draw about 5 latitude ellipses: `rx = R·cos(φ)` and `ry = rx·0.28`, centred at `cy − R·sin(φ)`.
* Draw about 6 meridians: ellipses with `ry = R` and `rx = R·|sin(θ + spin)|`.
* Animate `spin` slowly (`withRepeat(withTiming(2π, { duration: 24000, easing: Easing.linear }))`)
  through `useAnimatedProps` on `AnimatedEllipse`. That makes the wireframe turn without real 3D.
* Strokes are `colors.gold` at 0.5–0.8 opacity, `strokeWidth` 0.8. Draw back-facing meridians
  (where `cos(θ + spin) < 0`) at 0.25 opacity (recipe 4).
* **Sway:** the whole sphere `Animated.View` rotates ±4° and bobs ±6 px over about 7 s, using sine
  easing that reverses.

**Rose-pearl core**
* A `RadialGradient` circle: `colors.rose` at the centre, fading through `colors.roseGlow` to transparent.
* Add a small white specular highlight offset to the top left so it reads as a pearl.
* Pulse: scale 1 → 1.06 and glow opacity 0.7 → 1 over about 4 s.

**Horizon line**
* A 1.5 px `LinearGradient`, horizontal, transparent → gold → transparent.
* Under it, a 24 px blurred glow band (a second gradient at 0.25 opacity).

**Glint**
* A 60 px bright segment (`goldLight` → white → transparent) whose `translateX` sweeps from −60 to
  the scene width over 2.2 s.
* Wait about 3 s between sweeps (`withRepeat(withDelay(...))`, the same pattern as `PrimaryButton`'s sheen).

**AR floor grid**
* An SVG under the horizon. Draw about 9 lines meeting at a vanishing point on the horizon, plus
  about 6 horizontal lines whose spacing grows toward the viewer (`y = h0 + k·i²`).
* Stroke: a `LinearGradient` from gold at 0.35 opacity at the horizon to 0 at the bottom, so the grid fades out.
* Optional drift: move the horizontal lines toward the viewer and wrap them, over an 8 s loop.

**Stars**
* About 18 small circles (r 0.8–1.6) at fixed seeded positions in the top 60% of the scene.
* Each twinkles on its own opacity loop (0.2 ↔ 0.9, 2–5 s, random delay).
* To save nodes, group them into 3 `Animated.View` layers with different loop phases, rather than
  animating 18 separate values.

**Rising light motes**
* About 8 dots (2–3 px, gold or rose, soft glow).
* Each loops `translateY` from the floor to about 60% up and fades in then out, over 6–10 s with staggered delays.
* Move them on a slight sine path sideways.

**Chips at depth**

| Chip | Depth | Scale | Opacity | Position |
|---|---|---|---|---|
| "Your skills, recognised" | 0.3 (far) | 0.9 | 0.75 | upper left |
| "Stories from women like you" | 1.0 (near) | 1.05 | 1 | right, sphere height |
| "Offers on your terms" | 0.6 | 0.97 | 0.88 | lower left, above the horizon |

* Each chip also bobs on its own slow loop (4–6 s, ±4 px).

**Pointer tilt** (recipes 1–3)
* The scene container rotates up to ±8° on X and ±10° on Y.
* Each layer also moves by its own depth factor: stars 0.1, grid 0.2, sphere 0.5, chips as above.
  This parallax is what makes it feel 3D.

**Entry**
* The scene fades in (800 ms).
* The headline rises in at 200 ms, the button at 350 ms and the footer at 450 ms.

---

## 1b · "Where are you right now?" (new: proposed design)

There's no design for this screen yet. This proposal follows the Welcome style and deliberately
reuses the Welcome horizon motif, so the two screens feel like one continuous moment.

**Route:** `app/onboarding/status.tsx`. **gapStatus:** this screen sets it.

### Layout, top to bottom

1. `StepHeader`: `‹ Back` (to Welcome) and step dots (1 of 3).
2. **Mini horizon illustration**, about 140 px tall: the horizon line and glint from Welcome, with
   the rose-pearl core sitting on it. The core's position shows the choice:
   * **returning:** the core *rises* above the horizon (a sunrise) and its gold rim brightens;
   * **onBreak:** the core *rests* half-set on the horizon, glowing softly, calm and unhurried;
   * nothing chosen yet: the core floats just above the line.
3. **Headline.**
4. **Subline.**
5. **Two large option cards**, stacked.
6. **Continue** button (disabled until she chooses).
7. **Footer** reassurance.

### Copy

| Element | Text | Mark |
|---|---|---|
| Headline | **Where are you right now?** Render with `accent="right now?"` | Copy (spec) for the question; the gold accent is proposed |
| Subline | *There's no wrong answer. You can switch any time.* | Copy (proposed) |
| Card A title | **I've had a break and I'm ready to return** | Copy (spec) |
| Card A body | *We'll build a return plan around the timeline you choose.* | Copy (proposed) |
| Card B title | **I'm on a break right now** | Copy (spec) |
| Card B body | *We'll help you stay ready at your own pace. Light, ongoing, no end date.* | Copy (proposed; "light, ongoing, no end date" comes from the stay-ready plan spec) |
| Button | *Continue* | Copy (proposed) |
| Footer | *You can change this later in Settings.* | Copy (proposed; the spec says she can switch from Home or My terms > Settings) |

### Components

* `Screen`, `SerifHeadline` (size 34), `PrimaryButton` (`disabled` until a card is chosen).
* Local `SelectCard`: wraps `GlassCard`, with `strong` when selected.
* Show a `<ModeBadge status={choice} />` preview inside the selected card. It already reads
  "Returning" (gold) or "On a break" (rose), so she sees the label she'll carry through the app.

### Behaviour

* **Continue:** `setGapStatus(choice)` (this also sets `plan.mode`), then
  `router.push('/onboarding/intake')`.
* **Store:** nothing else is written here.

### Motion and 3D

* **SelectCard lift**, on selection with `withSpring`:
  * `perspective: 900`;
  * `rotateX` 6° → 0° (the card turns from slightly tipped back to facing her);
  * `translateY` 0 → −6 and `scale` 1 → 1.02;
  * the border fades to gold and a gold glow shadow appears;
  * the unselected card eases to opacity 0.7.
* **Horizon core:** `translateY` springs between the three positions (`damping: 18`). The glow
  colour moves toward gold for returning and stays rose for onBreak, with `interpolateColor`.
* **Entry:** headline, then card A, then card B rise in with an 80 ms stagger.
* **Pointer tilt:** none on the cards, which keeps them calm to read. The mini horizon gets the
  idle drift only.

---

## 2 · Experience intake

**Original style:** pastel. Restyled here to dark premium; layout and interactions are final.
**Route:** `app/onboarding/intake.tsx`.

### Layout, top to bottom

1. `StepHeader`: `‹ Back` and step dots (2 of 3). Top right: `<ModeBadge />`.
2. Headline and subline.
3. **Three source options**, as a row of 3 compact `SelectCard`s or stacked on narrow screens:
   Upload resume / Import LinkedIn / Type it in.
4. **Source result:**
   * **Upload:** a confirmation card showing the uploaded file (✓ icon, file name, "Change").
   * **LinkedIn:** a "Sample import" card with the parsed summary.
   * **Type:** a `GlassInput` that expands.
5. **Break length:** the wording depends on mode (see Copy), with a `Stepper`.
6. **onBreak only:** "When might you return?" chips.
7. **Reason chips:** Caregiving / Health / Relocation / Other. More than one can be selected.
8. **"What did you do during it? (it all counts)":** a `GlassInput`, plus quick-add chips that
   become logged break activities.
9. **Continue** button.

### Copy

| Element | Text | Mark |
|---|---|---|
| Headline | *Tell us about your experience* with `accent="your experience"` | Copy (proposed) |
| Subline | *All of it, before and during your break.* | Copy (proposed) |
| Source 1 | **Upload resume** | Copy (spec) |
| Source 2 | **Import LinkedIn** | Copy (spec) |
| Source 3 | **Type it in** | Copy (spec) |
| Upload confirmation | *✓ Meera_Resume.pdf · Uploaded* and *Change* | Copy (proposed). The file name is sample-persona data; keep it visibly a sample. |
| Break length (returning) | **How long was your break?** | Copy (spec) |
| Break length (onBreak) | **How long have you been on break so far?** | Copy (spec) |
| Return timing (onBreak only) | **When might you return?** Chips: **Not sure** / **Within 3 months** / **3-12 months** / **1 year+** | Copy (spec) |
| Reason label | *Why did you take a break?* with the sub-label *Only if you'd like to share.* | Copy (proposed) |
| Reason chips | **Caregiving** / **Health** / **Relocation** / **Other** | Copy (spec) |
| Activities | **What did you do during it? (it all counts)** | Copy (spec) |
| Activities placeholder | *e.g. ran the school PTA budget* | Copy (proposed; the example is one of Meera's sample activities) |
| Quick-add chips (demo) | *Ran the school PTA budget* · *Taught a kids' coding club* · *Built a website for a friend's bakery* | From `meera.ts` (sample data) |
| Button | *Continue* | Copy (proposed) |

### Components

* `Screen`, `SerifHeadline`, `ModeBadge`, `GlassCard`, `Chip`, `PrimaryButton`.
* Local: `SelectCard`, `GlassInput`, `Stepper`, `StepHeader`.

### Behaviour and data

* **Upload resume.** `expo-document-picker` is **not installed**.
  * Demo: tapping Upload shows the confirmation card immediately (a mock) and fills
    `experienceText` from `meeraProfile.experienceText`.
  * For a real picker: ask Anshika to `npx expo install expo-document-picker`. It's in Expo Go,
    and the confirmation card stays the same.
  * There's no parsing on-device. Any AI parsing would go through `server/` with `withFallback`.
* **Import LinkedIn.** Mock only, since there's no API. Show "Sample import" so it's clearly not
  real, and fill the same `experienceText`.
* **Type it in.** A free text `GlassInput`, which writes `experienceText`.
* **Break length:** the `Stepper` in years (0–15, with a "Less than a year" step at 0). Writes a
  string, e.g. `"5 years"`.
  * Meera returning = 5 years.
  * Meera onBreak = 2 years (`meeraOnBreakProfile`).
* **Return timing** (onBreak) → `expectedReturn`: `'notSure' | 'within3' | '3to12' | '1yearPlus'`.
* **Reasons** → `breakReasons: string[]`.
* **Activities:** each entry or quick chip → `logBreakActivity(activity, skill?)`.
  * The skill can be left empty for now (DNA can show "Skill to name" for unnamed ones). Never
    let AI invent a skill on-device.
  * Pre-filled demo activities already carry skills: Budget management, Teaching, Client delivery.
* **Continue:** `updateProfile({ breakLength, breakReasons, expectedReturn, experienceText })`,
  then `router.push('/onboarding/goals')`.
* **Prefill:** if `profile` already has values (for example, the Meera demo was loaded), show them
  pre-selected.

### Motion and 3D

* **Source cards:** the selected card lifts (`SelectCard` spring). The result area below enters
  with `FadeInDown` and a `Layout` transition (`LinearTransition.springify().damping(18)`), so the
  form reflows smoothly when the result appears.
* **Upload confirmation:** the ✓ draws in as an SVG path, animating `strokeDashoffset` over 500 ms.
  The card's border pulses gold once.
* **onBreak return-timing block:** mounts with `FadeInDown` (it only exists in onBreak mode).
* **Quick-add chip:** when tapped, it shrinks into the activity list and a new row rises in.
* **3D:** this is a form, so keep it light. Only the source-card lift. No pointer tilt.

---

## 3 · Goals & timeline

**Original style:** pastel. Restyled here to dark premium; layout and interactions are final.
**Route:** `app/onboarding/goals.tsx`, plus the `?mode=return` variant (see the Home contract above).

### Layout, top to bottom: returning

1. `StepHeader` (3 of 3) and `<ModeBadge />`.
2. Headline.
3. **Three timeline cards:** As soon as possible / Upskill ~3 months / Retrain 6+ months. The
   selected card lifts in 3D.
4. A live **"Your plan will include…"** card that changes with the choice.
5. **Direction chips.**
6. **Work-style chips:** Hybrid, Remote, Part-time to start, Full-time.
7. Primary button.

### Layout, top to bottom: onBreak

1. Header and badge as above.
2. Headline.
3. **Two pace cards:** Light: 15 min, 3x a week / Steady: 15 min daily.
4. A live "Your plan will include…" card (stay-ready version).
5. An **"I know when I'm returning"** link, which reveals a target-month picker.
6. Direction chips and work-style chips, kept the same so the data is ready when she switches.
7. Primary button.

### Layout, `?mode=return` (onBreak → returning switch)

* Headline variant (below), then the three timeline cards and the plan card only.
* Button, then `router.replace('/home')`.
* Every logged break skill and the keep-warm progress carry over, because `switchToReturning`
  keeps them.

### Copy

| Element | Text | Mark |
|---|---|---|
| Headline (returning) | *What does your return look like?* with `accent="return"` | Copy (proposed) |
| Headline (onBreak) | *Stay ready, at your pace* with `accent="your pace"` | Copy (proposed) |
| Headline (`mode=return`) | *Ready when you are. What's your timeline?* with `accent="timeline"` | Copy (proposed) |
| Timeline cards | **As soon as possible** / **Upskill ~3 months** / **Retrain 6+ months** | Copy (spec) |
| Pace cards | **Light: 15 min, 3x a week** / **Steady: 15 min daily** | Copy (spec) |
| Live card title | **Your plan will include…** | Copy (spec) |
| Live card, asap | *A 4-week plan: Refresh → Build portfolio → Launch, compressed.* | Proposed. Lengths come from `planEngine.ts` (1/1/2 weeks). |
| Live card, upskill3 | *A 12-week plan: Refresh (weeks 1-4) → Build portfolio (5-8) → Launch (9-12).* | Spec phases, with Ishika's phase names |
| Live card, retrain6 | *A 24-week plan: Refresh → Build portfolio → Launch, 8 weeks each.* | Proposed. Lengths come from `planEngine.ts` (8/8/8). |
| Live card, onBreak | *A light stay-ready plan: keep skills warm, log break skills, and draft your gap story early. No end date.* | Paraphrase of the spec |
| Live card, onBreak sub-line | Light: *about 45 minutes a week*. Steady: *about 15 minutes a day*. | Proposed, simple arithmetic from the pace |
| Live card footnote | *Missed days roll forward. No catching up needed.* | Proposed (spec: "missed days quietly roll forward, with no guilt language") |
| Target link (onBreak) | **I know when I'm returning** | Copy (spec) |
| Target picker label | *Target month* | Copy (proposed) |
| Direction label | *Which direction interests you?* | Copy (proposed) |
| Direction chips | *QA Automation* · *Business analysis* · *Project coordination* · *Not sure yet* | Proposed, mirroring the 3 MarketBridge roles. Meera = QA Automation. |
| Work-style label | *How would you like to work?* | Copy (proposed) |
| Work-style chips | **Hybrid** · **Remote** · **Part-time to start** · **Full-time** | Copy (spec) |
| Button (returning) | *Build my plan* | Copy (proposed) |
| Button (onBreak) | *Start staying ready* | Copy (proposed) |
| Button (`mode=return`) | *Build my return plan* | Copy (proposed) |

### Components

* `Screen`, `SerifHeadline`, `ModeBadge`, `GlassCard` (the plan card uses `strong`), `Chip`
  (directions and work styles, multi-select), `PrimaryButton`.
* Local: `SelectCard` (timeline and pace cards), `StepHeader`, `MonthPicker` (a horizontal row of
  the next 12 months as `Chip`s), `useTilt` (selected card only).

### Behaviour and data

* `timeline` → `'asap' | 'upskill3' | 'retrain6'` (Meera = `upskill3`).
* `stayReadyPace` → `'light' | 'steady'` (Meera onBreak = `light`).
* `directions`, `workStyles` → `string[]` (Meera = `['QA Automation']`, `['Hybrid', 'Part-time to start']`).
* On submit: `updateProfile({...})`. Then:
  * normal onboarding: `router.push('/worth/dna')`, following the demo path;
  * `mode=return`: `router.replace('/home')`.
* **Building the plan is Ishika's job.** The coach feature reads `profile.timeline` or
  `stayReadyPace` (`buildReturnPlan` / stay-ready in `planEngine.ts`). Goals only writes the
  profile; it never builds weeks itself.
* **Gap: target month.** `ProfileState` has no field for "I know when I'm returning". Until a
  field exists, keep the chosen month in component state and show it on the plan card. Ask Anshika
  for `targetReturnMonth: string | null` (ISO `YYYY-MM`) in `src/state/types.ts`.

### Motion and 3D

* **Selected timeline or pace card lifts in 3D**, with `withSpring`, `damping: 15`:
  * `perspective: 1000`;
  * `rotateX` 10° → 0°;
  * `translateY` 0 → −10 and `scale` 1 → 1.04;
  * a gold glow shadow appears (`shadowOpacity` 0 → 0.4, `shadowRadius` 22);
  * on Android, use `elevation` plus a gold `borderColor`, because coloured shadows are weak there;
  * the unselected cards settle back to `rotateX` 6°, `scale` 0.98 and opacity 0.75, so they look
    slightly tipped away;
  * only the selected card tilts with the pointer (±4°, recipe 3).
* **Live "Your plan will include…" card:**
  * on a change, cross-fade the content (`FadeOut` 150 ms, then `FadeIn` 250 ms, with a `key`
    tied to the choice);
  * the card height animates with `LinearTransition`;
  * the three phase segments (Refresh / Build portfolio / Launch) are shown as a small bar whose
    widths animate to the `phaseLengths` ratios;
  * use the same phase colours Ishika uses in Grow if she has them; otherwise gold, a mix, and rose.
* **"I know when I'm returning":** the month row slides down with `FadeInDown` and `Layout`.
* **Entry:** cards rise in with an 80 ms stagger. The plan card comes in last.

---

## 4 · Professional DNA

**Original style:** pastel. Restyled here to dark premium.
**Route:** `app/worth/dna.tsx`. **Feature component:** `src/features/dna/DnaScreen.tsx`.

### Layout, top to bottom

1. `‹ Back`, headline, `<ModeBadge />`.
2. **Spinning 3D double helix** of skill beads, about 320 px tall: gold beads for career skills,
   rose beads for break skills.
3. A small legend under the helix.
4. **Filter chips:** All / From your career / From your break. Choosing one dims the other colour.
5. **Card: "From your career"**, showing chips for Java, SQL, REST APIs, Test design, Mentoring.
6. **Card: "From your career break · we count this"**, one row per skill with its source activity.
7. **onBreak only:** a "Log a break activity" button.
8. Primary button to Roles.

### Copy

| Element | Text | Mark |
|---|---|---|
| Headline (returning) | *Your professional DNA* with `accent="DNA"` | Copy (proposed) |
| Headline (onBreak) | **Growing as you go** with `accent="as you go"` | Spec wording ("Growing as you go"); the accent is proposed |
| Subline (returning) | *Everything you've done counts, including your break.* | Copy (proposed) |
| Subline (onBreak) | *Log a break activity any time and watch your DNA grow.* | Copy (proposed) |
| Legend | *● Career* (gold) · *● Career break* (rose) | Copy (proposed) |
| Filter chips | *All* · *From your career* · *From your break* | Copy (proposed) |
| Card 1 title | **From your career** | Copy (spec) |
| Card 1 skills | **Java** · **SQL** · **REST APIs** · **Test design** · **Mentoring** | Spec (from `meeraSkills.career`) |
| Card 2 title | **From your career break · we count this** | Copy (spec) |
| Card 2 rows | **Budget management**, from "Ran the school PTA budget" · **Teaching**, from "Taught a kids' coding club" · **Client delivery**, from "Built a website for a friend's bakery" | Spec and `meera.ts` |
| Row source prefix | *from:* | Copy (proposed) |
| Log button (onBreak) | *Log a break activity* | Copy (proposed) |
| Log sheet | Title *What did you do?*. Fields: *Activity*, *Skill it shows*. Button *Add to my DNA*. | Copy (proposed) |
| CTA (returning) | *See roles that fit* | Copy (proposed) |
| CTA (onBreak) | *See roles to watch* | Proposed (spec: onBreak roles = "Roles to watch") |

### Components

* `Screen`, `SerifHeadline`, `ModeBadge`, `Chip` (filters, and the career skills inside card 1),
  `GlassCard` (both cards and the log sheet), `PrimaryButton`.
* Local, in `src/features/dna/`:
  * `Helix`: the SVG plus reanimated scene;
  * `useSkills()`: merges `meeraSkills.career` with `profile.breakActivities` (those that have a
    `skill`), so beads and cards update live as she logs;
  * `LogActivitySheet`: a `GlassCard` over `colors.overlay`, using `GlassInput`.

### Behaviour and data

* **Career skills:** `meeraSkills.career`, which is static demo data.
* **Break skills:** taken live from `useProfile().breakActivities`. This is the single source, so
  intake entries and DNA logs both show here.
* **Log** (onBreak, or optionally both modes) → `logBreakActivity(activity, skill)`. The new bead
  and card row appear immediately.
* **Unnamed skills:** activities logged without a skill show "Skill to name" and are left off the
  helix until she names one. Never let AI make one up on-device.
* **CTA:** `router.push('/worth/roles')`.

### Motion and 3D: the helix (recipe 4)

**Geometry.** For bead `i` of `N` (about 8–12 per strand; extra beads cycle the skill list):

| Value | Formula |
|---|---|
| Vertical position | `y_i = top + i·gap` |
| Angle | `a_i = i·0.62 + spin` (strand B adds `π`) |
| x position | `x = cx + R·cos(a)` |
| Depth | `z = R·sin(a)` |
| Projection | `s = f / (f − z)` with `f ≈ 320`. Bead radius `r = 7·s`. Opacity `0.35 + 0.65·(z + R)/(2R)`. |

**Strands and colours.** Strand A carries career skills (gold), strand B carries break skills
(rose). Since Meera has 5 career skills and 3 break skills, cycle each list along its own strand.

**Rungs.** An `AnimatedLine` joins the bead pair at each `i`, stroke `colors.glassBorder`, with
opacity scaled by the average depth.

**Spin.** Animate `spin` with `withRepeat(withTiming(2π, { duration: 16000, easing: Easing.linear }), -1)`.
Each bead is an `AnimatedCircle` with `useAnimatedProps` reading `spin`. That's about 24 nodes
plus about 12 rungs, which fits within budget.

**Depth order.** SVG has no z-index. Render two `<G>` layers: every bead with `z < 0` goes in the
back group, and the rest in the front group. Each bead is duplicated, one per group, and its
opacity toggles to 0 in the group it isn't currently in. That's cheap, and it fixes overlap.

**Glow.** Each bead gets a `RadialGradient` fill (gold or rose centre, transparent edge) behind a
solid core, so beads look like lit pearls, matching the Welcome core.

**Ambient sway.** The whole helix `Animated.View` rotates on Z by ±3° and bobs ±4 px over about 8 s.

**Pointer or drag** (recipe 3):
* horizontal drag adds to `spin` (`spin.value += dx·0.01`), and the loop resumes afterwards;
* the vertical pointer tilts the scene with `rotateX` ±8° and `perspective: 900`;
* on web, a hover tilt alone is enough.

**Filter dimming:**
* `filter` shared value; each colour's opacity `withTiming` to 1 or 0.15 over 300 ms;
* the matching card below gets a gold or rose border highlight;
* the other card dims to 0.6.

**Tap a bead (proposed):** shows a small glass tooltip with the skill name and, for break skills,
the source activity. Because the beads move, hit-test against the bead's projected position at tap
time (worklet reading `spin`), or pause the spin while the tooltip is open.

**New skill appears** (onBreak, after a log):
* the new rose bead scales 0 → 1 with `withSpring`;
* a soft rose ring pulses out once (r 7 → 22, opacity 0.6 → 0);
* the card row rises in with `FadeInDown`.

**Entry:** the beads fade in one by one from bottom to top (40 ms stagger), then the spin starts.

**Reduced motion:** a static helix (fixed `spin`). Filter dimming and the new-bead fade still work.

---

## Open questions and requests

### For Anshika (shared files, nothing done here)

1. Add `targetReturnMonth: string | null` to `ProfileState`, for "I know when I'm returning" on Goals.
2. Optionally install `expo-document-picker` (real resume upload) and `expo-sensors` (gyroscope tilt). Both are in Expo Go.
3. Optionally install `@react-native-masked-view/masked-view` for a true gradient sweep on the gold headline.
4. Should `SelectCard` / `GlassInput` / `useTilt` become shared? Ishika's and Anshika's screens use similar patterns.

### For the team

5. Should "Sign in" on Welcome load the Meera demo? There's no auth system.
6. Approve the proposed copy above, especially the 1b screen and the direction chips.
7. When the design zip is in `design/`, check layouts and copy against it and update this file.
