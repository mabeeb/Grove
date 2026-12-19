// Me › Account: password, what we keep, download my data, delete my account. The wording is a draft for
// the owner (19 Dec 2026); parts of it come from the designs Account, Privacy and DeleteAccount.
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { OwnerCheck } from '../components/OwnerCheck';
import { AppPage, AUTH_FONT, Card, Field, LiquidButton, Note, OptionCard, PageHeader, PasswordRule, TextLink, UI2 } from '../components/ui2';
import { replaceSession, validatePassword } from '../utils/auth';
import { useForgetOnLeaving } from '../utils/forget';
import { tellPerson } from '../utils/noteToPerson';
import { changePassword, deleteAccount, downloadMyData, goodbye } from '../utils/privacy';
import { useUser } from '../utils/UserContext';

const back = (navigation: any) => () => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Home'));

export function ChangePasswordScreen({ navigation }: any) {
  const { accountUser } = useUser();
  const first = accountUser?.has_password === false;
  const [next, setNext] = useState('');
  const [done, setDone] = useState(false);
  useForgetOnLeaving(() => setNext(''));
  return (
    <AppPage
      hasTabBar={false}
      header={<PageHeader variant="inner" title={first ? 'Set a password' : 'Change password'} subtitle={first ? 'Then you can sign in with your email too, not only with Google.' : 'Every other phone and browser is signed out.'} onBack={back(navigation)} />}
    >
      <Card>
        {done ? (
          <>
            <Note kind="info" text="Your new password is saved. Every other phone and browser is signed out." />
            <View style={{ height: 16 }} />
            <LiquidButton label="Done" onPress={back(navigation)} />
          </>
        ) : (
          <>
            <Field label="New password" password value={next} onChangeText={setNext} autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" />
            <PasswordRule value={next} />
            <View style={{ height: 16 }} />
            <OwnerCheck
              label={first ? 'Save password' : 'Change password'}
              passwordLabel="Your password now"
              check={() => validatePassword(next)}
              onProved={async (token, proof) => {
                await replaceSession(await changePassword(token, next, proof));
                setNext('');
                setDone(true);
              }}
            />
          </>
        )}
      </Card>
    </AppPage>
  );
}

const KEPT: { title: string; what: string; who: string }[] = [
  { title: 'Your account', what: 'Email, name, date of birth, backup email, and where you are signed in. Your password is kept only in scrambled form.', who: 'Staff who help with accounts can find an account by its email.' },
  { title: 'Your health answers and check-ins', what: 'What you tell us about your health, pain, energy and sleep. We use them only to make your workouts safe.', who: 'You. Our staff pages never show them to anyone.' },
  { title: 'Your plan and progress', what: 'Your plan, finished workouts, streaks, points, lessons, food you looked up, and runs with the path you took, if you allowed location.', who: 'You. If you join the leaderboard, members see your country, points and streak.' },
  { title: 'Progress photos', what: 'The photos you choose to take.', who: 'Only you. Not even our staff pages can open them.' },
  { title: 'Your profile and community', what: 'Nickname, picture, bio, height, weight, posts, comments and reactions.', who: 'If you join the leaderboard or community, members see your nickname and what you post, and your picture and bio if you turn that on. Height and weight are only for you.' },
  { title: 'Messages to us', what: 'Feedback, ideas and problems you send.', who: 'Staff who read feedback.' },
];

export function WhatWeKeepScreen({ navigation }: any) {
  const { accountUser } = useUser();
  return (
    <AppPage hasTabBar={false} header={<PageHeader variant="inner" title="What we keep" subtitle="And who can see it." onBack={back(navigation)} />}>
      {accountUser?.sync_allowed === false ? <Note kind="info" text="Saving online is off for your account, so your answers, plan and progress stay on this phone only." /> : null}
      {KEPT.map((k) => (
        <Card key={k.title}>
          <Text style={styles.title} accessibilityRole="header">{k.title}</Text>
          <Text style={styles.words}>{k.what}</Text>
          <Text style={[styles.words, { marginTop: 8 }]}><Text style={styles.strong}>Who can see it: </Text>{k.who}</Text>
        </Card>
      ))}
      <Card>
        <Text style={styles.title} accessibilityRole="header">How long we keep it</Text>
        <Text style={styles.words}>Until you delete it or your account. Every night we make a safety copy of everything except photos, in case something breaks. Each copy is erased after 14 days.</Text>
      </Card>
    </AppPage>
  );
}

export function DownloadDataScreen({ navigation }: any) {
  const [done, setDone] = useState(false);
  return (
    <AppPage hasTabBar={false} header={<PageHeader variant="inner" title="Download my data" subtitle="A copy of everything we keep about you." onBack={back(navigation)} />}>
      <Card>
        <Text style={styles.words}>You get one ZIP file with a page you can read, the same data for other apps, and your photos. Your health answers are in it, so keep it somewhere safe.</Text>
        <View style={{ height: 16 }} />
        {done ? (
          <>
            <Note kind="info" text="Your phone's browser is saving the file now. The link works for 15 minutes." />
            <TextLink label="Get it again" onPress={() => setDone(false)} />
          </>
        ) : (
          <OwnerCheck label="Download" onProved={async (token, proof) => { await downloadMyData(token, proof); setDone(true); }} />
        )}
      </Card>
    </AppPage>
  );
}

export function DeleteAccountScreen({ navigation }: any) {
  const { signOutAccount } = useUser();
  const [atOnce, setAtOnce] = useState(false);
  const [typed, setTyped] = useState('');
  return (
    <AppPage hasTabBar={false} header={<PageHeader variant="inner" title="Delete my account" onBack={back(navigation)} />}>
      <Card>
        <Text style={styles.words}>This erases your account, plan, history, points, photos, posts and everything else we keep about you. You are signed out everywhere, and other people stop seeing you straight away.</Text>
        <TextLink label="Want a copy first? Download my data" onPress={() => navigation.navigate('DownloadData')} />
      </Card>
      <OptionCard title="Delete in 7 days" note="Time to change your mind. Just sign in again and nothing is lost." selected={!atOnce} onPress={() => setAtOnce(false)} />
      <OptionCard title="Delete now" note="Everything is erased now. Nobody can bring it back." selected={atOnce} onPress={() => setAtOnce(true)} />
      <Card>
        <Field label="Type DELETE to confirm" value={typed} onChangeText={setTyped} autoCapitalize="characters" autoCorrect={false} />
        <View style={{ height: 14 }} />
        <OwnerCheck
          label={atOnce ? 'Delete my account now' : 'Delete my account'}
          check={() => (typed.trim().toUpperCase() === 'DELETE' ? null : 'Type DELETE in the box above to confirm.')}
          onProved={async (token, proof) => {
            tellPerson(goodbye(await deleteAccount(token, atOnce, proof)));
            await signOutAccount();
          }}
        />
        <TextLink label="Keep my account" onPress={back(navigation)} />
      </Card>
      <Text style={styles.small}>We keep one line that says an account was deleted, without your name or email. Safety copies that still hold your account are erased within 14 days.</Text>
    </AppPage>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: AUTH_FONT.sans, fontSize: 17, lineHeight: 23, fontWeight: '700', color: UI2.ink, marginBottom: 6 },
  words: { fontFamily: AUTH_FONT.sans, fontSize: 15, lineHeight: 22, color: UI2.ink },
  strong: { fontWeight: '700' },
  small: { fontFamily: AUTH_FONT.sans, fontSize: 13, lineHeight: 19, color: UI2.ink2, paddingHorizontal: 6 },
});
