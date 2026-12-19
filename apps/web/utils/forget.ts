import { useCallback, useRef } from 'react';
import { Platform, type TextInputProps } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

/** Empties a password box whenever its screen is left, also when the screen stays open underneath. */
export function useForgetOnLeaving(forget: () => void) {
  const latest = useRef(forget);
  latest.current = forget;
  useFocusEffect(useCallback(() => () => latest.current(), []));
}

/** For "is it really you?": the person types it, so nothing is filled in from what was saved before. */
export const TYPE_IT: Pick<TextInputProps, 'autoComplete' | 'textContentType' | 'autoCapitalize'> = {
  autoComplete: Platform.OS === 'web' ? 'new-password' : 'off', textContentType: 'none', autoCapitalize: 'none',
};
