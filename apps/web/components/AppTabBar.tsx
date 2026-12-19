import React from 'react';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useUser } from '../utils/UserContext';
import { GlassTabBar } from './ui2/GlassTabBar';

/** The floating glass tab bar; a side panel on laptops. */
export function AppTabBar(props: BottomTabBarProps & { isWide: boolean }) {
  const { plan } = useUser();
  // Hidden during a safety stop on Today, so the screen stays focused.
  if (props.state.routes[props.state.index]?.name === 'Today' && plan && plan.status !== 'plan') return null;
  return <GlassTabBar {...props} />;
}
