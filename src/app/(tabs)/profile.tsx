import { useEffect, useRef, useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { useActivity } from '@/features/activity/activity-context';
import {
  FirebaseAuthError, loginFirebaseAccount, readFirebaseProfile, registerFirebaseAccount, updateFirebaseProfile,
} from '@/features/activity/firebase-auth';
import { Palette } from '@/features/activity/appearance';
import { Button, PageTitle, Screen, useStyles, useUI } from '@/features/activity/ui';
import { uploadFirebaseAvatar } from '@/features/activity/firebase-avatar';
import { saveFirebaseProgress, watchFirebaseProgress, type ProgressSummary } from '@/features/activity/firebase-progress';
import { completedEntries } from '@/features/activity/model';
export default function ProfileScreen() {
  const { palette, s } = useUI();
  const styles = useStyles(makeStyles);
  const { account, signIn, signOut, updateAccount, store, totalPoints } = useActivity();
  const [cloudProgress, setCloudProgress] = useState<ProgressSummary | null>(null);
  const [cloudError, setCloudError] = useState('');
  const [cloudRetry, setCloudRetry] = useState(0);
  const accountId = account?.id;
  useEffect(() => {
    let alive = true;
    let unsubscribe: (() => void) | undefined;
    void Promise.resolve().then(() => {
      if (!alive) return;
      setCloudProgress(null); setCloudError('');
      if (!accountId) return;
      unsubscribe = watchFirebaseProgress(value => { if (alive) setCloudProgress(value); }, () => {
        if (alive) setCloudError('Үүлэн ахицыг уншиж чадсангүй. Холболтоо шалгаад дахин оролдоорой.');
      });
    }).catch(error => {
      if (alive) setCloudError(error instanceof Error ? error.message : 'Үүлэн ахицыг уншиж чадсангүй.');
    });
    return () => { alive = false; unsubscribe?.(); };
  }, [accountId, cloudRetry]);
  const [registering, setRegistering] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const [profileName, setProfileName] = useState(account?.name ?? '');
  const uploadPhoto = async () => {
    if (pending.current) return;
    pending.current = true; setBusy(true); setMessage('');
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7 });
      if (result.canceled) return;
      const user = await uploadFirebaseAvatar(result.assets[0].uri);
      updateAccount(user);
      setMessage('Профайлын зураг хадгалагдлаа.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Зураг хадгалж чадсангүй.');
    } finally { pending.current = false; setBusy(false); }
  };
  const syncProgress = async () => {
    if (pending.current) return;
    pending.current = true; setBusy(true); setMessage('');
    try {
      await saveFirebaseProgress({ totalPoints, completedCount: Object.values(store.logs).flatMap(completedEntries).length, habitCount: store.habits.filter(h => !h.archived).length });
      setCloudRetry(value => value + 1);
      setMessage('Энэ төхөөрөмжийн ахицыг үүлэнд хадгаллаа.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Ахиц хадгалж чадсангүй.');
    } finally { pending.current = false; setBusy(false); }
  };
  const submit = async () => {
    if (pending.current) return;
    pending.current = true; setBusy(true); setMessage('');
    try {
      if (registering) {
        await registerFirebaseAccount({ name, email, password });
        setRegistering(false);
        setMessage('Бүртгэл үүслээ. Нууц үгээ оруулаад нэвтэрнэ үү.');
      } else {
        const user = await loginFirebaseAccount({ email, password });
        try {
          await signIn(user);
        } catch (error) {
          await signOut();
          throw error;
        }
        setProfileName(user.name);
      }
      setPassword('');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Дахин оролдоно уу.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };
  const profileRequest = async (method: 'GET' | 'PATCH') => {
    if (pending.current) return;
    pending.current = true; setBusy(true); setMessage('');
    try {
      const user = method === 'PATCH' ? await updateFirebaseProfile(profileName) : await readFirebaseProfile();
      updateAccount(user);
      setProfileName(user.name);
      setMessage(method === 'PATCH' ? 'Нэр хадгалагдлаа.' : 'Мэдээлэл шинэчлэгдлээ.');
    } catch (error) {
      if (error instanceof FirebaseAuthError && error.sessionExpired) {
        try {
          await signOut();
          setMessage('Дахин нэвтэрнэ үү.');
        } catch {
          setMessage('Гарч чадсангүй. Дахин оролдоорой.');
        }
      } else {
        setMessage(error instanceof Error ? error.message : 'Дахин оролдоно уу.');
      }
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };
  const logout = async () => {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      await signOut();
      setPassword('');
      setMessage('');
    } catch {
      setMessage('Гарч чадсангүй. Дахин оролдоорой.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };
  return <Screen>
    <PageTitle title="Аккаунт" />
    {account ? <View style={s.card}>
      {account.photoURL ? <Image source={{ uri: account.photoURL }} accessibilityLabel="Профайлын зураг" style={styles.avatar} contentFit="cover" /> : <View style={styles.avatar}><Text style={styles.initial}>{account.name.slice(0, 1)}</Text></View>}
      <Text style={s.sectionTitle}>{account.name}</Text><Text style={s.body}>{account.email}</Text><Text style={s.caption}>Амжилттай нэвтэрсэн</Text>
      <Button label="Профайлын зураг солих" secondary disabled={busy} onPress={uploadPhoto} />
      <TextInput accessibilityLabel="Профайлын нэр" value={profileName} onChangeText={setProfileName} maxLength={24} editable={!busy} style={styles.input} />
      <Button label={busy ? 'Түр хүлээнэ үү…' : 'Нэр хадгалах'} disabled={busy || !profileName.trim() || profileName.trim() === account.name} onPress={() => { void profileRequest('PATCH'); }} />
      <Button label="Мэдээлэл шинэчлэх" secondary disabled={busy} onPress={() => { void profileRequest('GET'); }} />
      <Text style={s.sectionTitle}>Үүлэн ахиц</Text>
      <Text style={s.caption}>Энэ төхөөрөмжийн оноо, гүйцэтгэлийн хураангуйг үүлэнд хадгална. Дадлын дэлгэрэнгүй түүх төхөөрөмж дээр үлдэнэ.</Text>
      {cloudProgress ? <Text style={s.body}>{cloudProgress.totalPoints} оноо · {cloudProgress.completedCount} гүйцэтгэл · {cloudProgress.habitCount} дадал</Text> : <Text style={s.caption}>Үүлэнд хадгалсан ахиц алга.</Text>}
      {!!cloudError && <Text accessibilityRole="alert" style={s.caption}>{cloudError}</Text>}
      <Button label={busy ? 'Түр хүлээнэ үү…' : 'Ахиц үүлэнд хадгалах'} secondary disabled={busy} onPress={syncProgress} />
      {!!cloudError && <Button label="Үүлэн ахиц дахин унших" secondary disabled={busy} onPress={() => setCloudRetry(value => value + 1)} />}
      <Button label="Гарах" secondary disabled={busy} onPress={logout} /></View> : <View style={s.card}>
      <Text style={s.sectionTitle}>{registering ? 'Бүртгүүлэх' : 'Нэвтрэх'}</Text>
      {registering && <TextInput accessibilityLabel="Нэр" placeholder="Нэр" placeholderTextColor={palette.muted} style={styles.input} value={name} onChangeText={setName} maxLength={24} editable={!busy} />}
      <TextInput accessibilityLabel="Имэйл" placeholder="Имэйл" placeholderTextColor={palette.muted} style={styles.input} value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" maxLength={254} editable={!busy} />
      <TextInput accessibilityLabel="Нууц үг" placeholder="Нууц үг (8-аас дээш тэмдэгт)" placeholderTextColor={palette.muted} style={styles.input} value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoCorrect={false} maxLength={128} editable={!busy} />
      <Button label={busy ? 'Түр хүлээнэ үү…' : registering ? 'Бүртгүүлэх' : 'Нэвтрэх'} disabled={busy} onPress={submit} />
      <Button secondary label={registering ? 'Нэвтрэх хэсэг рүү' : 'Шинэ аккаунт үүсгэх'} disabled={busy} onPress={() => { setRegistering(!registering); setMessage(''); setPassword(''); }} />
    </View>}
    {!!message && <Text accessibilityRole="alert" style={s.body}>{message}</Text>}
  </Screen>;
}
const makeStyles = (palette: Palette) => StyleSheet.create({
  identity:{flexDirection:'row',alignItems:'center',gap:18,paddingVertical:8},avatar:{width:72,height:72,borderRadius:36,backgroundColor:palette.selected,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:palette.selectedBorder},initial:{fontSize:30,fontWeight:'700',color:palette.accent},input:{color:palette.text,backgroundColor:palette.bg,borderWidth:1,borderColor:palette.line,borderRadius:14,padding:16,fontSize:15},options:{flexDirection:'row',gap:12},option:{flex:1,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:10,minHeight:58,borderRadius:16,borderWidth:1,borderColor:palette.line},selected:{backgroundColor:palette.primary,borderColor:palette.primary},status:{flexDirection:'row',alignItems:'center',gap:10},
});
