import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Flame } from '../components/Guided';
import {
  AppPage,
  AUTH_FONT,
  Card,
  ChoiceChip,
  Field,
  GlassSheet,
  LiquidButton,
  Note,
  PageHeader,
  Segmented,
  TextLink,
  UI2,
} from '../components/ui2';
import {
  Board,
  countryName,
  fetchBoard,
  fetchMembership,
  findCountries,
  initials,
  LeaderboardResult,
  LeaderboardRow,
  leaveLeaderboard,
  Membership,
  ordinal,
  Period,
  QUICK_COUNTRIES,
  reportNickname,
  saveMembership,
  withCommas,
} from '../utils/leaderboard';
import { useAppConfig } from '../utils/appConfig';
import { useUser } from '../utils/UserContext';

// Draft wording (18 Dec 2026), waiting for the owner's OK.
const NOTICES = {
  nickname_reset: 'Your nickname broke our rules, so we changed it. You can pick a new one below.',
  hidden: "You're hidden from the leaderboard for now. Only you can see your place.",
};

const problem = (err: unknown) => (err instanceof Error ? err.message : 'Could not load the leaderboard. Please try again.');

/**
 * Progress › Points › Leaderboard (owner, 18 Dec 2026: in Progress). Adults only and opt-in: the Join
 * page first, then My group, the person's country and Everyone. Words from JoinLeaderboard.dc.html,
 * Leaderboard.dc.html and LeaderboardState.dc.html; new or changed words are drafts for the owner.
 */
export default function LeaderboardScreen({ navigation }: any) {
  const { accessToken } = useUser();
  const [membership, setMembership] = useState<Membership | null>(null);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!accessToken) return;
    setError(null);
    fetchMembership(accessToken).then(setMembership, (err) => setError(problem(err)));
  }, [accessToken]);
  useEffect(load, [load]);

  if (!accessToken) return <View style={{ flex: 1, backgroundColor: UI2.bg }} />;
  const goBack = () => navigation.goBack();

  if (!membership) {
    return (
      <AppPage hasTabBar={false} header={<PageHeader variant="inner" title="Leaderboard" onBack={goBack} />}>
        {error ? (
          <Card>
            <Note text={error} />
            <View style={{ height: 14 }} />
            <LiquidButton label="Try again" onPress={load} />
          </Card>
        ) : (
          <ActivityIndicator color={UI2.accent} accessibilityLabel="Loading" />
        )}
      </AppPage>
    );
  }
  if (!membership.member || editing) {
    return (
      <JoinPage
        key={editing ? 'edit' : 'join'}
        token={accessToken}
        membership={membership}
        onBack={editing ? () => setEditing(false) : goBack}
        onSaved={(next) => {
          setMembership(next);
          setEditing(false);
        }}
        onLeft={goBack}
      />
    );
  }
  return (
    <BoardPage
      token={accessToken}
      country={membership.member.country}
      notice={membership.notice ? NOTICES[membership.notice] : null}
      onBack={goBack}
      onEdit={() => setEditing(true)}
      onHowPointsWork={goBack}
    />
  );
}

