import React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import ViewShot from 'react-native-view-shot';

export interface WatermarkFrameProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

const WatermarkFrame = React.forwardRef<React.ComponentRef<typeof ViewShot>, WatermarkFrameProps>(
  ({ children, style }, ref) => (
    <ViewShot
      ref={ref}
      style={style}
      options={{ format: 'jpg', quality: 0.92, result: 'tmpfile', useRenderInContext: true }}>
      {children}
    </ViewShot>
  ),
);

WatermarkFrame.displayName = 'WatermarkFrame';

export default WatermarkFrame;
