// Another member's profile, opened by tapping them on the leaderboard (owner, 18 Dec 2026). It shows only
// what they chose to show, and is where someone reports it. New wording is a draft for the owner's OK.
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import { AUTH_FONT, ChoiceChip, GlassSheet, LiquidButton, Note, TextLink, UI2 } from './ui2';
import { countryName, fetchPerson, initials, reportMember, type MemberProfile, type ReportKind } from '../utils/leaderboard';
import { fetchPicture } from '../utils/profile';

const KIND: Record<ReportKind, string> = { nickname: 'Nickname', picture: 'Picture', bio: 'Bio' };
const problem = (err: unknown) => (err instanceof Error ? err.message : 'That did not work. Please try again.');

export function MemberSheet({ token, memberId, reportNow = false, onClose, onReported }: {
  token: string;
  memberId: string | null;
  /** Opened with press and hold: straight to "Report". */
  reportNow?: boolean;
  onClose: () => void;
  onReported: () => void;
}) {
  const [person, setPerson] = useState<MemberProfile | null>(null);
  const [picture, setPicture] = useState<string | null>(null);
  const [reporting, setReporting] = useState(false);
  const [kind, setKind] = useState<ReportKind | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPerson(null);
    setPicture(null);
    setReporting(reportNow);
    setKind(null);
    setError(null);
    if (!memberId) return;
    let active = true;
    fetchPerson(token, memberId).then(
      async (next) => {
        if (!active) return;
        setPerson(next);
        const image = next.photo ? await fetchPicture(`/v1/leaderboard/people/${memberId}/photo`, token) : null;
        if (active) setPicture(image);
      },
      (err) => { if (active) setError(problem(err)); },
    );
    return () => { active = false; };
  }, [memberId, reportNow, token]);

  const can: ReportKind[] = person && !person.you
    ? [...(person.nickname ? ['nickname' as const] : []), ...(person.photo ? ['picture' as const] : []), ...(person.bio ? ['bio' as const] : [])]
    : [];
  const chosen = kind ?? (can.length === 1 ? can[0] : null);

  const report = async () => {
    if (!memberId || !chosen || busy) return;
    setBusy(true);
    setError(null);
    try {
      await reportMember(token, memberId, chosen);
      onReported();
    } catch (err) {
      setError(problem(err));
    } finally {
      setBusy(false);
    }
  };

  const name = person?.nickname ?? 'Reported nickname';
  return (
    <GlassSheet visible={!!memberId} title={reporting ? 'What do you want to report?' : person ? (person.you ? 'How others see you' : name) : 'Profile'} onClose={onClose}>
      {error ? <View style={{ marginBottom: 14 }}><Note text={error} /></View> : null}
      {!person ? (error ? null : <ActivityIndicator color={UI2.accent} accessibilityLabel="Loading" style={{ marginVertical: 24 }} />) : reporting ? (
        <>
          <View style={styles.chips}>
            {can.map((k) => <ChoiceChip key={k} label={KIND[k]} selected={chosen === k} disabled={busy} onPress={() => setKind(k)} />)}
          </View>
          <Text style={[styles.body, { marginTop: 14 }]}>You won't see it any more, and {name} won't know it was you. A person on our team checks it.</Text>
          <View style={{ height: 16 }} />
          <LiquidButton label="Report" onPress={report} busy={busy} disabled={!chosen} />
        </>
      ) : (
        <View style={{ alignItems: 'center' }}>
          {picture ? (
            <Image source={{ uri: picture }} accessibilityLabel={`${name}'s picture`} style={styles.picture} />
          ) : (
            <View style={[styles.picture, styles.badge]}><Text style={styles.badgeText}>{person.nickname ? initials(person.nickname) : '?'}</Text></View>
          )}
          {person.you ? <Text style={styles.name}>{name}</Text> : null}
          <Text style={styles.small}>
            {[countryName(person.country), person.streak ? `Streak: ${person.streak}` : '', `On the leaderboard since ${new Date(person.joined * 1000).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}`].filter(Boolean).join(' · ')}
          </Text>
          {person.bio ? <Text style={[styles.body, { marginTop: 14, textAlign: 'center' }]}>{person.bio}</Text> : null}
          {!person.you && can.length > 0 ? <View style={{ marginTop: 10 }}><TextLink align="center" label="Report" onPress={() => setReporting(true)} /></View> : null}
        </View>
      )}
    </GlassSheet>
  );
}

const styles = StyleSheet.create({
  picture: { width: 112, height: 112, borderRadius: 56 },
  badge: { alignItems: 'center', justifyContent: 'center', backgroundColor: UI2.infoBg },
  badgeText: { fontFamily: AUTH_FONT.display, fontSize: 34, fontWeight: '700', color: UI2.accent },
  name: { marginTop: 12, fontFamily: AUTH_FONT.display, fontSize: 20, fontWeight: '700', color: UI2.ink },
  small: { marginTop: 10, textAlign: 'center', fontFamily: AUTH_FONT.sans, fontSize: 13, lineHeight: 19, color: UI2.ink2 },
  body: { fontFamily: AUTH_FONT.sans, fontSize: 15, lineHeight: 22, color: UI2.ink },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
