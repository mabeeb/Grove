import React, { useCallback, useEffect, useState } from 'react';
import { adminFetch } from '../api';

interface History { joined: number; removals: number; mutes: number }
interface Card { kind: 'workout' | 'week'; name?: string | null; minutes?: number | null; moves?: number; done?: number; planned?: number }
interface Item {
  kind: 'post' | 'comment'; id: string; nickname: string; text: string; card: Card | null; posted_at: number; on_post_by: string | null;
  state: 'visible' | 'auto_hidden' | 'removed' | 'deleted'; reports: number; first_at: number; reasons: { reason: string; count: number }[]; notes: string[]; history: History;
}
interface Appeal {
  id: string; nickname: string; action: string; kind: string; rule: number | null; removed_at: number; text: string; note: string; asked_at: number;
  yours: boolean; you_can_decide: boolean; history: History;
}
interface Person { id: string; nickname: string; state: 'muted' | 'removed'; until: number | null }
export interface Community {
  items: Item[]; appeals: Appeal[]; people: Person[]; rules: string[]; open: boolean;
  stats: { members: number; posts_week: number; reports_week: number; hours_to_check: number | null };
}
type Action = 'keep' | 'remove' | 'mute' | 'remove_member' | 'danger' | 'nickname';
type Tab = 'reports' | 'appeals' | 'people';

const at = (s: number) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(s * 1000);
const day = (s: number) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', day: 'numeric', month: 'short' }).format(s * 1000);
const many = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;
const past = (h: History) => `Joined ${day(h.joined)} · in the last 90 days: ${many(Math.max(0, h.removals), 'removal')}, ${many(h.mutes, 'pause')}`;
const cardLine = (c: Card) => (c.kind === 'week' ? `This week: ${c.done} of ${c.planned} sessions done` : ['Workout done', c.name, c.minutes ? `${c.minutes} min` : '', c.moves ? many(c.moves, 'move') : ''].filter(Boolean).join(' · '));

