import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, PropsWithChildren, useContext, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Pressable, Text, View } from 'react-native';
import { challenges, checkpointTimers, suspendTimers, completedEntries, dateKey, decodeStore, Habit, initialStore, isDue, isTimedHabit, logAmount, planDay, Store, TimerAction, updateTimer } from './model';
import { useAppearance } from './appearance';
import { syncReminders } from './reminders';
import { endFirebaseSession, restoreFirebaseAccount, type Account } from './firebase-auth';
import { bundledHabits, fetchFirebaseHabits } from './firebase-habits';
export { challenges } from './model';
export type { Category, Challenge } from './model';
const KEY = 'dayly.store.v1';
const ONBOARDED = 'dayly.onboarded';
type ActivityState = {
  account: Account | null; updateAccount: (account: Account) => void; signIn: (user: Account) => Promise<void>; signOut: () => Promise<void>;
  store: Store; day: string; habits: Habit[]; daily: Habit[]; completed: string[];
  points: number; totalPoints: number; name: string; error: string;
  suggestions: Habit[]; apiStatus: 'loading' | 'success' | 'error'; refreshHabits: () => void;
  setName: (name: string) => void; createDemoAccount: (name: string, email: string) => void; setDemoSignedIn: (value: boolean) => void;
  changeAmount: (habit: Habit, delta: number) => void; saveHabit: (habit: Habit) => void;
  timerAction: (habit: Habit, action: TimerAction) => void;
  archiveHabit: (id: string) => void; retrySave: () => void;
  needsOnboarding: boolean; completeOnboarding: (name: string, habitIds: string[]) => void;
};
const ActivityContext = createContext<ActivityState | null>(null);
export function ActivityProvider({ children }: PropsWithChildren) {
  const { palette } = useAppearance();
  const [account, setAccount] = useState<Account | null>(null);
  const guest = useRef<Store | null>(null);
  const [store, setStore] = useState<Store>(initialStore);
  const [day, setDay] = useState(dateKey);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [apiStatus, setApiStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [suggestions, setSuggestions] = useState<Habit[]>([]);
  const [apiRetry, setApiRetry] = useState(0);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const writes = useRef(Promise.resolve());
  const notifications = useRef(Promise.resolve());
  useEffect(() => {
    let alive = true;
    const load = async () => {
      const raw = await AsyncStorage.getItem(KEY);
      // Анх удаа нээж байгаа эсэх: хадгалсан өгөгдөлгүй, эсвэл onboarding дуусаагүй
      let onboarded = await AsyncStorage.getItem(ONBOARDED);
      if (!raw && onboarded === null) { onboarded = '0'; await AsyncStorage.setItem(ONBOARDED, '0'); }
      const saved = raw ? decodeStore(raw) : initialStore();
      let next = saved;
      const user = await restoreFirebaseAccount();
      if (user) {
        const personal = await AsyncStorage.getItem(`${KEY}.user.${user.id}`);
        next = { ...(personal ? decodeStore(personal) : { ...initialStore(), habits: [], logs: {} }), name: user.name };
      }
      if (alive) {
        guest.current = user ? saved : null;
        setAccount(user);
        setNeedsOnboarding(!user && onboarded === '0');
        setStore(planDay(suspendTimers(next), dateKey())); setReady(true); setLoadError(false);
      }
    };
    void load().catch(() => { if (alive) setLoadError(true); });
    return () => { alive = false; };
  }, [retry]);
  useEffect(() => {
    if (!ready) return;
    const controller = new AbortController();
    const load = async () => {
      try {
        const incoming = await fetchFirebaseHabits(apiRetry, controller.signal);
        if (controller.signal.aborted) return;
        setSuggestions(incoming);
        setApiStatus('success');
      } catch {
        if (controller.signal.aborted) return;
        setSuggestions(bundledHabits(apiRetry));
        setApiStatus('error');
      }
    };
    void load();
    return () => controller.abort();
  }, [ready, apiRetry]);
  useEffect(() => {
    const refresh = () => { const current = dateKey(); setDay(current); setStore(old => planDay(old, current)); };
    const timer = setInterval(() => { refresh(); if (AppState.currentState === 'active') setStore(old => checkpointTimers(old)); }, 5_000);
    const subscription = AppState.addEventListener('change', state => { if (state === 'active') refresh(); else setStore(old => suspendTimers(old, Date.now())); });
    return () => { clearInterval(timer); subscription.remove(); };
  }, []);
  useEffect(() => {
    if (!ready) return;
    const raw = JSON.stringify(store);
    const storageKey = account ? `${KEY}.user.${account.id}` : KEY;
    writes.current = writes.current.then(async () => {
      try { await AsyncStorage.setItem(storageKey, raw); setError(''); }
      catch { setError('Хадгалж чадсангүй. Доорх товчоор дахин оролдоорой.'); }
    });
  }, [store, ready, account]);
  useEffect(() => {
    if (!ready) return;
    notifications.current = notifications.current.then(() => syncReminders(store.habits)).catch(() => {
      setError('Сануулгыг тохируулж чадсангүй. Төхөөрөмжийн мэдэгдлийн зөвшөөрлийг шалгаарай.');
    });
  }, [store.habits, ready, day]);
  const mutate = (update: (old: Store) => Store) => {
    const current = dateKey();
    setDay(current);
    setStore(old => planDay(update(planDay(old, current)), current));
  };
  const habits = store.habits;
  const completed = completedEntries(store.logs[day]).map(e => e.habit.id);
  const entries = completedEntries(store.logs[day]);
  const allEntries = Object.values(store.logs).flatMap(completedEntries);
  if (!ready) return <View style={{ flex: 1, backgroundColor: palette.bg, alignItems: 'center', justifyContent: 'center', gap: 20, padding: 30 }}>
    {loadError ? <><Text style={{ color: palette.text, textAlign: 'center' }}>Мэдээлэл эсвэл нэвтрэлтийг сэргээж чадсангүй. Интернэт холболтоо шалгаад дахин оролдоорой.</Text><Pressable accessibilityRole="button" onPress={() => setRetry(n => n + 1)} style={{ padding: 20 }}><Text style={{ color: palette.accent }}>Дахин оролдох</Text></Pressable></> : <ActivityIndicator color={palette.accent} />}
  </View>;
  return <ActivityContext.Provider value={{
    account,
    updateAccount: user => { if (user.id !== account?.id) return; setAccount(user); setStore(old => ({ ...old, name: user.name })); },
    signIn: async (user) => {
      await writes.current;
      const raw = await AsyncStorage.getItem(`${KEY}.user.${user.id}`);
      const personal = raw ? decodeStore(raw) : { ...initialStore(), habits: [], logs: {} };
      guest.current = store;
      setAccount(user);
      setStore(planDay({ ...suspendTimers(personal), name: user.name, demoAccount: { email: user.email, createdAt: new Date().toISOString() }, demoSignedIn: true }, dateKey()));
    },
    signOut: async () => { await endFirebaseSession(); setAccount(null); setStore(guest.current ?? initialStore()); guest.current = null; },
    suggestions, apiStatus, refreshHabits: () => { setApiStatus('loading'); setApiRetry(n => n + 1); },
    store, habits, day, daily: habits.filter(h => isDue(h, day)), completed, error,
    points: entries.reduce((sum, e) => sum + e.habit.points, 0),
    totalPoints: allEntries.reduce((sum, e) => sum + e.habit.points, 0), name: store.name,
    createDemoAccount: (name, email) => mutate(old => ({ ...old, name: name.trim(), demoAccount: { email: email.trim().toLowerCase(), createdAt: new Date().toISOString() }, demoSignedIn: true })),
    setDemoSignedIn: value => mutate(old => ({ ...suspendTimers(old, Date.now()), demoSignedIn: value })),
    setName: name => mutate(old => ({ ...old, name })),
    timerAction: (habit, action) => mutate(old => updateTimer(old, habit, dateKey(), action)),
    changeAmount: (habit, delta) => mutate(old => { if (isTimedHabit(habit)) return old; const entry = old.logs[dateKey()]?.entries[habit.id]; return logAmount(old, habit, dateKey(), habit.target, habit.unit, (entry?.amount ?? 0) + delta); }),
    saveHabit: habit => mutate(old => ({ ...old, habits: old.habits.some(h => h.id === habit.id) ? old.habits.map(h => h.id === habit.id ? habit : h) : [...old.habits, habit] })),
    needsOnboarding,
    completeOnboarding: (newName, habitIds) => {
      const created = dateKey();
      const chosen: Habit[] = challenges.filter(c => habitIds.includes(c.id)).map(c => ({
        ...c, days: [0,1,2,3,4,5,6], target: 1, unit: 'удаа', archived: false, created, reminder: '',
        period: ['walk','stretch','water'].includes(c.id) ? 'Өглөө' : ['read','gratitude'].includes(c.id) ? 'Орой' : 'Өдөр',
      }));
      mutate(old => ({ ...old, name: newName.trim() || old.name, habits: chosen }));
      setNeedsOnboarding(false);
      void AsyncStorage.setItem(ONBOARDED, '1').catch(() => {});
    },
    archiveHabit: id => mutate(old => {
      const habit = old.habits.find(h => h.id === id);
      const paused = habit && !habit.archived && old.logs[dateKey()]?.entries[id]?.timer ? updateTimer(old, habit, dateKey(), 'pause') : old;
      return { ...paused, habits: paused.habits.map(h => h.id === id ? { ...h, archived: !h.archived, reminder: '' } : h) };
    }),
    retrySave: () => setStore(old => ({ ...old, habits: [...old.habits] })),
  }}>{children}</ActivityContext.Provider>;
}
export function useActivity() { const state = useContext(ActivityContext); if (!state) throw new Error('ActivityProvider is required'); return state; }
