import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '../components/ui';
import { AppPage, AUTH_FONT, Card, LiquidButton, ListRow, Note, PageHeader, UI2 } from '../components/ui2';
import { countDevices } from '../utils/auth';
import { useUser } from '../utils/UserContext';

const icon = (name: IconName, color: string = UI2.accent) => <Icon name={name} color={color} size={18} />;

/**
 * Me › Account (item 9): the signed-in account, its password and backup email, the person's own data,
 * and signing out. Signing in and up happen on the signed-out pages (`AuthScreen.tsx`).
 * New wording is a draft for the owner.
 */
export default function AccountScreen({ navigation }: any) {
  const { accessToken, accountUser, syncAllowed, signOutAccount, signOutEverywhere } = useUser();
  const [busy, setBusy] = useState<'here' | 'all' | null>(null);
  const [sure, setSure] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [devices, setDevices] = useState<number | null>(null);

  useEffect(() => {
    if (accessToken) void countDevices(accessToken).then(setDevices);
  }, [accessToken]);

  const signOut = async (where: 'here' | 'all') => {
    // Nothing of theirs is online, so signing out would erase it: they choose that knowingly.
    if (!syncAllowed && !sure) {
      setSure(true);
      return;
    }
    setBusy(where);
    setError(null);
    try {
      await (where === 'all' ? signOutEverywhere() : signOutAccount());
    } catch {
      setError('Could not sign out on all devices. Please try again.');
      setBusy(null);
    }
  };

  if (!accessToken || !accountUser) return <View style={{ flex: 1, backgroundColor: UI2.bg }} />;
  const google = accountUser.has_password === false;
  const go = (screen: string) => () => navigation.navigate(screen);

  return (
    <AppPage hasTabBar={false} header={<PageHeader variant="inner" title="Account" onBack={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Home'))} />}>
      <Card>
        <Text style={styles.email}>{accountUser.email}</Text>
        <Text style={styles.line}>{google ? 'Signed in with Google' : 'Signed in with your email and password'}</Text>
        {accountUser.nickname ? <Text style={styles.line}>Name: {accountUser.nickname}</Text> : null}
        <Text style={styles.line}>Date of birth: {accountUser.date_of_birth}</Text>
      </Card>
      <Note
        kind="info"
        text={syncAllowed
          ? 'Your answers, plan, settings and progress are saved to this account. Sign in on a new phone and they come back.'
          : 'Saving online is off for your account. Your answers, plan and progress are on this phone only.'}
      />

      <Card>
        <ListRow title={google ? 'Set a password' : 'Change password'} line={google ? 'Sign in with your email too' : undefined} icon={icon('lock')} divider onPress={go('ChangePassword')} />
        <ListRow title="Backup email" line={accountUser.backup_email || 'Not set. Add one so you can always get back in'} icon={icon('shield')} onPress={go('BackupEmail')} />
      </Card>

      <Card>
        <ListRow title="What we keep" line="And who can see it" icon={icon('info')} divider onPress={go('WhatWeKeep')} />
        <ListRow title="Download my data" line="A copy of everything, with your photos" icon={icon('down')} divider onPress={go('DownloadData')} />
        <ListRow title="Delete my account" line="In 7 days, or now" icon={icon('trash', UI2.danger)} danger onPress={go('DeleteAccount')} />
      </Card>

      {sure && !syncAllowed ? <Note text="Signing out erases your answers, plan, progress and photos from this phone, and they are not saved anywhere else. Tap again if you are sure." /> : null}
      {error ? <Note text={error} /> : null}
      <LiquidButton label="Sign out" variant="glass" busy={busy === 'here'} disabled={!!busy} onPress={() => signOut('here')} />
      <LiquidButton label="Sign out on all devices" variant="glass" busy={busy === 'all'} disabled={!!busy} onPress={() => signOut('all')} />
      {devices ? <Text style={styles.small}>{devices === 1 ? 'You are signed in here only.' : `You are signed in on ${devices >= 10 ? '10 or more' : devices} phones or browsers.`}</Text> : null}
    </AppPage>
  );
}

const styles = StyleSheet.create({
  email: { fontFamily: AUTH_FONT.sans, fontSize: 18, lineHeight: 24, fontWeight: '700', color: UI2.ink },
  line: { fontFamily: AUTH_FONT.sans, fontSize: 14, lineHeight: 21, color: UI2.ink2 },
  small: { fontFamily: AUTH_FONT.sans, fontSize: 13, lineHeight: 19, color: UI2.ink2, textAlign: 'center' },
});
