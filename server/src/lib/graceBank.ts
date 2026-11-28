/**
 * Owner: Ishika. Grace's question bank + a transparent, rule-based scorer.
 * NO imports on purpose: the server uses it (mock + question suggestions for Gemini) and the app
 * imports the same file as its offline fallback, so both stay in step.
 *
 * Content rules: no real company names (offers are "Employer A/B/C"); Grace never states facts
 * about a company; STAR hints only use break activities she actually listed.
 */

export type GraceMode = 'gapStory' | 'behavioral' | 'technical' | 'sprint';
export type GapStatus = 'returning' | 'onBreak';

export interface GraceQuestion {
  id: string;
  mode: Exclude<GraceMode, 'sprint'> | 'sprint';
  text: string;
  /** Weak-spot label this question practises (contains the skill's name where there is one). */
  weakSpot: string;
  skillId?: string;
  /** Short code snippet for "spot the bug" questions. */
  code?: string;
  /** Words a strong answer usually mentions (used by the mock scorer only). */
  keywords?: string[];
  /** For behavioural questions: which kind of break activity fits best. */
  activityMatch?: RegExp;
}

export interface GraceFeedback {
  strengths: string[]; // exactly 2
  tryThis: string[]; // exactly 1
  score: number; // 0-100
  weakSpots: string[];
}

export interface GraceReply {
  message: string;
  question?: string;
  questionId?: string;
  starHint?: string;
  code?: string;
  skillId?: string;
  feedback?: GraceFeedback;
  supportLine?: string;
  /** What Grace will focus on next time (shown at the end of a session). */
  focusNext?: string;
  /** Crisis safety reply: practice paused, support line only. */
  crisis?: boolean;
}

export interface GraceRequest {
  mode: GraceMode;
  role: string;
  company?: string;
  offer?: { employer: string; matches?: string[] };
  history: { role: 'grace' | 'user'; text: string }[];
  answer?: string;
  gapStatus: GapStatus;
  weakSpots: string[];
  breakActivities: string[];
  name?: string;
}

// ---------- Question bank ----------

export const GAP_STORY_QUESTION = 'So, tell me about the gap in your resume.';

export const BANK: GraceQuestion[] = [
  // Gap story
  { id: 'gap-main', mode: 'gapStory', text: GAP_STORY_QUESTION, weakSpot: 'Gap story: the full answer' },
  { id: 'gap-relevant', mode: 'gapStory', text: 'What did you do during your break that is relevant to this role?', weakSpot: 'Gap story: linking the break to the role' },
  { id: 'gap-why-now', mode: 'gapStory', text: 'Why is now the right time for you to come back?', weakSpot: 'Gap story: why now' },

  // Behavioural (STAR, drawn from her break activities)
  { id: 'beh-budget', mode: 'behavioral', text: 'Tell me about a time you managed a budget or limited resources.', weakSpot: 'STAR: the Result step', activityMatch: /budget|pta|financ|money/i },
  { id: 'beh-explain', mode: 'behavioral', text: 'Describe a time you explained something technical to a beginner.', weakSpot: 'STAR: your specific Action', activityMatch: /teach|coding|club|class|tutor/i },
  { id: 'beh-deliver', mode: 'behavioral', text: 'Tell me about delivering something for a client or stakeholder on a deadline.', weakSpot: 'STAR: the Result step', activityMatch: /website|bakery|client|freelanc|built/i },
  { id: 'beh-priorities', mode: 'behavioral', text: 'Tell me about a time you juggled competing priorities.', weakSpot: 'STAR: setting the Situation' },
  { id: 'beh-setback', mode: 'behavioral', text: "Describe a time something didn't go to plan. What did you do?", weakSpot: 'STAR: your specific Action' },

  // Technical (QA Automation)
  {
    id: 'tech-test-design',
    mode: 'technical',
    text: 'Design test cases for a login form with email and password. Which cases would you cover first, and why?',
    weakSpot: 'Test design: choosing test cases',
    skillId: 'test-design',
    keywords: ['valid', 'invalid', 'empty', 'boundary', 'edge', 'lock', 'error', 'priority', 'risk'],
  },
  {
    id: 'tech-bug',
    mode: 'technical',
    text: 'Spot the bug in this Playwright test. What would happen when it runs?',
    weakSpot: 'Playwright: awaiting assertions',
    skillId: 'playwright',
    code: [
      "test('shows welcome after sign in', async ({ page }) => {",
      "  await page.goto('/login');",
      "  await page.getByLabel('Email').fill('test.user@example.com');",
      "  await page.getByLabel('Password').fill('correct-horse');",
      "  await page.getByRole('button', { name: 'Sign in' }).click();",
      "  expect(page.getByText('Welcome')).toBeVisible();",
      '});',
    ].join('\n'),
    keywords: ['await', 'promise', 'assert', 'pass', 'false', 'retry', 'async'],
  },
  {
    id: 'tech-sql',
    mode: 'technical',
    text: 'Write a query that lists every customer with their number of orders, including customers with none.',
    weakSpot: 'SQL: joins',
    skillId: 'sql',
    keywords: ['left join', 'count', 'group by', 'null', 'customers', 'orders'],
  },
  {
    id: 'tech-rest',
    mode: 'technical',
    text: 'How would you test a POST /orders endpoint? Which cases and status codes would you check?',
    weakSpot: 'REST APIs: status codes',
    skillId: 'rest-apis',
    keywords: ['201', '400', '401', '403', '404', '422', 'invalid', 'auth', 'schema', 'duplicate'],
  },
  {
    id: 'tech-pyramid',
    mode: 'technical',
    text: 'A team only has slow end-to-end UI tests. How would you rebalance their suite using the test pyramid?',
    weakSpot: 'Test design: the test pyramid',
    skillId: 'test-design',
    keywords: ['unit', 'api', 'integration', 'fast', 'flaky', 'critical', 'pyramid'],
  },
  {
    id: 'tech-ci',
    mode: 'technical',
    text: 'Your Playwright tests pass locally but fail in CI about one run in five. How would you investigate?',
    weakSpot: 'CI/CD basics',
    skillId: 'cicd',
    keywords: ['flaky', 'trace', 'retry', 'wait', 'data', 'timeout', 'log', 'isolat'],
  },
];

