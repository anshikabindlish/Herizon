/**
 * HerWealth formulas: pure functions, no AI, no network.
 * Every input default comes from WEALTH_ASSUMPTIONS (./assumptions.ts).
 */
import {
  JOB_TYPE_IDS,
  SCENARIO_IDS,
  WEALTH_ASSUMPTIONS,
  type JobTypeId,
  type ScenarioId,
} from './assumptions';

const A = WEALTH_ASSUMPTIONS;

// ---------------------------------------------------------------------------
// Return simulator: "Can I afford to come back?"
// ---------------------------------------------------------------------------

/**
 * Course cost after credits.
 *
 *   courseNet = max(0, courseCost − courseCredits)
 *
 * Example: upskill3 → max(0, 4,000 − 400) = $3,600.
 */
export function courseCostAfterCredits(scenario: ScenarioId): number {
  const s = A.scenarios[scenario];
  return Math.max(0, s.courseCost - s.courseCredits);
}

/**
 * Months with no paycheque. She job-hunts while training, so the wait for the first
 * paycheque overlaps the training period:
 *
 *   monthsWithoutIncome = max(trainingMonths, monthsToFirstPaycheque)
 *
 * Example: jobNow → max(0, 2) = 2 · upskill3 → max(3, 2) = 3 · retrain6 → max(6, 2) = 6.
 */
export function monthsWithoutIncome(
  scenario: ScenarioId,
  monthsToFirstPaycheque: number = A.monthsToFirstPaycheque,
): number {
  return Math.max(A.scenarios[scenario].trainingMonths, monthsToFirstPaycheque);
}

export interface SimulatorInputs {
  savings: number;
  monthlyExpenses: number;
  monthsToFirstPaycheque?: number;
}

/**
 * Lowest point of savings before the first paycheque arrives.
 *
 *   lowest = savings − monthlyExpenses × monthsWithoutIncome − courseNet
 *
 * Examples ($18,000 savings, $3,000/month):
 *   jobNow   = 18,000 − 3,000 × 2 − 0     = $12,000
 *   upskill3 = 18,000 − 3,000 × 3 − 3,600 = $5,400
 *   retrain6 = 18,000 − 3,000 × 6 − 6,000 = −$6,000 (short $6,000)
 */
export function lowestSavingsPoint(scenario: ScenarioId, inputs: SimulatorInputs): number {
  const months = monthsWithoutIncome(scenario, inputs.monthsToFirstPaycheque);
  return inputs.savings - inputs.monthlyExpenses * months - courseCostAfterCredits(scenario);
}

/** lowestSavingsPoint for every scenario, in display order. */
export function simulateAll(inputs: SimulatorInputs): Record<ScenarioId, number> {
  return Object.fromEntries(
    SCENARIO_IDS.map((id) => [id, lowestSavingsPoint(id, inputs)]),
  ) as Record<ScenarioId, number>;
}

export type Verdict = 'comfortable' | 'tight' | 'short';

/**
 * Verdict from the lowest point, measured in months of expenses kept as a cushion:
 *
 *   lowest < 0                                     → 'short'
 *   lowest ≥ monthlyExpenses × comfortableCushion  → 'comfortable'  (default cushion: 3 months)
 *   otherwise                                      → 'tight'
 */
export function simulatorVerdict(lowest: number, monthlyExpenses: number): Verdict {
  if (lowest < 0) return 'short';
  if (lowest >= monthlyExpenses * A.comfortableCushionMonths) return 'comfortable';
  return 'tight';
}

// ---------------------------------------------------------------------------
// True take-home
// ---------------------------------------------------------------------------

export interface TakeHomeBreakdown {
  jobType: JobTypeId;
  gross: number;
  estimatedTax: number;
  childCare: number;
  commute: number;
  reducedBenefits: number;
  net: number;
}

/**
 * True monthly take-home.
 *
 *   estimatedTax = round(gross × estimatedTaxRate)
 *   net = gross − estimatedTax − childCare − commute − reducedBenefits
 *
 * Examples:
 *   Full-time = 5,500 − 1,100 − 800 − 200 − 300 = $3,100
 *   Part-time = 3,000 −   360 − 400 − 120 −  50 = $2,070
 *   Contract  = 4,500 − 1,125 − 400 −  75 − 100 = $2,800
 */
export function trueTakeHome(jobType: JobTypeId): TakeHomeBreakdown {
  const j = A.jobTypes[jobType];
  const estimatedTax = Math.round(j.grossMonthly * j.estimatedTaxRate);
  const net =
    j.grossMonthly - estimatedTax - j.childCareMonthly - j.commuteMonthly - j.reducedBenefitsMonthly;
  return {
    jobType,
    gross: j.grossMonthly,
    estimatedTax,
    childCare: j.childCareMonthly,
    commute: j.commuteMonthly,
    reducedBenefits: j.reducedBenefitsMonthly,
    net,
  };
}

export function allTakeHomes(): Record<JobTypeId, TakeHomeBreakdown> {
  return Object.fromEntries(JOB_TYPE_IDS.map((id) => [id, trueTakeHome(id)])) as Record<
    JobTypeId,
    TakeHomeBreakdown
  >;
}

// ---------------------------------------------------------------------------
// Break runway (on break)
// ---------------------------------------------------------------------------

export interface RunwayInputs {
  savings: number;
  monthlyExpenses: number;
  incomeOnBreakMonthly?: number;
}

/**
 * Monthly draw on savings while on break.
 *
 *   burn = monthlyExpenses − incomeOnBreak
 */
export function monthlyBurn(inputs: RunwayInputs): number {
  return inputs.monthlyExpenses - (inputs.incomeOnBreakMonthly ?? A.incomeOnBreakMonthly);
}

/**
 * Months her savings last on break.
 *
 *   months = savings / (monthlyExpenses − incomeOnBreak)
 *
 * Example: 18,000 / (3,000 − 0) = 6 months.
 * Returns Infinity when income on break covers expenses (savings are not drawn down).
 */
export function breakRunwayMonths(inputs: RunwayInputs): number {
  const burn = monthlyBurn(inputs);
  if (burn <= 0) return Infinity;
  return Math.max(0, inputs.savings) / burn;
}

export interface ReturnAtMonthResult {
  month: number;
  /** Savings left on the day she starts working (can be negative = short). */
  savingsAtReturn: number;
  /** True take-home for the chosen job type. */
  monthlyTakeHome: number;
  /** What happens to savings each month after returning: take-home − expenses. */
  monthlyChangeAfterReturn: number;
}

/**
 * What returning at month x looks like.
 *
 *   savingsAtReturn          = savings − (monthlyExpenses − incomeOnBreak) × x
 *   monthlyTakeHome          = trueTakeHome(jobType).net
 *   monthlyChangeAfterReturn = monthlyTakeHome − monthlyExpenses
 *
 * Example (x = 3, full-time): 18,000 − 3,000 × 3 = $9,000 left; take-home $3,100; +$100/month.
 */
export function returnAtMonth(
  x: number,
  inputs: RunwayInputs,
  jobType: JobTypeId = 'fullTime',
): ReturnAtMonthResult {
  const monthlyTakeHome = trueTakeHome(jobType).net;
  return {
    month: x,
    savingsAtReturn: inputs.savings - monthlyBurn(inputs) * x,
    monthlyTakeHome,
    monthlyChangeAfterReturn: monthlyTakeHome - inputs.monthlyExpenses,
  };
}
