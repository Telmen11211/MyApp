import { useAppearance } from '@/features/activity/appearance';

import {
  darkTheme,
  habitColor,
  light,
} from '@/features/activity/dayly.theme';

import { BackButton } from '@/components/back-button';

import { useState } from 'react';

import Animated, {
  FadeInDown,
} from 'react-native-reanimated';

import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';

import {
  challenges,
  useActivity,
} from '@/features/activity/activity-context';

import {
  type Challenge,
  dateKey,
} from '@/features/activity/model';

import { HabitEditor } from '@/features/activity/habit-editor';

import {
  Button,
  Icon,
  PageTitle,
  Screen,
  pressedStyle,
  useUI,
} from '@/features/activity/ui';

export default function ExploreScreen() {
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
    habits,
    archiveHabit,
    store,
    apiStatus,
    refreshHabits,
    suggestions,
    saveHabit,
  } = useActivity();

  const [
    suggestionsExpanded,
    setSuggestionsExpanded,
  ] = useState(true);

  const [category, setCategory] =
    useState('Бүгд');

  const [query, setQuery] = useState('');

  const [editor, setEditor] = useState<
    Challenge | 'new' | null
  >(null);

  // SEARCH & FILTER

  const visible = challenges.filter(
    (h) =>
      (category === 'Бүгд' ||
        h.category === category) &&
      h.title
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );

  return (
    <Screen>
      <BackButton />

      <PageTitle title="Дадлын санаанууд" />

      {/* CREATE NEW HABIT */}

      <Button
        label="Өөрийн дадал үүсгэх"
        onPress={() => setEditor('new')}
      />

      {/* SUGGESTIONS */}

      <View
        style={[
          styles.suggestions,
          {
            backgroundColor: t.lavender,
          },
        ]}
      >
        <View
          style={[
            s.between,
            narrow && styles.wrap,
          ]}
        >
          <Text
            style={[
              styles.heading,
              !narrow && { flex: 1 },
            ]}
          >
            Дадлын саналууд
          </Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              suggestionsExpanded
                ? 'Дадлын саналуудыг хураах'
                : 'Дадлын саналуудыг дэлгэх'
            }
            accessibilityState={{
              expanded: suggestionsExpanded,
            }}
            onPress={() =>
              setSuggestionsExpanded(
                (value) => !value,
              )
            }
            style={{
              minHeight: 44,
              paddingHorizontal: 10,
              borderRadius: 22,
              backgroundColor: t.primary,
              justifyContent: 'center',
            }}
          >
            <View style={s.row}>
              <Text style={styles.toggle}>
                {suggestionsExpanded
                  ? 'Хураах'
                  : 'Дэлгэх'}
              </Text>

              <View
                style={{
                  transform: [
                    {
                      rotate: suggestionsExpanded
                        ? '-90deg'
                        : '90deg',
                    },
                  ],
                }}
              >
                <Icon
                  name="right"
                  size={14}
                  color={t.ink}
                />
              </View>
            </View>
          </Pressable>
        </View>

        {!suggestionsExpanded && (
          <Text style={styles.info}>
            {apiStatus === 'loading'
              ? 'Саналуудыг авч байна…'
              : apiStatus === 'error'
                ? 'Одоогоор аппын бэлэн саналуудыг харуулж байна.'
                : `${suggestions.length} санал бэлэн байна. Дэлгээд сонгоорой.`}
          </Text>
        )}

        {suggestionsExpanded && (
          <Animated.View
            entering={FadeInDown.duration(260)}
            style={{ gap: 12 }}
          >
            <Text
              accessibilityLiveRegion="polite"
              style={styles.info}
            >
              {apiStatus === 'loading'
                ? 'Шинэ санаануудыг авч байна…'
                : apiStatus === 'error'
                  ? 'Аппын бэлэн саналуудыг харуулж байна.'
                  : 'Шинэчлэх бүрд өөр 3 санал гарна. Таалагдсанаа нэмээрэй.'}
            </Text>

            <IconGrid
              items={suggestions.map((item) => ({
                item,

                added: store.habits.some(
                  (x) => x.id === item.id,
                ),
              }))}
              onPress={(h) =>
                saveHabit({
                  ...h,
                  created: dateKey(),
                  archived: false,
                })
              }
            />

            <Button
              disabled={apiStatus === 'loading'}
              label={
                apiStatus === 'loading'
                  ? 'Уншиж байна…'
                  : apiStatus === 'error'
                    ? 'Дахин оролдох'
                    : 'Шинэчлэх'
              }
              onPress={refreshHabits}
            />
          </Animated.View>
        )}
      </View>

      {/* SEARCH INPUT */}

      <TextInput
        accessibilityLabel="Дадлын санаа хайх"
        value={query}
        onChangeText={setQuery}
        placeholder="Дадлын санаа хайх…"
        placeholderTextColor={t.muted}
        selectionColor={t.primary}
        style={[
          styles.input,
          {
            backgroundColor: t.surface,
            borderColor: t.line,
            color: t.text,
          },
        ]}
      />

      {/* CATEGORY FILTERS */}

      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: 8,
        }}
      >
        {[
          'Бүгд',
          'Хөдөлгөөн',
          'Төвлөрөл',
          'Өөртөө',
        ].map((c) => (
          <Pressable
            key={c}
            accessibilityRole="button"
            accessibilityState={{
              selected: category === c,
            }}
            onPress={() => setCategory(c)}
            style={[
              styles.chip,
              {
                backgroundColor:
                  category === c
                    ? t.primary
                    : t.surface,

                borderColor:
                  category === c
                    ? t.primary
                    : t.line,
              },
            ]}
          >
            <Text
              style={{
                color:
                  category === c
                    ? t.ink
                    : t.text,

                fontSize: 13,
                fontWeight: '600',
              }}
            >
              {c}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* HABIT CARDS */}

      <IconGrid
        items={visible.map((item) => ({
          item,

          added: habits.some(
            (x) =>
              !x.archived &&
              x.id === item.id,
          ),
        }))}
        onPress={(h) => setEditor(h)}
      />

      {/* EMPTY STATE */}

      {!visible.length && (
        <Text style={s.body}>
          Тохирох санаа алга. Өөрийн дадлыг
          үүсгэж болно.
        </Text>
      )}

      {/* ARCHIVED HABITS */}

      {habits.some((h) => h.archived) && (
        <View style={s.card}>
          <Text style={s.sectionTitle}>
            Архивласан дадлууд
          </Text>

          <Text style={s.caption}>
            Сэргээхэд сануулга унтраалттай байна.
          </Text>

          {habits
            .filter((h) => h.archived)
            .map((h) => (
              <View
                key={h.id}
                style={s.between}
              >
                <Text
                  style={[
                    s.rowTitle,
                    { flex: 1 },
                  ]}
                >
                  {h.title}
                </Text>

                <Pressable
                  accessibilityRole="button"
                  onPress={() =>
                    archiveHabit(h.id)
                  }
                  style={[
                    s.smallAction,
                    {
                      backgroundColor:
                        t.primary,
                    },
                  ]}
                >
                  <Text style={styles.toggle}>
                    Сэргээх
                  </Text>
                </Pressable>
              </View>
            ))}
        </View>
      )}

      {/* HABIT EDITOR */}

      {editor && (
        <HabitEditor
          habit={
            editor === 'new'
              ? undefined
              : editor
          }
          onClose={() => setEditor(null)}
        />
      )}

      <View style={{ height: 40 }} />
    </Screen>
  );
}