export function CommunityPage() {
  const [data, setData] = useState<Community | null>(null);
  const [tab, setTab] = useState<Tab>('reports');
  const [rule, setRule] = useState<Record<string, number>>({});
  const [sure, setSure] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await adminFetch<Community>('/v1/admin/community'));
    } catch (err: any) {
      setError(err?.message || 'Could not load the community.');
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
    } catch (err: any) {
      setError(err?.message || 'That did not work.');
    } finally {
      setSure(null);
      await load();
      setBusy(false);
    }
  };
  const act = (item: Item, action: Action) => run('/v1/admin/community/decisions', { kind: item.kind, id: item.id, action, rule: rule[item.id] ?? null }, {
    keep: `The ${item.kind} stays, and the reports are closed.`,
    remove: `The ${item.kind} was removed. ${item.nickname} is told which rule, not who reported it.`,
    mute: `${item.nickname} can read but not write for 7 days. Choose Keep or Remove for the ${item.kind}.`,
    remove_member: `${item.nickname} was removed from the community.`,
    danger: `The ${item.kind} is hidden. ${item.nickname} sees that we're worried, with the emergency number.`,
    nickname: `${item.nickname} has a neutral nickname now. Choose Keep or Remove for the ${item.kind}.`,
  }[action]);

  const chip = (key: Tab, label: string) => (
    <button type="button" className={`chip ${tab === key ? 'active' : ''}`} aria-pressed={tab === key} onClick={() => setTab(key)}>{label}</button>
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Community posts</h1>
          <p className="page-subtitle">Hidden ones first, then the oldest. Check each within 24 hours.</p>
        </div>
        {data ? (
          <div className="chip-row" role="group" aria-label="What to look at">
            {chip('reports', `Reports (${data.items.length})`)}{chip('appeals', `Second looks (${data.appeals.length})`)}{chip('people', `Paused or removed (${data.people.length})`)}
          </div>
        ) : null}
      </div>
      {error ? <div className="banner-error" role="alert">{error}</div> : null}
      {info ? <div className="banner-info" role="status">{info}</div> : null}
      {!data && !error ? <p className="muted">Loading...</p> : null}

      {data ? (
        <div className="stack">
          {data.open ? null : <div className="banner-info">The community is switched off in Settings. Nobody can open it.</div>}
          <div className="tiles">
            {[['Members', data.stats.members], ['Posts in 7 days', data.stats.posts_week], ['Reports in 7 days', data.stats.reports_week],
              ['Usual time to check', data.stats.hours_to_check === null ? 'None yet' : `${data.stats.hours_to_check} h`]].map(([label, value]) => (
              <div key={label} className="card tile"><div className="tile-label">{label}</div><div className="tile-value">{value}</div></div>
            ))}
          </div>

          {tab === 'reports' ? (
            <>
              {data.items.length === 0 ? <section className="card"><p className="muted">No open reports.</p></section> : null}
              {data.items.map((item) => (
                <section key={item.id} className="card" aria-label={`Reported ${item.kind} by ${item.nickname}`}>
                  <div className="card-head">
                    <h2 className="card-title">{item.nickname}</h2>
                    <span>
                      {item.state === 'auto_hidden' ? <span className="pill pill-error">Hidden automatically</span> : item.state === 'deleted' ? <span className="pill pill-neutral">They deleted it</span> : null}{' '}
                      <span className="pill">{many(item.reports, 'report')}</span>
                    </span>
                  </div>
                  <p className="tile-note">{item.kind === 'comment' ? `Comment on a post by ${item.on_post_by ?? 'someone'}` : 'Post'} · {at(item.posted_at)}</p>
                  {item.card ? <p className="summary-line">{cardLine(item.card)}</p> : null}
                  {item.text ? <p className="quote" style={{ whiteSpace: 'pre-wrap' }}>{item.text}</p> : null}
                  <p className="summary-line"><strong>Why:</strong> {item.reasons.map((r) => `${r.reason} (${r.count})`).join(' · ')}</p>
                  {item.notes.map((n, i) => <p key={i} className="summary-line">“{n}”</p>)}
                  <p className="tile-note">{past(item.history)}</p>

                  <label className="field-label" htmlFor={`rule-${item.id}`}>Rule it broke (the person sees this)</label>
                  <select id={`rule-${item.id}`} className="field-select" value={rule[item.id] ?? ''} onChange={(e) => setRule({ ...rule, [item.id]: Number(e.target.value) })}>
                    <option value="" disabled>Choose a rule</option>
                    {data.rules.map((text, i) => <option key={text} value={i + 1}>{i + 1}. {text}</option>)}
                  </select>
                  <div className="actions">
                    <button type="button" className="btn btn-glass" disabled={busy} onClick={() => void act(item, 'keep')}>Keep</button>
                    <button type="button" className="btn btn-danger" disabled={busy || !rule[item.id]} onClick={() => void act(item, 'remove')}>Remove</button>
                    <button type="button" className="btn btn-glass" disabled={busy || !rule[item.id]} onClick={() => void act(item, 'mute')}>Pause 7 days</button>
                    <button type="button" className="btn btn-glass" disabled={busy || !rule[item.id]} onClick={() => setSure(item.id)}>Remove from the community</button>
                    <button type="button" className="btn btn-glass" disabled={busy} onClick={() => void act(item, 'nickname')}>Reset nickname</button>
                    <button type="button" className="btn btn-glass" disabled={busy} onClick={() => void act(item, 'danger')}>Someone may be in danger</button>
                  </div>
                  {sure === item.id ? (
                    <div className="confirm">
                      <p>Remove {item.nickname} from the community? They can't post or join again, and all their posts disappear. They can ask once for another look.</p>
                      <div className="actions">
                        <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void act(item, 'remove_member')}>Yes, remove them</button>
                        <button type="button" className="btn btn-glass" disabled={busy} onClick={() => setSure(null)}>Cancel</button>
                      </div>
                    </div>
                  ) : null}
                </section>
              ))}
            </>
          ) : null}

          {tab === 'appeals' ? (
            <>
              {data.appeals.length === 0 ? <section className="card"><p className="muted">Nobody asked for another look.</p></section> : null}
              {data.appeals.map((a) => (
                <section key={a.id} className="card" aria-label={`Second look for ${a.nickname}`}>
                  <div className="card-head">
                    <h2 className="card-title">{a.nickname}</h2>
                    <span className="tile-note">Asked {at(a.asked_at)}</span>
                  </div>
                  <p className="tile-note">{a.action === 'remove_member' ? 'Removed from the community' : `Their ${a.kind} was removed`} on {day(a.removed_at)}{a.rule ? ` · rule ${a.rule}: ${data.rules[a.rule - 1]}` : ''}</p>
                  {a.text ? <p className="quote" style={{ whiteSpace: 'pre-wrap' }}>{a.text}</p> : null}
                  <p className="summary-line"><strong>Their note:</strong> {a.note || 'None'}</p>
                  <p className="tile-note">{past(a.history)}</p>
                  <div className="actions">
                    <button type="button" className="btn btn-primary" disabled={busy || !a.you_can_decide} onClick={() => void run(`/v1/admin/community/appeals/${a.id}`, { restore: true }, 'It was restored, and they are told.')}>{a.action === 'remove_member' ? 'Let them back' : `Restore the ${a.kind}`}</button>
                    <button type="button" className="btn btn-glass" disabled={busy || !a.you_can_decide} onClick={() => void run(`/v1/admin/community/appeals/${a.id}`, { restore: false }, 'It stays removed, and they are told.')}>Keep it removed</button>
                  </div>
                  <p className="tile-note">{!a.you_can_decide ? 'You removed it, so someone else on the team decides.' : a.yours ? "You removed it, but nobody else on the team can decide. It's final." : 'This decision is final.'}</p>
                </section>
              ))}
            </>
          ) : null}

          {tab === 'people' ? (
            <section className="card" aria-label="Paused or removed">
              {data.people.length === 0 ? <p className="muted">Nobody.</p> : null}
              {data.people.map((p) => (
                <div key={p.id} className="list-line" style={{ alignItems: 'center' }}>
                  <span><strong>{p.nickname}</strong> · {p.state === 'removed' ? 'removed from the community' : `paused until ${at(p.until!)}`}</span>
                  <button type="button" className="btn btn-glass btn-sm" aria-label={`Let ${p.nickname} back`} disabled={busy} onClick={() => void run(`/v1/admin/community/people/${p.id}/let-back`, {}, `${p.nickname} can take part again.`)}>Let back</button>
                </div>
              ))}
            </section>
          ) : null}

          <section className="card" aria-label="How to decide">
            <h2 className="card-title">How to decide</h2>
            <p className="summary-line">Remove only when a rule is clearly broken. Pause someone after a second removal in 90 days, and remove them after a third, or at once for hateful or sexual content.</p>
            <p className="summary-line">You never see a person's age, place, email or health answers. Every action goes in the audit log.</p>
          </section>
        </div>
      ) : null}
    </div>
  );
}
