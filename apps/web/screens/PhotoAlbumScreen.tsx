import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components/Guided';
import { Adire, Card, Eyebrow, Icon, Note, Page, Pill } from '../components/ui';
import { radius, type, useTokens } from '../theme';
import { canUseProgressPhotos, getProgressPhotos, type ProgressPhoto } from '../utils/photos';
import { useUser } from '../utils/UserContext';
import { albumCover, dateLabel, groupPhotosByDate, missingViews, viewLabel, type PhotoAlbum } from '../utils/photoAlbums';

const COIN_ART = require('../assets/ayo-coin.png');

function AlbumCard({ album, onOpen }: { album: PhotoAlbum; onOpen: () => void }) {
  const t = useTokens();
  const cover = albumCover(album);
  const lift = useRef(new Animated.Value(0)).current;
  const [hovered, setHovered] = useState(false);
  const missing = missingViews(album);
  const change = (to: number) => Animated.spring(lift, { toValue: to, useNativeDriver: true, speed: 18, bounciness: 2 }).start();

  return (
    <Animated.View style={[{ transform: [{ scale: lift.interpolate({ inputRange: [0, 1], outputRange: [1, 1.015] }) }] }]}>
      <Pressable
        onPress={onOpen}
        onPressIn={() => change(1)}
        onPressOut={() => change(0)}
        onHoverIn={() => { change(1); setHovered(true); }}
        onHoverOut={() => { change(0); setHovered(false); }}
        accessibilityRole="button"
        accessibilityLabel={`Open album for ${dateLabel(album.date)}`}
        style={({ pressed }) => [styles.album, { backgroundColor: t.surface, borderColor: pressed || hovered ? t.primary : t.line,
          shadowColor: t.primary, shadowOpacity: pressed || hovered ? 0.16 : 0.04 }]}>
        <View style={styles.coverWrap}>
          {cover ? (
            <Image source={{ uri: cover.uri }} style={[styles.cover, { backgroundColor: t.fill }]} />
          ) : (
            <View style={[styles.cover, { backgroundColor: t.fill }]} />
          )}
          <View style={[styles.coverCoin, { backgroundColor: t.surface, shadowColor: t.primary }]}>
            <Image source={COIN_ART} style={styles.coverCoinImage} accessibilityIgnoresInvertColors />
          </View>
          <View pointerEvents="none" style={[styles.coverSheen, { backgroundColor: t.primarySoft }]} />
        </View>
        <View style={styles.albumText}>
          <Eyebrow>{album.photos.length === 1 ? 'One photo' : `${album.photos.length} photos`}</Eyebrow>
          <Text style={[type.heading, { color: t.text }]}>{dateLabel(album.date)}</Text>
          <Text style={[type.note, { color: t.text3 }]}>
            {missing.length === 0 ? 'Front · Left side · Right side' : `${missing.map(viewLabel).join(' · ')} still missing`}
          </Text>
        </View>
        <Icon name="chevron" color={t.primaryText} size={20} />
      </Pressable>
    </Animated.View>
  );
}

function Slideshow({ album, onClose }: { album: PhotoAlbum; onClose: () => void }) {
  const t = useTokens();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const [chrome, setChrome] = useState(true);
  const hold = useRef(new Animated.Value(0)).current;
  const photo = album.photos[index];
  const change = (to: number) => Animated.spring(hold, { toValue: to, useNativeDriver: true, speed: 16, bounciness: 2 }).start();
  const step = (by: number) => setIndex((value) => (value + by + album.photos.length) % album.photos.length);

  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal>
      <Adire style={StyleSheet.absoluteFill} />
      <Pressable
        style={styles.stage}
        onPress={() => setChrome((value) => !value)}
        onPressIn={() => change(1)}
        onPressOut={() => change(0)}
        onHoverIn={() => change(1)}
        onHoverOut={() => change(0)}
        accessibilityRole="button"
        accessibilityLabel={chrome ? 'Hide controls' : 'Show controls'}>
        <Animated.View style={[styles.photoStage, { height: height * 0.62, transform: [{ scale: hold.interpolate({ inputRange: [0, 1], outputRange: [1, 1.025] }) }] }]}>
          <Image source={{ uri: photo.uri }} style={styles.stageImage} resizeMode="contain" />
          <View pointerEvents="none" style={[styles.stageCoin, { shadowColor: t.forest }]}>
            <Image source={COIN_ART} style={styles.stageCoinImage} accessibilityIgnoresInvertColors />
          </View>
        </Animated.View>
      </Pressable>

      {chrome ? (
        <>
          <View style={[styles.top, { paddingTop: insets.top + 12 }]}>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close album" style={styles.roundBtn}>
              <Icon name="back" color={t.onForest} size={20} />
            </Pressable>
            <Pill tone="glass" label={dateLabel(album.date)} />
            <Pill tone="glass" label={`${index + 1} / ${album.photos.length}`} />
          </View>
          <View style={[styles.bottom, { paddingBottom: insets.bottom + 20 }]}>
            <Text style={[type.subheading, { color: t.onForest, textAlign: 'center' }]}>{viewLabel(photo.view)}</Text>
            <Text style={[type.note, { color: t.onForestMuted, textAlign: 'center' }]}>Tap for full size · Press and hold to bring it forward</Text>
            <View style={styles.slideButtons}>
              <Pressable onPress={() => step(-1)} accessibilityRole="button" accessibilityLabel="Previous photo" style={styles.roundBtn}>
                <Icon name="back" color={t.onForest} size={20} />
              </Pressable>
              <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Back to albums" style={styles.roundBtn}>
                <Icon name="close" color={t.onForest} size={20} />
              </Pressable>
              <Pressable onPress={() => step(1)} accessibilityRole="button" accessibilityLabel="Next photo" style={styles.roundBtn}>
                <Icon name="chevron" color={t.onForest} size={20} />
              </Pressable>
            </View>
          </View>
        </>
      ) : null}
    </View>
  );
}

