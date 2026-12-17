import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';

import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import Animated, {
  FadeIn,
  FadeInDown,
} from 'react-native-reanimated';

import { useActivity } from '@/features/activity/activity-context';

import {
  parseDate,
  shiftDay,
} from '@/features/activity/model';

import { useAppearance } from '@/features/activity/appearance';
import { HabitEditor } from '@/features/activity/habit-editor';
import { HabitRow } from '@/features/activity/habit-row';
import { Rings } from '@/features/activity/pastel';
import { useSettingsDrawer } from '@/features/activity/settings-drawer';
import { Icon } from '@/features/activity/ui';

const COLORS = {
  background: '#F8F8F8',
  darkBackground: '#11121A',
  black: '#10101B',
  white: '#FFFFFF',
  lavender: '#B8A1FF',
  orange: '#FFBE5C',
  blue: '#A6CAFF',
  pink: '#F69AF5',
  mint: '#A8E6CF',
  yellow: '#F9E58D',
};

const WEEKDAYS = [
  'Да',
  'Мя',
  'Лх',
  'Пү',
  'Ба',
  'Бя',
  'Ня',
];

const CARD_COLORS = [
  COLORS.orange,
  COLORS.blue,
  COLORS.pink,
  COLORS.mint,
  COLORS.lavender,
  COLORS.yellow,
];

export default function TodayScreen() {
  const {
    name,
    daily,
    store,
    day,
    completed,
  } = useActivity();

  const { mode } = useAppearance();

  const openSettings = useSettingsDrawer();

  const [adding, setAdding] = useState(false);

  const [selectedId, setSelectedId] =
    useState<string | null>(null);

  const { width, fontScale } =
    useWindowDimensions();

  const dark = mode === 'dark';

  const background = dark
    ? COLORS.darkBackground
    : COLORS.background;

  const textColor = dark
    ? COLORS.white
    : COLORS.black;

  const secondaryColor = dark
    ? '#B8B8C8'
    : '#62626E';

  const currentDate = parseDate(day);

  const offset =
    (currentDate.getDay() + 6) % 7;

  const userName = name?.trim() || 'Зочин';

  const doneCount = daily.filter((habit) =>
    completed.includes(habit.id),
  ).length;

  const progress = daily.length
    ? Math.round(
        (doneCount / daily.length) * 100,
      )
    : 0;

  const selectedHabit = daily.find(
    (habit) => habit.id === selectedId,
  );

  const singleColumn =
    width < 350 || fontScale > 1.2;

  const columns = singleColumn
    ? [daily]
    : [
        daily.filter((_, i) => i % 2 === 0),
        daily.filter((_, i) => i % 2 === 1),
      ];

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[
        styles.safeArea,
        { backgroundColor: background },
      ]}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* HEADER */}

        <Animated.View
          entering={FadeIn.duration(350)}
          style={styles.header}
        >
          <View
  accessible
  accessibilityRole="image"
  accessibilityLabel="Dayly"
  style={styles.logo}
>
  <LinearGradient
   colors={['#D5EFFF', '#9ACBFF', '#619FF0']}
    start={{ x: 0.12, y: 0 }}
    end={{ x: 0.85, y: 1 }}
    style={styles.logoFace}
  >
    <View style={styles.shine} />

    <Icon
  name="challenge"
  size={32}
  color="#10101B"
/>

    <Text
      allowFontScaling={false}
      style={styles.spark}
    >
      ✦
    </Text>
  </LinearGradient>
</View>

          <View style={styles.greeting}>
            <Text
              style={[
                styles.hello,
                { color: textColor },
              ]}
            >
             Сайн уу{'\n'}
<Text
  style={{
    fontSize: 14,
    fontWeight: '400',
    color: textColor,
    letterSpacing: 0,
  }}
>
  {userName}!
</Text>
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Тохиргоо"
            onPress={openSettings}
            style={[
              styles.settingsButton,
              {
                borderColor: dark
                  ? '#454553'
                  : '#D9D9DF',
              },
            ]}
          >
            <Text
  style={{
    fontSize: 34,
    color: textColor,
    lineHeight: 40,
  }}