// COLORFUL HABIT GRID

function IconGrid<T extends Challenge>({
  items,
  onPress,
}: {
  items: {
    item: T;
    added: boolean;
  }[];

  onPress: (item: T) => void;
}) {
  const t =
    useAppearance().mode === 'dark'
      ? darkTheme
      : light;

  const { width, fontScale } =
    useWindowDimensions();

  const narrow =
    width < 360 || fontScale > 1.18;

  const columns = narrow ? 1 : 2;

  const rows = Array.from(
    {
      length: Math.ceil(
        items.length / columns,
      ),
    },
    (_, r) =>
      items.slice(
        r * columns,
        (r + 1) * columns,
      ),
  );

  return (
    <View style={{ gap: 12 }}>
      {rows.map((row, r) => (
        <View
          key={r}
          style={{
            flexDirection: 'row',
            gap: 12,
          }}
        >
          {row.map((cell) => (
            <Pressable
              key={cell.item.id}
              accessibilityRole="button"
              accessibilityLabel={`${cell.item.title}, ${cell.item.minutes} минут${cell.added ? ', нэмэгдсэн' : ''}`}
              accessibilityState={{
                disabled: cell.added,
                selected: cell.added,
              }}
              disabled={cell.added}
              onPress={() =>
                onPress(cell.item)
              }
              style={({ pressed }) => [
                styles.tile,

                {
                  backgroundColor:
                    habitColor(
                      cell.item.id,
                      t,
                    ),
                },

                pressed && pressedStyle,
              ]}
            >
              {/* ICON & ADD BUTTON */}

              <View style={styles.top}>
                <View style={styles.icon}>
                  <Icon
                    name={cell.item.icon}
                    color={t.ink}
                    size={29}
                  />
                </View>

                <View
                  style={[
                    styles.badge,
                    {
                      backgroundColor:
                        t.primary,
                    },
                  ]}
                >
                  {cell.added ? (
                    <Icon
                      name="check"
                      size={17}
                      color={t.ink}
                    />
                  ) : (
                    <Text
                      allowFontScaling={false}
                      style={styles.plus}
                    >
                      +
                    </Text>
                  )}
                </View>
              </View>

              {/* HABIT NAME */}

              <Text style={styles.title}>
                {cell.item.title}
              </Text>

              {/* HABIT DURATION */}

              <Text style={styles.minutes}>
                {cell.item.minutes} мин
              </Text>
            </Pressable>
          ))}

          {row.length < columns && (
            <View
              style={{
                flex: 1,
                padding: 14,
              }}
            />
          )}
        </View>
      ))}
    </View>
  );
}

