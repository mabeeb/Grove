import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { Button, Chip } from '../components/Guided';
import { Card, Eyebrow, Icon, IconWell, Note, Page, Pill } from '../components/ui';
import { radius, type, useTokens } from '../theme';
import { useUser } from '../utils/UserContext';
import {
  EMPTY_NUTRITION,
  foodGradeLabel,
  foodPregnancyNote,
  isTeenForFood,
  isValidBarcode,
  lookupFood,
  normaliseBarcode,
  nutritionForAmount,
  saveRecentFoodScan,
  type FoodProduct,
} from '../utils/food';

type Mode = 'camera' | 'manual' | 'loading' | 'result' | 'not_found' | 'offline' | 'invalid';

const BARCODES = ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'itf14'] as const;

function numberText(value: number | null, unit = ''): string {
  if (value === null) return '—';
  return `${value}${unit}`;
}

function NutrientRow({ label, value, unit, max, colour }: { label: string; value: number | null; unit: string; max: number; colour: string }) {
  const t = useTokens();
  const width = value === null ? 0 : Math.max(2, Math.min(100, (value / max) * 100));
  return (
    <View style={styles.nutrientRow}>
      <View style={styles.rowBetween}>
        <Text style={[type.bodySmall, { color: t.text }]}>{label}</Text>
        <Text style={[type.bodySmall, { color: t.text2, fontVariant: ['tabular-nums'] }]}>{numberText(value, unit)}</Text>
      </View>
      <View style={[styles.barTrack, { backgroundColor: t.fill }]}>
        <View style={[styles.barFill, { width: `${width}%`, backgroundColor: colour }]} />
      </View>
    </View>
  );
}

