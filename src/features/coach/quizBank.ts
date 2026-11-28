/**
 * Owner: Ishika. Daily refresh questions (screen 15). Local, so it works offline.
 * Order: test pyramid -> Playwright locators -> REST status codes -> SQL joins -> CI/CD basics, then round again.
 * Each weakSpot label contains its skill's name, so a wrong answer steers Today's refresh toward that skill.
 */
import type { ProgressState } from './progress';

export interface QuizQuestion {
  id: string;
  topic: string;
  skillId: string;
  /** Logged as a weak spot when the answer isn't right yet. */
  weakSpot: string;
  question: string;
  options: string[];
  answerIndex: number;
  /** One line, kind and plain. */
  explanation: string;
}

/** Question banks by target role. Only QA Automation exists so far; other roles use it too. */
const QA_AUTOMATION: QuizQuestion[] = [
  {
    id: 'pyramid-1',
    topic: 'The test pyramid',
    skillId: 'test-design',
    weakSpot: 'Test design: the test pyramid',
    question: 'In the test pyramid, which kind of test should you usually have the most of?',
    options: ['Unit tests', 'End-to-end UI tests', 'Manual exploratory tests', 'Load tests'],
    answerIndex: 0,
    explanation: 'Unit tests are fast and cheap, so they form the wide base; end-to-end tests sit at the narrow top.',
  },
  {
    id: 'locators-1',
    topic: 'Playwright locators',
    skillId: 'playwright',
    weakSpot: 'Playwright locators',
    question: 'Which locator is the most robust choice for a button labelled "Sign in"?',
    options: [
      "page.getByRole('button', { name: 'Sign in' })",
      "page.locator('div > div:nth-child(3) button')",
      "page.locator('xpath=//button[3]')",
      "page.locator('#btn-8812')",
    ],
    answerIndex: 0,
    explanation: 'Role-based locators match what users and assistive tech see, so they survive layout changes.',
  },
  {
    id: 'rest-1',
    topic: 'REST status codes',
    skillId: 'rest-apis',
    weakSpot: 'REST APIs: status codes',
    question: 'A POST request successfully creates a new resource. Which status code is the usual reply?',
    options: ['201 Created', '204 No Content', '301 Moved Permanently', '400 Bad Request'],
    answerIndex: 0,
    explanation: '201 means something new was created, often with a Location header pointing to it.',
  },
  {
    id: 'sql-1',
    topic: 'SQL joins',
    skillId: 'sql',
    weakSpot: 'SQL: joins',
    question: 'Which join returns only the rows that have a match in both tables?',
    options: ['INNER JOIN', 'LEFT JOIN', 'FULL OUTER JOIN', 'CROSS JOIN'],
    answerIndex: 0,
    explanation: 'INNER JOIN keeps only matching pairs; the outer joins also keep rows without a match.',
  },
  {
    id: 'cicd-1',
    topic: 'CI/CD basics',
    skillId: 'cicd',
    weakSpot: 'CI/CD basics',
    question: 'In a CI pipeline, when should the automated tests usually run?',
    options: ['On every push or pull request', 'Once before a yearly release', "Only on the developer's laptop", 'Only after deploying to production'],
    answerIndex: 0,
    explanation: 'Running tests on every change catches problems while they are small and easy to trace.',
  },
  {
    id: 'pyramid-2',
    topic: 'The test pyramid',
    skillId: 'test-design',
    weakSpot: 'Test design: the test pyramid',
    question: 'Why keep the number of end-to-end UI tests small?',
    options: ['They are slower and more brittle', 'They cannot find real bugs', 'They never need maintenance', 'They only run on mobile'],
    answerIndex: 0,
    explanation: 'End-to-end tests cover real journeys but run slowly and break more easily, so keep them for critical paths.',
  },
  {
    id: 'locators-2',
    topic: 'Playwright locators',
    skillId: 'playwright',
    weakSpot: 'Playwright locators',
    question: 'What does Playwright do before locator.click() actually clicks?',
    options: [
      'Waits until the element is actionable (visible, stable, enabled)',
      'Nothing: it clicks immediately',
      'Reloads the page',
      'Takes a screenshot',
    ],
    answerIndex: 0,
    explanation: 'Auto-waiting checks the element is ready first, which removes most manual sleeps.',
  },
  {
    id: 'rest-2',
    topic: 'REST status codes',
    skillId: 'rest-apis',
    weakSpot: 'REST APIs: status codes',
    question: 'Your test calls a protected endpoint without a login token. Which status is most likely?',
    options: ['401 Unauthorized', '404 Not Found', '500 Internal Server Error', '201 Created'],
    answerIndex: 0,
    explanation: '401 means authentication is missing or invalid; 403 means you are known but not allowed.',
  },
  {
    id: 'sql-2',
    topic: 'SQL joins',
    skillId: 'sql',
    weakSpot: 'SQL: joins',
    question: 'You need every customer, including customers with no orders. Which join, from customers to orders?',
    options: ['LEFT JOIN', 'INNER JOIN', 'CROSS JOIN', 'A self join'],
    answerIndex: 0,
    explanation: 'LEFT JOIN keeps every customer and fills the order columns with NULL where there is no match.',
  },
  {
    id: 'cicd-2',
    topic: 'CI/CD basics',
    skillId: 'cicd',
    weakSpot: 'CI/CD basics',
    question: 'A test passes and fails on the same code with no changes. What is it usually called?',
    options: ['A flaky test', 'A regression', 'A smoke test', 'A unit test'],
    answerIndex: 0,
    explanation: 'Flaky tests wear down trust in CI; fixing the wait or the test data beats just re-running.',
  },
  {
    id: 'pyramid-3',
    topic: 'The test pyramid',
    skillId: 'test-design',
    weakSpot: 'Test design: the test pyramid',
    question: 'Where do API (service-level) tests sit in the test pyramid?',
    options: ['In the middle, between unit and UI tests', 'At the very top', 'Below unit tests', 'Outside the pyramid'],
    answerIndex: 0,
    explanation: 'API tests are faster than UI tests but cover more than a unit test, so they sit in the middle.',
  },
  {
    id: 'locators-3',
    topic: 'Playwright locators',
    skillId: 'playwright',
    weakSpot: 'Playwright locators',
    question: 'Which assertion keeps retrying until the text appears?',
    options: [
      "await expect(locator).toHaveText('Welcome')",
      "expect(await locator.textContent()).toBe('Welcome')",
      "expect(locator).toBe('Welcome')",
      "console.assert(locator === 'Welcome')",
    ],
    answerIndex: 0,
    explanation: 'Web-first assertions like toHaveText retry until a timeout; reading the text once does not.',
  },
];

