import React, { useCallback, useEffect, useState } from 'react';
import { AdminApiError, adminFetch } from '../api';
import { ReauthModal } from '../components/ReauthModal';
import { when } from '../insights/ui';

type Reason = 'asked' | 'under_13' | 'rules' | 'fake';
interface Person { id: string; nickname: string; email: string; status: string; joined: number; staff: string | null }
interface Appeal { text: string; status: 'open' | 'accepted' | 'refused'; at: number; selfie: boolean }
interface Removal { id: string; nickname: string; email: string; reason: Reason; by: string; removed_at: number; delete_at: number; appeal: Appeal | null }

const REASONS: Record<Reason, string> = { asked: 'They asked for it', under_13: 'Under 13', rules: 'Broke the rules', fake: 'Fake or spam' };

/** What the person wrote, and their selfie when staff ask to see it: each look is in the audit log. */
function AppealBox({ removal: r, busy, onDecide }: { removal: Removal; busy: boolean; onDecide: (accept: boolean) => void }) {
  const [image, setImage] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const look = () => adminFetch<{ image: string }>(`/v1/admin/people/appeals/${r.id}/selfie`).then((a) => setImage(a.image)).catch((e) => setProblem(e?.message || 'Could not load the selfie.'));
  return (
    <div className="appeal" role="group" aria-label={`Appeal from ${r.nickname}`}>
      <strong>They asked us to look again, {when(r.appeal!.at)}</strong>
      <p className="quote">{r.appeal!.text}</p>
      {image ? <img src={image} alt={`Selfie of ${r.nickname}`} width={220} height={220} /> : r.appeal!.selfie ? (
        <div><button type="button" className="btn btn-glass btn-sm" onClick={() => void look()}>Show the selfie</button><p className="tile-note">{problem ?? 'Looking at it is written in the audit log. It is deleted when you answer.'}</p></div>
      ) : <p className="tile-note">No selfie: we don't ask anyone who may be under 18.</p>}
      <div className="actions">
        <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => onDecide(true)}>Open the account again</button>
        <button type="button" className="btn btn-danger btn-sm" disabled={busy} onClick={() => onDecide(false)}>Keep it closed</button>
      </div>
    </div>
  );
}

