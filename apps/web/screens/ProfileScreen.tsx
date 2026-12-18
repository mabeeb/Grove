import * as ImagePicker from 'expo-image-picker';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Keyboard, Platform, StyleSheet, Text, View } from 'react-native';
import { type AvatarLook } from '../components/Avatar';
import { ProfilePicture } from '../components/ProfilePicture';
import { AppPage, AUTH_FONT, Card, ChoiceChip, Field, LiquidButton, Note, PageHeader, TextLink, Toggle, UI2 } from '../components/ui2';
import { countryName, findCountries } from '../utils/leaderboard';
import { findStates, NIGERIA, readNumber, removePicture, savePicture, saveProfile, useProfile, type Profile } from '../utils/profile';
import { getData, STORAGE_KEYS } from '../utils/storage';
import { useUser } from '../utils/UserContext';

const GENDER: Record<string, string> = { male: 'Male', female: 'Female', prefer_not: 'Prefer not to say' };
const longDate = (date: Date) => date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const problem = (err: unknown) => (err instanceof Error ? err.message : 'That did not work. Please try again.');

/** Me › Your profile (owner, 18 Dec 2026). New wording here is a draft, waiting for the owner's OK. */
export default function ProfileScreen({ navigation }: any) {
  const { accessToken, userId } = useUser();
  const { profile, picture, error, tryAgain } = useProfile(userId, accessToken);
  const goBack = () => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Home'));
  return (
    <AppPage hasTabBar={false} glow="right" header={<PageHeader variant="inner" title="Your profile" onBack={goBack} />}>
      {profile && userId && accessToken ? (
        <Form key={userId} profile={profile} picture={picture} owner={userId} token={accessToken} navigation={navigation} />
      ) : error ? (
        <Card>
          <Note text={error} />
          <View style={{ height: 16 }} />
          <LiquidButton label="Try again" onPress={tryAgain} />
        </Card>
      ) : <ActivityIndicator color={UI2.accent} accessibilityLabel="Loading your profile" />}
    </AppPage>
  );
}

