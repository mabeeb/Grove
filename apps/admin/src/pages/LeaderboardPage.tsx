import React, { useState } from 'react';
import { countryName, FEW, LoadState, Num, num, PageTop, Period, PeriodChips, Tile, useInsights, when } from '../insights/ui';

interface Standing { rank: number; nickname: string; country: string | null; points: number }
interface Board {
  members: Num; share_of_active: Num; shared_country: Num; countries: number;
  leaders: { country: string; members: Num; leader: Standing | null }[];
  nigeria: Standing[]; world: Standing[];
  country: { code: string; rows: Standing[] } | null;
  reports: { nickname: string; reports: number; last_at: number; still_used: boolean }[];
  updated_at: number;
}

function Standings({ title, rows }: { title: string; rows: Standing[] }) {
  return (
    <section className="card card-flush">
      <h2 className="card-title" style={{ padding: '20px 20px 12px' }}>{title}</h2>
      {rows.length === 0 ? <p className="muted" style={{ padding: '0 20px 20px' }}>Nobody has points yet.</p> : (
        <table className="table">
          <thead><tr><th>#</th><th>Nickname</th><th>Country</th><th style={{ textAlign: 'right' }}>Points</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.rank}>
                <td>{r.rank}</td><td style={{ fontWeight: 600 }}>{r.nickname}</td><td>{countryName(r.country)}</td>
                <td style={{ textAlign: 'right' }}>{num(r.points)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

export function LeaderboardPage() {
  const [period, setPeriod] = useState<Period>('week');
  const [country, setCountry] = useState<string | null>(null);
  const { data, error, load } = useInsights<Board>(`leaderboard?period=${period}${country ? `&country=${country}` : ''}`);
  return (
    <div>
      <PageTop title="Leaderboard" note="Adults only · ties go to whoever got there first" updatedAt={data?.updated_at}>
        <PeriodChips value={period} onChange={setPeriod} />
      </PageTop>
      {!data || error ? <LoadState error={error} onRetry={load} /> : (
        <div className="stack">
          <div className="tiles four">
            <Tile label="Members" value={data.members} note={data.share_of_active === null ? undefined : `${data.share_of_active}% of active people`} />
            <Tile label="Shared a country" value={data.shared_country} />
            <Tile label="Countries" value={data.countries} />
            <Tile label="Reported nicknames" value={data.reports.length} />
          </div>
          <section className="card card-flush">
            <h2 className="card-title" style={{ padding: '20px 20px 12px' }}>Leader of each country</h2>
            {data.leaders.length === 0 ? <p className="muted" style={{ padding: '0 20px 20px' }}>Nobody has shared a country yet.</p> : (
              <table className="table">
                <thead><tr><th>Country</th><th>Leader</th><th>Points</th><th>Members</th><th /></tr></thead>
                <tbody>
                  {data.leaders.map((r) => (
                    <tr key={r.country}>
                      <td style={{ fontWeight: 600 }}>{countryName(r.country)}</td>
                      <td>{r.leader?.nickname ?? 'No points yet'}</td>
                      <td>{r.leader ? num(r.leader.points) : ''}</td>
                      <td>{r.members === null ? FEW : num(r.members)}</td>
                      <td style={{ textAlign: 'right' }}>
                        <button type="button" className="btn btn-glass btn-sm" aria-pressed={country === r.country} aria-label={`Top 50 in ${countryName(r.country)}`} onClick={() => setCountry(country === r.country ? null : r.country)}>
                          {country === r.country ? 'Hide top 50' : 'Top 50'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
          {data.country ? <Standings title={`Top 50 in ${countryName(data.country.code)}`} rows={data.country.rows} /> : null}
          <div className="two">
            <Standings title="Top 10 in Nigeria" rows={data.nigeria} />
            <Standings title="Top 10 worldwide" rows={data.world} />
          </div>
          <section className="card card-flush">
            <h2 className="card-title" style={{ padding: '20px 20px 12px' }}>Reported nicknames</h2>
            {data.reports.length === 0 ? <p className="muted" style={{ padding: '0 20px 20px' }}>Nothing reported.</p> : (
              <table className="table">
                <thead><tr><th>Nickname</th><th>Reports</th><th>Last reported</th><th>Still used</th></tr></thead>
                <tbody>
                  {data.reports.map((r) => (
                    <tr key={r.nickname + r.last_at}>
                      <td style={{ fontWeight: 600 }}>{r.nickname}</td><td>{r.reports}</td><td>{when(r.last_at)}</td><td>{r.still_used ? 'Yes' : 'No'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
