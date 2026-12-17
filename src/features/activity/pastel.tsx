import { type ReactNode } from 'react';
import {
  Pressable,
  Text,
  View,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';

import { useAppearance } from './appearance';
import { useActivity } from './activity-context';

export const colors = [
  '#FFBE5C',
  '#A6CAFF',
  '#A8E6CF',
  '#F69AF5',
  '#B8A1FF',
];

const ink = '#10101B';

const weekdays = [
  'Да',
  'Мя',
  'Лх',
  'Пү',
  'Ба',
  'Бя',
  'Ня',
];

export function Rings() {
  const ringColors = [
    '#FF784E',
    '#FFAA30',
    '#247A67',
    '#EFE4D6',
    '#282341',
    '#EF719F',
    '#68B7FF',
    '#FFF2DA',
  ];

  return (
    <View
      pointerEvents="none"
      accessible={false}
      style={{ width: 100, height: 116 }}
    >
      {ringColors.map((color, i) => {
        const angle = (i - 1) * Math.PI / 4;

        return (
          <View
            key={color}
            style={{
              position: 'absolute',
              left: 25 + 27 * Math.cos(angle),
              top: 32 + 35 * Math.sin(angle),
              transform: [{ rotate: `${angle}rad` }],
            }}
          >
            <View
              style={{
                width: 49,
                height: 49,
                borderRadius: 25,
                backgroundColor: color,
                shadowColor: ink,
                shadowOpacity: 0.24,
                shadowRadius: 5,
                shadowOffset: {
                  width: 2,
                  height: 5,
                },
                elevation: 4,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <View
                style={{
                  width: 19,
                  height: 19,
                  borderRadius: 10,
                  backgroundColor: '#00000055',
                }}
              />

              <View
                style={{
                  position: 'absolute',
                  top: 4,
                  width: 18,
                  height: 5,
                  borderRadius: 6,
                  backgroundColor: '#FFFFFF77',
                }}
              />
            </View>
          </View>
        );
      })}
    </View>
  );
}

type TodayProps = {
  onSettings: () => void;
  onAdd: () => void;
  renderHabit: (
    habit: ReturnType<typeof useActivity>['daily'][number],
    color: string,
  ) => ReactNode;
};

export function PastelToday({
  onSettings,
  onAdd,
  renderHabit,
}: TodayProps) {
  const {
    name,
    day,
    daily,
    completed,
  } = useActivity();

  const { palette } = useAppearance();
  const { width, fontScale } = useWindowDimensions();

  const narrow = width < 360 || fontScale > 1.2;

  const today = new Date(day + 'T12:00:00');

  const current = (today.getDay() + 6) % 7;

  const count = daily.filter((habit) =>
    completed.includes(habit.id),
  ).length;

  const percent = daily.length
    ? Math.round((100 * count) / daily.length)
    : 0;

  const columns = narrow
    ? [daily]
    : [
        daily.filter((_, i) => i % 2 === 0),
        daily.filter((_, i) => i % 2 === 1),
      ];

  return (
    <View style={styles.container}>
      {/* HEADER */}

      <View style={styles.row}>
        <Text style={styles.avatar}>
          {Array.from(name.trim() || 'З')[0].toUpperCase()}
        </Text>

        <View style={{ flex: 1 }}>
          <Text
            style={[
              styles.title,
              { color: palette.text },
            ]}
          >
            Сайн уу, {name.trim() || 'зочин'}!
          </Text>

          <Text
            style={{
              color: palette.text,
              opacity: 0.75,
              marginTop: 4,
            }}
          >
            {today.getMonth() + 1}-р сарын {today.getDate()}
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Тохиргоо"
          onPress={onSettings}
          style={styles.circle}
        >
          <Text
            style={{
              fontSize: 22,
              color: palette.text,
            }}
          >
            •••
          </Text>
        </Pressable>
      </View>

      {/* DAILY CHALLENGE */}

      <View style={styles.challengeCard}>
        <View style={{ flex: 1, gap: 10 }}>
          <Text style={styles.challengeTitle}>
            Өдрийн сорилт
          </Text>

          <Text style={styles.challengeSubtitle}>
            {daily.length === 0
              ? 'Эхний дадлаа нэмээрэй'
              : percent === 100
                ? 'Мундаг байна! Бүгдийг биелүүллээ.'
                : 'Өнөөдөр өөрийнхөө төлөө.'}
          </Text>

          <Text style={styles.progressText}>
            {count}/{daily.length} дадал · {percent}%
          </Text>

          <View style={styles.progressBackground}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${percent}%` as `${number}%`,
                },
              ]}
            />
          </View>
        </View>

        {!narrow && <Rings />}
      </View>

      {/* WEEKLY CALENDAR */}

      <View style={styles.calendar}>
        {weekdays.map((label, i) => {
          const date = new Date(today);

          date.setDate(
            today.getDate() + i - current,
          );

          const selected = i === current;

          const textColor = selected
            ? '#FFFFFF'
            : palette.text;

          return (
            <View
              key={label}
              style={[
                styles.calendarItem,
                {
                  minWidth: 32 * fontScale,
                  backgroundColor: selected
                    ? ink
                    : 'transparent',
                  borderColor: selected
                    ? ink
                    : '#9B9BA880',
                },
              ]}
            >
              <View
                style={{
                  width: 5,
                  height: 5,
                  borderRadius: 3,
                  backgroundColor: selected
                    ? '#FFFFFF'
                    : 'transparent',
                }}
              />

              <Text
                style={{
                  color: textColor,
                  fontSize: 13,
                }}
              >
                {label}
              </Text>

              <Text
                style={{
                  color: textColor,
                  fontSize: 17,
                  fontWeight: '700',
                }}
              >
                {date.getDate()}
              </Text>
            </View>
          );
        })}
      </View>

      {/* HABITS HEADER */}

      <View style={styles.row}>
        <Text
          style={[
            styles.title,
            {
              flex: 1,
              color: palette.text,
            },
          ]}
        >
          Миний дадлууд
        </Text>

        <Pressable
          accessibilityRole="button"
          onPress={onAdd}
          style={styles.addButton}
        >
          <Text
            style={{
              color: palette.text,
              fontWeight: '600',
              fontSize: 15,
            }}
          >
            + Нэмэх
          </Text>
        </Pressable>
      </View>

      {/* BENTO GRID */}

      <View
        style={[
          styles.row,
          { alignItems: 'flex-start' },
        ]}
      >
        {columns.map((items, columnIndex) => (
          <View
            key={columnIndex}
            style={styles.column}
          >
            {items.map((habit, index) => {
              const habitColors: Record<string, number> = {
                walk: 0,
                stretch: 1,
                water: 2,
                read: 4,
                gratitude: 3,
              };

              const colorIndex =
                habitColors[habit.id] ??
                (index * columns.length + columnIndex) %
                  colors.length;

              const color = colors[colorIndex];

              return (
                <View
                  key={habit.id}
                  style={[
                    styles.habitCard,
                    {
                      backgroundColor: color,
                      minHeight:
                        index === 0 &&
                        columnIndex === 0 &&
                        !narrow
                          ? 210
                          : 144,
                    },
                  ]}
                >
                  {renderHabit(habit, color)}
                </View>
              );
            })}
          </View>
        ))}
      </View>

      {/* EMPTY STATE */}

      {daily.length === 0 && (
        <Pressable
          onPress={onAdd}
          style={styles.emptyCard}
        >
          <Text style={styles.emptyTitle}>
            Шинэ эхлэл
          </Text>

          <Text style={styles.emptyText}>
            Эхний дадлаа нэмж, өнөөдрөөс эхлээрэй.
          </Text>

          <Text style={styles.emptyButton}>
            + Дадал нэмэх
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 18,
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  title: {
    fontSize: 21,
    fontWeight: '700',
    letterSpacing: -0.5,
  },

  avatar: {
    width: 48,
    height: 48,
    lineHeight: 48,
    textAlign: 'center',
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#A8E6CF',
    fontSize: 20,
    fontWeight: '700',
    color: ink,
  },

  circle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    borderColor: '#9B9BA880',
    alignItems: 'center',
    justifyContent: 'center',
  },

  challengeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#B8A1FF',
    borderRadius: 26,
    padding: 20,
    minHeight: 170,
    gap: 10,
  },

  challengeTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: ink,
    letterSpacing: -0.8,
  },

  challengeSubtitle: {
    fontSize: 14,
    color: ink,
    lineHeight: 20,
  },

  progressText: {
    fontSize: 14,
    color: ink,
    fontWeight: '600',
  },

  progressBackground: {
    height: 7,
    backgroundColor: '#00000022',
    borderRadius: 9,
    overflow: 'hidden',
  },

  progressFill: {
    height: 7,
    backgroundColor: ink,
    borderRadius: 9,
  },

  calendar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },

  calendarItem: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 30,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },

  addButton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 6,
  },

  column: {
    flex: 1,
    gap: 12,
  },

  habitCard: {
    borderRadius: 24,
    padding: 15,
    overflow: 'hidden',
  },

  emptyCard: {
    backgroundColor: '#A6CAFF',
    padding: 24,
    borderRadius: 26,
    gap: 12,
  },

  emptyTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: ink,
  },

  emptyText: {
    fontSize: 15,
    color: ink,
  },

  emptyButton: {
    fontSize: 16,
    fontWeight: '700',
    color: ink,
    marginTop: 8,
  },
});