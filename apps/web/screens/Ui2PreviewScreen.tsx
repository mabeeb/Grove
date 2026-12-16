import React, { memo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useReduceMotion } from '../theme';
import {
  AppPage,
  BigNumber,
  Card,
  ChoiceChip,
  GlassSheet,
  GlassTabBar,
  LiquidButton,
  ListRow,
  Note,
  OptionCard,
  PageHeader,
  ProgressBar,
  Segmented,
  StatTile,
  Toggle,
  UI2,
  AUTH_FONT,
  WeekStrip,
  type WeekDayState,
  type WeekStripDay,
} from '../components/ui2';

const STATE_CYCLE: WeekDayState[] = ['done', 'today', 'planned', 'rest'];

const FlameGlyph = (
  <Svg width={22} height={22} viewBox="0 0 24 24" fill={UI2.flame}>
    <Path d="M12.5 2.5c.4 3.1-1.3 4.8-2.9 6.5-1.5 1.6-2.6 3-2.6 5.2a5 5 0 0 0 10 0c0-2.5-1.4-4.5-2.6-6-.4 1.4-1.3 2.2-2.3 2.5.6-2.4.8-5.3.4-8.2Z" />
  </Svg>
);

const BookGlyph = (
  <Svg width={19} height={19} viewBox="0 0 24 24" fill="none" stroke={UI2.accent} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5v-16Z" />
    <Path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20" />
  </Svg>
);

const CheckGlyph = (
  <Svg width={19} height={19} viewBox="0 0 24 24" fill="none" stroke={UI2.accent} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M5 12l5 5L20 7" />
  </Svg>
);

/**
 * Temporary DRAFT showcase for Queue Item 1b (Coding tasks/11, section 4, step 2).
 * Uses DRAFT placeholder labels only; remove once the owner approves all 13 pieces.
 */
