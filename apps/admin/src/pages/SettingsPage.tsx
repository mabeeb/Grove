import React, { useCallback, useEffect, useState } from 'react';
import { AdminApiError, adminFetch } from '../api';
import { ReauthModal } from '../components/ReauthModal';

type Rules = Record<RuleKey, number>;
type RuleKey = 'session_week' | 'checkin' | 'checkin_limit' | 'review' | 'lesson' | 'lesson_limit' | 'quiz' | 'quiz_limit';
interface AppSettings { signups: boolean; rankings: boolean; alerts: boolean; community: boolean; min_version: string; message: string; blocked_words: string; staff_reminder_minutes: number; newest_version: string }
interface Points { current: Rules; next: Rules | null; next_from: string; limits: Record<RuleKey, [number, number]> }
interface Settings { app: AppSettings | null; points: Points | null }

const ROWS: { title: string; value?: RuleKey; limit?: RuleKey; note: string }[] = [
  { title: 'Finish a planned session', value: 'session_week', note: 'This is for the whole week, shared over the planned days: 60 over 3 days is 20 each.' },
  { title: 'Daily check-in', value: 'checkin', limit: 'checkin_limit', note: 'times a week' },
  { title: 'Weekly review', value: 'review', note: 'Once a week.' },
  { title: 'Read a new lesson', value: 'lesson', limit: 'lesson_limit', note: 'lessons a week' },
  { title: 'Pass a quiz the first time', value: 'quiz', limit: 'quiz_limit', note: 'quizzes a week' },
];
const SWITCHES: { key: 'signups' | 'rankings' | 'alerts' | 'community'; title: string; text: string }[] = [
  { key: 'signups', title: 'New sign-ups', text: 'Off: nobody can make a new account. People who have one can still sign in and train.' },
  { key: 'rankings', title: 'Country and Everyone boards', text: "Off: the leaderboard shows only a person's own group. Nobody loses points, and the boards come back when you turn it on." },
  { key: 'alerts', title: 'Announcements by notification', text: 'Off: announcements show only inside the app, with no phone alerts. Alerts that were waiting are dropped; scheduled ones still show as a card.' },
  { key: 'community', title: 'Community', text: 'Off: nobody can open the community, and no one can post. Nothing is deleted, and it all comes back when you turn it on.' },
];
const day = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

