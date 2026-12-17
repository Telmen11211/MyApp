import { router } from 'expo-router';
import { Pressable } from 'react-native';
import { tapHaptic } from '@/features/activity/feedback';
import { GlassBackground, Icon, glassAvailable, pressedStyle, useUI } from '@/features/activity/ui';

/** iOS-ийн стандарт шиг зөвхөн icon-той, дугуй шилэн "буцах" товч. */
export function BackButton() {
  const { palette } = useUI();
  return <Pressable
    accessibilityRole="button"
    accessibilityLabel="Буцах"
    hitSlop={8}
    onPress={() => { tapHaptic(); if (router.canGoBack()) router.back(); else router.replace('/'); }}
    style={({ pressed }) => [{
      alignSelf: 'flex-start', width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center',
      backgroundColor: glassAvailable ? 'transparent' : palette.card, borderWidth: glassAvailable ? 0 : 1, borderColor: palette.line,
    }, pressed && pressedStyle]}>
    <GlassBackground radius={22} />
    <Icon name="back" size={20} color={palette.text} />
  </Pressable>;
}
