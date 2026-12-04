import React, { useEffect, useRef, useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Button } from '../components/Guided';
import WatermarkFrame from '../components/WatermarkFrame';
import { Card, Eyebrow, Icon, Note, Page, Pill } from '../components/ui';
import { radius, type, useTokens } from '../theme';
import { useUser } from '../utils/UserContext';
import { burnWatermark } from '../utils/burnWatermark';
import { canUseProgressPhotos, saveProgressAlbum, type AlbumDrafts, type PhotoDraft } from '../utils/photos';
import { viewLabel } from '../utils/photoAlbums';

const COIN_ART = require('../assets/ayo-coin.png');
const VIEWS: Array<'front' | 'left' | 'right'> = ['front', 'left', 'right'];
const GUIDANCE: Record<'front' | 'left' | 'right', string> = {
  front: 'Stand straight, feet together, arms relaxed. Look ahead.',
  left: 'Turn your left side to the camera. Keep your feet together and arms relaxed.',
  right: 'Turn your right side to the camera. Keep your feet together and arms relaxed.',
};

type Phase = 'prep' | 'camera' | 'preview' | 'ready' | 'review' | 'saved';

export default function PhotoCaptureScreen({ navigation }: any) {
  const t = useTokens();
  const insets = useSafeAreaInsets();
  const { answers, accessToken } = useUser();
  const cameraRef = useRef<CameraView | null>(null);
  const watermarkRef = useRef<React.ComponentRef<typeof WatermarkFrame> | null>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [phase, setPhase] = useState<Phase>('prep');
  const [viewIndex, setViewIndex] = useState(0);
  const [captured, setCaptured] = useState<Partial<AlbumDrafts>>({});
  const [facing, setFacing] = useState<'back' | 'front'>('back');
  const [countdown, setCountdown] = useState(10);
  const [counting, setCounting] = useState(false);
  const [draft, setDraft] = useState<PhotoDraft | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const view = VIEWS[viewIndex];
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
    if (!permission?.granted) await requestPermission().catch(() => undefined);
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

  const accept = async () => {
    if (!draft || busy) return;
    setBusy(true);
    try {
      const burned = await burnWatermark({ draft, ref: watermarkRef });
      setCaptured((current) => ({ ...current, [view]: burned }));
      setDraft(null);
      setCountdown(10);
      setError(null);
      if (viewIndex === VIEWS.length - 1) setPhase('review');
      else {
        setViewIndex((value) => value + 1);
        setPhase('ready');
      }
    } catch (err) {
      console.error('Watermark failed', err);
      setError(`The coin watermark could not be added: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setBusy(false);
    }
  };

  const saveAlbum = async () => {
    if (busy || !captured.front || !captured.left || !captured.right) return;
    setBusy(true);
    try {
      await saveProgressAlbum(captured as AlbumDrafts, { accessToken });
      setPhase('saved');
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : accessToken
            ? 'The album could not be saved to your account.'
            : 'The album could not be saved on this phone.'
      );
    } finally {
      setBusy(false);
    }
  };

  const startOver = () => {
    setCaptured({});
    setDraft(null);
    setViewIndex(0);
    setCountdown(10);
    setPhase('prep');
    setError(null);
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
          <Eyebrow>Three photos, one album</Eyebrow>
          <Text style={[type.heading, { color: t.text }]}>Front, left side, right side</Text>
          <Text style={[type.bodySmall, { color: t.text2 }]}>
            I will guide you through all three. The album is saved only when every photo is taken, and each photo gets the Fola coin watermark.
          </Text>
          <View style={{ gap: 8 }}>
            {VIEWS.map((step, index) => (
              <View key={step} style={styles.stepRow}>
                <Pill tone="soft" label={`${index + 1}`} />
                <Text style={[type.bodySmall, { color: t.text, flex: 1 }]}>{viewLabel(step)}</Text>
              </View>
            ))}
          </View>
          <Note tone="info">
            {accessToken
              ? 'Same place, same light, similar clothes. Saved privately to your account so only you can open them.'
              : 'Same place, same light, similar clothes. Saved on this phone unless you sign in to back them up.'}
          </Note>
          {!accessToken ? (
            <Button ghost label="Sign in to keep photos across phones" onPress={() => navigation.navigate('Account')} />
          ) : null}
          <Button icon="camera" label="Start with front" onPress={openCamera} />
          <Button ghost label="Cancel" onPress={() => navigation.goBack()} />
        </Card>
      </Page>
    );
  }

  if (phase === 'ready') {
    return (
      <Page padTop={insets.top + 18}>
        <Card>
          <Eyebrow>{viewIndex + 1} of {VIEWS.length} done</Eyebrow>
          <Text style={[type.heading, { color: t.text }]}>Next: {viewLabel(view)}</Text>
          <Text style={[type.bodySmall, { color: t.text2 }]}>{GUIDANCE[view]}</Text>
          <Note tone="info">The album is saved after the right-side photo. Nothing is saved until then.</Note>
          <Button icon="camera" label={`Open camera for ${viewLabel(view).toLowerCase()}`} onPress={openCamera} />
          <Button ghost label="Start over" onPress={startOver} />
        </Card>
      </Page>
    );
  }

  if (phase === 'review') {
    return (
      <Page padTop={insets.top + 18}>
        <Card>
          <Eyebrow>Ready to save</Eyebrow>
          <Text style={[type.heading, { color: t.text }]}>Your three photos</Text>
          <View style={styles.reviewRow}>
            {VIEWS.map((step) => (
              <View key={step} style={styles.reviewCol}>
                <Image source={{ uri: captured[step]?.uri ?? '' }} style={[styles.reviewImage, { backgroundColor: t.fill }]} />
                <Text style={[type.note, { color: t.text2 }]}>{viewLabel(step)}</Text>
              </View>
            ))}
          </View>
          {error ? <Note tone="warn">{error}</Note> : null}
          <Button label={busy ? 'Saving…' : 'Save album'} onPress={saveAlbum} disabled={busy} />
          <Button ghost label="Start over" onPress={startOver} disabled={busy} />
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
          <Text style={[type.heading, { color: t.text }]}>
            {accessToken ? 'Album saved to your account' : 'Album saved on this phone'}
          </Text>
          <Text style={[type.bodySmall, { color: t.text2 }]}>
            {accessToken
              ? 'Front, left side and right side, with the Fola coin on each photo. Saved privately to your account so a new phone keeps them.'
              : 'Front, left side and right side, with the Fola coin on each photo. You can open it from Progress › Photos.'}
          </Text>
          <Button label="Back to photos" onPress={() => navigation.goBack()} />
        </Card>
      </Page>
    );
  }

  if (phase === 'preview' && draft) {
    return (
      <View style={[styles.preview, { backgroundColor: t.forest }]}>
        <WatermarkFrame ref={watermarkRef} style={[StyleSheet.absoluteFill, { backgroundColor: '#000000' }]}>
          <Image source={{ uri: draft.uri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
          <View pointerEvents="none" style={[styles.previewCoin, { shadowColor: t.forest }]}>
            <Image source={COIN_ART} style={styles.previewCoinImage} accessibilityIgnoresInvertColors />
          </View>
        </WatermarkFrame>
        <View style={[styles.previewTop, { paddingTop: insets.top + 12 }]}>
          <Pill tone="glass" label={`${viewLabel(view)} · ${viewIndex + 1} of ${VIEWS.length}`} />
        </View>
        <View style={[styles.previewBottom, { paddingBottom: insets.bottom + 20 }]}>
          {error ? <Note tone="warn">{error}</Note> : null}
          <Text style={[type.heading, { color: t.onForest, textAlign: 'center' }]}>Check the photo</Text>
          <View style={{ gap: 8 }}>
            <Button variant="mint" label={busy ? 'Adding the coin…' : 'Use this photo'} onPress={accept} disabled={busy} />
            <Button variant="glass" label="Retake" onPress={() => { setDraft(null); setCountdown(10); setPhase('camera'); }} disabled={busy} />
            <Button variant="glass" label="Cancel" onPress={() => navigation.goBack()} disabled={busy} />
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
          <Text style={[type.heading, { color: t.text }]}>Allow the camera for your photos</Text>
          <Text style={[type.bodySmall, { color: t.text2 }]}>
            {accessToken
              ? 'The camera is used only for the three photos you choose to take. They are saved privately to your account.'
              : 'The camera is used only for the three photos you choose to take. They stay on this phone.'}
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
        <Pill tone="glass" label={`${viewLabel(view)} · ${viewIndex + 1} of ${VIEWS.length}`} />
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
        <Text style={[type.bodySmall, { color: t.onForestMuted, textAlign: 'center' }]}>{GUIDANCE[view]}</Text>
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
        {!counting ? <Button variant="glass" label="Take photo now" onPress={capture} /> : null}
      </View>
    </View>
  );
}

const CORNER = 34;
const BORDER = 3;

const styles = StyleSheet.create({
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  reviewRow: { flexDirection: 'row', gap: 8 },
  reviewCol: { flex: 1, gap: 5 },
  reviewImage: { width: '100%', aspectRatio: 3 / 4, borderRadius: radius.sm },
  savedIcon: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', backgroundColor: '#E2F1E8' },
  preview: { flex: 1 },
  previewCoin: { position: 'absolute', left: 24, bottom: 24, width: 72, height: 72, borderRadius: 36, shadowOpacity: 0.3, shadowRadius: 12, shadowOffset: { width: 0, height: 3 }, elevation: 4 },
  previewCoinImage: { width: 72, height: 72, opacity: 0.9 },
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
