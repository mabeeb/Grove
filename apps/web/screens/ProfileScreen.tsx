import * as ImagePicker from 'expo-image-picker';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Keyboard, Platform, StyleSheet, Text, View } from 'react-native';
import { type AvatarLook } from '../components/Avatar';
import { ProfilePicture } from '../components/ProfilePicture';
import { AppPage, AUTH_FONT, Card, ChoiceChip, Field, LiquidButton, Note, PageHeader, TextLink, UI2 } from '../components/ui2';
import { countryName, findCountries } from '../utils/leaderboard';
import { findStates, NIGERIA, removePicture, savePicture, saveProfile, useProfile, type Profile } from '../utils/profile';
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
  const [search, setSearch] = useState<string | null>(null); // looking for another country
  const [stateSearch, setStateSearch] = useState('');
  const [busy, setBusy] = useState<'save' | 'picture' | 'remove' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pictureError, setPictureError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => { getData<AvatarLook>(STORAGE_KEYS.AVATAR).then(setLook).catch(() => {}); }, []);

  const changed = nickname.trim() !== profile.nickname || country !== profile.country || state !== profile.state;
  const touch = () => { setSaved(false); setError(null); };

  const save = async () => {
    if (busy) return;
    Keyboard.dismiss();
    setError(null);
    setBusy('save');
    try {
      const next = await saveProfile(owner, token, { nickname, country, state });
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
          {profile.can_have_photo ? 'Only you can see your picture.' : 'Pictures are for ages 18 and over for now. You can change your avatar.'}
        </Text>
        <View style={{ alignSelf: 'stretch', gap: 10, marginTop: 16 }}>
          {profile.can_have_photo ? (
            <>
              <LiquidButton label={profile.photo ? 'Change picture' : 'Add a picture'} onPress={() => changePicture('library')} busy={busy === 'picture'} disabled={!!busy} />
              {Platform.OS === 'web' ? null : <LiquidButton variant="glass" label="Take a photo" onPress={() => changePicture('camera')} disabled={!!busy} />}
              {profile.photo ? <TextLink align="center" label="Remove picture" onPress={remove} disabled={!!busy} /> : null}
            </>
          ) : null}
          {profile.photo ? null : <TextLink align="center" label="Change my avatar" onPress={() => navigation.navigate('ChangeAvatar')} disabled={!!busy} />}
        </View>
        {pictureError ? <View style={{ alignSelf: 'stretch', marginTop: 12 }}><Note text={pictureError} /></View> : null}
      </Card>

      <Card>
        <Field label="Nickname" value={nickname} onChangeText={(v) => { touch(); setNickname(v); }} maxLength={60} returnKeyType="done" editable={!busy} />
        <Text style={[styles.small, { marginTop: 8 }]}>Grove calls you this. Your leaderboard name is separate.</Text>

        {profile.can_save_place ? (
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
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 44 },
});
