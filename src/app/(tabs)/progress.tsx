import { useAppearance } from '@/features/activity/appearance';
import {
  darkTheme,
  habitColor,
  light,
} from '@/features/activity/dayly.theme';
import { router } from 'expo-router';

import {
  StyleSheet,
  useWindowDimensions,
  Text,
  View,
} from 'react-native';

import { useActivity } from '@/features/activity/activity-context';

import {
  completedEntries,
  shiftDay,
  streak,
} from '@/features/activity/model';

import { useEffect } from 'react';

import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import {
  useUI,
  Button,
  Icon,
  PageTitle,
  Screen,
  Section,
} from '@/features/activity/ui';

import { Heatmap } from '@/features/activity/heatmap';

// GRAPH ANIMATION

function Bar({
  ratio,
  color,
  index,
}: {
  ratio: number;
  color: string;
  index: number;
}) {
  const h = useSharedValue(0);

  useEffect(() => {
    h.value = withDelay(
      index * 60,
      withTiming(Math.max(ratio * 100, 3), {
        duration: 600,
        easing: Easing.out(Easing.cubic),
      }),
    );
  }, [ratio, index, h]);

  const style = useAnimatedStyle(() => ({
    height: `${h.value}%` as `${number}%`,
  }));

  return (
    <Animated.View
      style={[
        {
          width: '100%',
          borderRadius: 8,
          backgroundColor: color,
        },
        style,
      ]}
    />
  );
}