/** "Join the leaderboard?", and later the same page to change the nickname or country, or to leave. */
function JoinPage({ token, membership, onBack, onSaved, onLeft }: {
  token: string;
  membership: Membership;
  onBack: () => void;
  onSaved: (next: Membership) => void;
  onLeft: () => void;
}) {
  const member = membership.member;
  const [nickname, setNickname] = useState(member?.nickname ?? membership.suggested_nickname);
  const [country, setCountry] = useState<string | null>(member?.country ?? null);
  const [other, setOther] = useState(false);
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState<'save' | 'leave' | null>(null);
  const [sureToLeave, setSureToLeave] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const chips = country && !QUICK_COUNTRIES.includes(country) ? [...QUICK_COUNTRIES, country] : QUICK_COUNTRIES;

  const run = async (what: 'save' | 'leave', work: () => Promise<void>) => {
    if (busy) return;
    Keyboard.dismiss();
    setError(null);
    setBusy(what);
    try {
      await work();
    } catch (err) {
      setError(problem(err));
      setBusy(null);
    }
  };

  return (
    <AppPage
      hasTabBar={false}
      glow="right"
      header={
        <PageHeader
          variant="inner"
          title={member ? 'Your leaderboard name' : 'Join the leaderboard?'}
          subtitle={member ? undefined : 'Compete with everyone, and in your country if you like. Every week is a fresh start.'}
          onBack={onBack}
        />
      }
    >
      {member ? null : (
        <Card style={{ gap: 8 }}>
          <Text style={styles.body}>
            <Text style={styles.strong}>Others see: </Text>your nickname, initials, points and streak, and your country if you pick one
          </Text>
          <Text style={styles.body}>
            <Text style={styles.strong}>Never shown: </Text>your age, gender, level, plan, health answers or photo
          </Text>
          <Text style={styles.small}>For ages 18 and over for now</Text>
        </Card>
      )}
      <Card>
        <Field
          label="Nickname"
          value={nickname}
          onChangeText={(v) => {
            setNickname(v);
            setError(null);
          }}
          maxLength={20}
          autoCapitalize="none"
          returnKeyType="done"
          editable={!busy}
        />
        <Text style={[styles.small, { marginTop: 8 }]}>Nicknames are checked, and anyone can report a rude one.</Text>
        <Text style={[styles.label, { marginTop: 20 }]}>Where do you live? (optional)</Text>
        <View style={styles.chips}>
          {chips.map((code) => (
            <ChoiceChip
              key={code}
              label={countryName(code)}
              selected={country === code}
              disabled={!!busy}
              onPress={() => setCountry(country === code ? null : code)}
            />
          ))}
          <ChoiceChip label="Another country" selected={other} disabled={!!busy} onPress={() => setOther((v) => !v)} />
        </View>
        {other ? (
          <View style={{ marginTop: 14 }}>
            <Field label="Country" value={search} onChangeText={setSearch} autoCapitalize="words" editable={!busy} />
            <View style={styles.chips}>
              {findCountries(search).map((c) => (
                <ChoiceChip
                  key={c.code}
                  label={c.name}
                  selected={country === c.code}
                  onPress={() => {
                    setCountry(c.code);
                    setOther(false);
                    setSearch('');
                  }}
                />
              ))}
            </View>
          </View>
        ) : null}
        <Text style={[styles.small, { marginTop: 10 }]}>
          Shown next to your nickname and used for the country board. Change or remove it any time.
        </Text>
        {error ? <View style={{ marginTop: 14 }}><Note text={error} /></View> : null}
        <View style={{ height: 18 }} />
        <LiquidButton
          label={member ? 'Save' : 'Join'}
          busy={busy === 'save'}
          disabled={busy === 'leave'}
          onPress={() => run('save', async () => onSaved(await saveMembership(token, nickname, country)))}
        />
        {member ? null : <LiquidButton label="Not now" variant="glass" onPress={onBack} disabled={!!busy} style={{ marginTop: 10 }} />}
      </Card>
      {member ? (
        <Card>
          <Text style={styles.body}>Leaving takes you off every board. Your points stay yours.</Text>
          <View style={{ height: 12 }} />
          <LiquidButton
            label={sureToLeave ? 'Yes, leave' : 'Leave the leaderboard'}
            variant="glass"
            busy={busy === 'leave'}
            disabled={busy === 'save'}
            onPress={() => {
              if (!sureToLeave) {
                setSureToLeave(true);
                return;
              }
              void run('leave', async () => {
                await leaveLeaderboard(token);
                onLeft();
              });
            }}
          />
        </Card>
      ) : null}
    </AppPage>
  );
}

