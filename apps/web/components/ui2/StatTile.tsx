import React, { memo } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { BigNumber } from './BigNumber';
import { UI2, UI2_LAYOUT, cardShadow } from './tokens';

interface StatTileProps {
  value: number | string;
  label: string;
  icon?: React.ReactNode;
  animate?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Solid white stat tile with a 30 display number, optional icon, and 13 label
 * (Coding tasks/11, sections 2.3 & 2.5 #4).
 */
export const StatTile = memo(function StatTile({
  value,
  label,
  icon,
  animate = true,
  accessibilityLabel,
  style,
}: StatTileProps) {
  return (
    <View style={[styles.tile, cardShadow, style]}>
      <View style={styles.topRow}>
        <View style={styles.numberCol}>
          <BigNumber
            value={value}
            label={label}
            size={30}
            animate={animate}
            accessibilityLabel={accessibilityLabel}
          />
        </View>
        {icon ? <View style={styles.iconWrap}>{icon}</View> : null}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    backgroundColor: UI2.card,
    borderRadius: UI2_LAYOUT.radiusTile,
    padding: UI2_LAYOUT.tilePad,
    borderWidth: 1,
    borderColor: UI2.line,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  numberCol: {
    flex: 1,
  },
  iconWrap: {
    paddingTop: 2,
  },
});
