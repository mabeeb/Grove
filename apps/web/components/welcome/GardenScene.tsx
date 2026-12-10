import React from 'react';
import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import { LivingBirds, StillBirds } from './LivingBirds';
import { LivingTreeLeaves, StillTreeLeaves } from './TreeLeaves';

/**
 * The garden behind the welcome screens: the scene, the leaves on the tree (some of which let go and
 * fall), and the birds. Everything is placed on the reference's 375 × 812 point stage
 * (`apps/web/assets/welcome/index.html` and `manifest.json`). The "-toned" pictures are used because
 * they already carry the reference's green grade and paper grain, so no blend modes are needed.
 * In calm mode (reduce motion, `animate` false) nothing moves: no leaves fall and the birds sit still.
 */
export const STAGE_W = 375;
export const STAGE_H = 812;

export type SceneView = 'A' | 'B';

const SCENES: Record<SceneView, ImageSourcePropType> = {
  A: require('../../assets/welcome/scene-A-toned.jpg'),
  B: require('../../assets/welcome/scene-B-toned.jpg'),
};

interface GardenSceneProps {
  view: SceneView;
  /** False in calm mode (reduce motion): the still layout, nothing moves. */
  animate?: boolean;
  /**
   * False while the screen is hidden: its birds and leaves stop (the spec: every animation pauses
   * when its screen isn't showing), so only one screen's animations run at a time. When the screen
   * shows again its birds are back at home.
   */
  live?: boolean;
}

export function GardenScene({ view, animate = false, live = true }: GardenSceneProps) {
  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Image source={SCENES[view]} style={styles.scene} resizeMode="cover" />
      {animate && live ? <LivingTreeLeaves view={view} /> : <StillTreeLeaves view={view} />}
      {animate && live ? <LivingBirds view={view} /> : <StillBirds view={view} />}
    </View>
  );
}

const styles = StyleSheet.create({
  scene: { position: 'absolute', left: 0, top: 0, width: STAGE_W, height: STAGE_H },
});