function Form({ profile, picture, owner, token, navigation }: {
  profile: Profile; picture: string | null; owner: string; token: string; navigation: any;
}) {
  const { answers, accountUser, saveAnswers, updateAccountUser } = useUser();
  const [look, setLook] = useState<AvatarLook | null>(null);
  const [nickname, setNickname] = useState(profile.nickname);
  const [country, setCountry] = useState(profile.country);
  const [state, setState] = useState(profile.state);
  const [bio, setBio] = useState(profile.bio ?? '');
  const [height, setHeight] = useState(profile.height_cm ? String(profile.height_cm) : '');
  const [weight, setWeight] = useState(profile.weight_kg ? String(profile.weight_kg) : '');
  const [shown, setShown] = useState(profile.shown);
  const [search, setSearch] = useState<string | null>(null); // looking for another country
  const [stateSearch, setStateSearch] = useState('');
  const [busy, setBusy] = useState<'save' | 'picture' | 'remove' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pictureError, setPictureError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => { getData<AvatarLook>(STORAGE_KEYS.AVATAR).then(setLook).catch(() => {}); }, []);

  const height_cm = readNumber(height);
  const weight_kg = readNumber(weight);
  const changed = nickname.trim() !== profile.nickname || country !== profile.country || state !== profile.state
    || (bio.trim() || null) !== profile.bio || height_cm !== profile.height_cm || weight_kg !== profile.weight_kg || shown !== profile.shown;
  const touch = () => { setSaved(false); setError(null); };

  const save = async () => {
    if (busy) return;
    Keyboard.dismiss();
    setError(null);
    if (Number.isNaN(height_cm) || Number.isNaN(weight_kg)) {
      setError('Write your height and weight as numbers, for example 168 and 70.');
      return;
    }
    setBusy('save');
    try {
      const next = await saveProfile(owner, token, { nickname, country, state, bio: bio.trim() || null, height_cm, weight_kg, shown });
      setBio(next.bio ?? '');
      setHeight(next.height_cm ? String(next.height_cm) : '');
      setWeight(next.weight_kg ? String(next.weight_kg) : '');
      setNickname(next.nickname);
      if (accountUser) await updateAccountUser({ ...accountUser, nickname: next.nickname });
      if (answers) await saveAnswers({ nickname: next.nickname });
      setSaved(true);
    } catch (err) {
      setError(problem(err));
    } finally {
      setBusy(null);
    }
  };

  const changePicture = async (from: 'library' | 'camera') => {
    if (busy) return;
    setPictureError(null);
    try {
      if (from === 'camera' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) {
        setPictureError("The camera is off for Grove in your phone's settings.");
        return;
      }
      const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8, base64: true };
      const result = from === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
      const image = result.canceled ? null : result.assets[0]?.base64;
      if (result.canceled) return;
      if (!image) throw new Error("We can't open that picture. Please choose another one.");
      setBusy('picture');
      await savePicture(owner, token, image);
    } catch (err) {
      setPictureError(problem(err));
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    if (busy) return;
    setPictureError(null);
    setBusy('remove');
    try {
      await removePicture(owner, token);
    } catch (err) {
      setPictureError(problem(err));
    } finally {
      setBusy(null);
    }
  };

  const pickCountry = (code: string | null) => {
    touch();
    setCountry(code);
    if (code !== NIGERIA) setState(null);
    setSearch(null);
  };

  return (
    <>
      <Card style={{ alignItems: 'center' }}>
        <ProfilePicture picture={picture} look={look} size={120} />
        <Text style={[styles.small, { marginTop: 12, textAlign: 'center' }]}>
          {!profile.can_save ? 'A guardian needs to agree before you can add a picture. You can change your avatar.'
            : profile.adult && profile.shown ? 'Other members on the leaderboard can see your picture.' : 'Only you can see your picture.'}
        </Text>
        <View style={{ alignSelf: 'stretch', gap: 10, marginTop: 16 }}>
          {profile.can_save ? (
            <>
              <LiquidButton label={profile.photo ? 'Change picture' : 'Add a picture'} onPress={() => changePicture('library')} busy={busy === 'picture'} disabled={!!busy} />
              {Platform.OS === 'web' ? null : <LiquidButton variant="glass" label="Take a photo" onPress={() => changePicture('camera')} disabled={!!busy} />}
              {profile.photo ? <TextLink align="center" label="Remove picture" onPress={remove} disabled={!!busy} /> : null}
            </>
          ) : null}
          {profile.photo ? null : <TextLink align="center" label="Change my avatar" onPress={() => navigation.navigate('ChangeAvatar')} disabled={!!busy} />}
        </View>
        {profile.photo_removed ? <View style={{ alignSelf: 'stretch', marginTop: 12 }}><Note kind="info" text="Your picture broke our rules, so we removed it. You can add another one." /></View> : null}
        {pictureError ? <View style={{ alignSelf: 'stretch', marginTop: 12 }}><Note text={pictureError} /></View> : null}
      </Card>

      <Card>
        <Field label="Nickname" value={nickname} onChangeText={(v) => { touch(); setNickname(v); }} maxLength={60} returnKeyType="done" editable={!busy} />
        <Text style={[styles.small, { marginTop: 8 }]}>Grove calls you this. Your leaderboard name is separate.</Text>

        {profile.adult && profile.can_save ? (
          <>
            <View style={{ height: 18 }} />
            <Field label="Bio (optional)" hint="For example: early morning walks and squats" value={bio} onChangeText={(v) => { touch(); setBio(v); }} maxLength={150} multiline autoCapitalize="sentences" editable={!busy} />
            <Text style={[styles.small, { marginTop: 8 }]}>{bio.length} of 150. No links, phone numbers or health details.</Text>
            {profile.bio_removed ? <View style={{ marginTop: 12 }}><Note kind="info" text="Your bio broke our rules, so we removed it. You can write a new one." /></View> : null}
            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Show my picture and bio</Text>
                <Text style={styles.small}>Other members can open your profile on the leaderboard. Off: they see only your leaderboard name.</Text>
              </View>
              <Toggle label="Show my picture and bio" value={shown} disabled={!!busy} onValueChange={(v) => { touch(); setShown(v); }} />
            </View>
          </>
        ) : null}

        {profile.can_save ? (
          <>
            <Text style={[styles.label, { marginTop: 22 }]}>Where do you live? (optional)</Text>
            <View style={styles.chips}>
              {[NIGERIA, ...(country && country !== NIGERIA ? [country] : [])].map((code) => (
                <ChoiceChip key={code} label={countryName(code)} selected={country === code} disabled={!!busy} onPress={() => pickCountry(country === code ? null : code)} />
              ))}
              <ChoiceChip label="Another country" selected={search !== null} disabled={!!busy} onPress={() => setSearch(search === null ? '' : null)} />
            </View>
            {search !== null ? (
              <View style={{ marginTop: 14 }}>
                <Field label="Country" value={search} onChangeText={setSearch} autoCapitalize="words" editable={!busy} />
                <View style={styles.chips}>
                  {findCountries(search).map((c) => <ChoiceChip key={c.code} label={c.name} selected={country === c.code} onPress={() => pickCountry(c.code)} />)}
                </View>
              </View>
            ) : null}

            {country === NIGERIA ? (
              <View style={{ marginTop: 20 }}>
                {state ? (
                  <>
                    <Text style={styles.label}>State</Text>
                    <View style={styles.chips}>
                      <ChoiceChip label={state} selected disabled={!!busy} onPress={() => { touch(); setState(null); }} />
                    </View>
                    <Text style={[styles.small, { marginTop: 8 }]}>Tap it to choose another one.</Text>
                  </>
                ) : (
                  <>
                    <Field label="State" hint="Start typing, for example Lag" value={stateSearch} onChangeText={setStateSearch} autoCapitalize="words" editable={!busy} />
                    <View style={styles.chips}>
                      {findStates(stateSearch).map((s) => (
                        <ChoiceChip key={s} label={s} selected={false} onPress={() => { touch(); setState(s); setStateSearch(''); Keyboard.dismiss(); }} />
                      ))}
                    </View>
                  </>
                )}
              </View>
            ) : null}
            <Text style={[styles.small, { marginTop: 12 }]}>We use this only to send you news for your state. Nobody else sees it, and you can remove it any time.</Text>
          </>
        ) : null}

        {profile.adult && profile.can_save ? (
          <>
            <Text style={[styles.label, { marginTop: 22, marginBottom: 10 }]}>Height and weight (optional)</Text>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1 }}><Field label="Height (cm)" value={height} onChangeText={(v) => { touch(); setHeight(v); }} keyboardType="decimal-pad" maxLength={6} editable={!busy} /></View>
              <View style={{ flex: 1 }}><Field label="Weight (kg)" value={weight} onChangeText={(v) => { touch(); setWeight(v); }} keyboardType="decimal-pad" maxLength={6} editable={!busy} /></View>
            </View>
            <Text style={[styles.small, { marginTop: 8 }]}>Just for you. They don't change your plan, and nobody else ever sees them.</Text>
          </>
        ) : null}

        {error ? <View style={{ marginTop: 14 }}><Note text={error} /></View> : null}
        {saved && !changed ? <View style={{ marginTop: 14 }}><Note kind="info" text="Saved." /></View> : null}
        <View style={{ height: 18 }} />
        <LiquidButton label="Save" onPress={save} busy={busy === 'save'} disabled={!!busy || !changed || !nickname.trim()} />
      </Card>

      <Card>
        <Text style={styles.label}>About you</Text>
        <Row label="Date of birth" value={longDate(new Date(`${profile.date_of_birth}T00:00:00Z`))} />
        {answers?.gender ? <Row label="Gender" value={GENDER[answers.gender] ?? answers.gender} /> : null}
        {accountUser ? <Row label="Email" value={accountUser.email} /> : null}
        <Row label="Joined" value={longDate(new Date(profile.joined * 1000))} />
        <Text style={[styles.small, { marginTop: 12 }]}>Your date of birth keeps your plan safe, so it can't be changed here. Gender is part of your health questions.</Text>
        <TextLink label="Answer my health questions again" onPress={() => navigation.navigate('Onboarding')} disabled={!!busy} />
      </Card>
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={styles.small}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  small: { fontFamily: AUTH_FONT.sans, fontSize: 13, lineHeight: 19, color: UI2.ink2 },
  label: { fontFamily: AUTH_FONT.sans, fontSize: 14, fontWeight: '600', color: UI2.ink },
  value: { flex: 1, textAlign: 'right', fontFamily: AUTH_FONT.sans, fontSize: 15, fontWeight: '600', color: UI2.ink },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 44 },
});