export function SettingsPage() {
  const [data, setData] = useState<Settings | null>(null);
  const [draft, setDraft] = useState<Record<RuleKey, string> | null>(null);
  const [message, setMessage] = useState('');
  const [version, setVersion] = useState('');
  const [words, setWords] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [needsPassword, setNeedsPassword] = useState<((pw: string) => Promise<void>) | null>(null);

  const load = useCallback(async () => {
    try {
      const next = await adminFetch<Settings>('/v1/admin/settings');
      setData(next);
      setMessage(next.app?.message ?? '');
      setVersion(next.app?.min_version ?? '');
      setWords(next.app?.blocked_words ?? '');
    } catch (err: any) {
      setError(err?.message || 'Could not load settings.');
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const save = async (path: string, body: object, done: string) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    setInfo(null);
    const send = async (password?: string) => {
      await adminFetch(path, { method: 'PUT', body: JSON.stringify({ ...body, ...(password ? { confirm_password: password } : {}) }) });
      setInfo(done);
      setDraft(null);
      await load();
    };
    try {
      await send();
    } catch (err: any) {
      if (err instanceof AdminApiError && err.code === 'reauth_required') {
        setNeedsPassword(() => async (pw: string) => { await send(pw); setNeedsPassword(null); });
      } else {
        setError(err?.message || 'That did not work.');
      }
    } finally {
      setBusy(false);
    }
  };
  const change = (changes: Partial<AppSettings>, done: string) => save('/v1/admin/settings', { changes }, done);

  const { app, points } = data ?? { app: null, points: null };
  const shown = points ? points.next ?? points.current : null;
  const startEdit = () => shown && setDraft(Object.fromEntries(Object.entries(shown).map(([k, v]) => [k, String(v)])) as Record<RuleKey, string>);
  const bad = (key: RuleKey) => {
    const [low, high] = points!.limits[key];
    return !/^\d+$/.test(draft![key]) || Number(draft![key]) < low || Number(draft![key]) > high;
  };
  const wrong = draft && points ? (Object.keys(points.limits) as RuleKey[]).find(bad) : undefined;
  const box = (key: RuleKey, label: string) => (
    <input
      className="field-input input-number" inputMode="numeric" aria-label={label} aria-invalid={bad(key)} value={draft![key]}
      onChange={(e) => setDraft({ ...draft!, [key]: e.target.value.trim() })}
    />
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Every change is in the audit log. Phones pick changes up the next time the app is opened, at most 10 minutes later.</p>
        </div>
      </div>
      {error ? <div className="banner-error" role="alert">{error}</div> : null}
      {info ? <div className="banner-info" role="status">{info}</div> : null}
      {!data && !error ? <p className="muted">Loading...</p> : null}

      <div className="stack">
        {points && shown ? (
          <section className="card" aria-label="Points">
            <div className="card-head">
              <h2 className="card-title">Points</h2>
              {draft ? null : <button type="button" className="btn btn-glass btn-sm" onClick={startEdit}>Edit points</button>}
            </div>
            {points.next && !draft ? (
              <div className="confirm" style={{ marginTop: 0, marginBottom: 12 }}>
                <p>These new values start on <strong>{day(points.next_from)}</strong>. Until then the old ones count.</p>
                <div className="actions">
                  <button type="button" className="btn btn-glass btn-sm" disabled={busy} onClick={() => void save('/v1/admin/settings/points', { rules: null }, 'The change was cancelled.')}>Cancel this change</button>
                </div>
              </div>
            ) : null}
            <table className="table">
              <thead><tr><th>Action</th><th>Points</th><th>Limit</th></tr></thead>
              <tbody>
                {ROWS.map((row) => (
                  <tr key={row.title}>
                    <td>{row.title}</td>
                    <td>
                      {draft ? box(row.value!, `${row.title}: points`) : shown[row.value!]}
                      {points.next && !draft && points.next[row.value!] !== points.current[row.value!] ? <span className="tile-note"> now {points.current[row.value!]}</span> : null}
                    </td>
                    <td>
                      {row.limit ? <>{draft ? box(row.limit, `${row.title}: limit`) : shown[row.limit]} {row.note}</> : row.note}
                      {row.limit && points.next && !draft && points.next[row.limit] !== points.current[row.limit] ? <span className="tile-note"> (now {points.current[row.limit]})</span> : null}
                    </td>
                  </tr>
                ))}
                <tr><td>Session streak bonus</td><td>1</td><td>Each session, from 3 in a row. Can't be changed here.</td></tr>
                <tr><td>Week streak bonus</td><td>5</td><td>Every full week, plus 1 for every 4 weeks in a row. Can't be changed here.</td></tr>
              </tbody>
            </table>
            {draft ? (
              <>
                <p className="tile-note">
                  {wrong ? `Use a whole number from ${points.limits[wrong][0]} to ${points.limits[wrong][1]} in the marked box.` : `New values start on ${day(points.next_from)}, so this week stays fair. Points people already have don't change.`}
                </p>
                <div className="actions">
                  <button
                    type="button" className="btn btn-primary" disabled={busy || Boolean(wrong)}
                    onClick={() => void save('/v1/admin/settings/points', { rules: Object.fromEntries(Object.entries(draft).map(([k, v]) => [k, Number(v)])) }, `Saved. The new values start on ${day(points.next_from)}.`)}
                  >Save for next Monday</button>
                  <button type="button" className="btn btn-glass" disabled={busy} onClick={() => setDraft(null)}>Cancel</button>
                </div>
              </>
            ) : null}
          </section>
        ) : null}

        {app ? (
          <>
            <section className="card" aria-label="Switches">
              <h2 className="card-title">Switches</h2>
              {SWITCHES.map((s) => (
                <div key={s.key} className="switch-row">
                  <div>
                    <strong id={`switch-${s.key}`}>{s.title}</strong>
                    <p className="tile-note">{s.text}</p>
                  </div>
                  <button
                    type="button" role="switch" aria-checked={app[s.key]} aria-labelledby={`switch-${s.key}`} className="switch" disabled={busy}
                    onClick={() => void change({ [s.key]: !app[s.key] }, `${s.title}: ${app[s.key] ? 'off' : 'on'}.`)}
                  ><span /></button>
                </div>
              ))}
              <p className="tile-note">A switch for Google sign-in is added when that is built.</p>
            </section>

            <section className="card" aria-label="Staff alerts">
              <h2 className="card-title">Staff alerts</h2>
              <p className="tile-note">When someone asks for something, staff who may answer get an alert at once, and again until it is answered. Emails repeat at most every 3 hours.</p>
              <label className="field-label" htmlFor="reminder-time">Remind staff every</label>
              <select id="reminder-time" className="field-input" style={{ maxWidth: 200 }} disabled={busy} value={app.staff_reminder_minutes} onChange={(e) => void change({ staff_reminder_minutes: Number(e.target.value) }, 'The time between reminders is saved.')}>
                {([[15, '15 minutes'], [30, '30 minutes'], [60, '1 hour'], [180, '3 hours'], [360, '6 hours'], [720, '12 hours']] as const).map(([m, name]) => <option key={m} value={m}>{name}</option>)}
              </select>
            </section>

            <section className="card" aria-label="Message for everyone">
              <h2 className="card-title">Message for everyone</h2>
              <p className="tile-note">Shows on top of the app until each person closes it, for example "Grove is being fixed. Saving may be slow until 6 pm." Anyone can read it, so nothing private.</p>
              <textarea className="field-input" rows={3} maxLength={200} aria-label="Message for everyone" value={message} onChange={(e) => setMessage(e.target.value)} />
              <p className="tile-note">{message.length} of 200</p>
              <div className="actions" style={{ marginTop: 8 }}>
                <button type="button" className="btn btn-primary" disabled={busy || !message.trim() || message.trim() === app.message} onClick={() => void change({ message }, 'The message is on.')}>Show this message</button>
                {app.message ? <button type="button" className="btn btn-glass" disabled={busy} onClick={() => void change({ message: '' }, 'The message is off.')}>Take it down</button> : null}
              </div>
            </section>

            <section className="card" aria-label="Blocked words">
              <h2 className="card-title">Blocked words</h2>
              <p className="tile-note">Posts and comments with one of these words are stopped before they are saved. Grove already has its own list of rude words: add others here, with a comma between them. Only staff see this list.</p>
              <textarea className="field-input" rows={3} maxLength={3000} aria-label="Blocked words" value={words} onChange={(e) => setWords(e.target.value)} />
              <div className="actions" style={{ marginTop: 8 }}>
                <button type="button" className="btn btn-primary" disabled={busy || words.trim() === app.blocked_words} onClick={() => void change({ blocked_words: words }, 'The list is saved.')}>Save the list</button>
              </div>
            </section>

            <section className="card" aria-label="Minimum app version">
              <h2 className="card-title">Minimum app version</h2>
              <p className="tile-note">People on an older version see "Please update Grove" and can't go on until they do. Use it only when an old version is broken or unsafe. Empty means every version works. The newest version is {app.newest_version || 'not known'}.</p>
              <input className="field-input" style={{ maxWidth: 160 }} placeholder="1.0.0" aria-label="Minimum app version" value={version} onChange={(e) => setVersion(e.target.value.trim())} />
              <div className="actions" style={{ marginTop: 12 }}>
                <button type="button" className="btn btn-primary" disabled={busy || version === app.min_version} onClick={() => void change({ min_version: version }, version ? `Versions older than ${version} must update.` : 'Every version works.')}>Save</button>
              </div>
            </section>
          </>
        ) : null}
      </div>

      <ReauthModal open={needsPassword !== null} onCancel={() => setNeedsPassword(null)} onConfirm={async (pw) => { await needsPassword?.(pw); }} />
    </div>
  );
}
