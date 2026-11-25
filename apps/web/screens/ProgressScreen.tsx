import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components/Guided';
import { StreakCard } from '../components/StreakCard';
import { Card, Icon, Page, Pill } from '../components/ui';
import { radius, type, useTokens } from '../theme';
import { localIsoDate } from '../utils/planEngine';
import { ActivityLog, getActivity } from '../utils/streaks';
import { useUser } from '../utils/UserContext';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const FULL_DAY: Record<string, string> = {
  Mon: 'Monday',
  Tue: 'Tuesday',
  Wed: 'Wednesday',
  Thu: 'Thursday',
  Fri: 'Friday',
  Sat: 'Saturday',
  Sun: 'Sunday',
};

function currentWeekDays(today = new Date()): { short: string; full: string; iso: string; isToday: boolean }[] {
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  const todayIso = localIsoDate(today);
  return WEEKDAYS.map((short, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const iso = localIsoDate(d);
    return { short, full: FULL_DAY[short], iso, isToday: iso === todayIso };
  });
}

export default function ProgressScreen({ navigation }: any) {
  const t = useTokens();
  const insets = useSafeAreaInsets();
  const { plan } = useUser();
  const [log, setLog] = useState<ActivityLog | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => setRefreshKey((k) => k + 1));
    return unsubscribe;
  }, [navigation]);

  useEffect(() => {
    let active = true;
    getActivity()
      .then((activity) => { if (active) setLog(activity); })
      .catch(() => { if (active) setLog(null); });
    return () => { active = false; };
  }, [refreshKey]);

  const schedule = plan?.status === 'plan' ? plan.schedule || [] : [];
  const trainingDays = schedule.map((d) => d.weekday);
  const doneSet = new Set(log?.done ?? []);
  const protectedSet = new Set(log?.protected ?? []);
  const week = currentWeekDays();

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Page padTop={insets.top + 18}>
        <View style={styles.header}>
          <Text style={[type.title, { color: t.text }]}>Progress</Text>
          {plan?.status === 'plan' ? <Pill tone="soft" label={`${plan.days} days a week`} /> : null}
        </View>

        {plan?.status === 'plan' ? (
          <>
            <StreakCard trainingDays={trainingDays} refreshKey={refreshKey} />

            <Card>
              <View style={styles.rowBetween}>
                <Text style={[type.subheading, { color: t.text }]}>This week</Text>
                <Text style={[type.note, { color: t.text3 }]}>Mon – Sun</Text>
              </View>

              {week.map((day, index) => {
                const isDone = doneSet.has(day.iso);
                const isProtected = protectedSet.has(day.iso) && !isDone;
                const plannedSession = schedule.find((s) => s.weekday === day.short);

                let statusText = 'Rest day';
                let badgeBg = t.fill;
                let badgeColor = t.text3;
                let iconName: 'check' | 'shield' | 'calendar' = 'calendar';

                if (isDone) {
                  statusText = plannedSession ? `${plannedSession.name} · Done` : 'Workout done';
                  badgeBg = t.primarySoft;
                  badgeColor = t.primaryText;
                  iconName = 'check';
                } else if (isProtected) {
                  statusText = 'Protected rest day (streak safe)';
                  badgeBg = t.accentSoft;
                  badgeColor = t.accentInk;
                  iconName = 'shield';
                } else if (plannedSession) {
                  statusText = `${plannedSession.name} · ${Math.round(plannedSession.minutes)} min`;
                  badgeBg = day.isToday ? t.primarySoft : t.fill;
                  badgeColor = day.isToday ? t.primaryText : t.text2;
                  iconName = 'calendar';
                }

                return (
                  <View
                    key={day.iso}
                    style={[styles.dayRow, { borderTopColor: t.line }, index === 0 && { borderTopWidth: 0, paddingTop: 0 }]}
                  >
                    <View style={[styles.iconBox, { backgroundColor: badgeBg }]}>
                      <Icon name={iconName} color={badgeColor} size={16} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[type.bodySmall, { color: day.isToday ? t.primaryText : t.text, fontWeight: '600' }]}>
                        {day.isToday ? `Today (${day.full})` : day.full}
                      </Text>
                      <Text style={[type.note, { color: t.text2 }]}>{statusText}</Text>
                    </View>
                  </View>
                );
              })}
            </Card>
          </>
        ) : (
          <Card>
            <Text style={[type.heading, { color: t.text }]}>No workout plan yet</Text>
            <Text style={[type.bodySmall, { color: t.text2 }]}>
              Answer a few quick questions with Ayo to get your safe home plan and start tracking your streak.
            </Text>
            <Button label="Start setup" onPress={() => navigation.navigate('Onboarding')} />
          </Card>
        )}
      </Page>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  dayRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 10, borderTopWidth: 1 },
  iconBox: { width: 32, height: 32, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
});