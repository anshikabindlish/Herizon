import { useMemo } from 'react';

import { meeraWealthExample } from '@/data/meera';
import { useActions, useGapStatus, useWealth } from '@/state/store';

import { WEALTH_ASSUMPTIONS, type JobTypeId, type ScenarioId } from './assumptions';

const validNumber = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0;

/**
 * Wealth inputs from the store, falling back to Meera's example data when the store is empty.
 * Also falls back to 'returning' if gapStatus is somehow missing.
 */
export function useWealthInputs() {
  const wealth = useWealth();
  const gapStatus = useGapStatus() ?? 'returning';
  const { setWealth } = useActions();

  return useMemo(
    () => ({
      gapStatus,
      savings: validNumber(wealth?.savings) ? wealth.savings : meeraWealthExample.savings,
      monthlyExpenses:
        validNumber(wealth?.monthlyExpenses) && wealth.monthlyExpenses > 0
          ? wealth.monthlyExpenses
          : meeraWealthExample.monthlyExpenses,
      scenario: (wealth?.selectedScenario ?? 'upskill3') as ScenarioId,
      jobType: (wealth?.selectedJobType ?? 'fullTime') as JobTypeId,
      setWealth,
      resetToExample: () =>
        setWealth({ savings: WEALTH_ASSUMPTIONS.savings, monthlyExpenses: WEALTH_ASSUMPTIONS.monthlyExpenses }),
    }),
    [wealth, gapStatus, setWealth],
  );
}
