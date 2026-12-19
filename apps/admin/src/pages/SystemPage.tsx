import React, { useCallback, useEffect, useState } from 'react';
import { adminFetch } from '../api';

interface Count { total: number; failed: number; ok: boolean | null }
export interface SystemHealth {
  server: Count & { ms: number | null; since: number };
  database: { bytes: number; disk_free: number; disk_total: number; ok: boolean };
  sync: Count;
  email: Count & { on: boolean; last_failed: number | null };
  alerts: Count & { phones: number };
  pictures: { bytes: number };
  backups: { last: number | null; kept: number; bytes: number; ok: boolean };
  versions: { version: string; percent: number }[];
  errors: { area: string; what: string; times: number; last_at: number }[];
}

const AREA: Record<string, string> = { app: 'App', sync: 'Sync', admin: 'Admin site', email: 'Email', alerts: 'Phone alerts', backup: 'Backup' };
const size = (bytes: number) => (bytes < 1e6 ? `${Math.max(1, Math.round(bytes / 1e3))} KB` : bytes < 1e9 ? `${(bytes / 1e6).toFixed(1)} MB` : `${(bytes / 1e9).toFixed(1)} GB`);
const at = (s: number) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(s * 1000);
const share = (c: Count) => `${c.failed && c.failed / c.total < 0.001 ? 'Under 0.1' : Math.round((1000 * c.failed) / c.total) / 10}% failed`;

/** What staff should look at, in the order of the page. */
export const toCheck = (s: SystemHealth) => [
  ...(s.server.ok === false ? ['Server'] : []), ...(!s.database.ok ? ['Database'] : []), ...(s.sync.ok === false ? ['Sync'] : []),
  ...(!s.email.ok ? ['Email'] : []), ...(s.alerts.ok === false ? ['Phone alerts'] : []), ...(!s.backups.ok ? ['Backups'] : []),
];

function Part({ title, ok, value, note }: { title: string; ok?: boolean | null; value: string; note?: string }) {
  return (
    <section className="card tile" aria-label={title}>
      <div className="card-head">
        <h2 className="tile-label">{title}</h2>
        {ok === true ? <span className="pill">OK</span> : ok === false ? <span className="pill pill-error">Check</span> : null}
      </div>
      <p className="summary-line"><strong style={{ color: 'var(--ink)' }}>{value}</strong></p>
      {note ? <p className="tile-note">{note}</p> : null}
    </section>
  );
}

export function SystemPage() {
  const [data, setData] = useState<SystemHealth | null>(null);
  const [checked, setChecked] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const show = (d: SystemHealth) => { setData(d); setChecked(Date.now() / 1000); };
  const load = useCallback(async () => {
    try {
      show(await adminFetch<SystemHealth>('/v1/admin/system'));
      setError(null);
    } catch (err: any) {
      setError(err?.message || 'Could not reach the server.');
    }
  }, []);
  useEffect(() => {
    void load();
    const timer = setInterval(() => { if (!document.hidden) void load(); }, 60_000);
    return () => clearInterval(timer);
  }, [load]);

  const backUp = async () => {
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      show(await adminFetch<SystemHealth>('/v1/admin/system/backup', { method: 'POST' }));
      setInfo('Backup made and checked.');
    } catch (err: any) {
      await load();
      setError(err?.message || 'The backup did not work.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">System health</h1>
          <p className="page-subtitle">{checked ? `Checked ${at(checked)}, Nigeria time. Checks again every minute.` : 'Checks every minute.'}</p>
        </div>
      </div>
      {error ? <div className="banner-error" role="alert">{error}</div> : null}
      {info ? <div className="banner-info" role="status">{info}</div> : null}
      {!data && !error ? <p className="muted">Loading...</p> : null}

      {data ? (
        <div className="stack">
          <div className="tiles">
            <Part title="Server" ok={data.server.ok} value={data.server.ms === null ? 'Running' : `Answers in ${data.server.ms} ms`} note={`${data.server.failed} ${data.server.failed === 1 ? 'error' : 'errors'} in 24 hours · on since ${at(data.server.since)}`} />
            <Part title="Database" ok={data.database.ok} value={size(data.database.bytes)} note={`${size(data.database.disk_free)} of ${size(data.database.disk_total)} free on the server's disk`} />
            <Part title="Sync" ok={data.sync.ok} value={data.sync.total ? share(data.sync) : 'Nothing synced yet'} note={data.sync.total ? `${data.sync.total} in 24 hours` : 'In the last 24 hours'} />
            <Part
              title="Email"
              ok={data.email.ok}
              value={!data.email.on ? 'Off on this server' : data.email.failed ? `${data.email.failed} not sent` : data.email.total ? 'All sent' : 'Nothing to send yet'}
              note={!data.email.on ? 'Codes and notices are not being emailed.' : `${data.email.total - data.email.failed} sent in 24 hours${data.email.last_failed ? ` · last problem ${at(data.email.last_failed)}` : ''}`}
            />
            <Part title="Phone alerts" ok={data.alerts.ok} value={data.alerts.total ? share(data.alerts) : 'None sent'} note={`In 24 hours · ${data.alerts.phones} ${data.alerts.phones === 1 ? 'phone has' : 'phones have'} alerts on`} />
            <Part title="Pictures" value={size(data.pictures.bytes)} note="Profile pictures and progress photos. Only the size is known here." />
            <Part title="App versions" value={data.versions.length ? data.versions.map((v) => `${v.version}: ${v.percent}%`).join(' · ') : 'Not known yet'} note="Share of app openings in 7 days" />
          </div>

          <section className="card" aria-label="Backups">
            <div className="card-head">
              <h2 className="card-title">Backups</h2>
              <span className={data.backups.ok ? 'pill' : 'pill pill-error'}>{data.backups.ok ? 'OK' : 'Check'}</span>
            </div>
            <p className="summary-line">{data.backups.last ? `Last one: ${at(data.backups.last)}, Nigeria time` : 'No backup yet. The first is made soon after the server starts.'}</p>
            <p className="tile-note">
              The server copies the database every night at 02:00 and checks that the copy opens. It keeps the last 14{data.backups.kept ? ` (${data.backups.kept} now, ${size(data.backups.bytes)})` : ''}. Pictures are not in it.
            </p>
            <div className="actions"><button type="button" className="btn btn-glass btn-sm" disabled={busy} onClick={() => void backUp()}>{busy ? 'Backing up...' : 'Back up now'}</button></div>
          </section>

          <section className="card card-flush" aria-label="Recent errors">
            <h2 className="card-title" style={{ padding: '20px 20px 8px' }}>Recent errors</h2>
            {data.errors.length === 0 ? <p className="muted" style={{ padding: '0 20px 20px' }}>None in the last 7 days.</p> : (
              <table className="table">
                <thead><tr><th>Last time</th><th>Where</th><th>What</th><th>Times that day</th></tr></thead>
                <tbody>
                  {data.errors.map((e) => (
                    <tr key={`${e.area}${e.what}${e.last_at}`}><td style={{ whiteSpace: 'nowrap' }}>{at(e.last_at)}</td><td>{AREA[e.area] ?? e.area}</td><td style={{ overflowWrap: 'anywhere' }}>{e.what}</td><td>{e.times}</td></tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>
      ) : null}
    </div>
  );
}
