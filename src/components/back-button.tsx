import { router } from 'expo-router';
import { Pressable, Text } from 'react-native';
import { useUI } from '@/features/activity/ui';

export function BackButton() {
  const { s } = useUI();
  return <Pressable
    accessibilityRole="button"
    accessibilityLabel="Өмнөх дэлгэц рүү буцах"
    onPress={() => router.canGoBack() ? router.back() : router.replace('/')}
    style={{ alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 }}>
    <Text style={s.link}>‹ Буцах</Text>
  </Pressable>;
}