/** Sprint questions are tailored at runtime (role / company she typed / offer). Never states company facts. */
function sprintQuestions(req: Pick<GraceRequest, 'role' | 'company' | 'offer'>): GraceQuestion[] {
  const company = req.company?.trim();
  const out: GraceQuestion[] = [
    {
      id: 'sprint-why',
      mode: 'sprint',
      text: company
        ? `Why do you want this ${req.role} role at ${company}?`
        : `Why do you want this ${req.role} role?`,
      weakSpot: 'Sprint: why this role',
    },
  ];
  if (req.offer) {
    out.push({
      id: 'sprint-offer',
      mode: 'sprint',
      text: `${req.offer.employer} has pitched you for a ${req.role} role. Which of your terms matters most to you, and how would you raise it in the interview?`,
      weakSpot: 'Sprint: talking about your terms',
    });
  }
  out.push({
    id: 'sprint-questions',
    mode: 'sprint',
    text: company
      ? `What two questions would you like to ask ${company} at the end of the interview?`
      : 'What two questions would you like to ask them at the end of the interview?',
    weakSpot: 'Sprint: your questions for them',
  });
  return out;
}

const normal = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();

export function questionsFor(req: Pick<GraceRequest, 'mode' | 'role' | 'company' | 'offer'>): GraceQuestion[] {
  if (req.mode === 'sprint') {
    // A sprint mixes its tailored questions with one gap story, one STAR and one technical rep.
    return [
      ...sprintQuestions(req),
      BANK.find((q) => q.id === 'gap-main')!,
      BANK.find((q) => q.id === 'beh-priorities')!,
      BANK.find((q) => q.id === 'tech-test-design')!,
    ];
  }
  return BANK.filter((q) => q.mode === req.mode);
}

/** Next question: one that practises a recent weak spot first, then anything not asked yet. */
export function pickNextQuestion(req: GraceRequest): GraceQuestion {
  const pool = questionsFor(req);
  const asked = new Set(req.history.filter((h) => h.role === 'grace').map((h) => normal(h.text)));
  const fresh = pool.filter((q) => ![...asked].some((a) => a.includes(normal(q.text))));
  const weak = req.weakSpots.map((w) => w.toLowerCase());
  const byWeak = fresh.find((q) => weak.some((w) => w === q.weakSpot.toLowerCase() || (q.skillId && w.includes(q.skillId.replace('-', ' ')))));
  return byWeak ?? fresh[0] ?? pool[req.history.length % pool.length];
}

