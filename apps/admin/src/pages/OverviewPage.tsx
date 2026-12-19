import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminFetch } from '../api';
import { useAdminAuth } from '../authContext';
import type { Community } from './CommunityPage';
import type { Safety } from './SafetyPage';
import type { Requests } from './RequestsPage';
import { SystemHealth, toCheck } from './SystemPage';
import { countryName, DayValue, FEW, LineChart, LoadState, Num, num, PageTop, Period, PeriodChips, Tile, useInsights } from '../insights/ui';

interface TileData { value: Num; change?: Num }
interface Overview {
  period: Period;
  tiles: Record<'active' | 'signups' | 'workouts' | 'finished_questions' | 'back_in_week_2', TileData>;
  charts: { signups: DayValue[]; active: DayValue[] };
  people: { accounts: number };
  training: { sessions_kept: Num };
  leaderboard: { members: Num; top_country: string | null; top_country_members: Num };
  library: { published: number; drafts: number; in_review: number; paused: number };
  lessons: { published: number; drafts: number; in_review: number; readers: Num; quiz_passers: Num };
  updated_at: number;
}

const stages = (c: { published: number; drafts: number; in_review: number }) =>
  `${c.published} published · ${c.in_review} in review · ${c.drafts} ${c.drafts === 1 ? 'draft' : 'drafts'}`;

function Summary({ title, to, lines }: { title: string; to: string | null; lines: string[] }) {
  return (
    <section className="card">
      <div className="card-head">
        <h2 className="card-title">{title}</h2>
        {to ? <Link to={to} className="btn btn-glass btn-sm" aria-label={`Open ${title}`}>Open</Link> : null}
      </div>
      {lines.map((line) => <p key={line} className="summary-line">{line}</p>)}
    </section>
  );
}

function RequestsSummary() {
  const [lines, setLines] = useState<string[]>([]);
  useEffect(() => {
    let live = true;
    adminFetch<Requests>('/v1/admin/requests')
      .then((r) => {
        if (!live) return;
        setLines([
          ...(r.recovery ? [`${r.recovery.length} account recovery`] : []),
          ...(r.nicknames ? [`${r.nicknames.length} reported ${r.nicknames.length === 1 ? 'nickname' : 'nicknames'}`] : []),
          ...(r.profiles ? [`${r.profiles.length} reported ${r.profiles.length === 1 ? 'picture or bio' : 'pictures or bios'}`] : []),
        ]);
      })
      .catch(() => { if (live) setLines(['Could not load requests.']); });
    return () => { live = false; };
  }, []);
  return <Summary title="Requests" to="/requests" lines={lines} />;
}

function SafetySummary() {
  const [lines, setLines] = useState<string[]>([]);
  useEffect(() => {
    let live = true;
    adminFetch<Safety>('/v1/admin/safety')
      .then((s) => {
        if (!live) return;
        const open = s.alerts.filter((a) => a.state === 'open').length;
        setLines([`${open} safety ${open === 1 ? 'alert' : 'alerts'}`, ...(s.feedback ? [`${s.feedback.length} new ${s.feedback.length === 1 ? 'message' : 'messages'}`] : [])]);
      })
      .catch(() => { if (live) setLines(['Could not load alerts.']); });
    return () => { live = false; };
  }, []);
  return <Summary title="Feedback and safety" to="/safety" lines={lines} />;
}

function CommunitySummary() {
  const [lines, setLines] = useState<string[]>([]);
  useEffect(() => {
    let live = true;
    adminFetch<Community>('/v1/admin/community')
      .then((c) => { if (live) setLines([`${c.items.length} reported`, ...(c.appeals.length ? [`${c.appeals.length} asked for another look`] : [])]); })
      .catch(() => { if (live) setLines(['Could not load the community.']); });
    return () => { live = false; };
  }, []);
  return <Summary title="Community posts" to="/community" lines={lines} />;
}

function SystemSummary() {
  const [line, setLine] = useState('Checking...');
  useEffect(() => {
    let live = true;
    adminFetch<SystemHealth>('/v1/admin/system')
      .then((s) => { if (live) setLine(toCheck(s).length ? `Check: ${toCheck(s).join(', ')}` : 'Everything is OK'); })
      .catch(() => { if (live) setLine('Could not check the server.'); });
    return () => { live = false; };
  }, []);
  return <Summary title="System health" to="/system" lines={[line]} />;
}

export function OverviewPage() {
  const { hasPerm } = useAdminAuth();
  const [period, setPeriod] = useState<Period>('week');
  const { data, error, load } = useInsights<Overview>(`overview?period=${period}`);
  const withPeople = (n: Num, words: string) => (n === null ? `${FEW} ${words}` : `${num(n)} ${words}`);
  const content = hasPerm('content.edit') || hasPerm('content.publish');

  return (
    <div>
      <PageTop title="Overview" updatedAt={data?.updated_at}><PeriodChips value={period} onChange={setPeriod} /></PageTop>
      {!data || error ? <LoadState error={error} onRetry={load} /> : (
        <div className="stack">
          <div className="tiles">
            <Tile label="Active people" {...data.tiles.active} period={data.period} />
            <Tile label="New sign-ups" {...data.tiles.signups} period={data.period} />
            <Tile label="Workouts done" {...data.tiles.workouts} period={data.period} />
            <Tile label="Finish the questions" value={data.tiles.finished_questions.value} unit="%" note="of new sign-ups" />
            <Tile label="Back in week 2" value={data.tiles.back_in_week_2.value} unit="%" note="of people who joined 2 weeks earlier" />
          </div>
          <div className="two">
            <LineChart title="New sign-ups" days={data.charts.signups} />
            <LineChart title="Active people" days={data.charts.active} />
          </div>
          <div className="three">
            <Summary title="People" to="/insights/people" lines={[`${num(data.people.accounts)} ${data.people.accounts === 1 ? 'account' : 'accounts'}`]} />
            <Summary
              title="Training"
              to="/insights/training"
              lines={[data.training.sessions_kept === null ? `${FEW} with planned sessions` : `${data.training.sessions_kept}% of planned sessions done`]}
            />
            <Summary
              title="Leaderboard"
              to={hasPerm('leaderboard.view') ? '/insights/leaderboard' : null}
              lines={[
                withPeople(data.leaderboard.members, 'have joined'),
                ...(data.leaderboard.top_country ? [`Most are in ${countryName(data.leaderboard.top_country)} (${num(data.leaderboard.top_country_members!)})`] : []),
              ]}
            />
            <Summary
              title="Exercises"
              to={content ? '/content/exercises' : null}
              lines={[stages(data.library), ...(data.library.paused ? [`${data.library.paused} paused`] : [])]}
            />
            <Summary
              title="Lessons"
              to={content ? '/content/lessons' : null}
              lines={[
                stages(data.lessons),
                withPeople(data.lessons.readers, 'read a new lesson'),
                withPeople(data.lessons.quiz_passers, 'passed a new quiz'),
              ]}
            />
            {hasPerm('users.recover') || hasPerm('leaderboard.moderate') ? <RequestsSummary /> : null}
            {hasPerm('feedback.handle') || hasPerm('content.pause') ? <SafetySummary /> : null}
            {hasPerm('community.moderate') ? <CommunitySummary /> : null}
            {hasPerm('system.view') ? <SystemSummary /> : null}
          </div>
        </div>
      )}
    </div>
  );
}
