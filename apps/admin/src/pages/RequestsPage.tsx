import React, { useCallback, useEffect, useState } from 'react';
import { AdminApiError, adminFetch } from '../api';
import { ReauthModal } from '../components/ReauthModal';
import { when } from '../insights/ui';

type Blocked = 'no_account' | 'old_email_works' | 'new_email_taken' | 'too_soon' | null;
interface Recovery {
  id: string; old_email: string; new_email: string; nickname: string; details: string; asked_at: number; owner_told: boolean;
  account: { nickname_matches: boolean; joined: number; last_workout: string | null; used_since: boolean; has_backup_email: boolean } | null;
  blocked: Blocked;
}
interface Nickname { member_id: string; nickname: string; reports: number; first_at: number; hidden: boolean }
interface Hidden { member_id: string; nickname: string; hidden_at: number }
interface ProfileReport { member_id: string; nickname: string; kind: 'picture' | 'bio'; bio: string | null; reports: number; first_at: number }
/** Only how many, never who (apps/api/privacy.py). The last three are for 30 days. */
interface Privacy { waiting: number; late: number; downloaded: number; deleted: number; cancelled: number }
export interface Requests { recovery: Recovery[] | null; nicknames: Nickname[] | null; profiles: ProfileReport[] | null; hidden: Hidden[] | null; privacy: Privacy | null }

const WHY: Record<Exclude<Blocked, null>, string> = {
  no_account: 'No account uses that email, so there is nothing to move.',
  old_email_works: "Someone used a code sent to the old email around the time of this request, so the owner can still read it. Don't approve this one.",
  new_email_taken: 'The new email already has its own account.',
  too_soon: 'This arrived less than 24 hours ago, so the owner may not have seen our email yet. You can wait, or approve it early if you are sure.',
};
const day = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** Reasons to slow down. Staff decide, so these never block. */
function Care({ request: r }: { request: Recovery }) {
  const reasons = [
    ...(r.account?.used_since ? ['Someone is still using this account, so the owner may not have lost it.'] : []),
    ...(r.account?.has_backup_email ? ['It has a backup email, which the owner could have used instead.'] : []),
    ...(r.account && !r.account.nickname_matches ? ["The nickname doesn't match."] : []),
    ...(r.owner_told ? [] : ["The old email was never told, so the owner hasn't had a chance to stop this."]),
  ];
  if (reasons.length === 0) return null;
  return (
    <div className="confirm">
      <p><strong>Take extra care</strong></p>
      <ul className="care">{reasons.map((text) => <li key={text}>{text}</li>)}</ul>
    </div>
  );
}

/** Loaded only when someone asks for it: each look is in the audit log. */
function ReportedPicture({ memberId, nickname }: { memberId: string; nickname: string }) {
  const [image, setImage] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  if (image) return <img src={image} alt={`Reported picture of ${nickname}`} width={220} height={220} style={{ borderRadius: 18, display: 'block' }} />;
  return (
    <div>
      <button
        type="button" className="btn btn-glass btn-sm"
        onClick={() => adminFetch<{ image: string }>(`/v1/admin/requests/pictures/${memberId}`).then((r) => setImage(r.image)).catch((e) => setProblem(e?.message || 'Could not load the picture.'))}
      >Show the picture</button>
      <p className="tile-note">{problem ?? 'It may be upsetting. Looking at it is written in the audit log.'}</p>
    </div>
  );
}