export default function PhotoAlbumScreen({ navigation }: any) {
  const t = useTokens();
  const insets = useSafeAreaInsets();
  const { answers } = useUser();
  const [photos, setPhotos] = useState<ProgressPhoto[]>([]);
  const [open, setOpen] = useState<PhotoAlbum | null>(null);

  const load = useCallback(async () => {
    setPhotos(await getProgressPhotos());
  }, []);

  useEffect(() => {
    load();
    const unsubscribe = navigation.addListener('focus', load);
    return unsubscribe;
  }, [navigation, load]);

  if (!canUseProgressPhotos(answers)) {
    return (
      <Page padTop={insets.top + 18}>
        <Card>
          <Text style={[type.heading, { color: t.text }]}>Progress photos are for adults</Text>
          <Button label="Go back" onPress={() => navigation.goBack()} />
        </Card>
      </Page>
    );
  }

  const albums = groupPhotosByDate(photos);

  return (
    <>
      <Page padTop={insets.top + 18}>
        <Eyebrow>Your gallery</Eyebrow>
        <Text style={[type.display, { color: t.text }]}>Photo albums</Text>
        <Text style={[type.bodySmall, { color: t.text2 }]}>
          One album for each photo day. Tap an album to see its photos; on a phone, press and hold to bring it forward.
        </Text>
        {albums.length === 0 ? (
          <Card>
            <Text style={[type.heading, { color: t.text }]}>No albums yet</Text>
            <Text style={[type.bodySmall, { color: t.text2 }]}>Take your front, left side and right side photos to make the first album.</Text>
            <Button label="Back to photos" onPress={() => navigation.goBack()} />
          </Card>
        ) : (
          albums.map((album) => <AlbumCard key={album.date} album={album} onOpen={() => setOpen(album)} />)
        )}
        {albums.length > 0 ? <Note tone="info">Every photo carries the Ayo coin watermark.</Note> : null}
      </Page>
      {open ? <Slideshow album={open} onClose={() => setOpen(null)} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  album: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderWidth: 1, borderRadius: radius.lg, shadowOpacity: 0.04, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 2 },
  coverWrap: { position: 'relative' },
  cover: { width: 88, height: 112, borderRadius: radius.sm },
  coverCoin: { position: 'absolute', left: -8, bottom: -8, width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', shadowOpacity: 0.18, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 3 },
  coverCoinImage: { width: 40, height: 40 },
  coverSheen: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 26, opacity: 0.18, borderBottomLeftRadius: radius.sm, borderBottomRightRadius: radius.sm },
  albumText: { flex: 1, gap: 3 },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  photoStage: { width: '100%', alignItems: 'center', justifyContent: 'center' },
  stageImage: { width: '100%', height: '100%' },
  stageCoin: { position: 'absolute', left: 24, bottom: 24, width: 66, height: 66, borderRadius: 33, shadowOpacity: 0.3, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: 4 },
  stageCoinImage: { width: 66, height: 66, opacity: 0.92 },
  top: { position: 'absolute', top: 0, left: 20, right: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  bottom: { position: 'absolute', left: 20, right: 20, bottom: 0, gap: 8 },
  slideButtons: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  roundBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.14)' },
});
