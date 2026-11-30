import React, { useEffect, useRef, useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Button, Chip } from '../components/Guided';
import { Card, Eyebrow, Icon, Note, Page, Pill } from '../components/ui';
import { radius, type, useTokens } from '../theme';
import { useUser } from '../utils/UserContext';
import { canUseProgressPhotos, saveProgressPhoto, type PhotoDraft, type PhotoView } from '../utils/photos';

export default function PhotoCaptureScreen({ navigation, route }: any) {
  const t = useTokens();
  const insets = useSafeAreaInsets();
  const { answers } = useUser();
  const cameraRef = useRef<CameraView | null>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [phase, setPhase] = useState<'prep' | 'camera' | 'preview' | 'saved'>('prep');
  const [view, setView] = useState<PhotoView>(route?.params?.view === 'side' ? 'side' : 'front');
  const [facing, setFacing] = useState<'back' | 'front'>('back');
  const [countdown, setCountdown] = useState(10);
  const [counting, setCounting] = useState(false);
  const [draft, setDraft] = useState<PhotoDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const allowed = canUseProgressPhotos(answers);

  useEffect(() => {
    if (!counting) return;
    if (countdown <= 0) {
      setCounting(false);
      capture();
      return;
    }
    const id = setTimeout(() => setCountdown((value) => value - 1), 1000);
    return () => clearTimeout(id);
  }, [counting, countdown]);

  useEffect(() => () => setCounting(false), []);

  const openCamera = async () => {
    setPhase('camera');
    if (!permission?.granted) {
      await requestPermission().catch(() => undefined);
    }
  };

  const capture = async () => {
    if (!cameraRef.current) return;
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.7,
        base64: Platform.OS === 'web',
        skipProcessing: false,
      });
      if (!photo?.uri) throw new Error('missing photo');
      setDraft({ uri: photo.uri, base64: photo.base64 || null });
      setCountdown(10);
      setError(null);
      setPhase('preview');
    } catch {
      setCounting(false);
      setCountdown(10);
      setError('The photo was not taken. Try again.');
    }
  };

  const save = async () => {
    if (!draft || saving) return;
    setSaving(true);
    try {
      await saveProgressPhoto(draft, { view });
      setPhase('saved');
      setError(null);
    } catch {
      setError('The photo could not be saved on this phone.');
    } finally {
      setSaving(false);
    }
  };

  if (!allowed) {
    return (
      <Page padTop={insets.top + 18}>
        <Card>
          <Text style={[type.heading, { color: t.text }]}>Progress photos are for adults</Text>
          <Text style={[type.bodySmall, { color: t.text2 }]}>This feature is not shown to under-18s.</Text>
          <Button label="Go back" onPress={() => navigation.goBack()} />
        </Card>
      </Page>
    );
  }

  if (phase === 'prep') {
    return (
      <Page padTop={insets.top + 18}>
        <Card>
          <Eyebrow>Before the photo</Eyebrow>
          <Text style={[type.heading, { color: t.text }]}>Set up the same way each time</Text>
          <View style={{ gap: 8 }}>
            <Text style={[type.bodySmall, { color: t.text2 }]}>• Same place and same light.</Text>
            <Text style={[type.bodySmall, { color: t.text2 }]}>• Similar clothes.</Text>
            <Text style={[type.bodySmall, { color: t.text2 }]}>• Phone propped at waist height.</Text>
            <Text style={[type.bodySmall, { color: t.text2 }]}>• A 10-second timer.</Text>
          </View>
          <Eyebrow>View</Eyebrow>
          <View style={styles.chips}>
            <Chip label="Front" selected={view === 'front'} onPress={() => setView('front')} />
            <Chip label="Side (optional)" selected={view === 'side'} onPress={() => setView('side')} />
          </View>
          <Note tone="info">Only on this phone. Never uploaded or shared.</Note>
          <Button icon="camera" label="Open camera" onPress={openCamera} />
          <Button ghost label="Cancel" onPress={() => navigation.goBack()} />
        </Card>
      </Page>
    );
  }

  if (phase === 'saved') {
    return (
      <Page padTop={insets.top + 18}>
        <Card>
          <View style={styles.savedIcon}>
            <Icon name="check" color={t.primary} size={30} stroke={2.6} />
          </View>
          <Text style={[type.heading, { color: t.text }]}>Saved on this phone only</Text>
          <Text style={[type.bodySmall, { color: t.text2 }]}>
            You can delete it anytime from Progress › Photos.
          </Text>
          <Button label="Back to photos" onPress={() => navigation.goBack()} />
        </Card>
      </Page>
    );
  }

  if (phase === 'preview' && draft) {
    return (
      <View style={[styles.preview, { backgroundColor: t.forest }]}>
        <Image source={{ uri: draft.uri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
        <View style={[styles.previewTop, { paddingTop: insets.top + 12 }]}>
          <Pill tone="glass" label={view === 'side' ? 'Side photo' : 'Front photo'} />
        </View>
        <View style={[styles.previewBottom, { paddingBottom: insets.bottom + 20 }]}>
          {error ? <Note tone="warn">{error}</Note> : null}
          <Text style={[type.heading, { color: t.onForest, textAlign: 'center' }]}>Check the photo</Text>
          <View style={{ gap: 8 }}>
            <Button variant="mint" label={saving ? 'Saving…' : 'Save'} onPress={save} disabled={saving} />
            <Button variant="glass" label="Retake" onPress={() => { setDraft(null); setCountdown(10); setPhase('camera'); }} />
            <Button variant="glass" label="Cancel" onPress={() => navigation.goBack()} />
          </View>
        </View>
      </View>
    );
  }

  if (!permission) {
    return (
      <Page padTop={insets.top + 18}>
        <Card>
          <Text style={[type.bodySmall, { color: t.text2 }]}>Checking camera permission…</Text>
        </Card>
      </Page>
    );
  }

  if (!permission.granted) {
    return (
      <Page padTop={insets.top + 18}>
        <Card>
          <Eyebrow>Camera permission</Eyebrow>
          <Text style={[type.heading, { color: t.text }]}>Allow the camera for your photo</Text>
          <Text style={[type.bodySmall, { color: t.text2 }]}>
            The camera is used only for the photo you choose to take. The photo stays on this phone.
          </Text>
          {permission.canAskAgain ? (
            <Button label="Allow camera" onPress={() => requestPermission().catch(() => undefined)} />
          ) : (
            <Note tone="info">Camera is off in this phone’s settings.</Note>
          )}
          <Button ghost label="Go back" onPress={() => navigation.goBack()} />
        </Card>
      </Page>
    );
  }

  return (
    <View style={styles.camera}>
      <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing={facing} />
      <View style={[styles.cameraTop, { paddingTop: insets.top + 12 }]}>
        <Pressable onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Close camera" style={styles.roundBtn}>
          <Icon name="close" color={t.onForest} size={22} />
        </Pressable>
        <Pill tone="glass" label={view === 'side' ? 'Side' : 'Front'} />
        <Pressable onPress={() => setFacing((value) => (value === 'back' ? 'front' : 'back'))} accessibilityRole="button" accessibilityLabel="Flip camera" style={styles.roundBtn}>
          <Icon name="redo" color={t.onForest} size={20} />
        </Pressable>
      </View>

      <View pointerEvents="none" style={styles.frame}>
        <View style={[styles.corner, styles.topLeft]} />
        <View style={[styles.corner, styles.topRight]} />
        <View style={[styles.corner, styles.bottomLeft]} />
        <View style={[styles.corner, styles.bottomRight]} />
        <View style={styles.centreLine} />
      </View>

      <View style={[styles.cameraBottom, { paddingBottom: insets.bottom + 18 }]}>
        {error ? <Note tone="warn">{error}</Note> : null}
        <Text style={[type.timer, { color: t.onForest, textAlign: 'center' }]}>{counting ? countdown : '10'}</Text>
        <Text style={[type.bodySmall, { color: t.onForestMuted, textAlign: 'center' }]}>
          {counting ? 'Hold still.' : 'Stand inside the corner marks.'}
        </Text>
        <Button
          variant="mint"
          label={counting ? 'Cancel timer' : 'Start 10-second timer'}
          onPress={() => {
            if (counting) {
              setCounting(false);
              setCountdown(10);
            } else {
              setCountdown(10);
              setCounting(true);
            }
          }}
        />
        {!counting ? (
          <Button variant="glass" label="Take photo now" onPress={capture} />
        ) : null}
      </View>
    </View>
  );
}

const CORNER = 34;
const BORDER = 3;

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  savedIcon: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', backgroundColor: '#E2F1E8' },
  preview: { flex: 1 },
  previewTop: { paddingHorizontal: 20, alignItems: 'center' },
  previewBottom: { position: 'absolute', left: 20, right: 20, bottom: 0, gap: 10 },
  camera: { flex: 1, backgroundColor: '#000000' },
  cameraTop: { position: 'absolute', top: 0, left: 20, right: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', zIndex: 2 },
  cameraBottom: { position: 'absolute', left: 20, right: 20, bottom: 0, gap: 10, zIndex: 2 },
  roundBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.45)' },
  frame: { position: 'absolute', top: '18%', bottom: '30%', left: '10%', right: '10%', borderColor: 'rgba(255,255,255,0.16)', borderWidth: 1 },
  corner: { position: 'absolute', width: CORNER, height: CORNER, borderColor: '#FFFFFF' },
  topLeft: { top: -BORDER, left: -BORDER, borderTopWidth: BORDER, borderLeftWidth: BORDER },
  topRight: { top: -BORDER, right: -BORDER, borderTopWidth: BORDER, borderRightWidth: BORDER },
  bottomLeft: { bottom: -BORDER, left: -BORDER, borderBottomWidth: BORDER, borderLeftWidth: BORDER },
  bottomRight: { bottom: -BORDER, right: -BORDER, borderBottomWidth: BORDER, borderRightWidth: BORDER },
  centreLine: { position: 'absolute', top: 10, bottom: 10, left: '50%', width: 1, backgroundColor: 'rgba(255,255,255,0.45)' },
});