/** Asks why, and for the nickname, so a wrong click can't delete the wrong person. */
function Confirm({ person, busy, onCancel, onDelete }: { person: Person; busy: boolean; onCancel: () => void; onDelete: (reason: Reason, nickname: string) => void }) {
  const [reason, setReason] = useState<Reason | null>(null);
  const [typed, setTyped] = useState('');
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel(); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onCancel]);
  const matches = typed.trim().toLowerCase() === person.nickname.trim().toLowerCase();
  return (
    <div className="modal-backdrop">
      <div className="modal-card" role="dialog" aria-modal="true" aria-label={`Delete ${person.nickname}'s account`}>
        <h3 style={{ fontSize: 22, marginBottom: 8 }}>Delete {person.nickname}'s account?</h3>
        <p className="muted">{person.email} · joined {when(person.joined)}</p>
        <ul className="care" style={{ margin: '12px 0 18px' }}>
          <li>They are signed out now, and nobody sees them any more.</li>
          <li>We email them why, and they can ask us to look again.</li>
          <li>In 7 days everything is erased. Until then you can undo it here.</li>
        </ul>
        <form onSubmit={(e) => { e.preventDefault(); if (reason && matches) onDelete(reason, typed); }}>
          <div className="field-group">
            <span className="field-label" id="why">Why?</span>
            <div className="chip-row" role="group" aria-labelledby="why">
              {(Object.keys(REASONS) as Reason[]).map((r) => (
                <button key={r} type="button" className={`chip ${reason === r ? 'active' : ''}`} aria-pressed={reason === r} onClick={() => setReason(r)}>{REASONS[r]}</button>
              ))}
            </div>
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="typed">Type the nickname to confirm: {person.nickname}</label>
            <input id="typed" className="field-input" autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} autoFocus />
          </div>
          <div className="form-end">
            <button type="button" className="btn btn-glass" onClick={onCancel}>Cancel</button>
            <button type="submit" className="btn btn-danger" disabled={busy || !reason || !matches}>Delete account</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function DeleteAccountsPage() {
  const [text, setText] = useState('');
  const [found, setFound] = useState<Person[] | null>(null);
  const [waiting, setWaiting] = useState<Removal[] | null>(null);
  const [chosen, setChosen] = useState<Person | null>(null);
  const [needsPassword, setNeedsPassword] = useState<((pw: string) => Promise<void>) | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const load = useCallback(async () => {
    try { setWaiting((await adminFetch<{ removals: Removal[] }>('/v1/admin/people/removals')).removals); }
    catch (err: any) { setError(err?.message || 'Could not load the list.'); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const look = async () => setFound((await adminFetch<{ people: Person[] }>('/v1/admin/people/search', { method: 'POST', body: JSON.stringify({ text: text.trim() }) })).people);

  const run = async (work: (password?: string) => Promise<string>) => {
    if (busy) return;
    setBusy(true); setError(null); setInfo(null);
    const finish = async (password?: string) => {
      setInfo(await work(password));
      setChosen(null);
      await load();
      if (found) await look();
    };
    try { await finish(); } catch (err: any) {
      if (err instanceof AdminApiError && err.code === 'reauth_required') {
        setChosen(null);
        setNeedsPassword(() => async (pw: string) => { await finish(pw); setNeedsPassword(null); });
      } else { setChosen(null); setError(err?.message || 'That did not work.'); await load(); }
    } finally { setBusy(false); }
  };
  const told = (sent: boolean) => (sent ? ' We emailed them.' : " The email didn't go out.");

  const remove = (person: Person, reason: Reason, nickname: string) => run(async (confirm_password) => {
    const res = await adminFetch<{ delete_at: number; email_sent: boolean }>('/v1/admin/people/remove', { method: 'POST', body: JSON.stringify({ id: person.id, nickname, reason, confirm_password }) });
    return `${person.nickname}'s account is closed and will be erased on ${when(res.delete_at)}.${told(res.email_sent)}`;
  });
  const keep = (r: Removal) => run(async () => {
    const res = await adminFetch<{ email_sent: boolean }>('/v1/admin/people/keep', { method: 'POST', body: JSON.stringify({ id: r.id }) });
    return `${r.nickname}'s account stays. Nothing was lost.${told(res.email_sent)}`;
  });
  const decide = (r: Removal, accept: boolean) => run(async () => {
    const res = await adminFetch<{ email_sent: boolean }>('/v1/admin/people/appeals/decide', { method: 'POST', body: JSON.stringify({ id: r.id, accept }) });
    return (accept ? `${r.nickname}'s account is open again.` : `${r.nickname}'s account stays closed, and is erased on ${when(r.delete_at)} or soon after.`) + told(res.email_sent);
  });
  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setError(null); setInfo(null);
    try { await look(); } catch (err: any) { setError(err?.message || 'Could not search.'); } finally { setBusy(false); }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Delete accounts</h1>
          <p className="page-subtitle">Every deletion is in the audit log. You never see health answers or progress photos.</p>
        </div>
      </div>
      {error ? <div className="banner-error" role="alert">{error}</div> : null}
      {info ? <div className="banner-info" role="status">{info}</div> : null}
      <div className="stack">
        <section className="card">
          <h2 className="card-title">Find the person</h2>
          <form onSubmit={search} style={{ display: 'flex', gap: 10, maxWidth: 520 }}>
            <input className="field-input" aria-label="Nickname or whole email address" placeholder="Nickname or whole email address" value={text} onChange={(e) => setText(e.target.value)} />
            <button type="submit" className="btn btn-primary" disabled={busy || text.trim().length < 2}>Search</button>
          </form>
          {found && found.length === 0 ? <p className="muted" style={{ marginTop: 14 }}>Nobody found.</p> : null}
          {found && found.length > 0 ? (
            <div style={{ marginTop: 10 }}>
              {found.map((p) => (
                <div key={p.id} className="list-line person-line">
                  <div>
                    <strong>{p.nickname}</strong>
                    <div className="muted">{p.email} · joined {when(p.joined)}</div>
                  </div>
                  <span className={`pill ${p.status === 'Active' ? '' : 'pill-warning'}`}>{p.status}</span>
                  {p.staff ? <span className="pill pill-neutral">On the team</span> : p.status === 'Being deleted' ? null : (
                    <button type="button" className="btn btn-danger btn-sm" aria-label={`Delete ${p.nickname}'s account`} onClick={() => setChosen(p)}>Delete</button>
                  )}
                </div>
              ))}
            </div>
          ) : null}
        </section>
        <section className="card">
          <h2 className="card-title">Waiting out their 7 days</h2>
          {!waiting ? <p className="muted">Loading...</p> : waiting.length === 0 ? <p className="muted">Nobody.</p> : waiting.map((r) => (
            <div key={r.id} className="removal"><div className="list-line person-line">
              <div>
                <strong>{r.nickname}</strong>
                <div className="muted">{r.email} · {REASONS[r.reason]} · by {r.by}, {when(r.removed_at)}</div>
              </div>
              <span className="pill pill-warning">{r.appeal?.status === 'open' ? 'Appeal waiting' : `Erased on ${when(r.delete_at)}`}</span>
              {r.appeal?.status === 'refused' ? <span className="pill pill-neutral">Appeal answered</span> : null}
              <button type="button" className="btn btn-glass btn-sm" disabled={busy} aria-label={`Undo: keep ${r.nickname}'s account`} onClick={() => void keep(r)}>Undo</button>
            </div>
            {r.appeal?.status === 'open' ? <AppealBox removal={r} busy={busy} onDecide={(accept) => void decide(r, accept)} /> : null}
            </div>
          ))}
          <p className="tile-note">People who delete their own account in the app aren't listed. You see only how many, on Requests.</p>
        </section>
      </div>
      {chosen ? <Confirm person={chosen} busy={busy} onCancel={() => setChosen(null)} onDelete={(reason, nickname) => void remove(chosen, reason, nickname)} /> : null}
      <ReauthModal open={needsPassword !== null} onCancel={() => setNeedsPassword(null)} onConfirm={async (pw) => { await needsPassword?.(pw); }} />
    </div>
  );
}
