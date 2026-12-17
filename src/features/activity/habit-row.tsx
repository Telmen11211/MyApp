import { Palette } from './appearance';
import { useEffect, useRef, useState } from 'react';
import { successHaptic, tapHaptic } from './feedback';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useActivity } from './activity-context';
import { Habit, isTimedHabit, streak } from './model';
import { HabitTimer } from './habit-timer';
import { HabitEditor } from './habit-editor';
import { snoozeReminder } from './reminders';
import Animated, { FadeInDown, LinearTransition, ZoomIn, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useUI, useStyles, GlassBackground, Icon, ProgressBar, glassAvailable, pressedStyle } from './ui';
export function HabitRow({ habit }: { habit: Habit }) {
  const { palette, s } = useUI();
  const styles = useStyles(makeStyles);
  const { store, day, changeAmount } = useActivity();
  const [editing, setEditing] = useState(false);
  const [snoozed, setSnoozed] = useState(false);
  const [error, setError] = useState('');
  const entry = store.logs[day]?.entries[habit.id];
  const amount = entry?.amount ?? 0, target = entry?.target ?? habit.target;
  const unit = entry?.unit ?? habit.unit;
  const done = amount >= target;
  const timed = Boolean(entry?.timer) || isTimedHabit(habit);
  const chain = streak(habit, store.logs, day);
  // Дадал дуусах мөчид: амжилтын чичиргээ + card бага зэрэг "үсрэх"
  const pulse = useSharedValue(1);
  const wasDone = useRef(done);
  useEffect(() => {
    if (done && !wasDone.current) {
      successHaptic();
      pulse.value = withSequence(withTiming(1.035, { duration: 130 }), withSpring(1, { damping: 9, stiffness: 180 }));
    }
    wasDone.current = done;
  }, [done, pulse]);
  const pulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
  return <Animated.View entering={FadeInDown.duration(320)} layout={LinearTransition.duration(220)} style={[styles.card, done && styles.done, glassAvailable && { backgroundColor: 'transparent' }, pulseStyle]}>
    <GlassBackground radius={22} tint={done ? palette.done : undefined} />
    <View style={s.row}>
      <View style={[s.iconBox, { backgroundColor: `${habit.color}18` }]}><Animated.View key={done ? 'done' : 'todo'} entering={ZoomIn.springify().damping(14)}><Icon name={done ? 'check' : habit.icon} color={habit.color} size={25} /></Animated.View></View>
      <Pressable accessibilityRole="button" accessibilityLabel={`${habit.title}, тохиргоо засах`} onPress={() => setEditing(true)} style={{ flex: 1, gap: 5, minHeight: 48, justifyContent: 'center' }}><Text style={[s.rowTitle, done && { color: palette.muted }]}>{habit.title}</Text><Text style={s.caption}>{timed ? `${entry?.timer ? entry.target / 60 : habit.minutes} минут · ${done ? 'Дууссан' : entry?.timer?.runningSince !== undefined ? 'Явж байна' : 'Хугацаатай'}` : `${amount}/${target} ${unit}`}{chain ? ` · 🔥 ${chain} өдөр` : ''}</Text></Pressable>
      {!timed && <Pressable accessibilityRole="button" accessibilityLabel={done ? `${habit.title} тэмдэглэгээг буцаах` : `${habit.title} ${target > 1 ? 'нэгээр нэмэх' : 'хийсэн'}`} onPress={() => { tapHaptic(); changeAmount(habit, done ? -amount : 1); }} style={({ pressed }) => [styles.check, done && { backgroundColor: palette.primary, borderColor: palette.primary }, pressed && pressedStyle]}><Animated.View key={done ? 'done' : 'todo'} entering={ZoomIn.springify().damping(12)}><Icon name={done ? 'check' : 'plus'} color={done ? palette.onAccent : palette.accent} size={21} /></Animated.View></Pressable>}
    </View>
    {timed && <HabitTimer habit={habit} entry={entry} day={day} />}
    {!timed && target > 1 && <><ProgressBar value={amount / target} color={palette.accent} height={5} /><View style={s.between}><Pressable accessibilityRole="button" accessibilityLabel="Хэмжээг нэгээр бууруулах" disabled={!amount} onPress={() => { tapHaptic(); changeAmount(habit, -1); }} style={{ minHeight: 44, justifyContent: 'center', opacity: amount ? 1 : 0.4 }}><Text style={s.caption}>−1 буцаах</Text></Pressable><Text style={s.tiny}>{done ? 'ӨНӨӨДРИЙН ЗОРИЛГО БИЕЛЛЭЭ' : `${target - amount} ${unit} үлдлээ`}</Text></View></>}
    {Boolean(habit.reminder) && !done && Platform.OS !== 'web' && <Pressable accessibilityRole="button" onPress={async () => { try { await snoozeReminder(habit); setSnoozed(true); } catch { setError('Сануулгыг хойшлуулж чадсангүй.'); } }} style={{ minHeight: 44, justifyContent: 'center' }}><Text style={s.caption}>{snoozed ? '10 минутын дараа сануулна ✓' : `${habit.reminder} · 10 минутын дараа сануулах`}</Text></Pressable>}
    {error ? <Text style={s.caption}>{error}</Text> : null}
    {editing && <HabitEditor habit={habit} onClose={() => setEditing(false)} />}
  </Animated.View>;
}
const makeStyles = (palette: Palette) => StyleSheet.create({ card: { padding: 16, borderRadius: 22, backgroundColor: palette.card, borderWidth: 1, borderColor: palette.line, gap: 10 }, done: { backgroundColor: palette.done, borderColor: palette.doneBorder }, check: { width: 46, height: 46, borderRadius: 17, borderWidth: 1, borderColor: palette.selectedBorder, justifyContent: 'center', alignItems: 'center' } });