export function RequestsPage() {
  const [data, setData] = useState<Requests | null>(null);
  const [tab, setTab] = useState<'recovery' | 'nicknames' | 'data' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [approving, setApproving] = useState<string | null>(null);
  const [needsPassword, setNeedsPassword] = useState<((pw: string) => Promise<void>) | null>(null);

  const load = useCallback(async () => {
    try {
      const next = await adminFetch<Requests>('/v1/admin/requests');
      setData(next);
      setTab((t) => t ?? (next.recovery ? 'recovery' : 'nicknames'));
    } catch (err: any) {
      setError(err?.message || 'Could not load requests.');
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const run = async (work: (password?: string) => Promise<string>) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    setInfo(null);
    const finish = async (password?: string) => {
      setInfo(await work(password));
      setApproving(null);
      await load();
    };
    try {
      await finish();
    } catch (err: any) {
      if (err instanceof AdminApiError && err.code === 'reauth_required') {
        setNeedsPassword(() => async (pw: string) => {
          await finish(pw);
          setNeedsPassword(null);
        });
      } else {
        setError(err?.message || 'That did not work.');
        await load();
      }
    } finally {
      setBusy(false);
    }
  };

  const recover = (id: string, decision: 'approve' | 'more' | 'reject', early = false) =>
    run(async (password) => {
      const res = await adminFetch<{ email_sent: boolean }>(`/v1/admin/requests/recovery/${id}`, {
        method: 'POST',
        body: JSON.stringify({ decision, ...(early ? { early } : {}), ...(password ? { confirm_password: password } : {}) }),
      });
      const done = { approve: 'The account has moved to the new email.', more: 'Asked for more.', reject: 'Rejected.' }[decision];
      return res.email_sent ? `${done} We emailed them.` : `${done} The email did not go out, so the email sender needs a look.`;
    });

  const moderate = (who: { member_id: string; nickname: string }, decision: 'reset' | 'hide' | 'show' | 'dismiss') =>
    run(async () => {
      await adminFetch('/v1/admin/requests/nicknames', { method: 'POST', body: JSON.stringify({ ...who, decision }) });
      return {
        reset: `"${who.nickname}" was reset. The person is told, not who reported it.`,
        hide: `"${who.nickname}" is hidden from the leaderboard.`,
        show: `"${who.nickname}" is back on the leaderboard.`,
        dismiss: `The reports about "${who.nickname}" were dismissed.`,
      }[decision];
    });

  const judge = (r: ProfileReport, decision: 'remove' | 'dismiss') =>
    run(async () => {
      await adminFetch('/v1/admin/requests/profiles', { method: 'POST', body: JSON.stringify({ member_id: r.member_id, kind: r.kind, decision }) });
      return decision === 'remove' ? `The ${r.kind} of "${r.nickname}" was removed. They are told in their profile.` : `The reports about the ${r.kind} of "${r.nickname}" were dismissed.`;
    });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Requests</h1>
          <p className="page-subtitle">Every decision is in the audit log. No health answers on this page.</p>
        </div>
        {data?.recovery ? (
          <div className="chip-row" role="group" aria-label="Kind of request">
            <button type="button" className={`chip ${tab === 'recovery' ? 'active' : ''}`} aria-pressed={tab === 'recovery'} onClick={() => setTab('recovery')}>
              Account recovery ({data.recovery.length})
            </button>
            {data.nicknames ? (
              <button type="button" className={`chip ${tab === 'nicknames' ? 'active' : ''}`} aria-pressed={tab === 'nicknames'} onClick={() => setTab('nicknames')}>
                Reports ({data.nicknames.length + (data.profiles?.length ?? 0)})
              </button>
            ) : null}
            {data.privacy ? (
              <button type="button" className={`chip ${tab === 'data' ? 'active' : ''}`} aria-pressed={tab === 'data'} onClick={() => setTab('data')}>
                Data requests{data.privacy.late ? ` (${data.privacy.late} stuck)` : ''}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {error ? <div className="banner-error" role="alert">{error}</div> : null}
      {info ? <div className="banner-info" role="status">{info}</div> : null}
      {!data && !error ? <p className="muted">Loading...</p> : null}

      {tab === 'data' && data?.privacy ? (
        <section className="card" aria-label="Data requests">
          <h2 className="card-title">People and their data</h2>
          <p className="muted">This runs by itself. You see how many, never who.</p>
          <div className="list-line"><span>Accounts waiting out their 7 days</span><strong>{data.privacy.waiting}</strong></div>
          <div className="list-line"><span>Accounts deleted, last 30 days</span><strong>{data.privacy.deleted}</strong></div>
          <div className="list-line"><span>Changed their mind, last 30 days</span><strong>{data.privacy.cancelled}</strong></div>
          <div className="list-line"><span>Copies of data downloaded, last 30 days</span><strong>{data.privacy.downloaded}</strong></div>
          {data.privacy.late
            ? <p className="banner-error" style={{ margin: '16px 0 0' }}>{data.privacy.late === 1 ? '1 account is' : `${data.privacy.late} accounts are`} more than 3 hours late. Grove tries again every hour. If this stays, whoever runs the server needs to look at its log.</p>
            : <p className="tile-note">Nothing here needs a click.</p>}
        </section>
      ) : null}

      {tab === 'recovery' && data?.recovery ? (
        <div className="stack">
          {data.recovery.length === 0 ? <section className="card"><p className="muted">Nobody is waiting.</p></section> : null}
          {data.recovery.map((r) => (
            <section key={r.id} className="card" aria-label={`Recovery request from ${r.nickname}`}>
              <div className="card-head">
                <h2 className="card-title">{r.nickname}</h2>
                <span className="tile-note">Asked {when(r.asked_at)}</span>
              </div>
              <div className="two">
                <div>
                  <h3 className="list-head">What they say</h3>
                  <div className="list-line"><span>Old email</span><strong>{r.old_email}</strong></div>
                  <div className="list-line"><span>New email</span><strong>{r.new_email}</strong></div>
                  <div className="list-line"><span>Nickname</span><strong>{r.nickname}</strong></div>
                  <p className="quote">{r.details}</p>
                </div>
                <div>
                  <h3 className="list-head">What the account shows</h3>
                  {r.account ? (
                    <>
                      <div className="list-line"><span>Nickname</span><strong>{r.account.nickname_matches ? 'Matches' : 'Does not match'}</strong></div>
                      <div className="list-line"><span>Joined</span><strong>{when(r.account.joined)}</strong></div>
                      <div className="list-line"><span>Last workout</span><strong>{r.account.last_workout ? day(r.account.last_workout) : 'None saved'}</strong></div>
                      <div className="list-line"><span>Used since this request</span><strong>{r.account.used_since ? 'Yes' : 'No'}</strong></div>
                      <div className="list-line"><span>Old email told</span><strong>{r.owner_told ? 'Yes' : 'No, our email did not go out'}</strong></div>
                    </>
                  ) : <p className="muted">Nothing: no account uses that email.</p>}
                </div>
              </div>
              {r.account ? <Care request={r} /> : null}
              {r.blocked ? <p className="banner-info" style={{ margin: '16px 0 0' }}>{WHY[r.blocked]}</p> : null}
              {approving === r.id ? (
                <div className="confirm">
                  <p>Move this account to <strong>{r.new_email}</strong>? Every device is signed out, and both addresses get an email.</p>
                  <div className="actions">
                    <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void recover(r.id, 'approve', r.blocked === 'too_soon')}>{r.blocked === 'too_soon' ? "Yes, I'm sure: move it now" : 'Yes, move it'}</button>
                    <button type="button" className="btn btn-glass" disabled={busy} onClick={() => setApproving(null)}>Cancel</button>
                  </div>
                </div>
              ) : (
                <div className="actions">
                  <button type="button" className="btn btn-primary" disabled={busy || (r.blocked !== null && r.blocked !== 'too_soon')} onClick={() => setApproving(r.id)}>{r.blocked === 'too_soon' ? 'Approve early' : 'Approve and move to new email'}</button>
                  <button type="button" className="btn btn-glass" disabled={busy} onClick={() => void recover(r.id, 'more')}>Ask for more</button>
                  <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void recover(r.id, 'reject')}>Reject</button>
                </div>
              )}
            </section>
          ))}
        </div>
      ) : null}

      {tab === 'nicknames' && data?.nicknames ? (
        <div className="stack">
          {data.nicknames.length + (data.profiles?.length ?? 0) === 0 ? <section className="card"><p className="muted">No open reports.</p></section> : null}
          {(data.profiles ?? []).map((r) => (
            <section key={`${r.member_id}-${r.kind}`} className="card" aria-label={`Reported ${r.kind} of ${r.nickname}`}>
              <div className="card-head">
                <h2 className="card-title">{r.kind === 'picture' ? 'Picture' : 'Bio'} of {r.nickname}</h2>
                <span className="tile-note">{r.reports} {r.reports === 1 ? 'report' : 'reports'} · first on {when(r.first_at)}</span>
              </div>
              {r.kind === 'bio' ? <p className="quote">{r.bio}</p> : <ReportedPicture memberId={r.member_id} nickname={r.nickname} />}
              <div className="actions">
                <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void judge(r, 'remove')}>Remove {r.kind}</button>
                <button type="button" className="btn btn-glass" disabled={busy} onClick={() => void judge(r, 'dismiss')}>Dismiss</button>
              </div>
              <p className="tile-note">From 3 reports it's hidden for everyone until you decide. The person is told if it's removed, not who reported it.</p>
            </section>
          ))}
          {data.nicknames.map((n) => (
            <section key={n.member_id} className="card" aria-label={`Reported nickname ${n.nickname}`}>
              <div className="card-head">
                <h2 className="card-title">{n.nickname}</h2>
                <span className="tile-note">{n.reports} {n.reports === 1 ? 'report' : 'reports'} · first on {when(n.first_at)}</span>
              </div>
              <div className="actions" style={{ marginTop: 4 }}>
                <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void moderate(n, 'reset')}>Reset nickname</button>
                <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void moderate(n, 'hide')}>Hide from leaderboard</button>
                <button type="button" className="btn btn-glass" disabled={busy} onClick={() => void moderate(n, 'dismiss')}>Dismiss</button>
              </div>
              <p className="tile-note">The person is told their nickname was reset, not who reported it.</p>
            </section>
          ))}
          {data.hidden && data.hidden.length > 0 ? (
            <section className="card">
              <h2 className="card-title">Hidden from the leaderboard</h2>
              {data.hidden.map((h) => (
                <div key={h.member_id} className="list-line" style={{ alignItems: 'center' }}>
                  <span><strong>{h.nickname}</strong> · since {when(h.hidden_at)}</span>
                  <button type="button" className="btn btn-glass btn-sm" aria-label={`Show ${h.nickname} again`} disabled={busy} onClick={() => void moderate(h, 'show')}>Show again</button>
                </div>
              ))}
            </section>
          ) : null}
        </div>
      ) : null}

      <ReauthModal open={needsPassword !== null} onCancel={() => setNeedsPassword(null)} onConfirm={async (pw) => { await needsPassword?.(pw); }} />
    </div>
  );
}