/** STAR hint from HER listed break activities only (never invents details). */
export function starHint(q: GraceQuestion, activities: string[]): string | undefined {
  if (q.mode !== 'behavioral' && q.id !== 'beh-priorities') return undefined;
  const act = (q.activityMatch && activities.find((a) => q.activityMatch!.test(a))) ?? activities[0];
  const situation = act ? `Situation: ${act.charAt(0).toLowerCase()}${act.slice(1)}.` : 'Situation: a moment from work or from your break.';
  return `${situation} Task: what you were responsible for. Action: what you did, step by step. Result: what changed, ideally with a number.`;
}

/** Lines of the last question Grace asked (what an answer is answering). */
export function lastQuestion(req: GraceRequest): GraceQuestion | undefined {
  const lastGrace = [...req.history].reverse().find((h) => h.role === 'grace');
  if (!lastGrace) return undefined;
  const t = normal(lastGrace.text);
  return [...questionsFor(req), ...BANK].find((q) => t.includes(normal(q.text)));
}

// ---------- Rule-based scorer (mock only; Gemini scores when available) ----------

const APOLOGY = /\b(sorry|unfortunately|i know it looks|just a (mom|mum|housewife|parent)|only a|i wasn'?t doing anything|i didn'?t do anything|gap was bad)\b/i;
const FORWARD = /\b(ready|excited|looking forward|now i|that'?s why|which is why|bring|eager|keen)\b/i;
const UPSKILL = /\b(course|playwright|learn(ed|t|ing)?|certif|refresh|kept|practis|practic|built|project)\b/i;
const RESULT = /\b(result|so that|which meant|led to|as a result|saved|reduced|increased|grew|finished|delivered|launched)\b|\d/i;
const OWNERSHIP = /\bI (did|built|led|set|wrote|created|organi[sz]ed|ran|taught|decided|planned|made|fixed|tracked)\b/i;
export const OVERWHELM =
  /\b(overwhelm\w*|anxious|anxiety|panic\w*|scared|terrified|exhausted|can'?t cope|too much|hopeless|stuck|crying|stress(ed|ful)?|worthless|giving up)\b/i;

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean);
const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const quote = (s: string) => {
  const w = words(s.replace(/["“”]/g, ''));
  return `“${w.slice(0, 7).join(' ')}${w.length > 7 ? '…' : ''}”`;
};
const clamp = (n: number) => Math.max(25, Math.min(95, Math.round(n)));

export function scoreAnswer(q: GraceQuestion | undefined, answer: string, gapStatus: GapStatus): GraceFeedback {
  const a = answer.trim();
  const n = words(a).length;
  const mode = q?.mode ?? 'behavioral';
  const strengths: string[] = [];
  const gaps: { tip: string; weak: string }[] = [];
  let score = 50;

  if (n >= 25) score += 8;
  if (n >= 60) score += 7;
  if (n < 12) gaps.push({ tip: 'Add two or three more sentences so the interviewer can picture it.', weak: q?.weakSpot ?? 'Answer length' });
  if (n >= 4) strengths.push(`You started clearly with ${quote(a)}.`);

  if (mode === 'gapStory' || q?.id === 'gap-main') {
    if (APOLOGY.test(a)) {
      score -= 10;
      gaps.push({ tip: 'Drop the apology. Say what you did and what it gave you, as a plain fact.', weak: 'Gap story: apologising for the break' });
    } else strengths.push('You talked about your break plainly, without apologising for it.');
    if (UPSKILL.test(a)) { score += 10; strengths.push('You showed how you kept your skills moving.'); }
    else gaps.push({ tip: 'Add one line on how you kept your skills fresh, like a course or a project.', weak: 'Gap story: linking the break to the role' });
    if (FORWARD.test(a)) { score += 10; strengths.push('You ended looking forward, which is exactly where it should land.'); }
    else gaps.push({ tip: 'Finish with one forward-looking line: why you are ready for this role now.', weak: 'Gap story: why now' });
  } else if (mode === 'behavioral' || mode === 'sprint') {
    if (OWNERSHIP.test(a)) { score += 8; strengths.push('You used "I" and owned your actions, which interviewers listen for.'); }
    else gaps.push({ tip: 'Say "I did…" for your own part, rather than "we".', weak: 'STAR: your specific Action' });
    if (RESULT.test(a)) { score += 12; strengths.push('You closed with a result, so the story has a clear ending.'); }
    else gaps.push({ tip: 'End with the Result: what changed because of you, ideally with a number.', weak: 'STAR: the Result step' });
  } else {
    const hits = (q?.keywords ?? []).filter((k) => a.toLowerCase().includes(k));
    score += Math.min(25, hits.length * 6);
    if (hits.length >= 2) strengths.push(`You covered key ideas like ${hits.slice(0, 2).join(' and ')}.`);
    if (q?.id === 'tech-bug') {
      if (/await/i.test(a)) { score += 15; strengths.push('You spotted the missing await on the assertion. That is the bug.'); }
      else gaps.push({ tip: 'Look at the last line: the assertion is never awaited, so the test can pass without checking anything.', weak: q.weakSpot });
    } else if (hits.length < 2 && q) {
      gaps.push({ tip: `Name the specific cases or terms you would use, such as ${q.keywords?.slice(0, 2).join(' or ')}.`, weak: q.weakSpot });
    }
    if (n >= 25) strengths.push('You walked through your thinking step by step.');
  }

  const fillers = [
    gapStatus === 'onBreak' ? 'You gave this early draft a real go, which is the hardest part.' : 'You answered the question that was asked.',
    'Your tone came across as calm and genuine.',
  ];
  const s = [...new Set([...strengths, ...fillers])].slice(0, 2);
  const tip = gaps[0]?.tip ?? 'Try saying it out loud once more, a little slower, and keep your strongest line for the end.';
  return { strengths: s, tryThis: [tip], score: clamp(score), weakSpots: [...new Set(gaps.map((g) => g.weak))].slice(0, 2) };
}

// ---------- Mock Grace ----------

const MODE_LABEL: Record<GraceMode, string> = {
  gapStory: 'your gap story',
  behavioral: 'STAR answers',
  technical: 'technical questions',
  sprint: 'your interview',
};

/** Plain-language "Next time we'll practise: …" from the weakest spot, or the next natural step. */
export function focusFrom(weakSpots: string[], mode: GraceMode): string {
  if (weakSpots[0]) return weakSpots[0];
  return mode === 'gapStory' ? 'a STAR answer from your break' : mode === 'behavioral' ? 'a technical question' : 'your gap story, one more time';
}

export function mockGrace(req: GraceRequest): GraceReply {
  const draft = req.gapStatus === 'onBreak';
  const answered = req.answer?.trim();
  const next = pickNextQuestion(answered ? { ...req, history: [...req.history, { role: 'user', text: answered }] } : req);
  const hint = starHint(next, req.breakActivities);
  const base = { question: next.text, questionId: next.id, starHint: hint, code: next.code, skillId: next.skillId };

  if (!answered) {
    const hello =
      req.mode === 'gapStory'
        ? draft
          ? "Let's start an early draft of your gap story. There's no wrong answer here, just a first try."
          : "Let's practise the question returners dread most. You'll be ready for it."
        : req.mode === 'sprint'
          ? `Let's get you ready for your ${req.role} interview${req.company ? ` with ${req.company}` : ''}. I won't guess anything about them; we'll focus on you.`
          : `Let's practise ${MODE_LABEL[req.mode]} for a ${req.role} role${draft ? ', as an early, no-pressure draft' : ''}.`;
    return { message: hello, ...base };
  }

  const feedback = scoreAnswer(lastQuestion(req), answered, req.gapStatus);
  const focus = focusFrom([...feedback.weakSpots, ...req.weakSpots], req.mode);
  const message = `${draft ? 'Thank you for trying this draft. ' : 'Thank you. '}${feedback.score >= 75 ? 'That was strong.' : 'There is a good answer in there.'} Next, let's work on ${lowerFirst(focus)}.`;
  const hard = feedback.score < 50 || OVERWHELM.test(answered);
  return {
    message,
    ...base,
    feedback,
    focusNext: focus,
    ...(hard ? { supportLine: "That one was hard, and it's okay to find it hard. Every rep makes the next one easier." } : {}),
  };
}
