import type { ComponentProps } from 'react';
import { Palette } from '@/features/activity/appearance';
import { Tabs, TabList, TabTrigger, TabSlot, TabTriggerSlotProps } from 'expo-router/ui';
import { Pressable, StyleSheet, Text } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUI, useStyles, Icon, IconName } from '@/features/activity/ui';

function TabButton({ isFocused, children, icon, ...props }: Omit<TabTriggerSlotProps, 'ref'> & { icon: IconName; ref?: ComponentProps<typeof Pressable>['ref'] }) {
  const { palette } = useUI();
  const styles = useStyles(makeStyles);
  return <Pressable {...props} accessibilityRole="tab" accessibilityState={{ selected: isFocused }} style={({ pressed }) => [styles.tab, pressed && { opacity: 0.7, transform: [{ scale: 0.95 }] }]}>
    <Animated.View style={[styles.icon, { backgroundColor: isFocused ? palette.primary : `${palette.primary}00`, width: isFocused ? 60 : 44, transitionProperty: ['backgroundColor', 'width'], transitionDuration: 240 }]}><Icon name={icon} light size={21} color={isFocused ? palette.onAccent : palette.muted} /></Animated.View>
    <Text style={[styles.label, isFocused && { color: palette.accent }]}>{children}</Text>
  </Pressable>;
}
export default function AppTabs() {
  const styles = useStyles(makeStyles);
  const insets = useSafeAreaInsets();
  return <Tabs style={styles.root}>
    <TabSlot style={{ flex: 1 }} />
    <TabList style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <TabTrigger name="today" href="/" asChild><TabButton icon="home">Өнөөдөр</TabButton></TabTrigger>
      <TabTrigger name="progress" href="/progress" asChild><TabButton icon="progress">Ахиц</TabButton></TabTrigger>
      <TabTrigger name="profile" href="/profile" asChild><TabButton icon="profile">Аккаунт</TabButton></TabTrigger>
    </TabList>
  </Tabs>;
}
const makeStyles = (palette: Palette) => StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.bg },
  bar: { flexDirection: 'row', backgroundColor: palette.tab, borderTopWidth: 1, borderTopColor: palette.line, paddingTop: 11, paddingHorizontal: 12, justifyContent: 'center' },
  tab: { flex: 1, maxWidth: 155, alignItems: 'center', gap: 6, minHeight: 58 },
  icon: { width: 52, height: 32, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  label: { color: palette.muted, fontSize: 11, fontWeight: '600' },
});
