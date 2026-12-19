// Make your avatar: a live figure you can turn, and the choices that change it (19 Dec 2026).
// It starts as a dressed mannequin. The picture used on the profile is taken from this same figure when it is saved.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { AvatarStage } from '../components/AvatarStage';
import { AppPage, AUTH_FONT, ChoiceChip, LiquidButton, PageHeader, TextLink, UI2, UI2_LAYOUT, cardShadow } from '../components/ui2';
import {
  BACKGROUNDS, BEARDS, BOTTOMS, BROWS, CHESTS, CHINS, CLOTH_COLOURS, COVERED_BY_SCARF, DEFAULT_LOOK, EXTRAS, EYES, EYE_COLOURS, FACES, FIGURES, HAIRS, HAIR_COLOURS,
  LIPS, NOSES, OUTFITS, SHOE_STYLES, SKIN_TONES, TOPS, allowedLook, bodiesFor, isScarf, readLook, toggleExtra, type AvatarLook, type Colour, type Option,
} from '../utils/avatarLook';
import type { AvatarStageHandle, AvatarView } from '../utils/avatarTalk';
import { ageOn } from '../utils/planEngine';
import { getData, saveData, STORAGE_KEYS } from '../utils/storage';
import { useUser } from '../utils/UserContext';

type Part = 'Skin' | 'Body' | 'Face' | 'Hair' | 'Clothes' | 'Extras' | 'Background';
const PARTS: Part[] = ['Skin', 'Body', 'Face', 'Hair', 'Clothes', 'Extras', 'Background'];
const SEEN_FROM: Record<Part, AvatarView> = { Skin: 'full', Body: 'full', Face: 'face', Hair: 'face', Clothes: 'full', Extras: 'upper', Background: 'upper' };
/** These can't be seen on a mannequin, so a skin tone comes first. */
const NEEDS_SKIN: Part[] = ['Face', 'Hair', 'Extras'];

/** The striped shirt keeps its own colours. */
const HAS_OWN_COLOUR = ['stripeshirt'];

