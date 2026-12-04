import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components/Guided';
import { Adire, Card, Eyebrow, Icon, Note, Page, Pill } from '../components/ui';
import { radius, type, useReduceMotion, useTokens } from '../theme';
import { canUseProgressPhotos, getProgressPhotos, type ProgressPhoto } from '../utils/photos';
import { useUser } from '../utils/UserContext';
import { albumCover, dateLabel, groupPhotosByDate, missingViews, viewLabel, type PhotoAlbum } from '../utils/photoAlbums';

function AlbumCard({ album, onOpen, reduce }: { album: PhotoAlbum; onOpen: () => void; reduce: boolean }) {
  const t = useTokens();
  const cover = albumCover(album);
  const others = album.photos.filter((photo) => photo.id !== cover?.id).slice(0, 2);
  const lift = useRef(new Animated.Value(0)).current;
  const spread = useRef(new Animated.Value(0)).current;
  const [hovered, setHovered] = useState(false);
  const missing = missingViews(album);
  const change = (to: number) => {
    setHovered(to === 1);
    if (reduce) {
      lift.setValue(to);
      spread.setValue(to);
      return;
    }
    Animated.parallel([
      Animated.spring(lift, { toValue: to, useNativeDriver: true, speed: 16, bounciness: 2 }),
      Animated.spring(spread, { toValue: to, useNativeDriver: true, speed: 16, bounciness: 2 }),
    ]).start();
  };
  const raised = hovered ? 1 : 0;

  return (
    <Animated.View
      style={[
        styles.albumLift,
        {
          transform: [
            { translateY: lift.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }) },
            { scale: lift.interpolate({ inputRange: [0, 1], outputRange: [1, 1.025] }) },
          ],
          shadowColor: t.primary,
          shadowOpacity: lift.interpolate({ inputRange: [0, 1], outputRange: [0.05, 0.2] }),
          shadowRadius: lift.interpolate({ inputRange: [0, 1], outputRange: [10, 22] }),
          elevation: raised ? 6 : 2,
        },
      ]}>
      <Pressable
        onPress={onOpen}
        onPressIn={() => change(1)}
        onPressOut={() => change(0)}
        onHoverIn={() => change(1)}
        onHoverOut={() => change(0)}
        accessibilityRole="button"
        accessibilityLabel={`Open album for ${dateLabel(album.date)}`}
        style={[styles.album, { backgroundColor: t.surface, borderColor: hovered ? t.primary : t.line }]}>
        <View style={styles.stackArea}>
          {others.map((photo, index) => (
            <Animated.View
              key={photo.id}
              style={[
                styles.stackBack,
                {
                  backgroundColor: t.fill,
                  borderColor: t.surface,
                  transform: [
                    { translateX: spread.interpolate({ inputRange: [0, 1], outputRange: [6 + index * 7, 13 + index * 11] }) },
                    { translateY: spread.interpolate({ inputRange: [0, 1], outputRange: [-3 - index * 3, -8 - index * 5] }) },
                    { rotate: index % 2 === 0 ? '-4deg' : '4deg' },
                  ],
                  shadowOpacity: spread.interpolate({ inputRange: [0, 1], outputRange: [0.06, 0.16] }),
                },
              ]}>
              <Image source={{ uri: photo.uri }} style={styles.stackBackImage} />
            </Animated.View>
          ))}
          <Animated.View
            style={[
              styles.stackFront,
              {
                backgroundColor: t.fill,
                borderColor: t.surface,
                transform: [
                  { translateY: spread.interpolate({ inputRange: [0, 1], outputRange: [0, -5] }) },
                  { scale: spread.interpolate({ inputRange: [0, 1], outputRange: [1, 1.02] }) },
                ],
              },
            ]}>
            {cover ? <Image source={{ uri: cover.uri }} style={styles.stackImage} /> : null}
          </Animated.View>
          <View style={styles.stackPill}>
            <Pill tone="glass" label={`${album.photos.length} photos`} />
          </View>
        </View>
        <View style={styles.albumText}>
          <Eyebrow>{missing.length === 0 ? 'Complete album' : 'Photo album'}</Eyebrow>
          <Text style={[type.heading, { color: t.text }]}>{dateLabel(album.date)}</Text>
          <Text style={[type.note, { color: t.text3 }]}>
            {missing.length === 0 ? 'Front · Left side · Right side' : `${missing.map(viewLabel).join(' · ')} still missing`}
          </Text>
        </View>
        <View style={styles.albumFoot}>
          <Text style={[type.note, { color: t.primaryText }]}>Open slideshow</Text>
          <Icon name="chevron" color={t.primaryText} size={18} />
        </View>
      </Pressable>
    </Animated.View>
  );
}

