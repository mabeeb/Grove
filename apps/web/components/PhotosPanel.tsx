import React, { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Button } from './Guided';
import { Card, Eyebrow, Icon, Note, Pill } from './ui';
import { localIsoDate } from '../utils/planEngine';
import { radius, type, useTokens } from '../theme';
import {
  daysUntilNextPhoto,
  deleteAllProgressPhotos,
  deleteProgressPhoto,
  getPhotoSettings,
  getProgressPhotos,
  nextPhotoDate,
  PHOTO_INTERVAL_DAYS,
  savePhotoSettings,
  setPhotosEnabled,
  type PhotoSettings,
  type ProgressPhoto,
} from '../utils/photos';

interface Props {
  navigation: any;
  refreshKey: number;
  sessionsDone: number;
  bestStreak: number;
  levelName: string;
  currentStep: number;
  onDismiss: () => void;
}

function dateLabel(iso: string): string {
  const date = new Date(`${iso}T00:00:00`);
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function PhotosPanel({
  navigation,
  refreshKey,
  sessionsDone,
  bestStreak,
  levelName,
  currentStep,
  onDismiss,
}: Props) {
  const t = useTokens();
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<PhotoSettings | null>(null);
  const [photos, setPhotos] = useState<ProgressPhoto[]>([]);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [confirmAll, setConfirmAll] = useState(false);
  const [confirmOff, setConfirmOff] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const todayIso = localIsoDate();

  const load = useCallback(async () => {
    try {
      const [nextSettings, nextPhotos] = await Promise.all([getPhotoSettings(), getProgressPhotos()]);
      setSettings(nextSettings);
      setPhotos(nextPhotos);
      setError(null);
    } catch {
      setError('Could not read the photos saved on this phone.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const unsubscribe = navigation.addListener('focus', load);
    return unsubscribe;
  }, [navigation, load, refreshKey]);

  const turnOn = async () => {
    const next = await setPhotosEnabled(true, todayIso);
    setSettings(next);
  };

  const skip = async () => {
    if (!settings) return;
    const next = await savePhotoSettings({ ...settings, lastSkipped: todayIso });
    setSettings(next);
  };

  const turnOff = async () => {
    const next = await setPhotosEnabled(false, todayIso);
    setSettings(next);
    setConfirmOff(false);
  };

  const removeOne = async () => {
    if (!deleteId) return;
    const next = await deleteProgressPhoto(deleteId);
    setPhotos(next);
    setDeleteId(null);
  };

  const removeAll = async () => {
    await deleteAllProgressPhotos();
    setPhotos([]);
    setConfirmAll(false);
  };

  const openCamera = (view: 'front' | 'side') => {
    navigation.navigate('PhotoCapture', { view });
  };

  if (loading) {
    return (
      <Card>
        <Text style={[type.bodySmall, { color: t.text2 }]}>Loading the photos on this phone…</Text>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <Note tone="warn">{error}</Note>
        <Button label="Try again" onPress={load} />
      </Card>
    );
  }

  if (!settings?.enabled) {
    return (
      <>
        <Card>
          <Eyebrow>Adults only</Eyebrow>
          <Text style={[type.heading, { color: t.text }]}>Progress photos</Text>
          <Text style={[type.bodySmall, { color: t.text2 }]}>
            Take a full-body photo every {PHOTO_INTERVAL_DAYS} days to see the journey beside what the app already measures. Off by default.
          </Text>
          <View style={{ gap: 10 }}>
            <View style={styles.promise}>
              <View style={[styles.promiseIcon, { backgroundColor: t.primarySoft }]}>
                <Icon name="lock" color={t.primary} size={18} />
              </View>
              <Text style={[type.bodySmall, { color: t.text, flex: 1 }]}>Only on this phone</Text>
            </View>
            <View style={styles.promise}>
              <View style={[styles.promiseIcon, { backgroundColor: t.accentSoft }]}>
                <Icon name="shield" color={t.accentInk} size={18} />
              </View>
              <Text style={[type.bodySmall, { color: t.text, flex: 1 }]}>Never uploaded or shared</Text>
            </View>
            <View style={styles.promise}>
              <View style={[styles.promiseIcon, { backgroundColor: t.infoSoft }]}>
                <Icon name="trash" color={t.info} size={18} />
              </View>
              <Text style={[type.bodySmall, { color: t.text, flex: 1 }]}>Delete anytime</Text>
            </View>
          </View>
          <Note tone="info">Deleting the app deletes these photos too.</Note>
          <Button label="Turn on" onPress={turnOn} />
          <Button ghost label="Not now" onPress={onDismiss} />
        </Card>
      </>
    );
  }

  const nextDate = nextPhotoDate(photos, todayIso);
  const daysLeft = daysUntilNextPhoto(photos, todayIso);
  const firstPhoto = photos.length > 0 ? photos[photos.length - 1] : null;
  const latestPhoto = photos.length > 0 ? photos[0] : null;
  const canCompare = photos.length >= 2;
  const due = nextDate <= todayIso && settings.lastSkipped !== todayIso;

  return (
    <>
      <Card>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1, gap: 2 }}>
            <Eyebrow>Progress photos</Eyebrow>
            <Text style={[type.heading, { color: t.text }]}>
              {photos.length === 0 ? 'Take your first photo' : due ? 'Photo day' : `Next photo: ${dateLabel(nextDate)}`}
            </Text>
          </View>
          {photos.length > 0 ? (
            <Pill tone={due ? 'soft' : 'plain'} label={due ? 'Due now' : `${daysLeft} days`} />
          ) : null}
        </View>
        <Text style={[type.bodySmall, { color: t.text2 }]}>
          Same place, same light, similar clothes. Prop the phone at waist height and use the 10-second timer.
        </Text>
        <View style={{ gap: 8 }}>
          <Button icon="camera" label="Take photo" onPress={() => openCamera('front')} />
          {due ? <Button ghost label="Skip this time" onPress={skip} /> : null}
          <Button ghost label="Add side photo (optional)" onPress={() => openCamera('side')} />
        </View>
        <Text style={[type.note, { color: t.text3 }]}>Saved on this phone only. No points are given for photos.</Text>
      </Card>

      {canCompare ? (
        <Card>
          <View style={styles.rowBetween}>
            <Eyebrow>Compare two dates</Eyebrow>
            <Pill tone="plain" label="Side by side" />
          </View>
          <View style={styles.compareRow}>
            <View style={styles.compareCol}>
              <Image source={{ uri: firstPhoto!.uri }} style={[styles.compareImage, { backgroundColor: t.fill }]} />
              <Text style={[type.note, { color: t.text2 }]}>{dateLabel(firstPhoto!.date)}</Text>
            </View>
            <View style={styles.compareCol}>
              <Image source={{ uri: latestPhoto!.uri }} style={[styles.compareImage, { backgroundColor: t.fill }]} />
              <Text style={[type.note, { color: t.text2 }]}>{dateLabel(latestPhoto!.date)}</Text>
            </View>
          </View>
        </Card>
      ) : photos.length === 1 ? (
        <Note tone="info">Compare unlocks after your next photo.</Note>
      ) : null}

      {photos.length > 0 && firstPhoto ? (
        <Card>
          <Eyebrow>What the app measures</Eyebrow>
          <Text style={[type.body, { color: t.text }]}>
            Since {dateLabel(firstPhoto.date)}: {sessionsDone} {sessionsDone === 1 ? 'session' : 'sessions'}, best streak {bestStreak}, {levelName} step {currentStep}.
          </Text>
        </Card>
      ) : null}

      {photos.length > 0 ? (
        <Card>
          <View style={styles.rowBetween}>
            <Eyebrow>Your timeline</Eyebrow>
            <Text style={[type.note, { color: t.text3 }]}>{photos.length} {photos.length === 1 ? 'photo' : 'photos'}</Text>
          </View>
          <View style={{ gap: 14 }}>
            {photos.map((photo) => (
              <View key={photo.id} style={[styles.photoRow, { borderTopColor: t.line }]}>
                <Image source={{ uri: photo.uri }} style={[styles.thumb, { backgroundColor: t.fill }]} />
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={[type.bodySmall, { color: t.text, fontWeight: '600' }]}>{dateLabel(photo.date)}</Text>
                  <Text style={[type.note, { color: t.text3 }]}>{photo.view === 'side' ? 'Side' : 'Front'}</Text>
                  {deleteId === photo.id ? (
                    <View style={{ gap: 6, marginTop: 4 }}>
                      <Text style={[type.note, { color: t.text2 }]}>Deleting can’t be undone.</Text>
                      <View style={styles.actions}>
                        <Button variant="danger" label="Delete photo" onPress={removeOne} />
                        <Button ghost label="Keep" onPress={() => setDeleteId(null)} />
                      </View>
                    </View>
                  ) : (
                    <Pressable onPress={() => setDeleteId(photo.id)} accessibilityRole="button" accessibilityLabel={`Delete photo from ${dateLabel(photo.date)}`} style={{ alignSelf: 'flex-start', paddingVertical: 3 }}>
                      <Text style={[type.note, { color: t.danger, fontWeight: '600' }]}>Delete</Text>
                    </Pressable>
                  )}
                </View>
              </View>
            ))}
          </View>
        </Card>
      ) : null}

      <Card>
        <Eyebrow>Manage</Eyebrow>
        {confirmAll ? (
          <View style={{ gap: 8 }}>
            <Text style={[type.bodySmall, { color: t.text }]}>Deleting can’t be undone.</Text>
            <Button variant="danger" label="Delete all photos" onPress={removeAll} />
            <Button ghost label="Keep my photos" onPress={() => setConfirmAll(false)} />
          </View>
        ) : (
          <Button ghost label="Delete all photos" onPress={() => setConfirmAll(true)} disabled={photos.length === 0} />
        )}
        {confirmOff ? (
          <View style={{ gap: 8 }}>
            <Note tone="info">Turning off stops reminders. Your photos stay on this phone until you delete them.</Note>
            <Button variant="danger" label="Turn off progress photos" onPress={turnOff} />
            <Button ghost label="Keep progress photos on" onPress={() => setConfirmOff(false)} />
          </View>
        ) : (
          <Button ghost label="Turn off progress photos" onPress={() => setConfirmOff(true)} />
        )}
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  promise: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  promiseIcon: { width: 38, height: 38, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  compareRow: { flexDirection: 'row', gap: 10 },
  compareCol: { flex: 1, gap: 6 },
  compareImage: { width: '100%', aspectRatio: 3 / 4, borderRadius: radius.md },
  photoRow: { flexDirection: 'row', gap: 12, paddingTop: 14, borderTopWidth: 1 },
  thumb: { width: 76, height: 102, borderRadius: radius.sm },
  actions: { gap: 6 },
});
