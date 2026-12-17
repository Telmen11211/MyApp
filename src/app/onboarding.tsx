import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeInDown, FadeInRight } from 'react-native-reanimated';
import { Palette } from '@/features/activity/appearance';
import { challenges, useActivity } from '@/features/activity/activity-context';
import { tapHaptic } from '@/features/activity/feedback';
import { Button, GlassBackground, Icon, Screen, useStyles, useUI } from '@/features/activity/ui';

const STEPS = 3;

export default function OnboardingScreen() {
  const { palette, s } = useUI();
  const styles = useStyles(makeStyles);
  const { completeOnboarding } = useActivity();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [picked, setPicked] = useState<string[]>(['walk', 'water', 'read']);
  const toggle = (id: string) => { tapHaptic(); setPicked(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id]); };

  return <Screen>
    <View style={styles.dots}>{Array.from({ length: STEPS }, (_, i) => <View key={i} style={[styles.dot, i <= step && { backgroundColor: palette.accent, width: i === step ? 22 : 8 }]} />)}</View>

    {step === 0 && <Animated.View key="welcome" entering={FadeInDown.duration(400)} style={styles.step}>
      <View style={styles.mark}><Icon name="challenge" size={40} color={palette.onAccent} /></View>
      <Text style={styles.hero}>dayly<Text style={{ color: palette.accent }}>.</Text></Text>
      <Text style={s.body}>Өдөр бүрийн жижиг дадлууд том өөрчлөлт авчирдаг. Хэдхэн алхмаар эхэлцгээе.</Text>
      <Button label="Эхлэх" onPress={() => setStep(1)} />
    </Animated.View>}

    {step === 1 && <Animated.View key="name" entering={FadeInRight.duration(320)} style={styles.step}>
      <Text style={s.title}>Таныг хэн гэж дуудах вэ?</Text>
      <TextInput accessibilityLabel="Таны нэр" autoFocus value={name} onChangeText={setName} placeholder="Нэрээ бичнэ үү" placeholderTextColor={palette.muted} returnKeyType="next" onSubmitEditing={() => name.trim() && setStep(2)} style={styles.input} />
      <Button label="Үргэлжлүүлэх" disabled={!name.trim()} onPress={() => setStep(2)} />
    </Animated.View>}

    {step === 2 && <Animated.View key="habits" entering={FadeInRight.duration(320)} style={styles.step}>
      <Text style={s.title}>Эхний дадлуудаа сонгоорой</Text>
      <Text style={s.body}>Дараа нь хүссэн үедээ нэмж, засаж болно.</Text>
      <View style={{ gap: 10 }}>{challenges.map(h => {
        const on = picked.includes(h.id);
        return <Pressable key={h.id} accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={() => toggle(h.id)} style={[s.card, s.glass, s.row, styles.option, on && { borderColor: palette.accent, borderWidth: 1.5 }]}>
          <GlassBackground radius={20} />
          <View style={[s.iconBox, { backgroundColor: `${h.color}18` }]}><Icon name={h.icon} color={h.color} /></View>
          <View style={{ flex: 1, gap: 4 }}><Text style={s.rowTitle}>{h.title}</Text><Text style={s.caption}>{h.category} · {h.minutes} мин</Text></View>
          <View style={[styles.check, on && { backgroundColor: palette.accent, borderColor: palette.accent }]}>{on && <Icon name="check" size={16} color={palette.onAccent} />}</View>
        </Pressable>;
      })}</View>
      <Button label={picked.length ? `${picked.length} дадлаар эхлэх` : 'Дор хаяж нэгийг сонгоорой'} disabled={!picked.length} onPress={() => completeOnboarding(name, picked)} />
    </Animated.View>}

    {step > 0 && <Pressable accessibilityRole="button" onPress={() => setStep(step - 1)} style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center' }}><Text style={s.link}>Буцах</Text></Pressable>}
  </Screen>;
}

const makeStyles = (palette: Palette) => StyleSheet.create({
  dots: { flexDirection: 'row', gap: 6, alignSelf: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: palette.line },
  step: { gap: 22 },
  mark: { width: 76, height: 76, borderRadius: 24, backgroundColor: palette.primary, alignItems: 'center', justifyContent: 'center', marginTop: 40 },
  hero: { color: palette.text, fontSize: 52, fontWeight: '800', letterSpacing: -2.5 },
  input: { backgroundColor: palette.card, color: palette.text, padding: 17, borderRadius: 16, borderWidth: 1, borderColor: palette.line, fontSize: 16 },
  option: { padding: 14, gap: 12, borderRadius: 20 },
  check: { width: 26, height: 26, borderRadius: 13, borderWidth: 1.5, borderColor: palette.line, alignItems: 'center', justifyContent: 'center' },
});
