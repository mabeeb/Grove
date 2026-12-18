import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Button } from '../components/Guided';
import { Card, Eyebrow, Note, Page, RowLink } from '../components/ui';
import { type, useTokens } from '../theme';
import { useUser } from '../utils/UserContext';

/**
 * Me › Account: the signed-in account, what's saved to it, the backup email, "Sign out" and "Sign out
 * on all devices" (words from Account.dc.html).
 *
 * Signing up, signing in, the 6-digit code step and "Forgot password?" all happen on the signed-out
 * pages (`screens/AuthScreen.tsx`, rebuilt 11 Dec 2026). The app only shows this screen to someone
 * who is signed in; signing out returns to the welcome page.
 */
export default function AccountScreen({ navigation }: any) {
  const t = useTokens();
  const { accessToken, accountUser, signOutAccount, signOutEverywhere } = useUser();
  const [busy, setBusy] = useState<'here' | 'all' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSignOut = async (where: 'here' | 'all') => {
    setBusy(where);
    setError(null);
    try {
      await (where === 'all' ? signOutEverywhere() : signOutAccount());
    } catch {
      setError('Could not sign out on all devices. Please try again.');
    } finally {
      setBusy(null);
    }
  };

  if (!accessToken || !accountUser) return <View style={{ flex: 1, backgroundColor: t.bg }} />;

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Page>
        <Card>
          <Eyebrow>Signed-in account</Eyebrow>
          <Text style={[type.heading, { color: t.text }]}>{accountUser.email}</Text>
          <View style={{ gap: 4 }}>
            {accountUser.nickname ? (
              <Text style={[type.bodySmall, { color: t.text2 }]}>Name: {accountUser.nickname}</Text>
            ) : null}
            <Text style={[type.bodySmall, { color: t.text2 }]}>Date of birth: {accountUser.date_of_birth}</Text>
          </View>
        </Card>

        <Note tone="ok" icon="lock" title="Saved to your account:">
          Your answers, plan, settings and progress sync to this account. Sign in on a new phone, or install the app again, and they come back. Only you can open your progress photos.
        </Note>

        <RowLink
          icon="shield"
          iconBg={t.primarySoft}
          iconColor={t.primary}
          title="Backup email"
          sub={accountUser.backup_email || 'Not set. Add one so you can always get back in'}
          onPress={() => navigation.navigate('BackupEmail')}
        />

        {error ? <Note tone="danger">{error}</Note> : null}
        <Button
          variant="danger"
          label={busy === 'here' ? 'Signing out...' : 'Sign out'}
          onPress={() => handleSignOut('here')}
          disabled={!!busy}
        />
        <Button
          variant="danger"
          label={busy === 'all' ? 'Signing out...' : 'Sign out on all devices'}
          onPress={() => handleSignOut('all')}
          disabled={!!busy}
        />
        <Text style={[type.note, { color: t.text3, textAlign: 'center' }]}>
          Your plan stays safe in your account when you sign out.
        </Text>
      </Page>
    </View>
  );
}
