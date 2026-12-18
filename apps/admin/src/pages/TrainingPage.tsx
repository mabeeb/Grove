import React, { useState } from 'react';
import { Bars, FEW, LoadState, Num, num, PageTop, Period, PeriodChips, Shares, Tile, useInsights } from '../insights/ui';

interface Training {
  sessions: Num; sessions_kept: Num; with_checkin: Num; went_lighter: Num; plans_on_hold: Num; rest_days: Num;
  levels: Shares; days: Shares;
  reviews: { count: Num; ratings: Shares; up: Num; down: Num };
  updated_at: number;
}

export function TrainingPage() {
  const [period, setPeriod] = useState<Period>('week');
  const { data, error, load } = useInsights<Training>(`training?period=${period}`);
  return (
    <div>
      <PageTop title="Training" updatedAt={data?.updated_at}><PeriodChips value={period} onChange={setPeriod} /></PageTop>
      {!data || error ? <LoadState error={error} onRetry={load} /> : (
        <div className="stack">
          <div className="tiles three">
            <Tile label="Sessions done" value={data.sessions} />
            <Tile label="Planned sessions done" value={data.sessions_kept} unit="%" />
            <Tile label="Sessions with a check-in" value={data.with_checkin} unit="%" />
            <Tile label="Went lighter" value={data.went_lighter} unit="%" note="of check-ins" />
            <Tile label="Plans on hold now" value={data.plans_on_hold} note="for a doctor or a safety check" />
            <Tile label="Rest days for health" value={data.rest_days} />
          </div>
          <div className="two">
            <Bars title="Plans by level" shares={data.levels} />
            <Bars title="Days a week" shares={data.days} />
          </div>
          <div className="two">
            <Bars title="Weekly reviews" shares={data.reviews.ratings} empty={`${FEW} gave each answer.`} />
            <section className="card">
              <h2 className="card-title">After the weekly review</h2>
              {([['Reviews done', data.reviews.count], ['Moved up', data.reviews.up], ['Moved down', data.reviews.down]] as [string, Num][]).map(([label, n]) => (
                <div key={label} className="list-line"><span>{label}</span><strong>{n === null ? FEW : num(n)}</strong></div>
              ))}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
