import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { type, useTokens } from '../theme';
import { MONTH_LABELS, daysInMonth, fromIso, keepDay, toIso, yearOptions } from '../utils/datePicker';

// A date picker with three scroll lists (day, month, year), the same on the web and on phones.
// You can scroll straight to any year instead of paging back month by month.
// It reports an ISO date (YYYY-MM-DD) once day, month and year are all picked, and '' before that.
export function DatePicker({ value, onChange, minYear, maxYear, newestYearFirst = true, label }: {
  value: string;
  onChange: (iso: string) => void;
  minYear: number;
  maxYear: number;
  newestYearFirst?: boolean;
  label: string;
}) {
  const t = useTokens();
  const start = fromIso(value);
  const [day, setDay] = useState<number | null>(start.day);
  const [month, setMonth] = useState<number | null>(start.month);
  const [year, setYear] = useState<number | null>(start.year);

  useEffect(() => {
    const iso = toIso(year, month, day);
    if (iso !== value) onChange(iso);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day, month, year]);

  const days = Array.from({ length: daysInMonth(month, year) }, (_, i) => i + 1);
  const months = MONTH_LABELS.map((m, i) => ({ n: i + 1, label: m }));
  const years = yearOptions(minYear, maxYear, newestYearFirst);

  const column = (title: string, items: { key: number; label: string }[], selected: number | null, pick: (n: number) => void, flex: number) => (
    <View style={{ flex, gap: 6 }}>
      <Text style={[type.label, { color: t.text2, textAlign: 'center' }]}>{title}</Text>
      <ScrollView style={[s.list, { borderColor: t.lineStrong, backgroundColor: t.surface }]} nestedScrollEnabled
        accessibilityLabel={`${label}: ${title}`} showsVerticalScrollIndicator>
        {items.map((it) => {
          const on = it.key === selected;
          return (
            <Pressable key={it.key} onPress={() => pick(it.key)} accessibilityRole="button" accessibilityLabel={`${title} ${it.label}`}
              accessibilityState={{ selected: on }}
              style={[s.row, on && { backgroundColor: t.primary }]}>
              <Text style={[type.body, { color: on ? t.onPrimary : t.text, fontWeight: on ? '700' : '400', textAlign: 'center' }]}>{it.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );

  return (
    <View style={s.wrap}>
      {column('Day', days.map((d) => ({ key: d, label: String(d) })), day, setDay, 1)}
      {column('Month', months.map((m) => ({ key: m.n, label: m.label })), month, (m) => { setMonth(m); setDay((d) => keepDay(d, m, year)); }, 1.2)}
      {column('Year', years.map((y) => ({ key: y, label: String(y) })), year, (y) => { setYear(y); setDay((d) => keepDay(d, month, y)); }, 1.3)}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flexDirection: 'row', gap: 8 },
  list: { height: 220, borderWidth: 1.5, borderRadius: 12 },
  row: { paddingVertical: 10, paddingHorizontal: 6, borderRadius: 8, marginHorizontal: 4, marginVertical: 1 },
});
