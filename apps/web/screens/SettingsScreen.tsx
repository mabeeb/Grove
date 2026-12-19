import React, { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { AppPage, AUTH_FONT, Card, ChoiceChip, ListRow, Note, PageHeader, Toggle, UI2 } from '../components/ui2';
import { turnNews, useNews } from '../utils/news';
import {
  DEFAULT_REMINDER_SETTINGS, hourText, loadReminderSettings, notificationPermissionDenied, REMINDER_HOURS, requestReminderPermission, rescheduleReminders,
  saveReminderSettings, type ReminderSettings,
} from '../utils/reminders';
import { REST_CHOICES, timerEnded, useSettings } from '../utils/settings';
import { useUser } from '../utils/UserContext';

const PHONE = Platform.OS !== 'web';

/** Me › Settings (item 9). Every switch here changes something. New wording is a draft for the owner. */
export default function SettingsScreen({ navigation }: any) {
  const { accessToken } = useUser();
  const [settings, change] = useSettings();
  const news = useNews();
  const [reminders, setReminders] = useState<ReminderSettings>({ ...DEFAULT_REMINDER_SETTINGS });
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    void loadReminderSettings().then(setReminders).catch(() => {});
    void notificationPermissionDenied().then(setDenied).catch(() => {});
  }, []);

  const save = async (part: Partial<ReminderSettings>) => {
    const next = { ...reminders, ...part };
    if ((part.morning || part.checkin) && !(await requestReminderPermission().catch(() => false))) {
      setDenied(true);
      return;
    }
    setReminders(next);
    await saveReminderSettings(next).catch(() => {});
    await rescheduleReminders().catch(() => {});
    setDenied(await notificationPermissionDenied().catch(() => false));
  };

  const row = (title: string, line: string, value: boolean, set: (on: boolean) => void, last = false) => (
    <ListRow title={title} line={line} chevron={false} divider={!last} right={<Toggle value={value} onValueChange={set} label={title} />} />
  );

  return (
    <AppPage hasTabBar={false} header={<PageHeader variant="inner" title="Settings" onBack={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Home'))} />}>
      <Card>
        <Text style={styles.title} accessibilityRole="header">During a workout</Text>
        <Text style={styles.label}>Rest between sets</Text>
        <View style={styles.chips}>
          {REST_CHOICES.map((s) => <ChoiceChip key={s} label={`${s} sec`} accessibilityLabel={`Rest ${s} seconds`} selected={settings.rest === s} onPress={() => change({ rest: s })} />)}
        </View>
        <Text style={styles.small}>A longer rest makes your workout a little longer. You can always start the next set early.</Text>
        {row('Say it when a timer ends', 'So you can put your phone down', settings.speak, (speak) => { change({ speak }); if (speak) timerEnded({ shake: false, speak }, 'Rest is over.'); })}
        {PHONE ? row('Shake when a timer ends', 'Works with the sound off', settings.shake, (shake) => { change({ shake }); if (shake) timerEnded({ shake, speak: false }, ''); }) : null}
        {row('Keep the screen on', 'During a workout', settings.awake, (awake) => change({ awake }), true)}
      </Card>

      <Card>
        <Text style={styles.title} accessibilityRole="header">Reminders</Text>
        {PHONE ? (
          <>
            {row('Morning encouragement', 'A tip for your day', reminders.morning, (morning) => void save({ morning }))}
            {row('Check-in and workout reminder', 'What is planned today', reminders.checkin, (checkin) => void save({ checkin }))}
            {row('News from Grove', 'Now and then', news.on, (on) => { if (accessToken) void turnNews(on, accessToken).then((ok) => setDenied(!ok)); }, true)}
            {denied ? <Note text="Notifications are off in your phone's settings." /> : null}
          </>
        ) : (
          <Text style={styles.small}>Reminders and news alerts work in the phone app.</Text>
        )}
        <Text style={[styles.label, { marginTop: 8 }]}>Morning time</Text>
        <View style={styles.chips}>
          {REMINDER_HOURS.map((h) => <ChoiceChip key={h} label={hourText(h)} selected={(reminders.hour ?? 8) === h} onPress={() => void save({ hour: h })} />)}
        </View>
        <Text style={styles.small}>Your reminders come at this time, and from then on Grove greets you with today's plan.</Text>
      </Card>
    </AppPage>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: AUTH_FONT.sans, fontSize: 17, lineHeight: 23, fontWeight: '700', color: UI2.ink, marginBottom: 6 },
  label: { fontFamily: AUTH_FONT.sans, fontSize: 15, lineHeight: 20, fontWeight: '700', color: UI2.ink, marginBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  small: { fontFamily: AUTH_FONT.sans, fontSize: 13, lineHeight: 19, color: UI2.ink2, marginTop: 8 },
});