function BoardPage({ token, country, notice, onBack, onEdit, onHowPointsWork }: {
  token: string;
  country: string | null;
  notice: string | null;
  onBack: () => void;
  onEdit: () => void;
  onHowPointsWork: () => void;
}) {
  const { rankings } = useAppConfig(); // off: only "My group" (admin, Settings)
  const [chosen, setBoard] = useState<Board>('group');
  const board: Board = rankings ? chosen : 'group';
  const [period, setPeriod] = useState<Period>('week');
  const [result, setResult] = useState<LeaderboardResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reporting, setReporting] = useState<LeaderboardRow | null>(null);
  const [reportState, setReportState] = useState<{ busy: boolean; error: string | null }>({ busy: false, error: null });
  const latest = useRef(0);
  const needsCountry = board === 'country' && !country;

  const load = useCallback(() => {
    const mine = ++latest.current; // a slow answer for a board that's no longer open is dropped
    setError(null);
    if (board === 'country' && !country) {
      setResult(null);
      return;
    }
    fetchBoard(token, board, board === 'group' ? 'week' : period).then(
      (next) => { if (latest.current === mine) setResult(next); },
      (err) => {
        if (latest.current !== mine) return;
        setResult(null);
        setError(problem(err));
      },
    );
  }, [board, country, period, token]);
  useEffect(() => {
    load();
    return () => { latest.current += 1; };
  }, [load]);

  const shown = result && result.board === board && (board === 'group' || result.period === period) ? result : null;
  const when = period === 'week' ? 'this week' : 'this month';

  const report = async () => {
    if (!reporting || reportState.busy) return;
    setReportState({ busy: true, error: null });
    try {
      await reportNickname(token, reporting.id);
      setReporting(null);
      setReportState({ busy: false, error: null });
      load();
    } catch (err) {
      setReportState({ busy: false, error: problem(err) });
    }
  };

  return (
    <AppPage hasTabBar={false} header={<PageHeader variant="inner" title="Leaderboard" onBack={onBack} />}>
      {notice ? <Note kind="info" text={notice} /> : null}
      {rankings ? (
        <Segmented
          accessibilityLabel="Which board"
          options={[
            { value: 'group' as Board, label: 'My group' },
            { value: 'country' as Board, label: countryName(country) || 'My country' },
            { value: 'everyone' as Board, label: 'Everyone' },
          ]}
          value={board}
          onChange={setBoard}
        />
      ) : null}
      {board === 'group' || needsCountry ? null : (
        <View style={[styles.chips, { marginTop: 0 }]}>
          <ChoiceChip label="This week" selected={period === 'week'} onPress={() => setPeriod('week')} />
          <ChoiceChip label="This month" selected={period === 'month'} onPress={() => setPeriod('month')} />
        </View>
      )}

      {needsCountry ? (
        <Card>
          <Text style={styles.body}>Choose a country to see its board.</Text>
          <View style={{ height: 12 }} />
          <LiquidButton label="Choose a country" onPress={onEdit} />
        </Card>
      ) : error ? (
        <Card>
          <Note text={error} />
          <View style={{ height: 14 }} />
          <LiquidButton label="Try again" onPress={load} />
        </Card>
      ) : !shown ? (
        <ActivityIndicator color={UI2.accent} accessibilityLabel="Loading" style={{ marginTop: 24 }} />
      ) : (
        <>
          {board === 'group' ? (
            <Text style={styles.small}>
              Your group: {shown.people} {shown.people === 1 ? 'person' : 'people'} · Resets Monday 00:00 WAT
            </Text>
          ) : (
            <Card>
              <Text style={styles.small}>Your rank {board === 'country' ? `in ${countryName(shown.country)}` : 'with everyone'}</Text>
              <Text style={styles.rankLine}>
                {shown.you.rank
                  ? `${ordinal(shown.you.rank)} of ${withCommas(shown.people)} · ${withCommas(shown.you.points)} ${shown.you.points === 1 ? 'point' : 'points'}`
                  : `No points yet ${when}`}
              </Text>
            </Card>
          )}
          {shown.rows.length > 0 ? (
            <View style={{ gap: 8 }}>
              {shown.rows.map((row) => (
                <Row key={row.id} row={row} onReport={() => setReporting(row)} />
              ))}
            </View>
          ) : (
            <Card><Text style={styles.body}>Nobody has points yet {when}.</Text></Card>
          )}
          {board === 'group' && shown.people === 1 ? (
            <Text style={styles.small}>You're the first in this group. The next people to join will be added to it.</Text>
          ) : null}
          {board !== 'group' && shown.people > shown.rows.length ? <Text style={styles.small}>Top 50 shown.</Text> : null}
        </>
      )}
      <View>
        <Text style={styles.small}>Press and hold a nickname to report it. For ages 18 and over for now.</Text>
        <TextLink label="How points work" onPress={onHowPointsWork} />
        <TextLink label="Change my nickname or country, or leave" onPress={onEdit} />
      </View>

      <GlassSheet
        visible={!!reporting}
        title="Report this nickname?"
        onClose={() => {
          setReporting(null);
          setReportState({ busy: false, error: null });
        }}
      >
        <Text style={styles.body}>
          <Text style={styles.strong}>{reporting?.nickname}</Text>. You won't see this nickname any more, and they won't know it was you.
        </Text>
        {reportState.error ? <View style={{ marginTop: 12 }}><Note text={reportState.error} /></View> : null}
        <View style={{ height: 16 }} />
        <LiquidButton label="Report nickname" onPress={report} busy={reportState.busy} />
      </GlassSheet>
    </AppPage>
  );
}