export default function ProgressScreen() {
  const { s } = useUI();

  const t =
    useAppearance().mode === 'dark'
      ? darkTheme
      : light;

  const { width, fontScale } =
    useWindowDimensions();

  const narrow =
    width < 360 || fontScale > 1.18;

  const {
    store,
    daily,
    day,
    completed,
    totalPoints,
  } = useActivity();

  // Өмнөх тооцоолол

  const all = Object.values(
    store.logs,
  ).flatMap(completedEntries);

  const week = Array.from(
    { length: 7 },
    (_, i) => {
      const key = shiftDay(day, i - 6);
      const log = store.logs[key];

      return {
        key,
        count: completedEntries(log).length,
        planned: log?.planned.length ?? 0,
      };
    },
  );

  const due = week.reduce(
    (sum, d) => sum + d.planned,
    0,
  );

  const done = week.reduce((sum, d) => {
    const log = store.logs[d.key];

    return (
      sum +
      (log?.planned.filter((id) => {
        const e = log.entries[id];

        return e && e.amount >= e.target;
      }).length ?? 0)
    );
  }, 0);

  const percent = due
    ? Math.round((done / due) * 100)
    : 0;

  const todayCount = daily.filter((h) =>
    completed.includes(h.id),
  ).length;

  const max = Math.max(
    ...week.map((d) => d.count),
    1,
  );

  const active = store.habits.filter(
    (h) => !h.archived,
  );

  const bars = [
    t.orange,
    t.blue,
    t.mint,
    t.lavender,
    t.pink,
    t.yellow,
    t.primary,
  ];

  const layout = narrow
    ? styles.stack
    : styles.metrics;

  return (
    <Screen>
      <PageTitle title="Ахиц" />

      {/* WEEKLY SUMMARY */}

      <Animated.View
        entering={FadeInDown.duration(360)}
        style={[
          styles.panel,
          { backgroundColor: t.lavender },
        ]}
      >
        <Text style={styles.heading}>
          Сүүлийн 7 өдөр
        </Text>

        <View
          style={[
            layout,
            { alignItems: 'center' },
          ]}
        >
          {/* CIRCULAR PROGRESS */}

          <View
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel="Долоо хоногийн гүйцэтгэл"
            accessibilityValue={{
              min: 0,
              max: 100,
              now: percent,
            }}
            style={styles.ring}
          >
            {Array.from(
              { length: 60 },
              (_, i) => (
                <View
                  key={i}
                  style={[
                    styles.tick,
                    {
                      transform: [
                        {
                          rotate: `${i * 6}deg`,
                        },
                      ],
                    },
                  ]}
                >
                  <View
                    style={{
                      width: 4,
                      height: 10,
                      borderRadius: 3,
                      backgroundColor:
                        i <
                        Math.round(percent * 0.6)
                          ? t.progress
                          : '#E5F1FF',
                    }}
                  />
                </View>
              ),
            )}

            <Text
              adjustsFontSizeToFit
              numberOfLines={1}
              style={styles.percent}
            >
              {percent}%
            </Text>
          </View>

          <View
            style={{
              flex: narrow ? undefined : 1,
              gap: 8,
            }}
          >
            <Text style={styles.title}>
              {due
                ? `Төлөвлөсөн: ${due}\nБиелүүлсэн: ${done}`
                : 'Төлөвлөсөн дадал алга'}
            </Text>

            <Text style={styles.caption}>
              Өнөөдөр {todayCount}/{daily.length}
            </Text>
          </View>
        </View>

        <Text style={styles.caption}>
          Апп ашиглаж эхэлснээс хойших бүртгэлд
          үндэслэнэ.
        </Text>
      </Animated.View>

      {/* STATISTICS CARDS */}

      <Animated.View
        entering={FadeInDown.delay(80).duration(
          360,
        )}
        style={layout}
      >
        {[
          {
            value: all.length,
            label: 'Нийт хийсэн',
            icon: 'check' as const,
            color: t.orange,
          },
          {
            value: Object.values(
              store.logs,
            ).filter(
              (log) =>
                completedEntries(log).length,
            ).length,
            label: 'Идэвхтэй өдөр',
            icon: 'sun' as const,
            color: t.blue,
          },
          {
            value: totalPoints,
            label: 'Нийт XP',
            icon: 'challenge' as const,
            color: t.pink,
          },
        ].map((item) => (
          <View
            key={item.label}
            style={[
              styles.metric,
              narrow
                ? styles.inline
                : styles.cell,
              {
                backgroundColor: item.color,
              },
            ]}
          >
            <Icon
              name={item.icon}
              color={t.ink}
              size={24}
            />

            <Text style={styles.value}>
              {item.value}
            </Text>

            <Text
              style={[
                styles.label,
                narrow && styles.cell,
              ]}
            >
              {item.label}
            </Text>
          </View>
        ))}
      </Animated.View>

      {/* WEEKLY BAR CHART */}

      <Animated.View
        entering={FadeInDown.delay(160).duration(
          360,
        )}
        style={[
          styles.panel,
          { backgroundColor: t.surface },
        ]}
      >
        <Section title="Өдөр бүрийн ахиц" />

        <View
          style={[
            styles.chart,
            {
              height: 124 + 54 * fontScale,
            },
          ]}
        >
          {week.map((d, i) => (
            <View
              key={d.key}
              style={styles.column}
            >
              <Text
                style={{
                  color: t.text,
                  fontWeight: '700',
                }}
              >
                {d.count}
              </Text>

              <View
                style={[
                  styles.track,
                  {
                    backgroundColor: t.line,
                  },
                ]}
              >
                <Bar
                  index={i}
                  ratio={d.count / max}
                  color={bars[i]}
                />
              </View>

              <Text
                style={[
                  styles.date,
                  {
                    color:
                      d.key === day
                        ? t.ink
                        : t.accent,

                    backgroundColor:
                      d.key === day
                        ? t.date
                        : 'transparent',
                  },
                ]}
              >
                {Number(d.key.slice(-2))}
              </Text>
            </View>
          ))}
        </View>

        <Text style={s.caption}>
          Багана бүр тухайн өдөр хийсэн дадлын
          тоог харуулна.
        </Text>
      </Animated.View>

      {/* ACTIVITY CALENDAR */}

      <Animated.View
        entering={FadeInDown.delay(220).duration(
          360,
        )}
        style={{
          backgroundColor: t.heatmap[1],
          padding: 3,
          borderRadius: 30,
        }}
      >
        <Heatmap />
      </Animated.View>

      {/* HABIT STREAKS */}

      {active.length > 0 && (
        <View style={styles.stack}>
          <Section title="Дадлын дараалал" />

          {active.map((h) => {
            const count = streak(
              h,
              store.logs,
              day,
            );

            return (
              <View
                key={h.id}
                style={[
                  styles.streak,
                  {
                    backgroundColor:
                      habitColor(h.id, t),
                  },
                ]}
              >
                <View style={styles.medallion}>
                  <Icon
                    name={h.icon}
                    color={t.ink}
                    size={26}
                  />
                </View>

                <View style={styles.cell}>
                  <Text style={styles.title}>
                    {h.title}
                  </Text>

                  {narrow && (
                    <Text style={styles.label}>
                      {count} өдөр
                    </Text>
                  )}
                </View>

                {!narrow && (
                  <Text style={styles.pill}>
                    {count} өдөр
                  </Text>
                )}
              </View>
            );
          })}

          <Text style={s.caption}>
            Дарааллыг төлөвлөсөн өдрөөр тооцно.
            Амралтын өдрүүд дарааллыг таслахгүй.
          </Text>
        </View>
      )}

      {/* ACHIEVEMENT BADGES */}

      <View style={styles.stack}>
        <Section title="Тэмдгүүд" />

        <View style={layout}>
          {[
            {
              threshold: 1,
              title: '1 дадал',
              icon: 'sun' as const,
              color: t.yellow,
            },
            {
              threshold: 7,
              title: '7 дадал',
              icon: 'flame' as const,
              color: '#FFAEA6',
            },
            {
              threshold: 30,
              title: '30 дадал',
              icon: 'trophy' as const,
              color: t.lavender,
            },
          ].map((b) => (
            <View
              key={b.title}
              style={[
                styles.metric,
                narrow
                  ? styles.inline
                  : styles.cell,
                {
                  backgroundColor: b.color,
                },
              ]}
            >
              <View style={styles.medallion}>
                <Icon
                  name={b.icon}
                  size={28}
                  color={
                    all.length >= b.threshold
                      ? t.ink
                      : '#535064'
                  }
                />
              </View>

              <Text style={styles.label}>
                {b.title}
              </Text>

              <Text style={styles.caption}>
                {all.length >= b.threshold
                  ? 'Нээгдсэн ✓'
                  : 'Түгжээтэй'}
              </Text>
            </View>
          ))}
        </View>
      </View>

      {/* HISTORY BUTTON */}

      <Button
        label="Түүх харах"
        onPress={() => router.push('/history')}
      />

      <View style={{ height: 84 }} />
    </Screen>
  );
}

