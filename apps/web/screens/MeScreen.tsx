import React, { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AvatarLook } from '../components/Avatar';
import { ProfilePicture } from '../components/ProfilePicture';
import { Button, OptionCard } from '../components/Guided';
import { Card, Eyebrow, Icon, Note, Page, Pill, RowLink } from '../components/ui';
import { type, useTokens } from '../theme';
import { getData, STORAGE_KEYS } from '../utils/storage';
import { useUser } from '../utils/UserContext';
import {
  DEFAULT_REMINDER_SETTINGS,
  loadReminderSettings,
  notificationPermissionDenied,
  ReminderSettings,
  requestReminderPermission,
  rescheduleReminders,
  saveReminderSettings,
} from '../utils/reminders';
import { useCommunityNews, useCommunityOpen } from '../utils/community';
import { countryName } from '../utils/leaderboard';
import { useProfile } from '../utils/profile';
import { turnNews, useNews } from '../utils/news';

const LEVEL_NAME: Record<string, string> = { g: 'Gentle', m: 'Moderate', c: 'Challenging' };

function sentence(text: string): string {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

export default function MeScreen({ navigation }: any) {
  const t = useTokens();
  const insets = useSafeAreaInsets();
  const { answers, plan, accessToken, accountUser, userId } = useUser();
  const { profile, picture } = useProfile(userId, accessToken);
  const [look, setLook] = useState<AvatarLook | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [reminderSettings, setReminderSettings] = useState<ReminderSettings>({ ...DEFAULT_REMINDER_SETTINGS });
  const [permissionDenied, setPermissionDenied] = useState(false);

  const news = useNews();
  const communityOpen = useCommunityOpen();
  const waiting = useCommunityNews(refreshKey);
  const toggleNews = async () => {
    if (accessToken) setPermissionDenied(!(await turnNews(!news.on, accessToken)));
  };

  const toggleReminder = async (key: keyof ReminderSettings) => {
    const next = { ...reminderSettings, [key]: !reminderSettings[key] };
    if (next[key] && !(await requestReminderPermission().catch(() => false))) {
      setPermissionDenied(true);
      return;
    }
    await saveReminderSettings(next).catch(() => {});
    setReminderSettings(next);
    setPermissionDenied(await notificationPermissionDenied().catch(() => false));
    await rescheduleReminders().catch(() => {});
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => setRefreshKey((k) => k + 1));
    return unsubscribe;
  }, [navigation]);

  useEffect(() => {
    getData<AvatarLook>(STORAGE_KEYS.AVATAR)
      .then(setLook)
      .catch(() => setLook(null));
  }, [refreshKey]);

  useEffect(() => {
    let active = true;
    Promise.all([
      loadReminderSettings().catch(() => ({ ...DEFAULT_REMINDER_SETTINGS })),
      notificationPermissionDenied().catch(() => false),
    ]).then(([settings, denied]) => {
      if (active) {
        setReminderSettings(settings);
        setPermissionDenied(denied);
      }
    });
    return () => { active = false; };
  }, [refreshKey]);

  const nickname = answers?.nickname?.trim() || 'Your profile';

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Page padTop={insets.top + 18}>
        <Text style={[type.title, { color: t.text }]}>Me</Text>

        <Card>
          <View style={styles.profileRow}>
            <ProfilePicture picture={picture} look={look} size={64} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[type.heading, { color: t.text }]}>{nickname}</Text>
              <Text style={[type.note, { color: t.text3 }]}>
                {profile?.state ? `${profile.state}, Nigeria` : profile?.country ? countryName(profile.country) : 'Your avatar never changes body shape.'}
              </Text>
            </View>
          </View>
          {accessToken ? <Button ghost label="Edit my profile" onPress={() => navigation.navigate('Profile')} /> : null}
        </Card>

        {accessToken && accountUser ? (
          <RowLink
            icon="lock"
            iconBg={t.primarySoft}
            iconColor={t.primary}
            title={accountUser.email}
            sub="Private progress photos · Synced to your account"
            onPress={() => navigation.navigate('Account')}
          />
        ) : (
          <RowLink
            icon="lock"
            iconBg={t.accentSoft}
            iconColor={t.accentInk}
            title="Sign in or create an account"
            sub="Save private progress photos and sign in on another phone"
            onPress={() => navigation.navigate('Account')}
          />
        )}

        {communityOpen ? (
          <RowLink
            icon="star"
            iconBg={t.primarySoft}
            iconColor={t.primary}
            title={waiting.notices || waiting.comments ? 'Community ●' : 'Community'}
            label={`Community. ${waiting.notices ? 'A message from our moderators' : waiting.comments ? 'New comments on your posts' : 'Share your workouts and cheer others on'}`}
            sub={waiting.notices ? 'A message from our moderators' : waiting.comments ? (waiting.comments === 1 ? '1 new comment on your posts' : `${waiting.comments} new comments on your posts`) : 'Share your workouts and cheer others on'}
            onPress={() => navigation.navigate('Community')}
          />
        ) : null}

        {plan && plan.status === 'plan' ? (
          <Card>
            <Text style={[type.subheading, { color: t.text }]}>Your plan</Text>
            <View style={styles.pills}>
              <Pill tone="soft" label={`${LEVEL_NAME[String(plan.level)] || plan.level} level`} />
              <Pill label={`${plan.days} days a week`} />
              {plan.family ? <Pill label={String(plan.family)} /> : null}
              {plan.focus_mode ? <Pill label={`Focus: ${String(plan.focus_mode).replace('_', ' ')}`} /> : null}
            </View>
            <Text style={[type.bodySmall, { color: t.text2 }]}>
              {sentence(plan.why?.join(' · ') || plan.notes?.[0] || 'Your personal plan is ready.')}
            </Text>
            {plan.notes && plan.notes.length > 0 ? (
              <View style={{ gap: 6 }}>
                <Eyebrow>Plan and safety notes</Eyebrow>
                {plan.notes.map((n: string, idx: number) => (
                  <Text key={idx} style={[type.note, { color: t.text2 }]}>• {n}</Text>
                ))}
              </View>
            ) : null}
          </Card>
        ) : plan ? (
          <Card>
            <Text style={[type.subheading, { color: t.text }]}>Your plan is on hold</Text>
            <Text style={[type.bodySmall, { color: t.text2 }]}>{plan.message}</Text>
          </Card>
        ) : (
          <Card>
            <Text style={[type.subheading, { color: t.text }]}>No workout plan yet</Text>
            <Text style={[type.bodySmall, { color: t.text2 }]}>
              Answer a few questions with Fola to build a safe plan for your space and week.
            </Text>
            <Button label="Let's start" onPress={() => navigation.navigate('Onboarding')} />
          </Card>
        )}

        <Card>
          <Text style={[type.subheading, { color: t.text }]}>Reminders</Text>
          {Platform.OS === 'web' ? (
            <Text style={[type.bodySmall, { color: t.text2 }]}>Reminders and news alerts work in the phone app.</Text>
          ) : (
            <>
              <OptionCard
                title="Morning encouragement"
                tag={reminderSettings.morning ? 'On' : 'Off'}
                selected={reminderSettings.morning}
                icon={<Icon name="clock" color={t.primary} size={18} />}
                onPress={() => toggleReminder('morning')}
              />
              <OptionCard
                title="Check-in and workout reminder"
                tag={reminderSettings.checkin ? 'On' : 'Off'}
                selected={reminderSettings.checkin}
                icon={<Icon name="clock" color={t.primary} size={18} />}
                onPress={() => toggleReminder('checkin')}
              />
              <OptionCard
                title="News from Grove"
                tag={news.on ? 'On' : 'Off'}
                selected={news.on}
                icon={<Icon name="clock" color={t.primary} size={18} />}
                onPress={toggleNews}
              />
              {permissionDenied ? (
                <Note tone="warn">Notifications are off in your phone's settings.</Note>
              ) : null}
            </>
          )}
          <Note tone="info" icon="clock">Reminders come every day at 8:00 am, your time. News comes now and then.</Note>
        </Card>

        {answers && plan ? (
          <RowLink
            icon="swap"
            iconBg={t.accentSoft}
            iconColor={t.accentInk}
            title="Change my days, time or equipment"
            sub="Where you train, equipment, quiet, days and minutes"
            onPress={() => navigation.navigate('WhereAndWhen', { edit: true })}
          />
        ) : null}

        <RowLink
          icon="person"
          iconBg={t.primarySoft}
          iconColor={t.primary}
          title="Change my avatar"
          sub="Pick your skin tone and hairstyle"
          onPress={() => navigation.navigate('ChangeAvatar')}
        />

        <RowLink
          icon="redo"
          iconBg={t.accentSoft}
          iconColor={t.accentInk}
          title="Retake the questionnaire"
          sub="Update your health check, goals, days or equipment"
          onPress={() => navigation.navigate('Onboarding')}
        />

        {accessToken ? (
          <RowLink
            icon="star"
            iconBg={t.primarySoft}
            iconColor={t.primary}
            title="Tell us what you think"
            sub="Feedback, an idea, or a problem"
            onPress={() => navigation.navigate('Feedback')}
          />
        ) : null}
      </Page>
    </View>
  );
}

const styles = StyleSheet.create({
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});