export default function FoodScannerScreen({ navigation, route }: any) {
  const t = useTokens();
  const { answers } = useUser();
  const [permission, requestPermission] = useCameraPermissions();
  const [mode, setMode] = useState<Mode>('camera');
  const [torch, setTorch] = useState(false);
  const [manual, setManual] = useState('');
  const [barcode, setBarcode] = useState('');
  const [product, setProduct] = useState<FoodProduct | null>(null);
  const [servingAmount, setServingAmount] = useState('100');
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);

  const teen = isTeenForFood(answers);
  const pregnancyNote = foodPregnancyNote(answers);

  const runLookup = async (rawCode: string) => {
    if (busy.current) return;
    const code = normaliseBarcode(rawCode);
    if (!isValidBarcode(code)) {
      setError('Use 8 to 14 digits from the barcode.');
      setMode('invalid');
      return;
    }
    busy.current = true;
    setBarcode(code);
    setManual(code);
    setError(null);
    setMode('loading');
    const result = await lookupFood(code);
    if (result.status === 'found') {
      setProduct(result.product);
      setServingAmount(String(result.product.serving.amount));
      await saveRecentFoodScan(result.product).catch(() => undefined);
      setMode('result');
    } else if (result.status === 'not_found') {
      setMode('not_found');
    } else if (result.status === 'offline') {
      setMode('offline');
    } else {
      setError('Use 8 to 14 digits from the barcode.');
      setMode('invalid');
    }
    busy.current = false;
  };

  useEffect(() => {
    if (route?.params?.barcode) runLookup(String(route.params.barcode));
    else if (route?.params?.manual) setMode('manual');
  }, []);

  const onBarcode = (result: BarcodeScanningResult) => {
    if (mode !== 'camera' || busy.current) return;
    const code = normaliseBarcode(result.data);
    if (!isValidBarcode(code)) return;
    runLookup(code);
  };

  const reset = (next: Mode) => {
    setProduct(null);
    setMode(next);
    setError(null);
    setTorch(false);
    busy.current = false;
  };

  if (mode === 'loading') {
    return (
      <Page padTop={20}>
        <Card>
          <ActivityIndicator size="large" color={t.primary} />
          <Text style={[type.heading, { color: t.text, textAlign: 'center' }]}>Looking up this barcode…</Text>
          <Text style={[type.bodySmall, { color: t.text2, textAlign: 'center' }]}>Barcode: {barcode}</Text>
        </Card>
      </Page>
    );
  }

  if (mode === 'not_found') {
    return (
      <Page padTop={20}>
        <Card>
          <Eyebrow>Barcode {barcode}</Eyebrow>
          <Text style={[type.heading, { color: t.text }]}>We couldn’t find this one</Text>
          <Text style={[type.bodySmall, { color: t.text2 }]}>
            Open Food Facts does not have this barcode yet. Some Nigerian products may be missing.
          </Text>
          <Button label="Try again" onPress={() => reset('camera')} />
          <Button ghost label="Type the number" onPress={() => { setManual(barcode); reset('manual'); }} />
        </Card>
      </Page>
    );
  }

  if (mode === 'offline') {
    return (
      <Page padTop={20}>
        <Card>
          <Eyebrow>Barcode {barcode}</Eyebrow>
          <Text style={[type.heading, { color: t.text }]}>Scan when you’re back online</Text>
          <Text style={[type.bodySmall, { color: t.text2 }]}>Barcode lookup needs the internet.</Text>
          <Button label="Try again" onPress={() => runLookup(barcode)} />
          <Button ghost label="Type the number" onPress={() => { setManual(barcode); reset('manual'); }} />
        </Card>
      </Page>
    );
  }

  if (mode === 'invalid') {
    return (
      <Page padTop={20}>
        <Card>
          <Text style={[type.heading, { color: t.text }]}>That number does not look like a barcode</Text>
          {error ? <Note tone="info">{error}</Note> : null}
          <Button label="Type the number" onPress={() => { setManual(barcode); reset('manual'); }} />
          <Button ghost label="Use the camera" onPress={() => reset('camera')} />
        </Card>
      </Page>
    );
  }

  if (mode === 'result' && product) {
    const amount = Number(String(servingAmount).replace(',', '.')) || 0;
    const facts = amount > 0 ? nutritionForAmount(product.per100, amount) : EMPTY_NUTRITION;
    const unit = product.serving.unit;
    return (
      <Page padTop={20}>
        <Card>
          <View style={styles.productHead}>
            {product.imageUrl ? (
              <Image source={{ uri: product.imageUrl }} style={[styles.productImage, { backgroundColor: t.fill }]} />
            ) : (
              <IconWell name="food" bg={t.accentSoft} color={t.accentInk} size={72} />
            )}
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={[type.heading, { color: t.text }]}>{product.name}</Text>
              {product.brand ? <Text style={[type.bodySmall, { color: t.text2 }]}>{product.brand}</Text> : null}
              <Text style={[type.note, { color: t.text3 }]}>Barcode {product.code}</Text>
            </View>
          </View>
          {!teen ? (
            product.grade ? (
              <Pill tone="soft" label={foodGradeLabel(product.grade) || ''} />
            ) : null
          ) : null}
          {pregnancyNote ? <Note tone="info">{pregnancyNote}</Note> : null}
        </Card>

        <Card>
          <View style={styles.rowBetween}>
            <Eyebrow>Per serving</Eyebrow>
            <Pill tone="plain" label={`${Number.isFinite(amount) ? Math.round(amount) : 0} ${unit}`} />
          </View>
          <View style={styles.chips}>
            <Chip label={`1 serving (${Math.round(product.serving.amount)} ${unit})`} selected={amount === product.serving.amount} onPress={() => setServingAmount(String(product.serving.amount))} />
            <Chip label={`100 ${unit}`} selected={amount === 100} onPress={() => setServingAmount('100')} />
          </View>
          <Text style={[type.note, { color: t.text3 }]}>Change the serving size</Text>
          <TextInput
            value={servingAmount}
            onChangeText={(value) => setServingAmount(value.replace(/[^0-9.,]/g, ''))}
            keyboardType="numeric"
            placeholder={`Amount in ${unit}`}
            placeholderTextColor={t.text3}
            accessibilityLabel={`Serving amount in ${unit}`}
            style={[styles.input, { color: t.text, borderColor: t.line, backgroundColor: t.bg }]}
          />
          <View style={{ gap: 12 }}>
            <NutrientRow label="Calories" value={facts.calories} unit=" kcal" max={600} colour={t.primary} />
            <NutrientRow label="Protein" value={facts.protein} unit=" g" max={50} colour={t.info} />
            <NutrientRow label="Sugar" value={facts.sugar} unit=" g" max={100} colour={t.accent} />
            <NutrientRow label="Fat" value={facts.fat} unit=" g" max={100} colour={t.gold} />
            <NutrientRow label="Salt" value={facts.salt} unit=" g" max={10} colour={t.lineStrong} />
          </View>
        </Card>

        <Card>
          <Eyebrow>Food guide</Eyebrow>
          {teen ? (
            <Text style={[type.bodySmall, { color: t.text2 }]}>Facts only. The food guide is not shown for under-18s.</Text>
          ) : (
            <Note tone="lighter" title="Waiting for review:">
              The chef and dietitian review of the food guide is still open. These are facts only for now.
            </Note>
          )}
          <Text style={[type.note, { color: t.text3 }]}>
            Food lessons are waiting for the chef and dietitian review.
          </Text>
          <Text style={[type.note, { color: t.text3 }]}>Data: {product.source}. Some Nigerian products may be missing.</Text>
        </Card>

        <Button icon="camera" label="Scan another food" onPress={() => reset('camera')} />
        <Button ghost label="Type another number" onPress={() => { setManual(''); reset('manual'); }} />
      </Page>
    );
  }

  if (mode === 'manual') {
    return (
      <Page padTop={20}>
        <Card>
          <Eyebrow>Type the barcode</Eyebrow>
          <Text style={[type.heading, { color: t.text }]}>Type the number under the barcode</Text>
          <TextInput
            value={manual}
            onChangeText={(value) => setManual(normaliseBarcode(value).slice(0, 14))}
            keyboardType="numeric"
            maxLength={14}
            placeholder="Barcode number"
            placeholderTextColor={t.text3}
            accessibilityLabel="Barcode number"
            style={[styles.input, { color: t.text, borderColor: t.line, backgroundColor: t.bg, fontSize: 20, letterSpacing: 1.5 }]}
          />
          <Note tone="info">Use 8 to 14 digits.</Note>
          <Button label="Look up this barcode" onPress={() => runLookup(manual)} disabled={!isValidBarcode(manual)} />
          <Button ghost label="Use the camera" onPress={() => reset('camera')} />
        </Card>
      </Page>
    );
  }

  if (!permission) {
    return (
      <Page padTop={20}>
        <Card><Text style={[type.bodySmall, { color: t.text2 }]}>Checking camera permission…</Text></Card>
      </Page>
    );
  }

  if (!permission.granted) {
    return (
      <Page padTop={20}>
        <Card>
          <Eyebrow>Camera permission</Eyebrow>
          <Text style={[type.heading, { color: t.text }]}>Allow the camera to scan a barcode</Text>
          <Text style={[type.bodySmall, { color: t.text2 }]}>
            The camera reads the barcode only. Photos of food aren’t kept.
          </Text>
          {permission.canAskAgain ? (
            <Button label="Allow camera" onPress={() => requestPermission().catch(() => undefined)} />
          ) : (
            <Note tone="info">Camera is off in this phone’s settings.</Note>
          )}
          <Button ghost label="Type the number instead" onPress={() => reset('manual')} />
        </Card>
      </Page>
    );
  }

  return (
    <Page padTop={20}>
      <Card>
        <View style={styles.rowBetween}>
          <Eyebrow>Barcode scanner</Eyebrow>
          <Pressable
            onPress={() => setTorch((value) => !value)}
            accessibilityRole="button"
            accessibilityLabel={torch ? 'Turn torch off' : 'Turn torch on'}
            style={[styles.torch, { backgroundColor: torch ? t.accentSoft : t.fill }]}
          >
            <Icon name="star" color={torch ? t.accentInk : t.text2} size={18} />
            <Text style={[type.note, { color: torch ? t.accentInk : t.text2, fontWeight: '600' }]}>Torch</Text>
          </Pressable>
        </View>
        <Text style={[type.heading, { color: t.text }]}>Point at the barcode</Text>
        <View style={[styles.cameraFrame, { backgroundColor: t.fill }]}>
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            enableTorch={torch}
            onBarcodeScanned={mode === 'camera' ? onBarcode : undefined}
            barcodeScannerSettings={{ barcodeTypes: [...BARCODES] }}
          />
          <View pointerEvents="none" style={styles.scanBox}>
            <View style={[styles.scanCorner, styles.scanTopLeft]} />
            <View style={[styles.scanCorner, styles.scanTopRight]} />
            <View style={[styles.scanCorner, styles.scanBottomLeft]} />
            <View style={[styles.scanCorner, styles.scanBottomRight]} />
          </View>
        </View>
        {error ? <Note tone="info">{error}</Note> : null}
        <Button ghost label="Type the number instead" onPress={() => reset('manual')} />
      </Card>
    </Page>
  );
}

