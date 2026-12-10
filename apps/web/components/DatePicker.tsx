import React, { useEffect, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { type, useTokens } from '../theme';
import { CarvedLine } from './welcome/CarvedText';
import { PencilNote } from './welcome/PencilNote';
import { GRAPHITE, PENCIL_FIELD } from './welcome/palette';
import {
  MONTH_LABELS, MONTH_NAMES, daysInMonth, filterOptions, fromIso, parseDay, parseMonth, parseYear, toIso, yearOptions,
} from '../utils/datePicker';

type Part = 'day' | 'month' | 'year';
type Option = { value: number; label: string; search?: string[] };

// A date entry with three boxes: day, month and year. Type into a box, or tap its arrow
// (or the box) to open a list and pick. Typing also narrows the list ("199" shows the 1990s).
// The same on the web and on phones, with no extra packages.
// It reports an ISO date (YYYY-MM-DD) once all three make a real day, and '' before that.
// look="pencil" draws the same boxes as pencil boxes for the welcome screens' sign-up (spec 05,
// section 11.15: "Add a look option to the component only, without changing how it works").
const PENCIL_BOX = require('../assets/welcome/pencil-box-small.png');

export function DatePicker({ value, onChange, minYear, maxYear, newestYearFirst = true, label, look = 'app', fontLoaded = false }: {
  value: string;
  onChange: (iso: string) => void;
  minYear: number;
  maxYear: number;
  newestYearFirst?: boolean;
  label: string;
  look?: 'app' | 'pencil';
  /** Pencil look only: whether the carved font has loaded. */
  fontLoaded?: boolean;
}) {
  const t = useTokens();
  const pencil = look === 'pencil';
  const start = fromIso(value);
  const [dayText, setDayText] = useState(start.day ? String(start.day) : '');
  const [monthText, setMonthText] = useState(start.month ? MONTH_LABELS[start.month - 1] : '');
  const [yearText, setYearText] = useState(start.year ? String(start.year) : '');
  const [open, setOpen] = useState<Part | null>(null);

  const day = parseDay(dayText);
  const month = parseMonth(monthText);
  const year = parseYear(yearText, minYear, maxYear);
  const iso = toIso(year, month, day);

  useEffect(() => {
    if (iso !== value) onChange(iso);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [iso]);

  const options: Record<Part, Option[]> = {
    day: Array.from({ length: daysInMonth(month, year) }, (_, i) => ({ value: i + 1, label: String(i + 1), search: [String(i + 1).padStart(2, '0')] })),
    month: MONTH_LABELS.map((m, i) => ({ value: i + 1, label: m, search: [MONTH_NAMES[i], String(i + 1), String(i + 1).padStart(2, '0')] })),
    year: yearOptions(minYear, maxYear, newestYearFirst).map((y) => ({ value: y, label: String(y) })),
  };
  const texts: Record<Part, string> = { day: dayText, month: monthText, year: yearText };
  const setters: Record<Part, (s: string) => void> = { day: setDayText, month: setMonthText, year: setYearText };
  const valid: Record<Part, boolean> = { day: day !== null, month: month !== null, year: year !== null };
  const titles: Record<Part, string> = { day: 'Day', month: 'Month', year: 'Year' };

  // Says what's wrong only once the box has something in it.
  let problem = '';
  if (dayText && day === null) problem = 'The day should be a number from 1 to 31.';
  else if (monthText && month === null) problem = 'Pick a month from the list, or type its name or number.';
  else if (yearText.length >= 4 && year === null) problem = `The year should be between ${minYear} and ${maxYear}.`;
  else if (day && month && year && !iso) problem = `${MONTH_NAMES[month - 1]} ${year} has ${daysInMonth(month, year)} days.`;

  const box = (part: Part, placeholder: string, flex: number, numeric: boolean, maxLength: number) => {
    const on = open === part;
    if (pencil) {
      return (
        <View style={{ flex, gap: 6 }}>
          <CarvedLine text={titles[part]} size={13} tone="dark" fontLoaded={fontLoaded} />
          <View style={p.box}>
            <Image source={PENCIL_BOX} style={p.frame} resizeMode="stretch" accessible={false} />
            <View style={[p.paper, on && p.paperOn]} pointerEvents="none" />
            <TextInput
              value={texts[part]}
              onChangeText={(v) => { setters[part](v); setOpen(part); }}
              onFocus={() => setOpen(part)}
              placeholder={placeholder}
              placeholderTextColor={PENCIL_FIELD.hint}
              keyboardType={numeric ? 'number-pad' : 'default'}
              autoCorrect={false}
              autoCapitalize="none"
              maxLength={maxLength}
              accessibilityLabel={`${label}: ${titles[part]}`}
              style={p.input}
            />
            <Pressable onPress={() => setOpen(on ? null : part)} hitSlop={8} accessibilityRole="button"
              accessibilityLabel={`${on ? 'Close' : 'Open'} the ${titles[part].toLowerCase()} list`} style={p.arrow}>
              <Text style={{ color: GRAPHITE.g700, fontSize: 13 }}>{on ? '▲' : '▼'}</Text>
            </Pressable>
          </View>
        </View>
      );
    }
    return (
      <View style={{ flex, gap: 6 }}>
        <Text style={[type.label, { color: t.text2 }]}>{titles[part]}</Text>
        <View style={[s.box, { borderColor: on ? t.primary : t.lineStrong, backgroundColor: t.surface }]}>
          <TextInput
            value={texts[part]}
            onChangeText={(v) => { setters[part](v); setOpen(part); }}
            onFocus={() => setOpen(part)}
            placeholder={placeholder}
            placeholderTextColor={t.text3}
            keyboardType={numeric ? 'number-pad' : 'default'}
            autoCorrect={false}
            autoCapitalize="none"
            maxLength={maxLength}
            accessibilityLabel={`${label}: ${titles[part]}`}
            style={[s.input, { color: t.text }]}
          />
          <Pressable onPress={() => setOpen(on ? null : part)} hitSlop={8} accessibilityRole="button"
            accessibilityLabel={`${on ? 'Close' : 'Open'} the ${titles[part].toLowerCase()} list`} style={s.arrow}>
            <Text style={{ color: t.text2, fontSize: 14 }}>{on ? '▲' : '▼'}</Text>
          </Pressable>
        </View>
      </View>
    );
  };

  const list = open ? filterOptions(options[open], valid[open] ? '' : texts[open]) : [];
  const selected = open === 'day' ? day : open === 'month' ? month : open === 'year' ? year : null;

  return (
    <View style={{ gap: 8 }}>
      <View style={s.row}>
        {box('day', 'DD', 1, true, 2)}
        {box('month', 'Month', 1.3, false, 9)}
        {box('year', 'YYYY', 1.3, true, 4)}
      </View>
      {open && (
        <ScrollView style={[s.list, pencil ? p.list : { borderColor: t.lineStrong, backgroundColor: t.surface }]} nestedScrollEnabled
          keyboardShouldPersistTaps="handled" accessibilityLabel={`${label}: ${titles[open]} list`}>
          <View style={s.grid}>
            {list.map((o) => {
              const on = o.value === selected;
              return (
                <Pressable key={o.value} accessibilityRole="button" accessibilityLabel={`${titles[open]} ${o.label}`}
                  accessibilityState={{ selected: on }}
                  onPress={() => { setters[open](o.label); setOpen(null); }}
                  style={pencil
                    ? [s.item, { borderColor: on ? GRAPHITE.g900 : GRAPHITE.g300 }, on && { backgroundColor: GRAPHITE.g900 }]
                    : [s.item, { borderColor: on ? t.primary : t.lineStrong }, on && { backgroundColor: t.primary }]}>
                  <Text style={[type.body, pencil
                    ? { color: on ? PENCIL_FIELD.paper : GRAPHITE.g900, fontWeight: on ? '700' : '400' }
                    : { color: on ? t.onPrimary : t.text, fontWeight: on ? '700' : '400' }]}>{o.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      )}
      {problem ? (
        pencil ? <PencilNote text={problem} /> : <Text style={[type.bodySmall, { color: t.danger, fontWeight: '600' }]}>{problem}</Text>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  box: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderRadius: 12 },
  input: { flex: 1, minWidth: 0, paddingVertical: 13, paddingLeft: 12, fontSize: 17 },
  arrow: { paddingHorizontal: 10, paddingVertical: 13 },
  list: { maxHeight: 240, borderWidth: 1.5, borderRadius: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: 8 },
  item: { minWidth: 58, paddingVertical: 9, paddingHorizontal: 10, borderRadius: 10, borderWidth: 1, alignItems: 'center' },
});

// The pencil look (reference `.fld.sm`): the hand-drawn small frame, pale paper inside it.
const p = StyleSheet.create({
  box: { height: 48, flexDirection: 'row', alignItems: 'center' },
  frame: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' },
  paper: { position: 'absolute', top: 5, right: 8, bottom: 9, left: 5, borderRadius: 10, backgroundColor: PENCIL_FIELD.paper },
  paperOn: { backgroundColor: 'rgba(226, 233, 214, 0.96)' },
  // position "relative" keeps the box and arrow above the paper on the web (an absolute sibling
  // paints over plain ones there).
  input: {
    position: 'relative', flex: 1, minWidth: 0, height: '100%', paddingLeft: 14, paddingBottom: 4, fontSize: 17, color: PENCIL_FIELD.text,
    ...(Platform.OS === 'web' ? ({ outlineWidth: 0, outlineStyle: 'none' } as object) : null),
  },
  arrow: { position: 'relative', paddingLeft: 4, paddingRight: 14, paddingVertical: 13 },
  list: { borderColor: GRAPHITE.g500, backgroundColor: PENCIL_FIELD.paper },
});
