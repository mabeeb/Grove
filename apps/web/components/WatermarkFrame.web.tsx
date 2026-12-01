import React from 'react';
import { View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

export interface WatermarkFrameProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

const WatermarkFrame = React.forwardRef<React.ComponentRef<typeof View>, WatermarkFrameProps>(
  ({ children, style }, ref) => (
    <View ref={ref} style={style}>
      {children}
    </View>
  ),
);

WatermarkFrame.displayName = 'WatermarkFrame';

export default WatermarkFrame;
