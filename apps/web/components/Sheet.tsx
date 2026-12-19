import React from 'react';
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTokens } from '../theme';
import { sheetSurface } from './ui2/tokens';

/** A frosted panel from the bottom, over everything (the tab bar too). Tapping outside it closes it. */
export function Sheet({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose}>
      <SafeAreaProvider>
        <Panel onClose={onClose}>{children}</Panel>
      </SafeAreaProvider>
    </Modal>
  );
}

function Panel({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  const t = useTokens();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.shade, { backgroundColor: t.shade }]}>
      <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} />
      <View style={[styles.panel, sheetSurface(), Platform.OS === 'web' ? { backgroundColor: 'rgba(244, 250, 247, 0.86)' } : null, { paddingBottom: Math.max(insets.bottom + 12, 24) }]} accessibilityViewIsModal>
        <View style={[styles.handle, { backgroundColor: t.line }]} />
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shade: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  panel: { width: '100%', maxWidth: 600, maxHeight: '90%', borderTopLeftRadius: 32, borderTopRightRadius: 32, borderWidth: 1, borderBottomWidth: 0, paddingTop: 12, paddingHorizontal: 18, gap: 12 },
  handle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3 },
});