function Row({ row, onReport }: { row: LeaderboardRow; onReport: () => void }) {
  const name = row.nickname ?? 'Reported nickname';
  const label = [
    row.rank ? `${ordinal(row.rank)}.` : '',
    row.you ? `You, ${name}.` : `${name}.`,
    row.country ? `${countryName(row.country)}.` : '',
    `${row.points} ${row.points === 1 ? 'point' : 'points'}.`,
    row.streak ? `Streak: ${row.streak}.` : '',
  ].filter(Boolean).join(' ');
  const canReport = !row.you && row.nickname !== null;
  return (
    <Pressable
      accessible
      accessibilityLabel={label}
      accessibilityActions={canReport ? [{ name: 'report', label: 'Report this nickname' }] : undefined}
      onAccessibilityAction={canReport ? onReport : undefined}
      onLongPress={canReport ? onReport : undefined}
      style={[styles.row, row.you && styles.rowYou]}
    >
      <Text style={styles.rank}>{row.rank ?? '–'}</Text>
      <View style={styles.badge}>
        <Text style={styles.badgeText}>{row.nickname ? initials(row.nickname) : '?'}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.name, row.nickname === null && { color: UI2.ink3 }]} numberOfLines={1}>
          {row.you ? `You (${name})` : name}
        </Text>
        {row.country ? <Text style={styles.small} numberOfLines={1}>{countryName(row.country)}</Text> : null}
      </View>
      {row.streak > 0 ? (
        <View style={styles.streak}>
          <Flame size={16} />
          <Text style={styles.streakText}>{row.streak}</Text>
        </View>
      ) : null}
      <Text style={styles.points}>{withCommas(row.points)}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  body: { fontFamily: AUTH_FONT.sans, fontSize: 15, lineHeight: 22, color: UI2.ink },
  strong: { fontWeight: '700' },
  small: { fontFamily: AUTH_FONT.sans, fontSize: 13, lineHeight: 18, color: UI2.ink2 },
  label: { fontFamily: AUTH_FONT.sans, fontSize: 13, fontWeight: '600', color: UI2.ink2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  rankLine: { marginTop: 4, fontFamily: AUTH_FONT.display, fontSize: 20, lineHeight: 26, fontWeight: '700', color: UI2.ink },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 60,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: UI2.card,
    ...(Platform.OS === 'web' ? ({ userSelect: 'none', cursor: 'default' } as object) : null),
  },
  rowYou: { borderColor: UI2.accent },
  rank: { width: 30, textAlign: 'center', fontFamily: AUTH_FONT.display, fontSize: 20, fontWeight: '700', color: UI2.ink },
  badge: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: UI2.infoBg },
  badgeText: { fontFamily: AUTH_FONT.sans, fontSize: 14, fontWeight: '700', color: UI2.accentDark },
  name: { fontFamily: AUTH_FONT.sans, fontSize: 15, lineHeight: 20, fontWeight: '700', color: UI2.ink },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  streakText: { fontFamily: AUTH_FONT.sans, fontSize: 13, fontWeight: '700', color: UI2.ink2 },
  points: { minWidth: 34, textAlign: 'right', fontFamily: AUTH_FONT.display, fontSize: 18, fontWeight: '700', color: UI2.ink, fontVariant: ['tabular-nums'] },
});
