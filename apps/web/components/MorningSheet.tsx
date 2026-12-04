import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ayo, Speech } from './Guide';
import { Button } from './Guided';
import { Icon, Pill } from './ui';
import { type, useTokens } from '../theme';
import { MorningSheetDecision } from '../utils/reminders';

interface Props {
  visible: boolean;
  decision: MorningSheetDecision | null;
  streakCount: number;
  onClose: () => void;
  onPrimary: () => void;
}

export function MorningSheet({ visible, decision, streakCount, onClose, onPrimary }: Props) {
  const t = useTokens();
  if (!visible || !decision) return null;

  return (
    <View style={[styles.overlay, { backgroundColor: 'rgba(14, 59, 44, 0.48)' }]}>
      <View style={[styles.sheet, { backgroundColor: t.surface }]} accessibilityViewIsModal>
        <View style={[styles.handle, { backgroundColor: t.line }]} />

        <View style={styles.topRow}>
          <View style={{ width: 40 }} />
          <Text style={[type.subheading, { color: t.text, flex: 1, textAlign: 'center' }]}>Today</Text>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close"
            style={[styles.iconBtn, { backgroundColor: t.fill }]}
          >
            <Icon name="close" color={t.text} size={18} stroke={2.4} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <View style={styles.guideRow}>
            <Ayo mood="talk" size={64} />
            <Speech text={decision.say} />
          </View>

          {streakCount > 0 ? (
            <View style={styles.pillRow}>
              <Pill tone="streak" label={`${streakCount}-session streak`} />
            </View>
          ) : null}

          <View style={styles.actions}>
            {decision.mainLabel && decision.mainAction ? (
              <Button label={decision.mainLabel} onPress={onPrimary} />
            ) : null}
            <Button ghost label="Later" onPress={onClose} />
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'flex-end',
    alignItems: 'center',
    zIndex: 50,
  },
  sheet: {
    width: '100%',
    maxWidth: 600,
    maxHeight: '90%',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingTop: 12,
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 12,
  },
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 5,
    borderRadius: 3,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    gap: 14,
    paddingBottom: 16,
  },
  guideRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  actions: {
    gap: 8,
  },
});
