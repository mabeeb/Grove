import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AskModal, type Question } from '../components/AskModal';
import { adminFetch } from '../api';
import { plain } from '../words';
import { useAdminAuth } from '../authContext';

interface ExerciseItem {
  id: string;
  name: string;
  category: string;
  group_name: string;
  difficulty: string;
  status: string;
  updated_by: string | null;
  reviewed_by: string | null;
  review_note: string | null;
  safety_pause_reason: string | null;
}

const STATUSES = ['all', 'published', 'in_review', 'draft', 'paused', 'retired'];

function statusPillClass(st: string): string {
  if (st === 'published') return 'pill';
  if (st === 'in_review') return 'pill pill-warning';
  if (st === 'paused' || st === 'retired') return 'pill pill-error';
  return 'pill pill-neutral';
}

export function ExercisesPage() {
  const { staff, hasPerm } = useAdminAuth();
  const isSuperAdmin = Boolean(staff?.roles?.some((r) => r.id === 'super_admin'));

  const [items, setItems] = useState<ExerciseItem[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [q, setQ] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);

  const load = async () => {
    try {
      const params = new URLSearchParams({ status_filter: statusFilter, q });
      const res = await adminFetch<{ exercises: ExerciseItem[] }>(`/v1/admin/content/exercises?${params}`);
      setItems(res.exercises);
    } catch (err: any) {
      setError(err?.message || 'Could not load exercises.');
    }
  };

  useEffect(() => {
    void load();
  }, [statusFilter, q]);

  const handleReview = (id: string, decision: 'approve' | 'reject') => {
    if (decision === 'approve') { void review(id, decision, ''); return; }
    setQuestion({ title: 'Send back to the editor', label: 'Note for the editor (optional)', button: 'Send back', onAnswer: (note) => void review(id, decision, note) });
  };

  const review = async (id: string, decision: 'approve' | 'reject', note: string) => {
    setError(null);
    setInfo(null);
    try {
      await adminFetch(`/v1/admin/content/exercises/${id}/review`, {
        method: 'POST',
        body: JSON.stringify({ decision, note }),
      });
      setInfo(decision === 'approve' ? `Published ${id}.` : `Returned ${id} to draft.`);
      await load();
    } catch (err: any) {
      const probs = err?.problems?.length ? ` (${err.problems.join('; ')})` : '';
      setError((err?.message || 'Review failed.') + probs);
    }
  };

  const handleSafetyPause = (id: string) => {
    setQuestion({ title: 'Pause for safety', label: 'Why? The move leaves live sessions at once.', button: 'Pause', least: 3, onAnswer: (reason) => void pause(id, reason) });
  };

  const pause = async (id: string, reason: string) => {
    setError(null);
    setInfo(null);
    try {
      await adminFetch(`/v1/admin/content/exercises/${id}/pause`, {
        method: 'POST',
        body: JSON.stringify({ reason: reason.trim() }),
      });
      setInfo(`Paused ${id}. It is removed from live app sessions immediately.`);
      await load();
    } catch (err: any) {
      setError(err?.message || 'Could not pause exercise.');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Exercises</h1>
          <p className="page-subtitle">
            Database-backed exercise library. Editors submit drafts; Super admin approves and publishes to the live app.
          </p>
        </div>
        {hasPerm('content.edit') && (
          <Link to="/content/exercises/new" className="btn btn-primary">
            + New exercise
          </Link>
        )}
      </div>

      {error && <div className="banner-error">{error}</div>}
      {info && <div className="banner-info">{info}</div>}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 18, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              className={`chip ${statusFilter === st ? 'active' : ''}`}
              onClick={() => setStatusFilter(st)}
            >
              {st === 'all' ? 'All' : plain(st)}
            </button>
          ))}
        </div>
        <div style={{ width: 260 }}>
          <input
            className="field-input"
            placeholder="Search name, ID, or group..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </div>

      <div className="card card-flush">
        <table className="table rows">
          <thead>
            <tr>
              <th>Exercise</th>
              <th>Category / Group</th>
              <th>Difficulty</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((ex) => (
              <tr key={ex.id}>
                <td>
                  <div style={{ fontWeight: 600 }}>{ex.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--ink2)' }}>{ex.id}</div>
                  {ex.safety_pause_reason && (
                    <div style={{ fontSize: 12, color: 'var(--error)', marginTop: 4 }}>
                      Safety pause: {ex.safety_pause_reason}
                    </div>
                  )}
                  {ex.review_note && ex.status === 'draft' && (
                    <div style={{ fontSize: 12, color: 'var(--warning)', marginTop: 4 }}>
                      Review note: {ex.review_note}
                    </div>
                  )}
                </td>
                <td>
                  <div>{plain(ex.category)}</div>
                  <div style={{ fontSize: 12, color: 'var(--ink2)' }}>{plain(ex.group_name)}</div>
                </td>
                <td style={{ textTransform: 'capitalize' }}>{ex.difficulty}</td>
                <td>
                  <span className={statusPillClass(ex.status)}>{plain(ex.status)}</span>
                </td>
                <td style={{ textAlign: 'right' }}>
                  <div style={{ display: 'inline-flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                    {hasPerm('content.edit') && (
                      <Link to={`/content/exercises/${ex.id}`} className="btn btn-glass btn-sm">
                        Edit
                      </Link>
                    )}
                    {isSuperAdmin && ex.status === 'in_review' && (
                      <>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => void handleReview(ex.id, 'approve')}
                        >
                          Approve &amp; publish
                        </button>
                        <button
                          type="button"
                          className="btn btn-glass btn-sm"
                          onClick={() => void handleReview(ex.id, 'reject')}
                        >
                          Send back
                        </button>
                      </>
                    )}
                    {hasPerm('content.pause') && ex.status === 'published' && (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => void handleSafetyPause(ex.id)}
                      >
                        Safety pause
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <AskModal question={question} onClose={() => setQuestion(null)} />
    </div>
  );
}
