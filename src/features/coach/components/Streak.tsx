/**
 * Owner: Ishika. The gentle streak: practice days and rest days both count.
 * Copy rule: never "lost", "broke", "failed" or "missed". Empty days are just empty.
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts, radius, spacing, type } from '@/theme';

import { addDays, daysInMonth, monthName, parseISODate, todayISO, toISODate, weekday } from '../dates';
import { computeStreak } from '../progress';
import { useStreak } from '../progressStore';

const DAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

type DayState = 'active' | 'rest' | 'empty' | 'future';

function useDayState() {
  const streak = useStreak();
  const today = todayISO();
  const active = new Set(streak.activeDays);
  const rest = new Set(streak.restDays);
  return (date: string): DayState => (active.has(date) ? 'active' : rest.has(date) ? 'rest' : date > today ? 'future' : 'empty');
}

function DayDot({ date, size = 34, label }: { date: string; size?: number; label?: string }) {
  const state = useDayState()(date);
  const isToday = date === todayISO();
  return (
    <View
      accessibilityLabel={`${date}${isToday ? ', today' : ''}: ${state === 'active' ? 'practised' : state === 'rest' ? 'rest day' : 'no activity'}`}
      style={[
        styles.dot,
        { width: size, height: size, borderRadius: size / 2 },
        state === 'active' && styles.dotActive,
        state === 'rest' && styles.dotRest,
        state === 'future' && { opacity: 0.35 },
        isToday && styles.dotToday,
      ]}
    >
      {state === 'active' ? (
        <Ionicons name="flame" size={size * 0.5} color={colors.onGold} />
      ) : state === 'rest' ? (
        <Ionicons name="moon" size={size * 0.42} color={colors.rose} />
      ) : (
        <Text style={[styles.dotText, isToday && { color: colors.goldLight }]}>{label ?? parseISODate(date).getDate()}</Text>
      )}
    </View>
  );
}

/** Current + best, with the flame. */
export function StreakSummary() {
  const streak = useStreak();
  const current = computeStreak(streak.activeDays, streak.restDays, todayISO());
  const best = Math.max(streak.best, current);
  return (
    <View style={styles.summary}>
      <View style={styles.flame}>
        <Ionicons name="flame" size={22} color={colors.gold} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.streakNum}>
          {current} day{current === 1 ? '' : 's'}
        </Text>
        <Text style={type.caption}>Current streak · best {best}</Text>
      </View>
    </View>
  );
}

/** Monday-Sunday strip for this week. */
export function WeekStrip() {
  const today = todayISO();
  const monday = addDays(today, -((weekday(today) + 6) % 7));
  return (
    <View style={styles.week}>
      {DAY_LETTERS.map((letter, i) => (
        <View key={i} style={styles.weekCol}>
          <Text style={styles.weekLetter}>{letter}</Text>
          <DayDot date={addDays(monday, i)} />
        </View>
      ))}
    </View>
  );
}

/** This month as a calendar grid (weeks start Monday). */
export function MonthCalendar() {
  const today = todayISO();
  const first = toISODate(new Date(parseISODate(today).getFullYear(), parseISODate(today).getMonth(), 1));
  const lead = (weekday(first) + 6) % 7;
  const cells: (string | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: daysInMonth(today) }, (_, i) => addDays(first, i)),
  ];
  while (cells.length % 7) cells.push(null);
  return (
    <View>
      <Text style={[styles.monthTitle]}>{monthName(today)}</Text>
      <View style={styles.grid}>
        {DAY_LETTERS.map((l, i) => (
          <Text key={`h${i}`} style={[styles.weekLetter, styles.cell]}>
            {l}
          </Text>
        ))}
        {cells.map((d, i) => (
          <View key={i} style={styles.cell}>
            {d ? <DayDot date={d} size={30} /> : null}
          </View>
        ))}
      </View>
      <View style={styles.legend}>
        <Ionicons name="flame" size={12} color={colors.gold} />
        <Text style={type.caption}>practised</Text>
        <Ionicons name="moon" size={12} color={colors.rose} style={{ marginLeft: spacing.md }} />
        <Text style={type.caption}>rest day (counts too)</Text>
      </View>
    </View>
  );
}

/** "Take a rest day": keeps the streak. Hidden once she has practised today. */
export function RestDayButton({ onRest }: { onRest: () => void }) {
  const dayState = useDayState()(todayISO());
  if (dayState === 'active') return null;
  if (dayState === 'rest') {
    return (
      <View style={styles.restOn}>
        <Ionicons name="moon" size={16} color={colors.rose} />
        <Text style={styles.restText}>Resting today. Rest counts too: your streak is safe.</Text>
      </View>
    );
  }
  return (
    <Pressable onPress={onRest} accessibilityRole="button" style={({ pressed }) => [styles.restBtn, pressed && { opacity: 0.8 }]}>
      <Ionicons name="moon-outline" size={16} color={colors.rose} />
      <Text style={styles.restText}>Take a rest day · rest counts too</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  summary: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flame: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(232, 201, 160, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(232, 201, 160, 0.4)',
  },
  streakNum: { fontFamily: fonts.serif, fontSize: 26, lineHeight: 30, color: colors.text },
  week: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.lg },
  weekCol: { alignItems: 'center', gap: spacing.xs },
  weekLetter: { fontFamily: fonts.bodyMedium, fontSize: 11, color: colors.muted, textAlign: 'center' },
  dot: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.glassBorder, backgroundColor: colors.glassFill },
  dotActive: { backgroundColor: colors.gold, borderColor: colors.goldLight },
  dotRest: { backgroundColor: 'rgba(243, 167, 191, 0.12)', borderColor: colors.rose },
  dotToday: { borderWidth: 2, borderColor: colors.goldLight },
  dotText: { fontFamily: fonts.body, fontSize: 11, color: colors.muted },
  monthTitle: { fontFamily: fonts.serif, fontSize: 22, color: colors.text, marginBottom: spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 3 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.md },
  restBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(243, 167, 191, 0.5)',
    backgroundColor: 'rgba(243, 167, 191, 0.08)',
    marginTop: spacing.lg,
  },
  restOn: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.lg },
  restText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.rose },
});
