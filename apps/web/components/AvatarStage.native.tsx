// The live avatar on a phone: its own closed page inside the app. Drag it to turn it.
import React, { forwardRef, useCallback, useRef } from 'react';
import { StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';
import type { AvatarStageHandle, AvatarStageProps } from '../utils/avatarTalk';
import { useAvatarStage } from '../utils/useAvatarStage';

export const AvatarStage = forwardRef<AvatarStageHandle, AvatarStageProps>(function AvatarStage(props, ref) {
  const web = useRef<WebView<{}>>(null);
  const send = useCallback((text: string) => {
    const safe = JSON.stringify(text).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
    web.current?.injectJavaScript(`window.__hear&&window.__hear(${safe});true;`);
  }, []);
  const { page, hear, lost } = useAvatarStage(props, ref, send);
  const restart = useCallback(() => { lost(); web.current?.reload(); }, [lost]);

  if (!page) return null;
  return (
    <WebView<{}>
      ref={web}
      style={styles.page}
      source={{ html: page }}
      originWhitelist={['about:blank']}
      onShouldStartLoadWithRequest={(r) => r.url === 'about:blank'}
      onMessage={(e) => hear(e.nativeEvent.data)}
      onContentProcessDidTerminate={restart}
      onRenderProcessGone={restart}
      javaScriptEnabled
      domStorageEnabled={false}
      allowFileAccess={false}
      allowFileAccessFromFileURLs={false}
      allowUniversalAccessFromFileURLs={false}
      setSupportMultipleWindows={false}
      incognito
      scrollEnabled={false}
      bounces={false}
      overScrollMode="never"
      accessibilityLabel="Your avatar. Drag to turn it."
    />
  );
});

const styles = StyleSheet.create({ page: { flex: 1, backgroundColor: 'transparent' } });
