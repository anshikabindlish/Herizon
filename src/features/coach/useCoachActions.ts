/** Owner: Ishika. Everything the Gap Coach screens can do, in one place. */
import { useCallback } from 'react';

import { useActions, useAppStore } from '@/state/store';
import type { Timeline } from '@/state/types';

import { todayISO } from './dates';
import { asCoachTasks, completeTask, refreshToday, sessionForTask, switchToReturning as engineSwitchToReturning } from './planEngine';
import type { SessionType, Sprint } from './progress';
import { computeDemand } from './demand';
import { fetchMarketSignals } from './marketSignals';
import { getProgress, useProgressStore } from './progressStore';
import { quizScore, type QuizQuestion } from './quizBank';

export function useCoachActions() {
  const actions = useActions();
  const logSession = useProgressStore((s) => s.logSession);
  const markRestDay = useProgressStore((s) => s.markRestDay);
  const setSprint = useProgressStore((s) => s.setSprint);

  /** Tick a Today task: logs it (or marks a rest day) and updates the plan. One-way: done stays done. */
  const tickTask = useCallback(
    (taskId: string) => {
      const plan = useAppStore.getState().plan;
      const task = asCoachTasks(plan.today).find((t) => t.id === taskId);
      if (!task || task.done) return;
      const date = task.date ?? todayISO();
      const session = sessionForTask(task);
      if (session === 'rest') markRestDay(date);
      else logSession({ ...session, date });
      actions.setPlan(completeTask(plan, taskId));
    },
    [actions, logSession, markRestDay],
  );

  const takeRestDay = useCallback(() => markRestDay(todayISO()), [markRestDay]);

  /** Daily refresh: log the answer as a 'refresh' session so the skill bar moves. */
  const answerQuiz = useCallback(
    (q: QuizQuestion, correct: boolean) =>
      logSession({
        type: 'refresh',
        score: quizScore(correct),
        weakSpots: correct ? [] : [q.weakSpot],
        confidenceBefore: null,
        confidenceAfter: null,
        skillIds: [q.skillId],
        quizId: q.id,
        date: todayISO(),
      }),
    [logSession],
  );

  const startSprint = useCallback(
    (s: Omit<Sprint, 'startDate'>) => setSprint({ ...s, company: s.company?.trim() || undefined, startDate: todayISO() }),
    [setSprint],
  );
  const endSprint = useCallback(() => setSprint(null), [setSprint]);

  /** On break -> returning, after a sprint: asks for her timeline first, then builds the return plan. */
  const switchToReturning = useCallback(
    (timeline: Timeline) => {
      setSprint(null);
      engineSwitchToReturning(actions, getProgress(), todayISO(), timeline);
    },
    [actions, setSprint],
  );

  /** One answered question with Grace: updates skills, weak spots and the streak. */
  const logPracticeAnswer = useCallback(
    (a: { type: SessionType; score: number; weakSpots: string[]; confidenceBefore: number; practiceId: string; skillId?: string }) =>
      logSession({
        type: a.type,
        score: a.score,
        weakSpots: a.weakSpots,
        confidenceBefore: a.confidenceBefore,
        confidenceAfter: null,
        skillIds: a.skillId ? [a.skillId] : undefined,
        practiceId: a.practiceId,
        date: todayISO(),
      }),
    [logSession],
  );

  /** End of a session: confidence after, Grace's next focus, and Today re-picks around the new weak spots. */
  const endPractice = useCallback(
    (practiceId: string, confidenceAfter: number, nextFocus: string | null, practised: SessionType) => {
      useProgressStore.getState().finishPractice(practiceId, confidenceAfter, nextFocus);
      const { profile } = useAppStore.getState();
      // Same market-aware refresh pick as the plan (cached promise, snapshot if offline).
      fetchMarketSignals(profile.targetRoleId).then((signals) => {
        const p = useAppStore.getState().plan;
        actions.setPlan({ today: refreshToday(p, getProgress(), todayISO(), profile.stayReadyPace, practised, computeDemand(signals)) });
      });
    },
    [actions],
  );

  return { tickTask, takeRestDay, answerQuiz, startSprint, endSprint, switchToReturning, logPracticeAnswer, endPractice };
}
