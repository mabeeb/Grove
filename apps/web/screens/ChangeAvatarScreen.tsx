import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Avatar, AvatarLook, DEFAULT_LOOK, HAIR_STYLES, SKIN_TONES } from '../components/Avatar';
import { Button, Chip, Hint } from '../components/Guided';
import { Card, Page } from '../components/ui';
import { type, useTokens } from '../theme';
import { getData, saveData, STORAGE_KEYS } from '../utils/storage';

export default function ChangeAvatarScreen({ navigation }: any) {
  const t = useTokens();
  const [look, setLook] = useState<AvatarLook>(DEFAULT_LOOK);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getData<AvatarLook>(STORAGE_KEYS.AVATAR)
      .then((saved) => { if (saved) setLook(saved); })
      .catch(() => {});
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveData(STORAGE_KEYS.AVATAR, look);
      navigation.goBack();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Page>
      <Text style={[type.title, { color: t.text }]}>Change my avatar</Text>
      <Hint>It never changes body shape. It earns outfits instead.</Hint>

      <Card style={{ alignItems: 'center', paddingVertical: 24 }}>
        <Avatar look={look} size={140} />
      </Card>

      <Text style={[type.label, { color: t.text3 }]}>Skin tone</Text>
      <View style={styles.row}>
        {SKIN_TONES.map((c, i) => (
          <Pressable
            key={c}
            onPress={() => setLook({ ...look, tone: i })}
            accessibilityRole="button"
            accessibilityLabel={`Skin tone ${i + 1}`}
            accessibilityState={{ selected: look.tone === i }}
            style={[styles.swatch, { backgroundColor: c, borderColor: look.tone === i ? t.primary : 'transparent' }]}
          />
        ))}
      </View>

      <Text style={[type.label, { color: t.text3 }]}>Hair</Text>
      <View style={styles.row}>
        {HAIR_STYLES.map((h) => (
          <Chip
            key={h.id}
            label={h.label}
            selected={look.hair === h.id}
            onPress={() => setLook({ ...look, hair: h.id })}
          />
        ))}
      </View>

      <View style={{ gap: 10, marginTop: 8 }}>
        <Button label={saving ? 'Saving...' : 'Save avatar'} onPress={handleSave} disabled={saving} />
        <Button ghost label="Cancel" onPress={() => navigation.goBack()} disabled={saving} />
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  swatch: { width: 44, height: 44, borderRadius: 22, borderWidth: 3 },
});