>
  ⚙︎
</Text>
          </Pressable>
        </Animated.View>

        {/* DAILY CHALLENGE */}

        <Animated.View
          entering={FadeInDown.duration(400)}
          style={styles.hero}
        >
          <View style={styles.heroContent}>
            <Text style={styles.heroLabel}>
              DAYLY.
            </Text>

            <Text style={styles.heroTitle}>
              Өнөөдрийн{'\n'}сорилт
            </Text>

            <Text style={styles.heroSubtitle}>
              {progress === 100
                ? 'Мундаг байна!'
                : 'Өөрийгөө нэг шат ахиул'}
            </Text>

            <View style={styles.progressBadge}>
              <Text style={styles.progressText}>
                {doneCount}/{daily.length} дадал
                {'  '}·{'  '}
                {progress}%
              </Text>
            </View>
          </View>

          {!singleColumn && (
            <View style={styles.heroIllustration}>
              <Rings />
            </View>
          )}

          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width:
                    `${progress}%` as `${number}%`,
                },
              ]}
            />
          </View>
        </Animated.View>

        {/* WEEKLY CALENDAR */}

        <Animated.View
          entering={FadeInDown.delay(80).duration(
            350,
          )}
          style={styles.calendar}
        >
          {WEEKDAYS.map((label, i) => {
            const key = shiftDay(
              day,
              i - offset,
            );

            const log = store.logs[key];

            const selected = i === offset;

            const done =
              !!log?.planned.length &&
              log.planned.every((id) => {
                const entry = log.entries[id];

                return (
                  entry &&
                  entry.amount >= entry.target
                );
              });

            return (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityLabel={`${key} түүх харах`}
                accessibilityState={{
                  selected,
                }}
                onPress={() =>
                  router.push({
                    pathname: '/history',
                    params: { date: key },
                  })
                }
                style={({ pressed }) => [
                  styles.calendarItem,
                  {
                    backgroundColor: selected
                      ? dark
                        ? COLORS.lavender
                        : COLORS.black
                      : 'transparent',

                    borderColor: selected
                      ? dark
                        ? COLORS.lavender
                        : COLORS.black
                      : dark
                        ? '#42424D'
                        : '#C8C8CE',

                    opacity: pressed ? 0.6 : 1,
                  },
                ]}
              >
                <View
                  style={[
                    styles.dot,
                    {
                      backgroundColor: done
                        ? selected
                          ? COLORS.mint
                          : '#23946E'
                        : selected
                          ? dark
                            ? COLORS.black
                            : COLORS.white
                          : 'transparent',
                    },
                  ]}
                />

                <Text
                  style={[
                    styles.weekLabel,
                    {
                      color: selected
                        ? dark
                          ? COLORS.black
                          : COLORS.white
                        : secondaryColor,
                    },
                  ]}
                >
                  {label}
                </Text>

                <Text
                  style={[
                    styles.weekNumber,
                    {
                      color: selected
                        ? dark
                          ? COLORS.black
                          : COLORS.white
                        : textColor,
                    },
                  ]}
                >
                  {parseDate(key).getDate()}
                </Text>
              </Pressable>
            );
          })}
        </Animated.View>

        {/* HABIT SECTION */}

        <View style={styles.sectionHeader}>
          <Text
            style={[
              styles.sectionTitle,
              { color: textColor },
            ]}
          >
            Миний дадлууд
          </Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Дадал нэмэх"
            onPress={() => setAdding(true)}
            style={styles.addButton}
          >
            <Text style={styles.addButtonText}>
              + Нэмэх
            </Text>
          </Pressable>
        </View>

    
{/* BENTO GRID */}

