/**
 * ============================================================================
 *  HERWEALTH ASSUMPTIONS: every number the money screens use lives here.
 * ============================================================================
 * These are EXAMPLE FIGURES for the Meera demo persona, chosen so the transparent
 * formulas in ./formulas.ts reproduce the example results in the product brief:
 *   - Simulator lowest savings: Job now $12,000 · Upskill 3 mo $5,400 · Retrain 6 mo short $6,000
 *   - True take-home nets: Full-time $3,100 · Part-time $2,070 · Contract $2,800 per month
 * They are NOT real pay data, tax rates, course prices or benefit amounts, and not advice.
 * Change them here only; never hard-code money numbers in components.
 */

export type ScenarioId = 'jobNow' | 'upskill3' | 'retrain6';
export type JobTypeId = 'fullTime' | 'partTime' | 'contract';

export interface ScenarioAssumption {
  label: string;
  /** Months spent training before starting work (she job-hunts during training). */
  trainingMonths: number;
  /** Example course price. */
  courseCost: number;
  /** Example credits / grants applied against the course (placeholder amount). */
  courseCredits: number;
}

export interface JobTypeAssumption {
  label: string;
  /** Example gross pay per month (placeholder, not market data). */
  grossMonthly: number;
  /** Example effective rate for income tax + payroll deductions (contract includes both CPP shares). */
  estimatedTaxRate: number;
  /** Example extra child care per month caused by working these hours. */
  childCareMonthly: number;
  /** Example commute cost per month. */
  commuteMonthly: number;
  /**
   * Example drop in income-tested benefits per month (e.g. the Canada Child Benefit shrinks as
   * family income rises). Placeholder amount: most calculators leave this out entirely.
   */
  reducedBenefitsMonthly: number;
}

export const WEALTH_ASSUMPTIONS = {
  /** Meera's example savings and monthly household expenses. */
  savings: 18000,
  monthlyExpenses: 3000,
  /** Months from accepting a job to the first paycheque. */
  monthsToFirstPaycheque: 2,
  /** Monthly income while on break (e.g. occasional freelance). Meera: none. */
  incomeOnBreakMonthly: 0,

  scenarios: {
    jobNow: { label: 'Job now', trainingMonths: 0, courseCost: 0, courseCredits: 0 },
    upskill3: { label: 'Upskill 3 mo', trainingMonths: 3, courseCost: 4000, courseCredits: 400 },
    retrain6: { label: 'Retrain 6 mo', trainingMonths: 6, courseCost: 7000, courseCredits: 1000 },
  } satisfies Record<ScenarioId, ScenarioAssumption>,

  jobTypes: {
    fullTime: {
      label: 'Full-time',
      grossMonthly: 5500,
      estimatedTaxRate: 0.2,
      childCareMonthly: 800,
      commuteMonthly: 200,
      reducedBenefitsMonthly: 300,
    },
    partTime: {
      label: 'Part-time',
      grossMonthly: 3000,
      estimatedTaxRate: 0.12,
      childCareMonthly: 400,
      commuteMonthly: 120,
      reducedBenefitsMonthly: 50,
    },
    contract: {
      label: 'Contract',
      grossMonthly: 4500,
      estimatedTaxRate: 0.25,
      childCareMonthly: 400,
      commuteMonthly: 75,
      reducedBenefitsMonthly: 100,
    },
  } satisfies Record<JobTypeId, JobTypeAssumption>,

  /** Verdict thresholds, in months of expenses kept as a cushion. */
  comfortableCushionMonths: 3,
} as const;

export type WealthAssumptions = typeof WEALTH_ASSUMPTIONS;
export const SCENARIO_IDS: ScenarioId[] = ['jobNow', 'upskill3', 'retrain6'];
export const JOB_TYPE_IDS: JobTypeId[] = ['fullTime', 'partTime', 'contract'];
