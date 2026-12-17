import { BackButton } from '@/components/back-button';
import { Palette } from '@/features/activity/appearance';
import { useState } from 'react';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { challenges, useActivity } from '@/features/activity/activity-context';
import { Challenge, dateKey } from '@/features/activity/model';
import { HabitEditor } from '@/features/activity/habit-editor';
import { useUI, useStyles, Button, GlassBackground, Icon, PageTitle, Screen, glassAvailable, pressedStyle } from '@/features/activity/ui';
export default function ExploreScreen() {
  const { palette, s } = useUI();
  const styles = useStyles(makeStyles);
  const { habits, archiveHabit, store, apiStatus, refreshHabits, suggestions, saveHabit } = useActivity();
  const [suggestionsExpanded, setSuggestionsExpanded] = useState(true);
  const [category, setCategory] = useState('Бүгд');
  const [query, setQuery] = useState('');
  const [editor, setEditor] = useState<Challenge | 'new' | null>(null);
  const visible = challenges.filter(h => (category === 'Бүгд' || h.category === category) && h.title.toLowerCase().includes(query.trim().toLowerCase()));
  return <Screen>
    <BackButton />
    <PageTitle title="Дадлын санаанууд" />
    <Button label="Өөрийн дадал үүсгэх" onPress={() => setEditor('new')} />
    <View style={[s.card, s.glass]}>
      <GlassBackground />
      <View style={s.between}>
        <Text style={[s.sectionTitle, { flex: 1 }]}>Дадлын саналууд</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={suggestionsExpanded ? 'Дадлын саналуудыг хураах' : 'Дадлын саналуудыг дэлгэх'} accessibilityState={{ expanded: suggestionsExpanded }} onPress={() => setSuggestionsExpanded(value => !value)} style={{ minHeight: 44, paddingHorizontal: 8, justifyContent: 'center' }}>
          <View style={s.row}><Text style={s.link}>{suggestionsExpanded ? 'Хураах' : 'Дэлгэх'}</Text><View style={{ transform: [{ rotate: suggestionsExpanded ? '-90deg' : '90deg' }] }}><Icon name="right" size={14} color={palette.accent} /></View></View>
        </Pressable>
      </View>
      {!suggestionsExpanded && <Text style={s.caption}>{apiStatus === 'loading' ? 'Саналуудыг авч байна…' : apiStatus === 'error' ? 'Одоогоор аппын бэлэн саналуудыг харуулж байна.' : `${suggestions.length} санал бэлэн байна. Дэлгээд сонгоорой.`}</Text>}
      {suggestionsExpanded && <Animated.View entering={FadeInDown.duration(260)} style={{ gap: 20 }}>
      <Text accessibilityLiveRegion="polite" style={s.caption}>{apiStatus === 'loading' ? 'Шинэ санаануудыг авч байна…' : apiStatus === 'error' ? 'Firebase-ээс санал авч чадсангүй. Аппын бэлэн саналуудыг харуулж байна.' : 'Шинэчлэх бүрд өөр 3 санал гарна. Таалагдсанаа нэмээрэй.'}</Text>
      <IconGrid items={suggestions.map(item => ({ item, added: store.habits.some(x => x.id === item.id) }))} onPress={h => saveHabit({ ...h, created: dateKey(), archived: false })} />
      <Button disabled={apiStatus === 'loading'} label={apiStatus === 'loading' ? 'Уншиж байна…' : apiStatus === 'error' ? 'Дахин оролдох' : 'Шинэчлэх'} onPress={refreshHabits} />
      </Animated.View>}
    </View>
    <TextInput accessibilityLabel="Дадлын санаа хайх" value={query} onChangeText={setQuery} placeholder="Дадлын санаа хайх…" placeholderTextColor={palette.muted} style={styles.input} />
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{['Бүгд','Хөдөлгөөн','Төвлөрөл','Өөртөө'].map(c => <Pressable key={c} accessibilityRole="button" accessibilityState={{ selected: category === c }} onPress={() => setCategory(c)} style={[styles.chip, category === c && { backgroundColor: palette.primary }]}><Text style={{ color: category === c ? palette.onAccent : palette.muted, fontSize: 12 }}>{c}</Text></Pressable>)}</View>
    <IconGrid items={visible.map(item => ({ item, added: habits.some(x => !x.archived && x.id === item.id) }))} onPress={h => setEditor(h)} />
    {!visible.length && <Text style={s.body}>Тохирох санаа алга. Өөрийн дадлыг үүсгэж болно.</Text>}
    {habits.some(h => h.archived) && <View style={s.card}><Text style={s.sectionTitle}>Архивласан дадлууд</Text><Text style={s.caption}>Сэргээхэд сануулга унтраалттай байна.</Text>{habits.filter(h => h.archived).map(h => <View key={h.id} style={s.between}><Text style={[s.rowTitle, { flex: 1 }]}>{h.title}</Text><Pressable accessibilityRole="button" onPress={() => archiveHabit(h.id)} style={s.smallAction}><Text style={s.link}>Сэргээх</Text></Pressable></View>)}</View>}
    {editor && <HabitEditor habit={editor === 'new' ? undefined : editor} onClose={() => setEditor(null)} />}
  </Screen>;
}
/** Санаануудыг icon бүхий 3 баганатай grid хэлбэрээр харуулна. */
function IconGrid<T extends Challenge>({ items, onPress }: { items: { item: T; added: boolean }[]; onPress: (item: T) => void }) {
  const { palette, s } = useUI();
  const styles = useStyles(makeStyles);
  const rows: ({ item: T; added: boolean } | null)[][] = [];
  for (let i = 0; i < items.length; i += 3) rows.push([0, 1, 2].map(k => items[i + k] ?? null));
  return <View style={{ gap: 10 }}>{rows.map((row, r) => <View key={r} style={{ flexDirection: 'row', gap: 10 }}>{row.map((cell, k) => cell
    ? <Pressable key={cell.item.id} accessibilityRole="button" accessibilityLabel={`${cell.item.title}, ${cell.item.minutes} минут${cell.added ? ', нэмэгдсэн' : ''}`} disabled={cell.added} onPress={() => onPress(cell.item)} style={({ pressed }) => [styles.tile, cell.added && { opacity: 0.55 }, pressed && pressedStyle]}>
        <GlassBackground radius={20} />
        <View style={[s.iconBox, styles.tileIcon, { backgroundColor: `${cell.item.color}22` }]}><Icon name={cell.item.icon} color={cell.item.color} size={28} /></View>
        <Text style={styles.tileTitle} numberOfLines={2}>{cell.item.title}</Text>
        <Text style={s.tiny}>{cell.item.minutes} мин</Text>
        {cell.added && <View style={styles.badge}><Icon name="check" size={11} color={palette.onAccent} /></View>}
      </Pressable>
    : <View key={`empty-${k}`} style={{ flex: 1 }} />)}</View>)}</View>;
}
const makeStyles = (palette: Palette) => StyleSheet.create({ tile: { flex: 1, alignItems: 'center', gap: 8, paddingVertical: 16, paddingHorizontal: 8, borderRadius: 20, backgroundColor: glassAvailable ? 'transparent' : palette.card, borderWidth: glassAvailable ? 0 : 1, borderColor: palette.line }, tileIcon: { width: 56, height: 56, borderRadius: 18 }, tileTitle: { color: palette.text, fontSize: 12, fontWeight: '600', textAlign: 'center', lineHeight: 16, minHeight: 32 }, badge: { position: 'absolute', top: 8, right: 8, width: 18, height: 18, borderRadius: 9, backgroundColor: palette.accent, alignItems: 'center', justifyContent: 'center' }, input: { backgroundColor: palette.card, color: palette.text, padding: 17, borderRadius: 16, borderWidth: 1, borderColor: palette.line, fontSize: 14 }, chip: { paddingHorizontal: 16, minHeight: 44, borderWidth: 1, borderColor: palette.line, borderRadius: 22, justifyContent: 'center' } });
