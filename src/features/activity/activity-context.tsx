import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  createContext,
  PropsWithChildren,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  ActivityIndicator,
  AppState,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  challenges,
  checkpointTimers,
  completedEntries,
  dateKey,
  decodeStore,
  Habit,
  initialStore,
  isDue,
  isTimedHabit,
  logAmount,
  planDay,
  Store,
  suspendTimers,
  TimerAction,
  updateTimer,
} from './model';

import { useAppearance } from './appearance';
import { syncReminders } from './reminders';

import {
  endFirebaseSession,
  restoreFirebaseAccount,
  type Account,
} from './firebase-auth';

import {
  bundledHabits,
  fetchFirebaseHabits,
} from './firebase-habits';

export { challenges } from './model';

export type {
  Category,
  Challenge
} from './model';

const KEY = 'dayly.store.v1';
const ONBOARDED = 'dayly.onboarded';

type ActivityState = {
  account: Account | null;

  updateAccount: (account: Account) => void;

  signIn: (user: Account) => Promise<void>;

  signOut: () => Promise<void>;

  store: Store;
  day: string;
  habits: Habit[];
  daily: Habit[];
  completed: string[];

  points: number;
  totalPoints: number;
  name: string;
  error: string;

  suggestions: Habit[];

  apiStatus: 'loading' | 'success' | 'error';

  refreshHabits: () => void;

  setName: (name: string) => void;

  createDemoAccount: (
    name: string,
    email: string,
  ) => void;

  setDemoSignedIn: (value: boolean) => void;

  changeAmount: (
    habit: Habit,
    delta: number,
  ) => void;

  saveHabit: (habit: Habit) => void;

  timerAction: (
    habit: Habit,
    action: TimerAction,
  ) => void;

  archiveHabit: (id: string) => void;

  retrySave: () => void;

  needsOnboarding: boolean;

  completeOnboarding: (
    name: string,
    habitIds: string[],
  ) => void;
};

const ActivityContext =
  createContext<ActivityState | null>(null);