const BANKS: Record<string, QuizQuestion[]> = { 'qa-automation': QA_AUTOMATION };

export const quizBankFor = (targetRoleId: string | null) => BANKS[targetRoleId ?? ''] ?? QA_AUTOMATION;

/** Shuffle answer options deterministically per question, so the right answer isn't always first. */
export function shuffledOptions(q: QuizQuestion): { options: string[]; answerIndex: number } {
  const order = q.options.map((_, i) => i);
  let seed = [...q.id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
  for (let i = order.length - 1; i > 0; i--) {
    seed = (seed * 1103515245 + 12345) >>> 0;
    const j = seed % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { options: order.map((i) => q.options[i]), answerIndex: order.indexOf(q.answerIndex) };
}

/**
 * Today's question: the one she already answered today, else the next one in order she hasn't
 * answered yet, else cycle through the bank again.
 */
export function questionForToday(progress: ProgressState, date: string, targetRoleId: string | null): { question: QuizQuestion; answeredToday: boolean } {
  const bank = quizBankFor(targetRoleId);
  const todays = progress.sessions.find((s) => s.date === date && s.quizId);
  if (todays) {
    const q = bank.find((b) => b.id === todays.quizId);
    if (q) return { question: q, answeredToday: true };
  }
  const answered = progress.sessions.filter((s) => s.quizId).map((s) => s.quizId!);
  const next = bank.find((b) => !answered.includes(b.id));
  return { question: next ?? bank[answered.length % bank.length], answeredToday: false };
}

/** Score for a quiz answer: practice counts either way. */
export const quizScore = (correct: boolean) => (correct ? 90 : 60);