function Slideshow({ album, onClose, reduce }: { album: PhotoAlbum; onClose: () => void; reduce: boolean }) {
  const t = useTokens();
  const insets = useSafeAreaInsets();
  const { height, width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const [chrome, setChrome] = useState(true);
  const hold = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(0)).current;
  const photo = album.photos[index];
  const change = (to: number) => {
    if (reduce) {
      hold.setValue(to);
      return;
    }
    Animated.spring(hold, { toValue: to, useNativeDriver: true, speed: 16, bounciness: 2 }).start();
  };
  const step = (by: number) => {
    slide.setValue(by > 0 ? 1 : -1);
    setIndex((value) => (value + by + album.photos.length) % album.photos.length);
    if (reduce) slide.setValue(0);
    else Animated.spring(slide, { toValue: 0, useNativeDriver: true, speed: 12, bounciness: 1 }).start();
  };
  const slideX = slide.interpolate({ inputRange: [-1, 0, 1], outputRange: [-width * 0.28, 0, width * 0.28] });
  const slideOpacity = slide.interpolate({ inputRange: [-1, 0, 1], outputRange: [0.72, 1, 0.72] });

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
        <Animated.View
          style={[
            styles.photoStage,
            {
              height: height * 0.62,
              opacity: slideOpacity,
              transform: [
                { translateX: slideX },
                { scale: hold.interpolate({ inputRange: [0, 1], outputRange: [1, 1.025] }) },
              ],
            },
          ]}>
          <View style={[styles.galleryBack, { backgroundColor: t.surface, borderColor: t.line }]} />
          <View style={[styles.galleryBackTwo, { backgroundColor: t.surface, borderColor: t.line }]} />
          <Image source={{ uri: photo.uri }} style={styles.stageImage} resizeMode="contain" />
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
  const reduce = useReduceMotion();
  const { answers, accessToken } = useUser();
  const [photos, setPhotos] = useState<ProgressPhoto[]>([]);
  const [open, setOpen] = useState<PhotoAlbum | null>(null);

  const load = useCallback(async () => {
    setPhotos(await getProgressPhotos(accessToken));
  }, [accessToken]);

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
          One album for each photo day. Tap an album to see its photos slide in; on a phone, press and hold to bring it forward.
        </Text>
        {albums.length === 0 ? (
          <Card>
            <Text style={[type.heading, { color: t.text }]}>No albums yet</Text>
            <Text style={[type.bodySmall, { color: t.text2 }]}>Take your front, left side and right side photos to make the first album.</Text>
            <Button label="Back to photos" onPress={() => navigation.goBack()} />
          </Card>
        ) : (
          albums.map((album) => <AlbumCard key={album.date} album={album} onOpen={() => setOpen(album)} reduce={reduce} />)
        )}
        {albums.length > 0 ? <Note tone="info">Every photo carries the Fola coin watermark.</Note> : null}
      </Page>
      {open ? <Slideshow album={open} onClose={() => setOpen(null)} reduce={reduce} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  albumLift: { marginBottom: 14, borderRadius: radius.lg, shadowOffset: { width: 0, height: 5 }, elevation: 2 },
  album: { gap: 12, padding: 14, borderWidth: 1, borderRadius: radius.lg },
  stackArea: { height: 168, alignItems: 'center', justifyContent: 'center' },
  stackBack: { position: 'absolute', width: '64%', height: '86%', borderRadius: radius.md, borderWidth: 3, shadowColor: '#17201B', shadowOffset: { width: 0, height: 5 }, shadowRadius: 8, overflow: 'hidden' },
  stackBackImage: { width: '100%', height: '100%' },
  stackFront: { width: '72%', height: '94%', borderRadius: radius.md, borderWidth: 3, overflow: 'hidden', shadowColor: '#17201B', shadowOffset: { width: 0, height: 6 }, shadowRadius: 10, shadowOpacity: 0.16, elevation: 4 },
  stackImage: { width: '100%', height: '100%' },
  stackPill: { position: 'absolute', right: 4, bottom: 6 },
  albumText: { gap: 4 },
  albumFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: 'rgba(30,107,74,0.1)', paddingTop: 10 },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  photoStage: { width: '100%', alignItems: 'center', justifyContent: 'center' },
  galleryBack: { position: 'absolute', width: '84%', height: '88%', borderRadius: radius.md, borderWidth: 5, transform: [{ translateX: 15 }, { rotate: '4deg' }], shadowColor: '#000000', shadowOpacity: 0.2, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
  galleryBackTwo: { position: 'absolute', width: '84%', height: '88%', borderRadius: radius.md, borderWidth: 5, transform: [{ translateX: -13 }, { rotate: '-4deg' }], shadowColor: '#000000', shadowOpacity: 0.16, shadowRadius: 10, shadowOffset: { width: 0, height: 5 } },
  stageImage: { width: '100%', height: '100%' },
  top: { position: 'absolute', top: 0, left: 20, right: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  bottom: { position: 'absolute', left: 20, right: 20, bottom: 0, gap: 8 },
  slideButtons: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  roundBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.14)' },
});
