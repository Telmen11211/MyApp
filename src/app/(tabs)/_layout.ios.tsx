import { NativeTabs } from 'expo-router/native-tabs';
import { useAppearance } from '@/features/activity/appearance';

/**
 * iOS: Apple-ийн жинхэнэ UITabBar (iOS 26/27 Liquid Glass).
 * Хөвдөг шилэн tab bar, гүйлгэхэд жижгэрэх зэрэг нь системээс автоматаар ирнэ.
 * Android/web дээр `_layout.tsx` → `app-tabs.tsx` ашиглагдана.
 */
export default function TabLayout() {
  const { palette } = useAppearance();
  return (
    <NativeTabs tintColor={palette.accent} minimizeBehavior="onScrollDown">
      <NativeTabs.Trigger name="index" contentStyle={{ backgroundColor: palette.bg }}>
        <NativeTabs.Trigger.Icon sf={{ default: 'square.grid.2x2', selected: 'square.grid.2x2.fill' }} />
        <NativeTabs.Trigger.Label>Өнөөдөр</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="progress" contentStyle={{ backgroundColor: palette.bg }}>
        <NativeTabs.Trigger.Icon sf="chart.bar.xaxis" />
        <NativeTabs.Trigger.Label>Ахиц</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profile" contentStyle={{ backgroundColor: palette.bg }}>
        <NativeTabs.Trigger.Icon sf={{ default: 'person.crop.circle', selected: 'person.crop.circle.fill' }} />
        <NativeTabs.Trigger.Label>Аккаунт</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
