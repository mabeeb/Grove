import React, { useState } from 'react';
import { adminFetch } from '../api';
import { useAdminAuth } from '../authContext';
import { Bars, countryName, DayValue, FEW, LineChart, LoadState, Num, num, PageTop, Shares, Tile, useInsights, when } from '../insights/ui';

interface People {
  accounts: number; new: Num; active: Num; teens_waiting: Num;
  signups: DayValue[];
  ages: Shares;
  countries: { shared_percent: Num; rows: { country: string; members: number }[]; some_hidden: boolean };
  updated_at: number;
}
interface Person { nickname: string; email: string; status: string; joined: number; staff: string | null }

export function PeoplePage() {
  const { hasPerm } = useAdminAuth();
  return (
    <div>
      {hasPerm('insights.view') ? <Totals /> : <PageTop title="People" note="Account details only · no health answers" />}
      {hasPerm('users.view') ? <FindPerson /> : null}
    </div>
  );
}

function Totals() {
  const { data, error, load } = useInsights<People>('people');
  return (
    <>
      <PageTop title="People" note="This week · groups under 10 people are hidden · no health answers on this page" updatedAt={data?.updated_at} />
      {!data || error ? <LoadState error={error} onRetry={load} /> : (
        <div className="stack">
          <div className="tiles four">
            <Tile label="Accounts" value={data.accounts} />
            <Tile label="New this week" value={data.new} />
            <Tile label="Active this week" value={data.active} />
            <Tile label="Teens without a parent's OK yet" value={data.teens_waiting} />
          </div>
          <div className="two">
            <LineChart title="New sign-ups" days={data.signups} />
            <div className="stack">
            <Bars title="Accounts by age" shares={data.ages} />
            <section className="card">
              <h2 className="card-title">Where members are</h2>
              {data.countries.rows.length === 0 ? <p className="muted">{FEW} in every country so far.</p> : (
                <>
                  {data.countries.shared_percent !== null ? (
                    <p className="tile-note" style={{ marginTop: 0 }}>From the {data.countries.shared_percent}% of leaderboard members who shared a country</p>
                  ) : null}
                  {data.countries.rows.map((r) => (
                    <div key={r.country} className="list-line"><span>{countryName(r.country)}</span><strong>{num(r.members)}</strong></div>
                  ))}
                  {data.countries.some_hidden ? <p className="tile-note">Countries with fewer than 10 members are left out.</p> : null}
                </>
              )}
            </section>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function FindPerson() {
  const [text, setText] = useState('');
  const [found, setFound] = useState<Person[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || text.trim().length < 2) return;
    setBusy(true);
    setError(null);
    try {
      const res = await adminFetch<{ people: Person[] }>('/v1/admin/people/search', { method: 'POST', body: JSON.stringify({ text }) });
      setFound(res.people);
    } catch (err: any) {
      setError(err?.message || 'Could not search.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card" style={{ marginTop: 20 }}>
      <h2 className="card-title">Find a person</h2>
      <form onSubmit={search} style={{ display: 'flex', gap: 10, maxWidth: 520 }}>
        <input className="field-input" aria-label="Nickname or whole email address" placeholder="Nickname or whole email address" value={text} onChange={(e) => setText(e.target.value)} />
        <button type="submit" className="btn btn-primary" disabled={busy || text.trim().length < 2}>Search</button>
      </form>
      <p className="tile-note">Account details only. Every search is in the audit log, without what was typed.</p>
      {error ? <div className="banner-error" role="alert">{error}</div> : null}
      {found && found.length === 0 ? <p className="muted">Nobody found.</p> : null}
      {found && found.length > 0 ? (
        <table className="table">
          <thead><tr><th>Nickname</th><th>Email</th><th>Status</th><th>Joined</th><th>Staff</th></tr></thead>
          <tbody>
            {found.map((p, i) => (
              <tr key={i}>
                <td style={{ fontWeight: 600 }}>{p.nickname}</td>
                <td>{p.email}</td>
                <td><span className={`pill ${p.status === 'Active' ? '' : 'pill-warning'}`}>{p.status}</span></td>
                <td>{when(p.joined)}</td>
                <td>{p.staff ?? 'No'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </section>
  );
}