{daily.length > 0 && (
  <View style={styles.grid}>
    {columns.map((items, columnIndex) => (
      <View
        key={columnIndex}
        style={styles.column}
      >
        {items.map((habit, index) => {
          const originalIndex =
            index * columns.length + columnIndex;

          const color =
            CARD_COLORS[
              originalIndex % CARD_COLORS.length
            ];

          const isDone = completed.includes(
            habit.id,
          );

          const habitData = habit as typeof habit & {
            title?: string;
            name?: string;
            label?: string;
          };

          const title =
            habitData.title ||
            habitData.name ||
            habitData.label ||
            'Миний дадал';

          const entry =
            store.logs[day]?.entries[habit.id];

          const amount = entry?.amount ?? 0;

          const target =
            entry?.target ?? habit.target;

          const habitProgress =
            target > 0
              ? Math.min(
                  100,
                  Math.round(
                    (amount / target) * 100,
                  ),
                )
              : 0;

          return (
            <Animated.View
              key={habit.id}
              entering={FadeInDown.delay(
                originalIndex * 70,
              ).duration(350)}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={title}
                onPress={() =>
                  setSelectedId(habit.id)
                }
                style={({ pressed }) => [
                  styles.habitCard,
                  {
                    backgroundColor: color,
                    height: 235 * Math.max(1, fontScale),
                    opacity: pressed ? 0.85 : 1,
                    transform: [
                      { scale: pressed ? 0.97 : 1 },
                    ],
                  },
                ]}
              >
                {/* PERIOD */}

                <View style={styles.periodBadge}>
                  <Text style={styles.periodText}>
                    {habit.period}
                  </Text>
                </View>

                {/* TITLE */}

                <View style={{ flex: 1 }}>
                  <Text
                    numberOfLines={3}
                    style={styles.habitTitle}
                  >
                    {title}
                  </Text>

                  <Text style={styles.habitDetail}>
                    {habit.target} {habit.unit}
                  </Text>
                </View>

                {/* PROGRESS */}

                <View style={{ gap: 12 }}>
                  <View style={styles.habitProgress}>
                    <View
                      style={{
                        width:
                          `${habitProgress}%` as `${number}%`,
                        height: 5,
                        borderRadius: 10,
                        backgroundColor: '#10101B',
                      }}
                    />
                  </View>

                  <View style={styles.habitFooter}>
                    <Text style={styles.habitStatus}>
                      {isDone
                        ? 'Дууссан'
                        : `${habitProgress}%`}
                    </Text>

                    <View
                      style={[
                        styles.actionCircle,
                        {
                          backgroundColor: isDone
                            ? '#FFFFFF'
                            : '#10101B',
                        },
                      ]}
                    >
                      <Text
                        style={{
                          color: isDone
                            ? '#10101B'
                            : '#FFFFFF',
                          fontSize: 21,
                          fontWeight: '700',
                        }}
                      >
                        {isDone ? '✓' : '↗'}
                      </Text>
                    </View>
                  </View>
                </View>
              </Pressable>
            </Animated.View>
          );
        })}

        {/* NEW MINT CARD */}

        {daily.length % 2 === 1 &&
          columnIndex === columns.length - 1 && (
            <Animated.View
              entering={FadeInDown.delay(
                220,
              ).duration(350)}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Шинэ дадал нэмэх"
                onPress={() => setAdding(true)}
                style={({ pressed }) => [
                  styles.habitCard,
                  {
                    backgroundColor: '#A8E6CF',
                    height: 235 * Math.max(1, fontScale),
                    opacity: pressed ? 0.85 : 1,
                    transform: [
                      { scale: pressed ? 0.97 : 1 },
                    ],
                  },
                ]}
              >
                <View style={styles.periodBadge}>
                  <Text style={styles.periodText}>
                    Шинэ
                  </Text>
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.habitTitle}>
                    Шинэ дадал нэмэх
                  </Text>

                  <Text style={styles.habitDetail}>
                    Өөрийгөө хөгжүүл
                  </Text>
                </View>

                <View style={styles.habitFooter}>
                  <Icon
                    name="challenge"
                    size={27}
                    color="#10101B"
                  />

                  <View style={styles.actionCircle}>
                    <Text
                      style={{
                        color: '#FFFFFF',
                        fontSize: 27,
                        fontWeight: '500',
                      }}
                    >
                      +
                    </Text>
                  </View>
                </View>
              </Pressable>
            </Animated.View>
          )}
      </View>
    ))}
  </View>
)}

        {/* EMPTY STATE */}

        {daily.length === 0 && (
          <View style={styles.emptyCard}>
            <Icon
              name="sun"
              size={40}
              color={COLORS.black}
            />

            <Text style={styles.emptyTitle}>
              Шинэ эхлэл
            </Text>

            <Text style={styles.emptyDescription}>
              Өнөөдөр төлөвлөсөн дадал алга.
              Эхний дадлаа нэмж эхлээрэй.
            </Text>

            <Pressable
              onPress={() => setAdding(true)}
              style={styles.emptyButton}
            >
              <Text style={styles.emptyButtonText}>
                + Дадал нэмэх
              </Text>
            </Pressable>
          </View>
        )}

        {/* EXPLORE */}

        <Pressable
          accessibilityRole="button"
          onPress={() =>
            router.push('/explore')
          }
          style={({ pressed }) => [
            styles.exploreCard,
            {
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <View style={{ flex: 1 }}>
            <Text style={styles.exploreTitle}>
              Шинэ дадал хайх
            </Text>

            <Text style={styles.exploreDescription}>
              Өөрт тохирох санаагаа олоорой.
            </Text>
          </View>

          <View style={styles.actionCircle}>
            <Text
              style={{
                color: '#FFFFFF',
                fontSize: 22,
              }}
            >
              ↗
            </Text>
          </View>
        </Pressable>
      </ScrollView>

      {/* HABIT DETAILS & TIMER */}

      <Modal
        visible={!!selectedHabit}
        transparent
        animationType="slide"
        onRequestClose={() =>
          setSelectedId(null)
        }
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setSelectedId(null)}
          />

          <View
            style={[
              styles.modalContent,
              {
                backgroundColor: background,
              },
            ]}
          >
            <View style={styles.handle} />

            <View style={styles.sectionHeader}>
              <Text
                style={[
                  styles.sectionTitle,
                  { color: textColor },
                ]}
              >
                Миний дадал
              </Text>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Хаах"
                onPress={() =>
                  setSelectedId(null)
                }
                style={styles.closeButton}
              >
                <Text
                  style={{
                    fontSize: 22,
                    color: COLORS.black,
                  }}
                >
                  ×
                </Text>
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{
                paddingBottom: 24,
              }}
            >
              {selectedHabit && (
                <HabitRow
                  key={`${selectedHabit.id}-${day}`}
                  habit={selectedHabit}
                />
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ADD HABIT */}

      {adding && (
        <HabitEditor
          onClose={() => setAdding(false)}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 120,
    gap: 20,
  },
  
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
    marginBottom: 4,
  },
  safeArea: {
    flex: 1,
  },logo: {
    width: 52,
    height: 52,
    borderRadius: 17,
    backgroundColor: '#9ACBFF',
    shadowColor: '#529FFF',
    shadowRadius: 8,
    shadowOpacity: 0.3,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    elevation: 5,
  },
  
  logoFace: {
    flex: 1,
    borderRadius: 17,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.2,
    borderColor: '#C5EBFF',
  },
  
  shine: {
    position: 'absolute',
    top: -16,
    left: -10,
    width: 62,
    height: 35,
    borderRadius: 20,
    backgroundColor: '#FFFFFF30',
    transform: [{ rotate: '-18deg' }],
  },
  
  spark: {
    position: 'absolute',
    right: 5,
    top: 3,
    fontSize: 12,
    color: '#FFFFFF',
  },

  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#FFBE5C',
    alignItems: 'center',
    justifyContent: 'center',
  },

  avatarText: {
    fontSize: 23,
    fontWeight: '800',
    color: '#10101B',
  },

  greeting: {
    flex: 1,
    gap: 4,
  },

  hello: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.6,
  },

  date: {
    fontSize: 14,
    fontWeight: '400',
  },

  settingsButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    backgroundColor: 'rgba(150,150,150,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  hero: {
    backgroundColor: '#B8A1FF',
    borderRadius: 28,
    padding: 22,
    paddingBottom: 30,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 205,
    overflow: 'hidden',
  },

  heroContent: {
    flex: 1,
    gap: 9,
    zIndex: 2,
  },

  heroLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2,
    color: '#39305E',
  },

  heroTitle: {
    fontSize: 31,
    fontWeight: '800',
    letterSpacing: -1,
    lineHeight: 35,
    color: '#10101B',
  },

  heroSubtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: '#272039',
  },

  heroIllustration: {
    width: 108,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [
      { rotate: '-15deg' },
      { scale: 1.08 },
    ],
  },

  progressBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF55',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },

  progressText: {
    color: '#10101B',
    fontSize: 13,
    fontWeight: '700',
  },

  progressTrack: {
    position: 'absolute',
    bottom: 14,
    left: 22,
    right: 22,
    height: 5,
    backgroundColor: '#00000020',
    borderRadius: 10,
    overflow: 'hidden',
  },

  progressFill: {
    height: 5,
    backgroundColor: '#10101B',
    borderRadius: 10,
  },

  calendar: {
    flexDirection: 'row',
    gap: 5,
  },

  calendarItem: {
    flex: 1,
    minHeight: 78,
    borderRadius: 40,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
  },

  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },

  weekLabel: {
    fontSize: 12,
    fontWeight: '500',
  },

  weekNumber: {
    fontSize: 17,
    fontWeight: '700',
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },

  sectionTitle: {
    flex: 1,
    fontSize: 23,
    fontWeight: '700',
    letterSpacing: -0.7,
  },

  addButton: {
    backgroundColor: '#B8A1FF',
    borderRadius: 24,
    paddingHorizontal: 16,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },

  addButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#10101B',
  },

  grid: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },

  column: {
    flex: 1,
    gap: 12,
  },

  habitCard: {
    width: '100%',
    padding: 16,
    borderRadius: 24,
    justifyContent: 'space-between',
    gap: 10,
    overflow: 'hidden',
  },

  periodBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF65',
    paddingVertical: 6,
    paddingHorizontal: 13,
    borderRadius: 20,
    marginBottom: 2,
  },
  periodText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#10101B',
  },

  habitTitle: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.5,
    lineHeight: 23,
    color: '#10101B',
  },

  habitDetail: {
    marginTop: 7,
    fontSize: 14,
    color: '#292933',
  },

  decoration: {
    alignItems: 'flex-end',
    paddingRight: 5,
  },

  decorationInner: {
    backgroundColor: '#FFFFFF60',
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-15deg' }],
  },

  habitProgress: {
    height: 5,
    backgroundColor: '#00000020',
    borderRadius: 10,
    overflow: 'hidden',
  },

  habitFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 4,
  },

  habitStatus: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#10101B',
  },

  actionCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#10101B',
    alignItems: 'center',
    justifyContent: 'center',
  },

  emptyCard: {
    backgroundColor: '#A6CAFF',
    borderRadius: 26,
    padding: 24,
    gap: 14,
  },

  emptyTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#10101B',
  },

  emptyDescription: {
    fontSize: 15,
    lineHeight: 22,
    color: '#10101B',
  },

  emptyButton: {
    backgroundColor: '#10101B',
    borderRadius: 25,
    padding: 16,
    alignItems: 'center',
  },

  emptyButtonText: {
    fontWeight: '700',
    color: '#FFFFFF',
  },

  exploreCard: {
    backgroundColor: '#A8E6CF',
    padding: 22,
    borderRadius: 26,
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },

  exploreTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#10101B',
  },

  exploreDescription: {
    fontSize: 14,
    color: '#283D35',
    marginTop: 6,
  },

  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: '#00000066',
  },

  modalContent: {
    maxHeight: '85%',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 20,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    gap: 20,
  },

  handle: {
    width: 45,
    height: 5,
    backgroundColor: '#BDBDC7',
    borderRadius: 10,
    alignSelf: 'center',
  },

  closeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#EAEAF0',
    alignItems: 'center',
    justifyContent: 'center',
  },
});