import React, { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Button } from './Guided';
import { Card, Eyebrow, Icon, Note, Pill } from './ui';
import { localIsoDate } from '../utils/planEngine';
import { radius, type, useTokens } from '../theme';
import {
  daysUntilNextPhoto,
  deleteAllProgressPhotos,
  getPhotoSettings,
  getProgressPhotos,
  nextPhotoDate,
  PHOTO_INTERVAL_DAYS,
  setPhotosEnabled,
  type PhotoSettings,
  type ProgressPhoto,
} from '../utils/photos';
import { groupPhotosByDate } from '../utils/photoAlbums';
import { useUser } from '../utils/UserContext';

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
  const { accessToken } = useUser();
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<PhotoSettings | null>(null);
  const [photos, setPhotos] = useState<ProgressPhoto[]>([]);
  const [confirmAll, setConfirmAll] = useState(false);
  const [confirmOff, setConfirmOff] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const todayIso = localIsoDate();

  const load = useCallback(async () => {
    try {
      const [nextSettings, nextPhotos] = await Promise.all([getPhotoSettings(), getProgressPhotos(accessToken)]);
      setSettings(nextSettings);
      setPhotos(nextPhotos);
      setError(null);
    } catch {
      setError('Could not load your progress photos.');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    load();
    const unsubscribe = navigation.addListener('focus', load);
    return unsubscribe;
  }, [navigation, load, refreshKey]);

  const turnOn = async () => {
    const next = await setPhotosEnabled(true, todayIso);
    setSettings(next);
  };

  const turnOff = async () => {
    const next = await setPhotosEnabled(false, todayIso);
    setSettings(next);
    setConfirmOff(false);
  };

  const removeAll = async () => {
    try {
      await deleteAllProgressPhotos(accessToken);
      setPhotos([]);
      setConfirmAll(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete your photos.');
      setConfirmAll(false);
    }
  };

  const openCamera = () => {
    navigation.navigate('PhotoCapture');
  };

  if (loading) {
    return (
      <Card>
        <Text style={[type.bodySmall, { color: t.text2 }]}>Loading your progress photos…</Text>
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
              <Text style={[type.bodySmall, { color: t.text, flex: 1 }]}>
                {accessToken ? 'Saved privately to your account' : 'Saved on this phone unless you sign in'}
              </Text>
            </View>
            <View style={styles.promise}>
              <View style={[styles.promiseIcon, { backgroundColor: t.accentSoft }]}>
                <Icon name="shield" color={t.accentInk} size={18} />
              </View>
              <Text style={[type.bodySmall, { color: t.text, flex: 1 }]}>Only you can open them</Text>
            </View>
            <View style={styles.promise}>
              <View style={[styles.promiseIcon, { backgroundColor: t.infoSoft }]}>
                <Icon name="trash" color={t.info} size={18} />
              </View>
              <Text style={[type.bodySmall, { color: t.text, flex: 1 }]}>Delete anytime</Text>
            </View>
          </View>
          <Note tone="info">
            {accessToken
              ? 'Signing in on a new phone keeps your private progress photos.'
              : 'Sign in or create an account so a new phone keeps your photos.'}
          </Note>
          {!accessToken ? (
            <Button ghost label="Sign in or create an account" onPress={() => navigation.navigate('Account')} />
          ) : null}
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
          Front, left side and right side in one album. Same place, same light, similar clothes. The app guides you through all three.
        </Text>
        <View style={{ gap: 8 }}>
          <Button icon="camera" label="Take three photos" onPress={() => openCamera()} />
        </View>
        <Text style={[type.note, { color: t.text3 }]}>
          {accessToken
            ? 'Saved privately to your account. No points are given for photos.'
            : 'Saved on this phone only until you sign in. No points are given for photos.'}
        </Text>
        {!accessToken ? (
          <Button ghost label="Sign in to keep photos across phones" onPress={() => navigation.navigate('Account')} />
        ) : null}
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
          <Eyebrow>Your gallery</Eyebrow>
          <Pressable
            onPress={() => navigation.navigate('PhotoAlbum')}
            accessibilityRole="button"
            accessibilityLabel="Open your photo albums"
            style={({ pressed }) => [styles.albumButton, { borderColor: pressed ? t.primary : t.line, backgroundColor: t.primarySoft }]}>
            <View style={styles.albumThumb}>
              <View style={[styles.albumThumbBack, { backgroundColor: t.primarySoft, borderColor: t.surface }]} />
              {photos[0] ? (
                <Image source={{ uri: photos[0].uri }} style={styles.albumThumbImage} />
              ) : (
                <Icon name="camera" color={t.primary} size={22} />
              )}
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[type.heading, { color: t.text }]}>Open your albums</Text>
              <Text style={[type.note, { color: t.text3 }]}>
                {groupPhotosByDate(photos).length} {groupPhotosByDate(photos).length === 1 ? 'album' : 'albums'} · tap to browse
              </Text>
            </View>
            <Icon name="chevron" color={t.primaryText} size={20} />
          </Pressable>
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
            <Note tone="info">
              {accessToken
                ? 'Turning off stops reminders. Your photos stay private on your account until you delete them.'
                : 'Turning off stops reminders. Your photos stay on this phone until you delete them.'}
            </Note>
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
  albumButton: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, borderWidth: 1, borderRadius: radius.lg },
  albumThumb: { width: 54, height: 58, alignItems: 'center', justifyContent: 'center' },
  albumThumbBack: { position: 'absolute', width: 38, height: 48, borderRadius: radius.sm, borderWidth: 2, transform: [{ translateX: 7 }, { rotate: '5deg' }] },
  albumThumbImage: { width: 38, height: 48, borderRadius: radius.sm, borderWidth: 2, borderColor: '#FFFFFF' },
});