// STYLES

const styles = StyleSheet.create({
  suggestions: {
    padding: 14,
    borderRadius: 26,
    gap: 12,
  },

  heading: {
    fontSize: 19,
    fontWeight: '800',
    color: light.ink,
  },

  toggle: {
    fontWeight: '700',
    fontSize: 14,
    color: light.ink,
  },

  info: {
    fontSize: 14,
    lineHeight: 20,
    color: '#24203C',
  },

  wrap: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 8,
  },

  tile: {
    flex: 1,
    padding: 14,
    gap: 10,
    borderRadius: 22,
    minHeight: 166,
  },

  top: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },

  icon: {
    width: 48,
    height: 48,
    borderRadius: 17,
    backgroundColor: '#FFFFFF70',
    alignItems: 'center',
    justifyContent: 'center',
  },

  title: {
    flexGrow: 1,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
    color: light.ink,
  },

  minutes: {
    fontSize: 14,
    fontWeight: '600',
    color: '#293347',
  },

  badge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#194B9299',
  },

  plus: {
    color: light.ink,
    fontSize: 22,
    lineHeight: 25,
    fontWeight: '600',
  },

  input: {
    minHeight: 52,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 20,
    borderWidth: 1,
    fontSize: 16,
  },

  chip: {
    paddingHorizontal: 12,
    minHeight: 44,
    borderWidth: 1,
    borderColor: light.line,
    borderRadius: 22,
    justifyContent: 'center',
  },
});