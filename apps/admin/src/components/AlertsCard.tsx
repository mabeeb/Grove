import React, { useCallback, useEffect, useState } from 'react';
import { currentSubscription, turnOffHere, turnOnHere, type AlertStatus } from '../alerts';
import { adminFetch } from '../api';

const often = (minutes: number) => (minutes < 60 ? `${minutes} minutes` : minutes === 60 ? 'hour' : `${minutes / 60} hours`);

/** My admin profile: alerts on this computer, on the phone and by email. */
export function AlertsCard() {
  const [status, setStatus] = useState<AlertStatus | null>(null);
  const [here, setHere] = useState(false);
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [next, sub] = await Promise.all([adminFetch<AlertStatus>('/v1/admin/alerts').catch(() => null), currentSubscription().catch(() => null)]);
    if (next) setStatus(next);
    setHere(Boolean(sub) && Notification.permission === 'granted');
  }, []);
  useEffect(() => { void load(); }, [load]);

  const run = async (task: () => Promise<string>) => {
    setBusy(true); setError(null); setInfo(null);
    try { setInfo(await task()); } catch (err: any) { setError(err?.message || 'That did not work.'); } finally { setBusy(false); void load(); }
  };
  const test = () => run(async () => {
    const sent = await adminFetch<{ computers: number; phones: number; email: boolean }>('/v1/admin/alerts/test', { method: 'POST' });
    const to = [sent.computers && `${sent.computers} computer${sent.computers > 1 ? 's' : ''}`, sent.phones && `${sent.phones} phone${sent.phones > 1 ? 's' : ''}`, sent.email && 'your email'].filter(Boolean);
    if (!to.length) throw new Error("The test didn't reach anything. Turn alerts on here first, and check the internet connection.");
    return `Sent to ${to.join(', ')}.`;
  });

  return (
    <section className="card" aria-label="Alerts" style={{ marginBottom: 24 }}>
      <h2 style={{ fontSize: 20, marginBottom: 6 }}>Alerts</h2>
      <p style={{ color: 'var(--ink2)', margin: '0 0 14px', fontSize: 13 }}>
        You get an alert when a request you may answer arrives, and again every {status ? often(status.every_minutes) : 'hour'} until someone answers it.
      </p>
      {info && <div className="banner-info" role="status">{info}</div>}
      {error && <div className="banner-error" role="alert">{error}</div>}
      <ul style={{ margin: '0 0 14px', paddingLeft: 18, fontSize: 14, lineHeight: 1.7 }}>
        <li>This computer: <strong>{here ? 'on' : 'off'}</strong>. It shows with this window closed, as long as the browser is running.</li>
        <li>Your phone: <strong>{status?.phones ? `${status.phones} connected` : 'not connected'}</strong>. {status?.phones ? 'It rings even when the computer is off.' : 'Sign in to the Grove app with your staff email and turn on "News from Grove".'}</li>
        <li>Email: <strong>{status?.email ? 'on' : 'not working'}</strong>. {status?.email ? 'At most every 3 hours.' : 'The Gmail permission needs renewing.'}</li>
      </ul>
      <div className="actions">
        {here
          ? <button type="button" className="btn btn-glass" disabled={busy} onClick={() => void run(async () => { setStatus(await turnOffHere()); return 'Alerts are off on this computer.'; })}>Turn off here</button>
          : <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void run(async () => { setStatus(await turnOnHere()); return 'Alerts are on for this computer.'; })}>Turn on alerts here</button>}
        <button type="button" className="btn btn-glass" disabled={busy} onClick={() => void test()}>Send a test alert</button>
      </div>
      {status && status.devices.length > 0 ? (
        <table className="table" style={{ marginTop: 16 }}>
          <thead><tr><th>Computers with alerts</th><th>Since</th><th /></tr></thead>
          <tbody>
            {status.devices.map((d) => (
              <tr key={d.id}>
                <td>{d.label || 'Browser'}</td>
                <td>{new Date(d.created_at * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                <td><button type="button" className="btn btn-glass btn-sm" disabled={busy} onClick={() => void run(async () => { setStatus(await adminFetch('/v1/admin/alerts/device/remove', { method: 'POST', body: JSON.stringify({ device: d.id }) })); return 'Removed.'; })}>Remove</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </section>
  );
}