const SCAN_CORNER = 26;

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  productHead: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  productImage: { width: 72, height: 72, borderRadius: radius.md },
  nutrientRow: { gap: 5 },
  barTrack: { height: 8, borderRadius: radius.pill, overflow: 'hidden' },
  barFill: { height: 8, borderRadius: radius.pill },
  input: { minHeight: 52, borderWidth: 1.5, borderRadius: radius.md, paddingHorizontal: 14, fontSize: 16 },
  torch: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: radius.pill, paddingVertical: 7, paddingHorizontal: 11 },
  cameraFrame: { height: 360, borderRadius: radius.lg, overflow: 'hidden' },
  scanBox: { position: 'absolute', top: '34%', bottom: '34%', left: '8%', right: '8%', borderColor: 'rgba(255,255,255,0.18)', borderWidth: 1 },
  scanCorner: { position: 'absolute', width: SCAN_CORNER, height: SCAN_CORNER, borderColor: '#FFFFFF' },
  scanTopLeft: { top: -2, left: -2, borderTopWidth: 3, borderLeftWidth: 3 },
  scanTopRight: { top: -2, right: -2, borderTopWidth: 3, borderRightWidth: 3 },
  scanBottomLeft: { bottom: -2, left: -2, borderBottomWidth: 3, borderLeftWidth: 3 },
  scanBottomRight: { bottom: -2, right: -2, borderBottomWidth: 3, borderRightWidth: 3 },
});