function Swatches({ title, colours, value, onPick }: { title: string; colours: Colour[]; value: string | null; onPick: (id: string) => void }) {
  return (
    <View style={styles.group}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.row}>
        {colours.map((c) => (
          <Pressable key={c.id} onPress={() => onPick(c.id)} accessibilityRole="button" accessibilityLabel={`${title}: ${c.label}`} accessibilityState={{ selected: value === c.id }} {...(Platform.OS === 'web' ? { 'aria-pressed': value === c.id } : null)}
            style={[styles.ring, value === c.id && { borderColor: UI2.accent }]}>
            <View style={[styles.dot, { backgroundColor: c.hex }]} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function Choices({ title, options, value, onPick }: { title: string; options: Option[]; value: string | string[]; onPick: (id: string) => void }) {
  return (
    <View style={styles.group}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.row}>
        {options.map((c) => (
          <ChoiceChip key={c.id} label={c.label} accessibilityLabel={`${title}: ${c.label}`} selected={Array.isArray(value) ? value.includes(c.id) : value === c.id} onPress={() => onPick(c.id)} />
        ))}
      </View>
    </View>
  );
}

export default function ChangeAvatarScreen({ navigation }: any) {
  const { width, height } = useWindowDimensions();
  const wide = width >= UI2_LAYOUT.laptopBreakpoint;
  const { answers, accountUser } = useUser();
  // Not known counts as under 18.
  const born = accountUser?.date_of_birth ?? answers?.date_of_birth;
  const adult = useMemo(() => { try { return born ? ageOn(born, new Date()) >= 18 : false; } catch { return false; } }, [born]);
  const stage = useRef<AvatarStageHandle>(null);
  const [look, setLook] = useState<AvatarLook | null>(null);
  const [part, setPart] = useState<Part>('Skin');
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    getData<unknown>(STORAGE_KEYS.AVATAR).then((saved) => setLook(readLook(saved))).catch(() => setLook(readLook(null)));
  }, []);

  const set = useCallback((change: Partial<AvatarLook>) => setLook((l) => (l ? allowedLook({ ...l, ...change }, adult) : l)), [adult]);
  useEffect(() => { set({}); }, [set, look === null]);
  const onReady = useCallback(() => setState('ready'), []);
  const onFailed = useCallback(() => setState('failed'), []);

  const save = async () => {
    if (!look || saving) return;
    setSaving(true);
    setMessage('');
    try {
      const pic = await stage.current?.snap();
      if (!pic) { setMessage('Your avatar was not saved. Please try again.'); return; }
      await saveData(STORAGE_KEYS.AVATAR, { ...look, pic });
      navigation.goBack();
    } catch {
      setMessage('Your avatar was not saved. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const options = useMemo(() => {
    if (!look) return null;
    const skin = <Swatches title="Skin tone" colours={SKIN_TONES} value={look.tone === null ? null : String(look.tone)} onPick={(id) => set({ tone: Number(id) })} />;
    if (look.tone === null && NEEDS_SKIN.includes(part)) return <><Text style={styles.note}>Pick a skin tone first, then the rest will show.</Text>{skin}</>;
    switch (part) {
      case 'Skin': return <>{skin}{look.tone !== null ? <TextLink label="Back to the mannequin" onPress={() => setLook({ ...DEFAULT_LOOK, extras: [] })} /> : null}</>;
      case 'Body': return (
        <>
          <Choices title="Figure" options={FIGURES} value={look.figure} onPick={(figure) => set({ figure })} />
          <Choices title="Body shape" options={bodiesFor(look.figure, adult)} value={look.body} onPick={(body) => set({ body })} />
          {look.figure === 'female' && adult ? <Choices title="Chest" options={CHESTS} value={look.chest} onPick={(chest) => set({ chest })} /> : null}
          <Text style={styles.note}>You choose this. Your workouts and progress never change it.</Text>
        </>
      );
      case 'Face': return (
        <>
          <Choices title="Face shape" options={FACES} value={look.face} onPick={(face) => set({ face })} />
          <Choices title="Chin" options={CHINS} value={look.chin} onPick={(chin) => set({ chin })} />
          <Choices title="Nose" options={NOSES} value={look.nose} onPick={(nose) => set({ nose })} />
          <Choices title="Lips" options={LIPS} value={look.lips} onPick={(lips) => set({ lips })} />
          <Choices title="Eyes" options={EYES} value={look.eyes} onPick={(eyes) => set({ eyes })} />
          <Swatches title="Eye colour" colours={EYE_COLOURS} value={look.eyeColor} onPick={(eyeColor) => set({ eyeColor })} />
          <Choices title="Eyebrows" options={BROWS} value={look.brows} onPick={(brows) => set({ brows })} />
        </>
      );
      case 'Hair': return (
        <>
          <Choices title="Hairstyle" options={HAIRS} value={look.hair} onPick={(hair) => set({ hair })} />
          {isScarf(look.hair) ? <Swatches title="Scarf colour" colours={CLOTH_COLOURS} value={look.wrapColor} onPick={(wrapColor) => set({ wrapColor })} /> : null}
          <Swatches title="Hair colour" colours={HAIR_COLOURS} value={look.hairColor} onPick={(hairColor) => set({ hairColor })} />
          <Choices title="Beard" options={BEARDS} value={look.beard} onPick={(beard) => set({ beard })} />
        </>
      );
      case 'Clothes': return (
        <>
          <Choices title="Outfit" options={OUTFITS} value={look.outfit} onPick={(outfit) => set({ outfit })} />
          {look.outfit === 'none' ? (
            <>
              <Choices title="Top" options={TOPS} value={look.top} onPick={(top) => set({ top })} />
              {HAS_OWN_COLOUR.includes(look.top) ? null : <Swatches title="Top colour" colours={CLOTH_COLOURS} value={look.topColor} onPick={(topColor) => set({ topColor })} />}
              <Choices title="Bottoms" options={BOTTOMS} value={look.bottom} onPick={(bottom) => set({ bottom })} />
              <Swatches title="Bottoms colour" colours={CLOTH_COLOURS} value={look.bottomColor} onPick={(bottomColor) => set({ bottomColor })} />
            </>
          ) : (
            <>
              <Swatches title="Outfit colour" colours={CLOTH_COLOURS} value={look.outfitColor} onPick={(outfitColor) => set({ outfitColor })} />
              {look.outfit === 'dungarees' ? <Swatches title="T-shirt colour" colours={CLOTH_COLOURS} value={look.topColor} onPick={(topColor) => set({ topColor })} /> : null}
            </>
          )}
          <Choices title="Shoes" options={SHOE_STYLES} value={look.shoeStyle} onPick={(shoeStyle) => set({ shoeStyle })} />
          <Swatches title="Shoe colour" colours={CLOTH_COLOURS} value={look.shoes} onPick={(shoes) => set({ shoes })} />
        </>
      );
      case 'Extras': {
        const seen = isScarf(look.hair) ? EXTRAS.filter((e) => !COVERED_BY_SCARF.includes(e.id)) : EXTRAS;
        return (
          <>
            <Choices title="Accessories" options={seen} value={look.extras} onPick={(id) => set({ extras: toggleExtra(look.extras, id) })} />
            {look.extras.includes('headband') && !isScarf(look.hair) ? <Swatches title="Headband colour" colours={CLOTH_COLOURS} value={look.bandColor} onPick={(bandColor) => set({ bandColor })} /> : null}
          </>
        );
      }
      case 'Background': return <Swatches title="Picture background" colours={BACKGROUNDS} value={look.bg} onPick={(bg) => set({ bg })} />;
    }
  }, [look, part, set, adult]);

  return (
    <AppPage scroll={false} hasTabBar={false} maxWidth={wide ? 980 : undefined} contentStyle={styles.page}
      header={<PageHeader variant="inner" title="Your avatar" onBack={() => navigation.goBack()}
        right={<LiquidButton label={saving ? 'Saving' : 'Save'} busy={saving} disabled={state !== 'ready' || saving} onPress={save} />} />}>
      <View style={[styles.body, wide && { flexDirection: 'row' }]}>
        <View style={[styles.stage, wide ? { flex: 1.2 } : { flex: 1, minHeight: Math.min(300, height * 0.36) }]}>
          {look && state !== 'failed' ? <AvatarStage ref={stage} look={look} view={SEEN_FROM[part]} onReady={onReady} onFailed={onFailed} /> : null}
          {state === 'ready' ? null : (
            <View style={styles.cover} pointerEvents="none">
              {state === 'failed' ? <Text style={styles.coverText}>The avatar can't be shown on this device.</Text>
                : <><ActivityIndicator color={UI2.accent} /><Text style={styles.coverText}>Getting your avatar ready</Text></>}
            </View>
          )}
        </View>
        <View style={[styles.panel, cardShadow, wide ? { flex: 1 } : { height: Math.max(230, Math.min(340, height * 0.4)) }]}>
          {message ? <Text accessibilityRole="alert" style={styles.problem}>{message}</Text> : null}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabs} contentContainerStyle={styles.tabsRow}>
            {PARTS.map((p) => (
              <Pressable key={p} onPress={() => setPart(p)} accessibilityRole="tab" accessibilityState={{ selected: part === p }} aria-selected={part === p} style={[styles.tab, part === p && styles.tabOn]}>
                <Text style={[styles.tabText, part === p && styles.tabTextOn]}>{p}</Text>
              </Pressable>
            ))}
          </ScrollView>
          <ScrollView key={part} contentContainerStyle={styles.options}>{options}</ScrollView>
        </View>
      </View>
    </AppPage>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  body: { flex: 1, gap: 12 },
  stage: { borderRadius: 28, overflow: 'hidden', backgroundColor: '#9ADCC4' },
  cover: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: '#C9F7E4', padding: 20 },
  coverText: { fontFamily: AUTH_FONT.sans, fontSize: 14, fontWeight: '600', color: UI2.ink, textAlign: 'center' },
  panel: { borderRadius: 28, backgroundColor: '#FFFFFF', overflow: 'hidden' },
  tabs: { flexGrow: 0, flexShrink: 0, height: 49, borderBottomWidth: 1, borderBottomColor: UI2.line },
  tabsRow: { paddingHorizontal: 10 },
  tab: { height: 48, paddingHorizontal: 12, justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: 'transparent', ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : null) },
  tabOn: { borderBottomColor: UI2.accent },
  tabText: { fontFamily: AUTH_FONT.sans, fontSize: 14, fontWeight: '600', color: UI2.ink2 },
  tabTextOn: { color: UI2.accent, fontWeight: '700' },
  options: { padding: 16, gap: 18 },
  group: { gap: 9 },
  title: { fontFamily: AUTH_FONT.sans, fontSize: 14, fontWeight: '700', color: UI2.ink },
  note: { fontFamily: AUTH_FONT.sans, fontSize: 13, lineHeight: 19, color: UI2.ink2 },
  problem: { fontFamily: AUTH_FONT.sans, fontSize: 13, fontWeight: '600', color: UI2.danger, paddingHorizontal: 16, paddingTop: 12 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  ring: { width: 44, height: 44, borderRadius: 22, borderWidth: 2.5, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  dot: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: 'rgba(10,30,28,.14)' },
});
