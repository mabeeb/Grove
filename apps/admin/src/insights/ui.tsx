import React, { useCallback, useEffect, useRef, useState } from 'react';
import { adminFetch } from '../api';
import COUNTRIES from './countries.json';

/** null from the server always means: fewer than 10 people, so the number is never sent. */
export type Num = number | null;
export type Period = 'week' | 'month' | 'all';
export interface Shares { rows: { label: string; percent: number }[]; some_hidden: boolean }
export interface DayValue { date: string; value: Num }

export const FEW = 'Fewer than 10 people';
const NAMES = new Map(COUNTRIES.map((c) => [c.code, c.name]));
export const countryName = (code: string | null) => (code ? NAMES.get(code) ?? code : '');
export const num = (n: number) => n.toLocaleString('en-US');
const dayLabel = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
export const when = (seconds: number) =>
  new Date(seconds * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/** Loads one insights page, and again when the period changes. A slow old answer is dropped. */
export function useInsights<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(0);
  const load = useCallback(() => {
    const mine = ++latest.current;
    setError(null);
    adminFetch<T>(`/v1/admin/insights/${path}`)
      .then((next) => { if (latest.current === mine) setData(next); })
      .catch((err: any) => { if (latest.current === mine) setError(err?.message || 'Could not load this page.'); });
  }, [path]);
  useEffect(() => {
    load();
    return () => { latest.current += 1; };
  }, [load]);
  return { data, error, load };
}

export function PageTop({ title, note, updatedAt, children }: {
  title: string; note?: string; updatedAt?: number; children?: React.ReactNode;
}) {
  const time = updatedAt
    ? new Date(updatedAt * 1000).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
    : null;
  return (
    <div className="page-header">
      <div>
        <h1 className="page-title">{title}</h1>
        <p className="page-subtitle">
          {note ?? 'Totals only · groups under 10 people are hidden'}
          {time ? ` · updated ${time}` : ''}
        </p>
      </div>
      {children}
    </div>
  );
}

export function PeriodChips({ value, onChange }: { value: Period; onChange: (p: Period) => void }) {
  const options: [Period, string][] = [['week', 'This week'], ['month', 'This month'], ['all', 'All time']];
  return (
    <div className="chip-row" role="group" aria-label="Period">
      {options.map(([id, label]) => (
        <button key={id} type="button" className={`chip ${value === id ? 'active' : ''}`} aria-pressed={value === id} onClick={() => onChange(id)}>
          {label}
        </button>
      ))}
    </div>
  );
}

export function LoadState({ error, onRetry }: { error: string | null; onRetry: () => void }) {
  if (!error) return <p style={{ color: 'var(--ink2)' }}>Loading...</p>;
  return (
    <div>
      <div className="banner-error" role="alert">{error}</div>
      <button type="button" className="btn btn-glass" onClick={onRetry}>Try again</button>
    </div>
  );
}

/** One number. Under it, the change from the same time in the week or month before. */
export function Tile({ label, value, unit = '', change, period, note }: {
  label: string; value: Num; unit?: string; change?: Num; period?: Period; note?: string;
}) {
  return (
    <div className="card tile">
      <div className="tile-label">{label}</div>
      {value === null ? <div className="tile-few">{FEW}</div> : <div className="tile-value">{num(value)}{unit}</div>}
      {value !== null && change !== null && change !== undefined ? (
        <div className="tile-note">
          {change === 0 ? 'Same as' : `${change > 0 ? '+' : '−'}${num(Math.abs(change))}% on`} the same time last {period}
        </div>
      ) : note ? <div className="tile-note">{note}</div> : null}
    </div>
  );
}

/** Shares as bars, each with its name and percent beside it. */
export function Bars({ title, shares, empty }: { title: string; shares: Shares; empty?: string }) {
  return (
    <section className="card">
      <h2 className="card-title">{title}</h2>
      {shares.rows.length === 0 ? <p className="muted">{empty ?? `${FEW} in every group so far.`}</p> : (
        <div className="bars">
          {shares.rows.map((row) => (
            <div key={row.label} className="bar-row" title={`${row.label}: ${row.percent}%`}>
              <span>{row.label}</span>
              <span className="bar-track"><span className="bar-fill" style={{ width: `${Math.max(1, row.percent)}%` }} /></span>
              <strong>{row.percent}%</strong>
            </div>
          ))}
        </div>
      )}
      {shares.rows.length > 0 && shares.some_hidden ? (
        <p className="tile-note">Groups with fewer than 10 people are left out, and the rest add up to 100%.</p>
      ) : null}
    </section>
  );
}

const W = 520;
const H = 190;
const PAD = { left: 40, right: 12, top: 14, bottom: 26 };

