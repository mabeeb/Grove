import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Button } from '../components/Guided';
import { Card, Eyebrow, Note, Page } from '../components/ui';
import { type, useTokens } from '../theme';
import { useUser } from '../utils/UserContext';

/**
 * Me › Account: the signed-in account, what's saved to it, and "Sign out".
 *
 * Signing up, signing in and the 6-digit code step all happen on the welcome screens now
 * (`screens/WelcomePreview.tsx`, build queue item 1, steps 4a to 4c). The old plain versions that
 * lived here were removed on 10 Dec 2026 (owner: "delete the old code"). The app only shows this
 * screen to someone who is signed in; signing out returns to the welcome screens.
 */
export default function AccountScreen() {
  const t = useTokens();
  const { accessToken, accountUser, signOutAccount } = useUser();
  const [busy, setBusy] = useState(false);

  const handleSignOut = async () => {
    setBusy(true);
    try {
      await signOutAccount();
    } finally {
      setBusy(false);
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

        <Button
          variant="danger"
          label={busy ? 'Signing out...' : 'Sign out'}
          onPress={handleSignOut}
          disabled={busy}
        />
      </Page>
    </View>
  );
}
