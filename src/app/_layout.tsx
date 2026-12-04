import { DarkTheme, DefaultTheme, ThemeProvider, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SettingsDrawerProvider } from '@/features/activity/settings-drawer';
import { ActivityProvider } from '@/features/activity/activity-context';
import { AppearanceProvider, useAppearance } from '@/features/activity/appearance';
export const unstable_settings = { initialRouteName: '(tabs)' };
export default function Layout() { return <AppearanceProvider><ActivityProvider><Navigation /></ActivityProvider></AppearanceProvider>; }
function Navigation() {
  const { mode } = useAppearance();
  return <ThemeProvider value={mode === 'dark' ? DarkTheme : DefaultTheme}><StatusBar style={mode === 'dark' ? 'light' : 'dark'} /><SettingsDrawerProvider><Stack screenOptions={{ headerShown: false }}>
    <Stack.Screen name="(tabs)" />
    <Stack.Screen name="history" />
    <Stack.Screen name="explore" />
  </Stack></SettingsDrawerProvider></ThemeProvider>;
}
