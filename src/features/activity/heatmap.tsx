import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useActivity } from './activity-context';
import { Palette } from './appearance';
import { completedEntries, parseDate, shiftDay } from './model';
import { GlassBackground, Section, useStyles, useUI } from './ui';

const WEEKS = 18;
const MONTHS = ['1-р','2-р','3-р','4-р','5-р','6-р','7-р','8-р','9-р','10-р','11-р','12-р'];

/** 0 = юу ч хийгээгүй, 1–4 = гүйцэтгэлийн түвшин, null = мэдээлэлгүй/ирээдүй */
function level(planned: number, done: number): number | null {
  if (!planned) return done ? 4 : null;
  const r = done / planned;
  return r === 0 ? 0 : r < 0.34 ? 1 : r < 0.67 ? 2 : r < 1 ? 3 : 4;
}

export function Heatmap() {
  const { palette, s } = useUI();
  const styles = useStyles(makeStyles);
  const { store, day } = useActivity();
  const offset = (parseDate(day).getDay() + 6) % 7; // Даваа = 0
  const firstMonday = shiftDay(day, -offset - (WEEKS - 1) * 7);
  const shades = [palette.track, `${palette.accent}55`, `${palette.accent}88`, `${palette.accent}BB`, palette.accent];
  let active = 0;
  let lastLabel = -10;
  const weeks = Array.from({ length: WEEKS }, (_, w) => Array.from({ length: 7 }, (_, d) => {
    const key = shiftDay(firstMonday, w * 7 + d);
    if (key > day) return { key, lvl: null as number | null, done: 0 };
    const log = store.logs[key];
    const done = completedEntries(log).length;
    const lvl = level(log?.planned.length ?? 0, done);
    if (done) active++;
    return { key, lvl, done };
  }));
  return <View style={[s.card, s.glass]}>
    <GlassBackground />
    <Section title="Идэвхийн календарь" />
    <View style={styles.months}>{weeks.map((week, w) => {
      const first = parseDate(week[0].key);
      // Сар солигдсон долоо хоногт нэр; өмнөх нэртэй давхцахгүйн тулд 3 баганаас ойр бол алгасна
      const starts = w === 0 ? first.getDate() <= 14 : first.getDate() <= 7;
      if (starts) { if (w - lastLabel < 3) { /* skip */ } else lastLabel = w; }
      const show = starts && lastLabel === w;
      return <View key={week[0].key} style={styles.monthSlot}>{show && <Text style={[s.tiny, styles.month, w >= WEEKS - 3 && styles.monthEnd]}>{MONTHS[first.getMonth()]} сар</Text>}</View>;
    })}</View>
    <View style={styles.grid}>{weeks.map(week => <View key={week[0].key} style={styles.column}>{week.map(c =>
      <Pressable key={c.key} disabled={c.lvl === null && c.key > day} accessibilityRole="button" accessibilityLabel={`${c.key}: ${c.done} дадал`}
        onPress={() => router.push({ pathname: '/history', params: { date: c.key } })}
        style={[styles.cell, { backgroundColor: c.lvl === null ? (c.key > day ? 'transparent' : `${palette.track}88`) : shades[c.lvl] }, c.key === day && styles.today]} />)}</View>)}</View>
    <View style={styles.footer}>
      <Text style={[s.caption, { flexShrink: 1 }]}>{WEEKS} долоо хоногт {active} идэвхтэй өдөр</Text>
      <View style={styles.legend}><Text style={s.tiny}>Бага</Text>{shades.map(c => <View key={c} style={[styles.legendCell, { backgroundColor: c }]} />)}<Text style={s.tiny}>Их</Text></View>
    </View>
  </View>;
}

const makeStyles = (palette: Palette) => StyleSheet.create({
  months: { flexDirection: 'row', gap: 4, height: 14, marginBottom: -10 },
  monthSlot: { flex: 1, overflow: 'visible' },
  month: { position: 'absolute', left: 0, width: 60, fontSize: 10, letterSpacing: 0 },
  monthEnd: { left: undefined, right: 0, textAlign: 'right' },
  footer: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', rowGap: 10, columnGap: 12 },
  grid: { flexDirection: 'row', gap: 4 },
  column: { flex: 1, gap: 4 },
  cell: { aspectRatio: 1, borderRadius: 4 },
  today: { borderWidth: 1.5, borderColor: palette.text },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  legendCell: { width: 10, height: 10, borderRadius: 3 },
});
