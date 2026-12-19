import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminFetch } from '../api';
import { useAdminAuth } from '../authContext';
import { when } from '../insights/ui';

interface Alert {
  id: string; exercise_id: string; name: string; state: 'open' | 'paused'; opened_at: number;
  area: string | null; this_week: number; usual: number; strong: number;
}
interface Message {
  id: string; kind: 'feedback' | 'idea' | 'bug'; rating: number | null; text: string; app_version: string; platform: string; at: number; reply_to: string | null;
}
export interface Safety { alerts: Alert[]; feedback: Message[] | null }

const DEVICE: Record<string, string> = { ios: 'iPhone', android: 'Android', web: 'web' };
const times = (n: number) => `${n} ${n === 1 ? 'time' : 'times'}`;

export function SafetyPage() {
  const { hasPerm } = useAdminAuth();
  const canPause = hasPerm('content.pause');
  const [data, setData] = useState<Safety | null>(null);
  const [tab, setTab] = useState<'alerts' | 'feedback' | 'bugs'>('alerts');
  const [asking, setAsking] = useState<{ id: string; what: 'pause' | 'checked' } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await adminFetch<Safety>('/v1/admin/safety'));
    } catch (err: any) {
      setError(err?.message || 'Could not load this page.');
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const run = async (path: string, body: object, done: string) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      await adminFetch(path, { method: 'POST', body: JSON.stringify(body) });
      setInfo(done);
      setAsking(null);
    } catch (err: any) {
      setError(err?.message || 'That did not work.');
    } finally {
      setBusy(false);
      await load();
    }
  };

  const open = data?.alerts.filter((a) => a.state === 'open') ?? [];
  const bugs = data?.feedback?.filter((f) => f.kind === 'bug') ?? [];
  const words = data?.feedback?.filter((f) => f.kind !== 'bug') ?? [];
  const chip = (key: typeof tab, label: string) => (
    <button type="button" className={`chip ${tab === key ? 'active' : ''}`} aria-pressed={tab === key} onClick={() => setTab(key)}>{label}</button>
  );
  const shown = tab === 'bugs' ? bugs : words;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Feedback and safety</h1>
          <p className="page-subtitle">An alert opens at 5 people in a week who tapped "Something hurts" on one exercise, if that is also 3 times the usual or more.</p>
        </div>
        {data ? (
          <div className="chip-row" role="group" aria-label="What to show">
            {chip('alerts', `Safety alerts (${open.length})`)}
            {data.feedback ? <>{chip('feedback', `Feedback (${words.length})`)}{chip('bugs', `Problems (${bugs.length})`)}</> : null}
          </div>
        ) : null}
      </div>
      {error ? <div className="banner-error" role="alert">{error}</div> : null}
      {info ? <div className="banner-info" role="status">{info}</div> : null}
      {!data && !error ? <p className="muted">Loading...</p> : null}

      {data && tab === 'alerts' ? (
        <div className="stack">
          {data.alerts.length === 0 ? <section className="card"><p className="muted">No alerts. Nothing is hurting more people than usual.</p></section> : null}
          {data.alerts.map((a) => (
            <section key={a.id} className="card" aria-label={`Safety alert: ${a.name}`}>
              <div className="card-head">
                <h2 className="card-title">{a.name}{a.area ? ` · ${a.area}` : ''}</h2>
                <span className={a.state === 'open' ? 'pill pill-error' : 'pill'}>{a.state === 'open' ? 'New' : 'Paused'}</span>
              </div>
              <p>"Something hurts" was tapped <strong>{times(a.this_week)}</strong> in the last 7 days. Usually it is {a.usual === 0 ? 'never tapped' : `about ${a.usual} a week`}.{a.strong ? ` Strong pain: ${times(a.strong)}.` : ''}</p>
              <p className="tile-note">Opened {when(a.opened_at)}. Nobody's name is kept.</p>
              {a.state === 'paused' ? (
                <p className="tile-note">It's out of every session until a reviewer approves it again on the exercise page.</p>
              ) : null}
              {asking?.id === a.id ? (
                <div className="confirm">
                  <p>{asking.what === 'pause'
                    ? `Pause ${a.name}? It leaves everyone's sessions and a similar move takes its place, until a reviewer approves it again.`
                    : `Mark ${a.name} as checked? The alert closes, and the count starts again from now.`}</p>
                  <div className="actions">
                    <button type="button" className="btn btn-primary" disabled={busy}
                      onClick={() => void run(`/v1/admin/safety/alerts/${a.id}`, { decision: asking.what }, asking.what === 'pause' ? `${a.name} is paused.` : `${a.name} is marked as checked.`)}
                    >{asking.what === 'pause' ? 'Yes, pause it' : 'Yes, it is checked'}</button>
                    <button type="button" className="btn btn-glass" disabled={busy} onClick={() => setAsking(null)}>Cancel</button>
                  </div>
                </div>
              ) : (
                <div className="actions">
                  <Link className="btn btn-glass" to={`/content/exercises/${a.exercise_id}`}>Open the exercise</Link>
                  {canPause && a.state === 'open' ? (
                    <>
                      <button type="button" className="btn btn-danger" disabled={busy} onClick={() => setAsking({ id: a.id, what: 'pause' })}>Pause until checked</button>
                      <button type="button" className="btn btn-glass" disabled={busy} onClick={() => setAsking({ id: a.id, what: 'checked' })}>Mark as checked</button>
                    </>
                  ) : null}
                </div>
              )}
              {!canPause && a.state === 'open' ? <p className="tile-note">Your role can't pause exercises. Please tell a content reviewer or an admin.</p> : null}
            </section>
          ))}
        </div>
      ) : null}

      {data?.feedback && tab !== 'alerts' ? (
        <div className="stack">
          {shown.length === 0 ? <section className="card"><p className="muted">Nothing new.</p></section> : null}
          {shown.map((f) => (
            <section key={f.id} className="card" aria-label="Message">
              <div className="card-head">
                <h2 className="card-title" aria-label={f.rating ? `${f.rating} of 5 stars` : undefined}>
                  {f.rating ? <span style={{ color: 'var(--primary)' }}>{'★'.repeat(f.rating)}{'☆'.repeat(5 - f.rating)}</span> : f.kind === 'idea' ? 'Idea' : f.kind === 'bug' ? 'Problem' : 'Feedback'}
                </h2>
                <span className="tile-note">{when(f.at)} · Grove {f.app_version} · {DEVICE[f.platform] ?? f.platform}</span>
              </div>
              <p className="quote">{f.text}</p>
              <div className="actions">
                {f.reply_to ? <a className="btn btn-primary" href={`mailto:${encodeURIComponent(f.reply_to)}?subject=${encodeURIComponent('Your message to Grove')}`}>Reply by email</a> : null}
                <button type="button" className="btn btn-glass" disabled={busy} onClick={() => void run(`/v1/admin/safety/feedback/${f.id}/done`, {}, 'Done.')}>Mark as done</button>
              </div>
              {f.reply_to ? null : <p className="tile-note">They didn't ask for a reply, so their email isn't shown.</p>}
            </section>
          ))}
        </div>
      ) : null}
    </div>
  );
}