/** A clean top for the scale, so the grid lines fall on whole round numbers. */
function niceTop(max: number): number {
  const step = 10 ** Math.floor(Math.log10(Math.max(10, max)));
  const unit = [0.2, 0.4, 1, 2].map((m) => m * step).find((u) => u * 5 >= max) ?? step * 2;
  return unit * 5;
}

/** One line for the last 30 days. A day with fewer than 10 people is a gap, never a zero. */
export function LineChart({ title, days }: { title: string; days: DayValue[] }) {
  const [at, setAt] = useState<number | null>(null);
  const known = days.filter((d) => d.value !== null);
  const top = niceTop(Math.max(0, ...known.map((d) => d.value as number)));
  const x = (i: number) => PAD.left + (i / (days.length - 1)) * (W - PAD.left - PAD.right);
  const y = (v: number) => H - PAD.bottom - (v / top) * (H - PAD.top - PAD.bottom);
  const runs: number[][] = [];
  days.forEach((d, i) => {
    if (d.value === null) return;
    const last = runs[runs.length - 1];
    if (last && last[last.length - 1] === i - 1) last.push(i);
    else runs.push([i]);
  });
  const nearest = (clientX: number, box: DOMRect) => {
    const px = ((clientX - box.left) / box.width) * W;
    return Math.min(days.length - 1, Math.max(0, Math.round(((px - PAD.left) / (W - PAD.left - PAD.right)) * (days.length - 1))));
  };
  const day = at === null ? null : days[at];

  return (
    <section className="card">
      <h2 className="card-title">{title}</h2>
      <p className="tile-note" style={{ marginTop: 0 }}>Each day, last 30 days</p>
      {known.length === 0 ? <p className="muted">{FEW} a day so far.</p> : (
        <>
          <div className="chart-box">
            <svg
              viewBox={`0 0 ${W} ${H}`}
              role="img"
              aria-label={`${title}, last 30 days. The table below has every day.`}
              tabIndex={0}
              onPointerMove={(e) => setAt(nearest(e.clientX, e.currentTarget.getBoundingClientRect()))}
              onPointerLeave={() => setAt(null)}
              onFocus={() => setAt(days.length - 1)}
              onBlur={() => setAt(null)}
              onKeyDown={(e) => {
                if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
                e.preventDefault();
                setAt((i) => Math.min(days.length - 1, Math.max(0, (i ?? days.length - 1) + (e.key === 'ArrowLeft' ? -1 : 1))));
              }}
            >
              {[0, 0.2, 0.4, 0.6, 0.8, 1].map((part) => (
                <g key={part}>
                  <line x1={PAD.left} x2={W - PAD.right} y1={y(top * part)} y2={y(top * part)} className={part ? 'grid' : 'axis'} />
                  <text x={PAD.left - 8} y={y(top * part) + 4} textAnchor="end" className="tick">{num(Math.round(top * part))}</text>
                </g>
              ))}
              {[0, 10, 20, 29].map((i) => (
                <text key={i} x={x(i)} y={H - 8} textAnchor={i === 0 ? 'start' : i === 29 ? 'end' : 'middle'} className="tick">{dayLabel(days[i].date)}</text>
              ))}
              {day ? <line x1={x(at!)} x2={x(at!)} y1={PAD.top} y2={H - PAD.bottom} className="crosshair" /> : null}
              {runs.map((run) =>
                run.length === 1 ? <circle key={run[0]} cx={x(run[0])} cy={y(days[run[0]].value!)} r={4} className="dot" /> : (
                  <polyline key={run[0]} className="line" points={run.map((i) => `${x(i)},${y(days[i].value!)}`).join(' ')} />
                ),
              )}
              {day && day.value !== null ? <circle cx={x(at!)} cy={y(day.value)} r={5} className="dot ring" /> : null}
            </svg>
            {day ? (
              <div className="chart-tip" style={{ left: `${(x(at!) / W) * 100}%`, transform: `translateX(${at! > 20 ? '-105%' : '5%'})` }} role="status">
                <strong>{day.value === null ? FEW : num(day.value)}</strong>
                <span>{dayLabel(day.date)}</span>
              </div>
            ) : null}
          </div>
          {known.length < days.length ? <p className="tile-note">Gaps are days with fewer than 10 people.</p> : null}
          <details>
            <summary>Show as a table</summary>
            <div className="chart-table">
              <table className="table">
                <thead><tr><th>Day</th><th>{title}</th></tr></thead>
                <tbody>
                  {[...days].reverse().map((d) => (
                    <tr key={d.date}><td>{dayLabel(d.date)}</td><td>{d.value === null ? FEW : num(d.value)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </section>
  );
}
