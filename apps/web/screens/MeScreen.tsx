import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar, AvatarLook } from '../components/Avatar';
import { Button } from '../components/Guided';
import { Card, Eyebrow, Page, Pill, RowLink } from '../components/ui';
import { type, useTokens } from '../theme';
import { localIsoDate } from '../utils/planEngine';
import { getData, STORAGE_KEYS } from '../utils/storage';
import { useUser } from '../utils/UserContext';
import { weekKeyForDate } from '../utils/weeklyReview';

const LEVEL_NAME: Record<string, string> = { g: 'Gentle', m: 'Moderate', c: 'Challenging' };

function sentence(text: string): string {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

export default function MeScreen({ navigation }: any) {
  const t = useTokens();
  const insets = useSafeAreaInsets();
  const { answers, plan } = useUser();
  const [look, setLook] = useState<AvatarLook | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => setRefreshKey((k) => k + 1));
    return unsubscribe;
  }, [navigation]);

  useEffect(() => {
    getData<AvatarLook>(STORAGE_KEYS.AVATAR)
      .then(setLook)
      .catch(() => setLook(null));
  }, [refreshKey]);

  const nickname = answers?.nickname?.trim() || 'Your profile';

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Page padTop={insets.top + 18}>
        <Text style={[type.title, { color: t.text }]}>Me</Text>

        <Card>
          <View style={styles.profileRow}>
            <Avatar look={look} size={64} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[type.heading, { color: t.text }]}>{nickname}</Text>
              <Text style={[type.note, { color: t.text3 }]}>
                Your avatar never changes body shape.
              </Text>
            </View>
          </View>
        </Card>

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
              Answer a few questions with Ayo to build a safe plan for your space and week.
            </Text>
            <Button label="Let's start" onPress={() => navigation.navigate('Onboarding')} />
          </Card>
        )}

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

        {__DEV__ ? (
          <RowLink
            icon="calendar"
            iconBg={t.warningSoft}
            iconColor={t.warning}
            title="Dev: open weekly review"
            sub="Tap through the review now (marks this week reviewed)"
            onPress={() => navigation.navigate('WeeklyReview', {
              weekKey: weekKeyForDate(localIsoDate()),
              reason: 'week_ended',
            })}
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