import React, { useCallback, useEffect, useState } from 'react';
import { AdminApiError, adminFetch } from '../api';
import STATES from '../nigeria-states.json';
import { ReauthModal } from '../components/ReauthModal';

type Audience = string; // everyone, adults, level:g / m / c, or state:Lagos
interface Item {
  id: string; title: string; body: string; audience: Audience; alert: boolean; at: number;
  state: 'waiting' | 'sending' | 'sent' | 'taken_down'; seen_percent: number | null;
}
interface Data { items: Item[]; audiences: { key: Audience; people: number | null; phones: number | null }[]; alerts_on: boolean }

const WHO: Record<string, string> = {
  everyone: 'Everyone', adults: 'Adults only (18+)', 'level:g': 'Gentle level', 'level:m': 'Moderate level', 'level:c': 'Challenging level',
};
const who = (a: Audience) => WHO[a] ?? `People in ${a.replace('state:', '')}`;
const STATE = { waiting: 'Waiting', sending: 'Sending', sent: 'Sent', taken_down: 'Taken down' };
const inNigeria = (ms: number, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', ...options }).format(ms);
const full = (ms: number) => inNigeria(ms, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const isNight = (ms: number) => { const h = Number(inNigeria(ms, { hour: '2-digit', hourCycle: 'h23' })); return h >= 21 || h < 7; };

export function AnnouncementsPage() {
  const [data, setData] = useState<Data | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [audience, setAudience] = useState<Audience>('everyone');
  const [alert, setAlert] = useState(true);
  const [later, setLater] = useState(false);
  const [when, setWhen] = useState('');
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [needsPassword, setNeedsPassword] = useState<((pw: string) => Promise<void>) | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await adminFetch<Data>('/v1/admin/announcements'));
    } catch (err: any) {
      setError(err?.message || 'Could not load announcements.');
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const withAlert = alert && Boolean(data?.alerts_on);
  const at = later ? new Date(when).getTime() : Date.now();
  const ready = title.trim() && body.trim() && (!later || at > Date.now());
  const group = data?.audiences.find((a) => a.key === audience);

  const run = async (work: (password?: string) => Promise<string>) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    setInfo(null);
    const go = async (password?: string) => { setInfo(await work(password)); setAsking(false); await load(); };
    try {
      await go();
    } catch (err: any) {
      if (err instanceof AdminApiError && err.code === 'reauth_required') setNeedsPassword(() => async (pw: string) => { await go(pw); setNeedsPassword(null); });
      else setError(err?.message || 'That did not work.');
    } finally {
      setBusy(false);
    }
  };
  const send = () => run(async (password) => {
    await adminFetch('/v1/admin/announcements', {
      method: 'POST',
      body: JSON.stringify({ title, body, audience, alert: withAlert, send_at: later ? Math.floor(at / 1000) : null, ...(password ? { confirm_password: password } : {}) }),
    });
    setTitle(''); setBody(''); setWhen(''); setLater(false);
    return later ? `Saved. It goes out on ${full(at)}, Nigeria time.` : 'Sent.';
  });
  const takeDown = (item: Item) => run(async () => {
    await adminFetch(`/v1/admin/announcements/${item.id}/take-down`, { method: 'POST' });
    return item.state === 'waiting' ? `"${item.title}" was cancelled.` : `"${item.title}" was taken out of the app. Alerts that already arrived stay on people's phones.`;
  });

  const pick = <T,>(value: T, current: T, set: (v: T) => void, label: string, disabled = false) => (
    <button key={label} type="button" className={`chip ${value === current ? 'active' : ''}`} aria-pressed={value === current} disabled={disabled} onClick={() => { set(value); setAsking(false); }}>{label}</button>
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Announcements</h1>
          <p className="page-subtitle">Who gets one is never chosen by health answers.</p>
        </div>
      </div>
      {error ? <div className="banner-error" role="alert">{error}</div> : null}
      {info ? <div className="banner-info" role="status">{info}</div> : null}
      {!data && !error ? <p className="muted">Loading...</p> : null}

      {data ? (
        <div className="stack">
          <section className="card announce" aria-label="New announcement">
            <h2 className="card-title">New announcement</h2>
            <div className="two" style={{ marginTop: 14 }}>
              <div>
                <label className="field-label" htmlFor="ann-title">Title</label>
                <input id="ann-title" className="field-input" maxLength={60} value={title} onChange={(e) => { setTitle(e.target.value); setAsking(false); }} />
                <p className="tile-note">{title.length} of 60</p>
                <label className="field-label" htmlFor="ann-body">Message</label>
                <textarea id="ann-body" className="field-input" rows={4} maxLength={240} value={body} onChange={(e) => { setBody(e.target.value); setAsking(false); }} />
                <p className="tile-note">{body.length} of 240</p>
              </div>
              <div>
                <span className="field-label">On a phone</span>
                <div className="phone-alert">
                  <strong>{title.trim() || 'Your title'}</strong>
                  <span>{body.trim() || 'Your message'}</span>
                </div>
                <p className="tile-note">{withAlert ? 'Shows outside the app, like any notification, and as a card on Today.' : 'Shows only as a card on Today.'}</p>
              </div>
            </div>

            <span className="field-label">Who gets it?</span>
            <div className="chip-row" role="group" aria-label="Who gets it?">{Object.keys(WHO).map((a) => pick(a, audience, setAudience, WHO[a]))}
              {pick(true, audience.startsWith('state:'), () => setAudience(`state:Lagos`), 'One state')}
            </div>
            {audience.startsWith('state:') ? (
              <select className="field-select" style={{ maxWidth: 260, marginTop: 10 }} aria-label="State" value={audience} onChange={(e) => { setAudience(e.target.value); setAsking(false); }}>
                {STATES.map((s) => <option key={s} value={`state:${s}`}>{s}</option>)}
              </select>
            ) : null}
            <p className="tile-note">
              {group?.people == null ? 'Fewer than 10 people' : `${group.people} people`}{withAlert ? ` · ${group?.phones == null ? 'fewer than 10 people have' : `${group.phones} people have`} news alerts on` : ''}{audience.startsWith('state:') ? ' · Only people who put this state in their profile' : ''}
            </p>

            <span className="field-label">How?</span>
            <div className="chip-row" role="group" aria-label="How?">
              {pick(true, withAlert, setAlert, 'Phone alert and card', !data.alerts_on)}
              {pick(false, withAlert, setAlert, 'Card in the app only')}
            </div>
            <p className="tile-note">{data.alerts_on ? 'Alerts reach only people who turned on "News from Grove" and allowed notifications.' : 'Phone alerts are switched off in Settings.'}</p>

            <span className="field-label">When?</span>
            <div className="chip-row" role="group" aria-label="When?">{pick(false, later, setLater, 'Now')}{pick(true, later, setLater, 'Later')}</div>
            {later ? (
              <div style={{ marginTop: 10 }}>
                <input type="datetime-local" className="field-input" style={{ maxWidth: 260 }} aria-label="Date and time, on your computer's clock" value={when} onChange={(e) => { setWhen(e.target.value); setAsking(false); }} />
                <p className="tile-note">{Number.isNaN(at) ? "Use your computer's own time." : at <= Date.now() ? 'That time has passed.' : `That is ${full(at)} in Nigeria.`}</p>
              </div>
            ) : null}

            {asking ? (
              <div className="confirm">
                <p>{later ? `Send this to ${audience.startsWith('state:') ? who(audience).replace('People', 'people') : who(audience).toLowerCase()} on ${full(at)}, Nigeria time?` : `Send this to ${audience.startsWith('state:') ? who(audience).replace('People', 'people') : who(audience).toLowerCase()} now?`}{withAlert ? " An alert can't be taken back." : ''}</p>
                {withAlert && isNight(at) ? <p style={{ marginTop: 6 }}><strong>It will be {inNigeria(at, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })} in Nigeria. People may be asleep.</strong></p> : null}
                <div className="actions">
                  <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void send()}>{later ? 'Yes, schedule it' : 'Yes, send it'}</button>
                  <button type="button" className="btn btn-glass" disabled={busy} onClick={() => setAsking(false)}>Cancel</button>
                </div>
              </div>
            ) : (
              <div className="actions">
                <button type="button" className="btn btn-primary" disabled={busy || !ready} onClick={() => setAsking(true)}>{later ? 'Schedule' : 'Send'}</button>
              </div>
            )}
          </section>

          <section className="card" aria-label="Sent before">
            <h2 className="card-title">Sent before</h2>
            {data.items.length === 0 ? <p className="muted">Nothing yet.</p> : (
              <table className="table">
                <thead><tr><th>Title</th><th>To</th><th>When (Nigeria)</th><th>Seen</th><th /></tr></thead>
                <tbody>
                  {data.items.map((item) => (
                    <tr key={item.id}>
                      <td><strong>{item.title}</strong><br /><span className="tile-note">{item.alert ? 'Alert and card' : 'Card only'} · {STATE[item.state]}</span></td>
                      <td>{who(item.audience)}</td>
                      <td>{full(item.at * 1000)}</td>
                      <td>{item.seen_percent != null ? `${item.seen_percent}%` : item.state === 'sent' || item.state === 'sending' ? 'Fewer than 10 people' : '–'}</td>
                      <td>{item.state === 'taken_down' ? null : <button type="button" className="btn btn-glass btn-sm" disabled={busy} aria-label={`${item.state === 'waiting' ? 'Cancel' : 'Take down'} ${item.title}`} onClick={() => void takeDown(item)}>{item.state === 'waiting' ? 'Cancel' : 'Take down'}</button>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>
      ) : null}

      <ReauthModal open={needsPassword !== null} onCancel={() => setNeedsPassword(null)} onConfirm={async (pw) => { await needsPassword?.(pw); }} />
    </div>
  );
}
