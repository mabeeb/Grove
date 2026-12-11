import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { type, useTokens, type Tokens } from '../theme';
import {
  MONTH_LABELS, MONTH_NAMES, daysInMonth, filterOptions, fromIso, parseDay, parseMonth, parseYear, toIso, yearOptions,
} from '../utils/datePicker';

type Part = 'day' | 'month' | 'year';
type Option = { value: number; label: string; search?: string[] };

// A date entry with three boxes: day, month and year. Type into a box, or tap its arrow
// (or the box) to open a list and pick. Typing also narrows the list ("199" shows the 1990s).
// The same on the web and on phones, with no extra packages.
// It reports an ISO date (YYYY-MM-DD) once all three make a real day, and '' before that.

export function DatePicker({ value, onChange, minYear, maxYear, newestYearFirst = true, label, tint }: {
  value: string;
  onChange: (iso: string) => void;
  minYear: number;
  maxYear: number;
  newestYearFirst?: boolean;
  label: string;
  /** Colours to use instead of the app's (the signed-out pages' teal, 11 Dec 2026). */
  tint?: Partial<Tokens>;
}) {
  const base = useTokens();
  const t = tint ? { ...base, ...tint } : base;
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
        <ScrollView style={[s.list, { borderColor: t.lineStrong, backgroundColor: t.surface }]} nestedScrollEnabled
          keyboardShouldPersistTaps="handled" accessibilityLabel={`${label}: ${titles[open]} list`}>
          <View style={s.grid}>
            {list.map((o) => {
              const on = o.value === selected;
              return (
                <Pressable key={o.value} accessibilityRole="button" accessibilityLabel={`${titles[open]} ${o.label}`}
                  accessibilityState={{ selected: on }}
                  onPress={() => { setters[open](o.label); setOpen(null); }}
                  style={[s.item, { borderColor: on ? t.primary : t.lineStrong }, on && { backgroundColor: t.primary }]}>
                  <Text style={[type.body, { color: on ? t.onPrimary : t.text, fontWeight: on ? '700' : '400' }]}>{o.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      )}
      {problem ? (
        <Text style={[type.bodySmall, { color: t.danger, fontWeight: '600' }]}>{problem}</Text>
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
