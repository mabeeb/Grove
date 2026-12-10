import React from 'react';
import { Animated, Image, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, RadialGradient, Rect, Stop } from 'react-native-svg';
import { CarvedLine } from './CarvedText';

const COIN = require('../../assets/welcome/coin-logo-toned.png');

/**
 * The resting logo on the welcome screen (reference `#logo`): the Fola coin in colour, 34 points,
 * and "Grove" carved in pale moss, 20 points, 6 points apart, on a soft dark halo so the pale
 * letters read against the grass. Its layout box is 112.5 × 34 points.
 */
export function GroveLogo({ fontLoaded, coinSpin }: { fontLoaded: boolean; coinSpin?: Animated.Value }) {
  // Halo: reference `#logo:before`, inset -12 -22, an ellipse fading out by 70 %.
  const haloW = 112.5 + 44;
  const haloH = 34 + 24;
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel="Grove"
      style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
    >
      <Svg width={haloW} height={haloH} style={{ position: 'absolute', left: -22, top: -12 }} pointerEvents="none">
        <Defs>
          <RadialGradient id="groveHalo" cx="50%" cy="50%" rx="70.7%" ry="70.7%">
            <Stop offset="0" stopColor="#0A1A12" stopOpacity={0.6} />
            <Stop offset="0.7" stopColor="#0A1A12" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x={0} y={0} width={haloW} height={haloH} fill="url(#groveHalo)" />
      </Svg>
      <View style={{ width: 34, height: 34 }}>
        {/* the coin's drop shadow: 2 points down, softly blurred */}
        <Svg width={40} height={42} style={{ position: 'absolute', left: -3, top: -3 }} pointerEvents="none">
          <Defs>
            <RadialGradient id="coinShadow" cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0.72" stopColor="#000000" stopOpacity={0.5} />
              <Stop offset="1" stopColor="#000000" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={20} cy={22} rx={20} ry={20} fill="url(#coinShadow)" />
        </Svg>
        {/* The coin spins round twice as the name pops out (reference: rotateY 720° in 0.9 s). */}
        <Animated.View
          style={{
            width: 34,
            height: 34,
            transform: coinSpin
              ? [{ perspective: 300 }, { rotateY: coinSpin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '720deg'] }) }]
              : [],
          }}
        >
          <Image source={COIN} style={{ width: 34, height: 34, borderRadius: 17 }} accessible={false} />
        </Animated.View>
        <Svg width={34} height={34} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
          <Circle cx={17} cy={17} r={16.6} fill="none" stroke="#000000" strokeOpacity={0.12} strokeWidth={0.8} />
        </Svg>
      </View>
      <CarvedLine text="Grove" size={20} tone="moss" fontLoaded={fontLoaded} />
    </View>
  );
}