export function ActivityProvider({
  children,
}: PropsWithChildren) {
  const { palette, mode } = useAppearance();

  const dark = mode === 'dark';

  const [account, setAccount] =
    useState<Account | null>(null);

  const guest = useRef<Store | null>(null);

  const [store, setStore] =
    useState<Store>(initialStore);

  const [day, setDay] = useState(dateKey);

  const [ready, setReady] = useState(false);

  const [loadError, setLoadError] = useState<
    '' | 'local' | 'auth' | 'personal'
  >('');

  const [guestMode, setGuestMode] =
    useState(false);

  const [error, setError] = useState('');

  const [retry, setRetry] = useState(0);

  const [apiStatus, setApiStatus] = useState<
    'loading' | 'success' | 'error'
  >('loading');

  const [suggestions, setSuggestions] =
    useState<Habit[]>([]);

  const [apiRetry, setApiRetry] = useState(0);

  const [needsOnboarding, setNeedsOnboarding] =
    useState(false);

  const writes = useRef(Promise.resolve());

  const notifications = useRef(Promise.resolve());

  // Өгөгдөл болон нэвтрэлт сэргээх

  useEffect(() => {
    let alive = true;

    let stage: 'local' | 'auth' | 'personal' =
      'local';

    setLoadError('');

    const load = async () => {
      const raw = await AsyncStorage.getItem(KEY);

      let onboarded =
        await AsyncStorage.getItem(ONBOARDED);

      if (!raw && onboarded === null) {
        onboarded = '0';

        await AsyncStorage.setItem(
          ONBOARDED,
          '0',
        );
      }

      const saved = raw
        ? decodeStore(raw)
        : initialStore();

      let next = saved;

      stage = 'auth';

      const user = guestMode
        ? null
        : await restoreFirebaseAccount();

      if (!alive) return;

      stage = user ? 'personal' : 'local';

      if (user) {
        const personal =
          await AsyncStorage.getItem(
            `${KEY}.user.${user.id}`,
          );

        next = {
          ...(personal
            ? decodeStore(personal)
            : {
                ...initialStore(),
                habits: [],
                logs: {},
              }),
          name: user.name,
        };
      }

      if (alive) {
        guest.current = user ? saved : null;

        setAccount(user);

        setNeedsOnboarding(
          !user && onboarded === '0',
        );

        setStore(
          planDay(
            suspendTimers(next),
            dateKey(),
          ),
        );

        setReady(true);
        setLoadError('');
      }
    };

    void load().catch(() => {
      if (alive) {
        setLoadError(stage);
      }
    });

    return () => {
      alive = false;
    };
  }, [retry, guestMode]);

  // Firebase дадлуудыг татах

  useEffect(() => {
    if (!ready) return;

    const controller = new AbortController();

    const load = async () => {
      try {
        const incoming =
          await fetchFirebaseHabits(
            apiRetry,
            controller.signal,
          );

        if (controller.signal.aborted) return;

        setSuggestions(incoming);
        setApiStatus('success');
      } catch {
        if (controller.signal.aborted) return;

        setSuggestions(
          bundledHabits(apiRetry),
        );

        setApiStatus('error');
      }
    };

    void load();

    return () => controller.abort();
  }, [ready, apiRetry]);

  // Өдөр болон таймер шинэчлэх

  useEffect(() => {
    const refresh = () => {
      const current = dateKey();

      setDay(current);

      setStore((old) =>
        planDay(old, current),
      );
    };

    const timer = setInterval(() => {
      refresh();

      if (AppState.currentState === 'active') {
        setStore((old) =>
          checkpointTimers(old),
        );
      }
    }, 5000);

    const subscription =
      AppState.addEventListener(
        'change',
        (state) => {
          if (state === 'active') {
            refresh();
          } else {
            setStore((old) =>
              suspendTimers(old, Date.now()),
            );
          }
        },
      );

    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);

  // Өгөгдөл хадгалах

  useEffect(() => {
    if (!ready) return;

    const raw = JSON.stringify(store);

    const storageKey = account
      ? `${KEY}.user.${account.id}`
      : KEY;

    writes.current = writes.current.then(
      async () => {
        try {
          await AsyncStorage.setItem(
            storageKey,
            raw,
          );

          setError('');
        } catch {
          setError(
            'Хадгалж чадсангүй. Дахин оролдоорой.',
          );
        }
      },
    );
  }, [store, ready, account]);

  // Мэдэгдэл болон сануулга

  useEffect(() => {
    if (!ready) return;

    notifications.current =
      notifications.current
        .then(() =>
          syncReminders(store.habits),
        )
        .catch(() => {
          setError(
            'Сануулгыг тохируулж чадсангүй. Мэдэгдлийн зөвшөөрлийг шалгаарай.',
          );
        });
  }, [store.habits, ready, day]);

  const mutate = (
    update: (old: Store) => Store,
  ) => {
    const current = dateKey();

    setDay(current);

    setStore((old) =>
      planDay(
        update(planDay(old, current)),
        current,
      ),
    );
  };

  const habits = store.habits;

  const completed = completedEntries(
    store.logs[day],
  ).map((entry) => entry.habit.id);

  const entries = completedEntries(
    store.logs[day],
  );

  const allEntries = Object.values(
    store.logs,
  ).flatMap(completedEntries);

  // ШИНЭ PASTEL LOADING & ERROR SCREEN

  if (!ready) {
    return (
      <ScrollView
        style={{
          backgroundColor: dark
            ? palette.bg
            : '#F8F8F8',
        }}
        contentContainerStyle={
          styles.loadingContainer
        }
      >
        <View style={styles.content}>
          <Text
            style={[
              styles.logo,
              {
                color: dark
                  ? palette.text
                  : '#10101B',
              },
            ]}
          >
            dayly.
          </Text>

          {loadError ? (
            <>
              <View
                accessibilityRole="alert"
                style={styles.errorCard}
              >
                <View style={styles.decorCircle}>
                  <Text style={styles.decorText}>
                    !
                  </Text>
                </View>

                <Text style={styles.errorTitle}>
                  {loadError === 'auth'
                    ? 'Нэвтрэлтийг сэргээж чадсангүй'
                    : 'Мэдээллийг нээж чадсангүй'}
                </Text>

                <Text
                  style={styles.errorDescription}
                >
                  {loadError === 'auth'
                    ? 'Интернэт холболтоо шалгаад дахин оролдоорой.'
                    : loadError === 'personal'
                      ? 'Таны бүртгэлийн мэдээллийг ачаалахад алдаа гарлаа.'
                      : 'Төхөөрөмж дээр хадгалсан мэдээллийг уншиж чадсангүй.'}
                </Text>
              </View>

              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  setRetry((n) => n + 1)
                }
                style={({ pressed }) => [
                  styles.button,
                  {
                    backgroundColor: dark
                      ? '#FFFFFF'
                      : '#10101B',
                    opacity: pressed ? 0.75 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.buttonText,
                    {
                      color: dark
                        ? '#10101B'
                        : '#FFFFFF',
                    },
                  ]}
                >
                  Дахин оролдох
                </Text>
              </Pressable>

              {loadError !== 'local' && (
                <>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() =>
                      setGuestMode(true)
                    }
                    style={({ pressed }) => [
                      styles.button,
                      {
                        backgroundColor:
                          '#A8E6CF',
                        opacity: pressed
                          ? 0.75
                          : 1,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.buttonText,
                        { color: '#10101B' },
                      ]}
                    >
                      Зочноор үргэлжлүүлэх
                    </Text>
                  </Pressable>

                  <Text
                    style={[
                      styles.description,
                      {
                        color: dark
                          ? palette.text
                          : '#484850',
                      },
                    ]}
                  >
                    Зочны мэдээлэл энэ төхөөрөмж
                    дээр тусдаа хадгалагдана.
                  </Text>
                </>
              )}
            </>
          ) : (
            <View style={styles.loading}>
              <ActivityIndicator
                size="large"
                color={
                  dark
                    ? '#B8A1FF'
                    : '#10101B'
                }
              />

              <Text
                style={{
                  color: palette.text,
                  fontSize: 16,
                  fontWeight: '500',
                }}
              >
                Уншиж байна...
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    );
  }

  return (
    <ActivityContext.Provider
      value={{
        account,

        updateAccount: (user) => {
          if (user.id !== account?.id) return;

          setAccount(user);

          setStore((old) => ({
            ...old,
            name: user.name,
          }));
        },

        signIn: async (user) => {
          await writes.current;

          const raw =
            await AsyncStorage.getItem(
              `${KEY}.user.${user.id}`,
            );

          const personal = raw
            ? decodeStore(raw)
            : {
                ...initialStore(),
                habits: [],
                logs: {},
              };

          guest.current = store;

          setAccount(user);

          setStore(
            planDay(
              {
                ...suspendTimers(personal),

                name: user.name,

                demoAccount: {
                  email: user.email,
                  createdAt:
                    new Date().toISOString(),
                },

                demoSignedIn: true,
              },
              dateKey(),
            ),
          );
        },

        signOut: async () => {
          await endFirebaseSession();

          setAccount(null);

          setStore(
            guest.current ?? initialStore(),
          );

          guest.current = null;
        },

        suggestions,

        apiStatus,

        refreshHabits: () => {
          setApiStatus('loading');

          setApiRetry((n) => n + 1);
        },

        store,

        habits,

        day,

        daily: habits.filter((habit) =>
          isDue(habit, day),
        ),

        completed,

        error,

        points: entries.reduce(
          (sum, entry) =>
            sum + entry.habit.points,
          0,
        ),

        totalPoints: allEntries.reduce(
          (sum, entry) =>
            sum + entry.habit.points,
          0,
        ),

        name: store.name,

        createDemoAccount: (name, email) =>
          mutate((old) => ({
            ...old,

            name: name.trim(),

            demoAccount: {
              email: email.trim().toLowerCase(),

              createdAt:
                new Date().toISOString(),
            },

            demoSignedIn: true,
          })),

        setDemoSignedIn: (value) =>
          mutate((old) => ({
            ...suspendTimers(
              old,
              Date.now(),
            ),

            demoSignedIn: value,
          })),

        setName: (name) =>
          mutate((old) => ({
            ...old,
            name: name.trim(),
          })),

        timerAction: (habit, action) =>
          mutate((old) =>
            updateTimer(
              old,
              habit,
              dateKey(),
              action,
            ),
          ),

        changeAmount: (habit, delta) =>
          mutate((old) => {
            if (isTimedHabit(habit)) {
              return old;
            }

            const entry =
              old.logs[dateKey()]?.entries[
                habit.id
              ];

            return logAmount(
              old,
              habit,
              dateKey(),
              habit.target,
              habit.unit,
              (entry?.amount ?? 0) + delta,
            );
          }),

        saveHabit: (habit) =>
          mutate((old) => ({
            ...old,

            habits: old.habits.some(
              (h) => h.id === habit.id,
            )
              ? old.habits.map((h) =>
                  h.id === habit.id
                    ? habit
                    : h,
                )
              : [...old.habits, habit],
          })),

        needsOnboarding,

        completeOnboarding: (
          newName,
          habitIds,
        ) => {
          const created = dateKey();

          const chosen: Habit[] = challenges
            .filter((challenge) =>
              habitIds.includes(challenge.id),
            )
            .map((challenge) => ({
              ...challenge,

              days: [0, 1, 2, 3, 4, 5, 6],

              target: 1,

              unit: 'удаа',

              archived: false,

              created,

              reminder: '',

              period: [
                'walk',
                'stretch',
                'water',
              ].includes(challenge.id)
                ? 'Өглөө'
                : [
                      'read',
                      'gratitude',
                    ].includes(challenge.id)
                  ? 'Орой'
                  : 'Өдөр',
            }));

          mutate((old) => ({
            ...old,

            name:
              newName.trim() || old.name,

            habits: chosen,
          }));

          setNeedsOnboarding(false);

          void AsyncStorage.setItem(
            ONBOARDED,
            '1',
          ).catch(() => {});
        },

        archiveHabit: (id) =>
          mutate((old) => {
            const habit = old.habits.find(
              (h) => h.id === id,
            );

            const paused =
              habit &&
              !habit.archived &&
              old.logs[dateKey()]?.entries[id]
                ?.timer
                ? updateTimer(
                    old,
                    habit,
                    dateKey(),
                    'pause',
                  )
                : old;

            return {
              ...paused,

              habits: paused.habits.map((h) =>
                h.id === id
                  ? {
                      ...h,
                      archived: !h.archived,
                      reminder: '',
                    }
                  : h,
              ),
            };
          }),

        retrySave: () =>
          setStore((old) => ({
            ...old,

            habits: [...old.habits],
          })),
      }}
    >
      {children}
    </ActivityContext.Provider>
  );
}

export function useActivity() {
  const state = useContext(ActivityContext);

  if (!state) {
    throw new Error(
      'ActivityProvider is required',
    );
  }

  return state;
}

const styles = StyleSheet.create({
  loadingContainer: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },

  content: {
    width: '100%',
    maxWidth: 440,
    gap: 16,
  },

  logo: {
    fontSize: 38,
    fontWeight: '900',
    letterSpacing: -1.5,
    marginBottom: 8,
  },

  errorCard: {
    backgroundColor: '#B8A1FF',
    borderRadius: 28,
    padding: 24,
    gap: 12,
  },

  decorCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#FFBE5C',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },

  decorText: {
    fontSize: 27,
    fontWeight: '800',
    color: '#10101B',
  },

  errorTitle: {
    fontSize: 25,
    fontWeight: '800',
    letterSpacing: -0.6,
    color: '#10101B',
  },

  errorDescription: {
    color: '#10101B',
    fontSize: 16,
    lineHeight: 23,
  },

  button: {
    borderRadius: 28,
    paddingVertical: 18,
    paddingHorizontal: 16,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },

  buttonText: {
    fontWeight: '700',
    textAlign: 'center',
    fontSize: 16,
  },

  description: {
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 21,
    paddingHorizontal: 10,
  },

  loading: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    gap: 16,
  },
});