// STYLES

const styles = StyleSheet.create({
  panel: {
    borderRadius: 26,
    padding: 18,
    gap: 15,
  },

  heading: {
    color: light.ink,
    fontSize: 21,
    fontWeight: '800',
  },

  title: {
    color: light.ink,
    fontSize: 17,
    fontWeight: '700',
  },

  caption: {
    color: '#31354B',
    fontSize: 13,
    lineHeight: 19,
  },

  label: {
    color: light.ink,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },

  ring: {
    width: 112,
    height: 112,
    alignItems: 'center',
    justifyContent: 'center',
  },

  tick: {
    position: 'absolute',
    height: 112,
    width: 4,
    top: 0,
    left: 54,
  },

  percent: {
    fontSize: 27,
    fontWeight: '800',
    color: light.ink,
    maxWidth: 86,
  },

  stack: {
    gap: 12,
  },

  metrics: {
    flexDirection: 'row',
    gap: 9,
  },

  cell: {
    flex: 1,
  },

  metric: {
    paddingVertical: 17,
    paddingHorizontal: 5,
    alignItems: 'center',
    borderRadius: 21,
    gap: 8,
    justifyContent: 'center',
  },

  inline: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 14,
    gap: 14,
  },

  value: {
    fontSize: 25,
    fontWeight: '800',
    color: light.ink,
  },

  chart: {
    flexDirection: 'row',
    gap: 6,
  },

  column: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
  },

  date: {
    fontWeight: '700',
    fontSize: 12,
    borderRadius: 10,
    paddingVertical: 4,
    textAlign: 'center',
    width: '100%',
    overflow: 'hidden',
  },

  track: {
    flex: 1,
    width: '85%',
    borderRadius: 10,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },

  streak: {
    minHeight: 84,
    padding: 14,
    borderRadius: 22,
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },

  medallion: {
    height: 46,
    width: 46,
    borderRadius: 23,
    backgroundColor: '#FFFFFF66',
    alignItems: 'center',
    justifyContent: 'center',
  },

  pill: {
    fontSize: 15,
    fontWeight: '700',
    color: light.ink,
    backgroundColor: '#FFFFFF70',
    borderRadius: 18,
    padding: 9,
    overflow: 'hidden',
  },
});