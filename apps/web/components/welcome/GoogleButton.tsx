import React from 'react';
import { Pressable } from 'react-native';
import { CarvedLine } from './CarvedText';

/**
 * "Sign in with Google", carved the same way as "Forgot password?": pale carved letters with a
 * dotted underline (owner, 9 Dec 2026: "the sign in with google should be written same way forgot
 * password is written"; reference `.gg2`). Note: Google's branding guidelines ask for Google's own
 * button with the coloured "G" (spec 11.10); the owner was told and chose the carved link.
 */
export function GoogleSignInLink({ fontLoaded, onPress }: { fontLoaded: boolean; onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Sign in with Google"
      onPress={onPress}
      style={{ height: 44, paddingHorizontal: 10, justifyContent: 'center' }}
    >
      <CarvedLine text="Sign in with Google" size={15} tone="light" fontLoaded={fontLoaded} underline />
    </Pressable>
  );
}