export const Ui2PreviewScreen = memo(function Ui2PreviewScreen({
  onBack,
}: {
  onBack: () => void;
}) {
  const calm = useReduceMotion();
  const [tab, setTab] = useState('Today');
  const [segment, setSegment] = useState<'one' | 'two' | 'three'>('one');
  const [chipA, setChipA] = useState(true);
  const [chipB, setChipB] = useState(false);
  const [option, setOption] = useState<'a' | 'b'>('a');
  const [toggleOn, setToggleOn] = useState(true);
  const [progress, setProgress] = useState(3);
  const [count, setCount] = useState(24);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [days, setDays] = useState<WeekStripDay[]>([
    { key: 'mon', letter: 'M', name: 'Monday', state: 'done' },
    { key: 'tue', letter: 'T', name: 'Tuesday', state: 'done' },
    { key: 'wed', letter: 'W', name: 'Wednesday', state: 'today' },
    { key: 'thu', letter: 'T', name: 'Thursday', state: 'rest' },
    { key: 'fri', letter: 'F', name: 'Friday', state: 'planned' },
    { key: 'sat', letter: 'S', name: 'Saturday', state: 'planned' },
    { key: 'sun', letter: 'S', name: 'Sunday', state: 'rest' },
  ]);

  const cycleDay = (target: WeekStripDay) => {
    setDays((prev) =>
      prev.map((d) => {
        if (d.key !== target.key) return d;
        const next = STATE_CYCLE[(STATE_CYCLE.indexOf(d.state) + 1) % STATE_CYCLE.length];
        return { ...d, state: next };
      }),
    );
  };

  return (
    <AppPage
      hasTabBar={false}
      accessibilityLabel="DRAFT UI2 component preview"
      header={
        <PageHeader
          variant="inner"
          title="DRAFT: UI2"
          subtitle="DRAFT preview of the 13 shared pieces (Item 1b)"
          onBack={onBack}
          backLabel="Back"
        />
      }
    >
      <Note
        kind="info"
        text={`DRAFT preview — Calm mode: ${calm ? 'ON (still)' : 'OFF (motion on)'}. Tap controls to test.`}
      />

      {/* 2. PageHeader (main tab variant) */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>2. PageHeader (tab variant)</Text>
        <PageHeader
          variant="tab"
          dateLine="DRAFT · WED 16 DEC"
          title="DRAFT · Tab title"
          onPressAvatar={() => setTab('Me')}
          avatarLabel="DRAFT avatar button"
        />
      </Card>

      {/* 4 & 13. StatTile + BigNumber */}
      <View style={styles.row}>
        <StatTile value={count} label="DRAFT · StatTile" icon={FlameGlyph} />
        <StatTile value="2 of 4" label="DRAFT · Static tile" />
      </View>

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>13. BigNumber (56 & 40)</Text>
        <View style={styles.row}>
          <BigNumber value={count} label="DRAFT · 56 size" size={56} />
          <BigNumber value={18} label="DRAFT · 40 size" size={40} />
        </View>
        <LiquidButton
          label="DRAFT · Bump number (+1)"
          variant="glass"
          height={46}
          onPress={() => setCount((c) => c + 1)}
        />
      </Card>

      {/* 5. WeekStrip */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>5. WeekStrip (tap a day to cycle state)</Text>
        <WeekStrip days={days} onDayPress={cycleDay} />
      </Card>

      {/* 6. ChoiceChip */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>6. ChoiceChip (44 high glass chips)</Text>
        <View style={styles.chipRow}>
          <ChoiceChip
            label="DRAFT · Chosen"
            selected={chipA}
            onPress={() => setChipA((v) => !v)}
          />
          <ChoiceChip
            label="DRAFT · Option"
            selected={chipB}
            onPress={() => setChipB((v) => !v)}
          />
        </View>
      </Card>

      {/* 7. OptionCard */}
      <View style={styles.stack}>
        <Text style={styles.sectionTitle}>7. OptionCard</Text>
        <OptionCard
          title="DRAFT · Option A"
          note="DRAFT · White card with 17 title and 13 note"
          selected={option === 'a'}
          onPress={() => setOption('a')}
        />
        <OptionCard
          title="DRAFT · Option B"
          note="DRAFT · Accent ring and tick when chosen"
          selected={option === 'b'}
          onPress={() => setOption('b')}
        />
      </View>

      {/* 8 & 12. ListRow + Toggle */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>8. ListRow & 12. Toggle</Text>
        <ListRow
          title="DRAFT · List row"
          line="DRAFT · 38 icon tile in infoBg with chevron"
          icon={BookGlyph}
          divider
          onPress={() => setSheetOpen(true)}
        />
        <ListRow
          title="DRAFT · Toggle row"
          line={toggleOn ? 'DRAFT · On' : 'DRAFT · Off'}
          icon={CheckGlyph}
          chevron={false}
          right={
            <Toggle
              label="DRAFT toggle switch"
              value={toggleOn}
              onValueChange={setToggleOn}
            />
          }
        />
      </Card>

      {/* 10 & 11. ProgressBar + Segmented */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>10. ProgressBar & 11. Segmented</Text>
        <ProgressBar value={progress} max={5} label="DRAFT progress bar" />
        <View style={styles.chipRow}>
          <LiquidButton
            label="DRAFT · Step (+1/5)"
            variant="glass"
            height={46}
            onPress={() => setProgress((p) => (p >= 5 ? 0 : p + 1))}
          />
        </View>
        <Segmented
          accessibilityLabel="DRAFT segmented tabs"
          value={segment}
          onChange={setSegment}
          options={[
            { value: 'one', label: 'DRAFT 1' },
            { value: 'two', label: 'DRAFT 2' },
            { value: 'three', label: 'DRAFT 3' },
          ]}
        />
      </Card>

      {/* 9. GlassSheet trigger */}
      <LiquidButton
        label="DRAFT · Open GlassSheet"
        onPress={() => setSheetOpen(true)}
      />

      {/* 3. GlassTabBar interactive preview */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>3. GlassTabBar (tap tabs to spring bubble)</Text>
        <GlassTabBar
          embedded
          isWide={false}
          activeRoute={tab}
          onSelectRoute={setTab}
        />
      </Card>

      <GlassSheet
        visible={sheetOpen}
        title="DRAFT · GlassSheet"
        onClose={() => setSheetOpen(false)}
      >
        <Note
          kind="info"
          text="DRAFT · Frosted glass bottom sheet with handle, 24 display title, and round glass close button."
        />
        <LiquidButton
          label="DRAFT · Done"
          onPress={() => setSheetOpen(false)}
        />
      </GlassSheet>
    </AppPage>
  );
});

export default Ui2PreviewScreen;

const styles = StyleSheet.create({
  section: {
    gap: 12,
  },
  stack: {
    gap: 10,
  },
  sectionTitle: {
    fontFamily: AUTH_FONT.sans,
    fontSize: 13,
    fontWeight: '700',
    color: UI2.ink2,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'stretch',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});
