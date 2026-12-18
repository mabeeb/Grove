import React, { useEffect, useState } from 'react';
import { adminFetch } from '../api';
import { useAdminAuth } from '../authContext';

interface TipRow {
  id: string;
  title: string;
  topic: string;
  status: string;
  review_note: string | null;
  data: { text: string; day_type?: string; lesson_id?: string | null };
}

export function TipsPage() {
  const { staff, hasPerm } = useAdminAuth();
  const isSuperAdmin = Boolean(staff?.roles?.some((r) => r.id === 'super_admin'));

  const [tips, setTips] = useState<TipRow[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState('general');
  const [dayType, setDayType] = useState('any');
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await adminFetch<{ tips: TipRow[] }>('/v1/admin/content/tips');
      setTips(res.tips);
    } catch (err: any) {
      setError(err?.message || 'Could not load daily tips.');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const startEdit = (tip?: TipRow) => {
    if (!tip) {
      setEditingId('new');
      setTitle('');
      setTopic('general');
      setDayType('any');
      setText('');
      return;
    }
    setEditingId(tip.id);
    setTitle(tip.title);
    setTopic(tip.topic);
    setDayType(tip.data.day_type || 'any');
    setText(tip.data.text || '');
  };

  const saveTip = async (submitForReview: boolean) => {
    setError(null);
    setInfo(null);
    try {
      const isNew = editingId === 'new';
      await adminFetch(isNew ? '/v1/admin/content/tips' : `/v1/admin/content/tips/${editingId}`, {
        method: isNew ? 'POST' : 'PUT',
        body: JSON.stringify({
          data: { id: isNew ? undefined : editingId, title, topic, day_type: dayType, text },
          submit_for_review: submitForReview,
        }),
      });
      setInfo(submitForReview ? 'Tip submitted for Super admin review.' : 'Tip saved as draft.');
      setEditingId(null);
      await load();
    } catch (err: any) {
      setError(err?.message || 'Could not save tip.');
    }
  };

  const reviewTip = async (id: string, decision: 'approve' | 'reject' | 'pause') => {
    setError(null);
    setInfo(null);
    try {
      await adminFetch(`/v1/admin/content/tips/${id}/review`, {
        method: 'POST',
        body: JSON.stringify({ decision }),
      });
      setInfo(`Updated tip ${id} (${decision}).`);
      await load();
    } catch (err: any) {
      setError(err?.message || 'Review failed.');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Daily tips</h1>
          <p className="page-subtitle">Edit Today screen coaching tips and submit them for Super admin approval.</p>
        </div>
        {hasPerm('content.edit') && (
          <button type="button" className="btn btn-primary" onClick={() => startEdit()}>
            + New tip
          </button>
        )}
      </div>

      {error && <div className="banner-error">{error}</div>}
      {info && <div className="banner-info">{info}</div>}

      {editingId && (
        <div className="card" style={{ marginBottom: 24 }}>
          <h2 style={{ fontSize: 20, marginBottom: 14 }}>{editingId === 'new' ? 'New daily tip' : `Edit ${title}`}</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: 16 }}>
            <div className="field-group">
              <label className="field-label">Title</label>
              <input className="field-input" value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="field-group">
              <label className="field-label">Topic</label>
              <input className="field-input" value={topic} onChange={(e) => setTopic(e.target.value)} />
            </div>
            <div className="field-group">
              <label className="field-label">Day type</label>
              <select className="field-select" value={dayType} onChange={(e) => setDayType(e.target.value)}>
                <option value="any">Any day</option>
                <option value="training">Training day</option>
                <option value="rest">Rest day</option>
              </select>
            </div>
          </div>
          <div className="field-group">
            <label className="field-label">Tip message</label>
            <textarea className="field-textarea" rows={3} value={text} onChange={(e) => setText(e.target.value)} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-glass" onClick={() => setEditingId(null)}>
              Cancel
            </button>
            <button type="button" className="btn btn-glass" onClick={() => void saveTip(false)}>
              Save draft
            </button>
            <button type="button" className="btn btn-primary" onClick={() => void saveTip(true)}>
              Submit for Super admin review
            </button>
          </div>
        </div>
      )}

      <div className="card card-flush">
        <table className="table">
          <thead>
            <tr>
              <th>Tip</th>
              <th>Topic</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {tips.map((t) => (
              <tr key={t.id}>
                <td style={{ maxWidth: 460 }}>
                  <div style={{ fontWeight: 600 }}>{t.title}</div>
                  <div style={{ fontSize: 13, color: 'var(--ink2)' }}>{t.data.text}</div>
                </td>
                <td>{t.topic}</td>
                <td>
                  <span className={`pill ${t.status === 'published' ? '' : t.status === 'in_review' ? 'pill-warning' : 'pill-neutral'}`}>
                    {t.status.replace('_', ' ')}
                  </span>
                </td>
                <td style={{ textAlign: 'right' }}>
                  <div style={{ display: 'inline-flex', gap: 8 }}>
                    {hasPerm('content.edit') && (
                      <button type="button" className="btn btn-glass btn-sm" onClick={() => startEdit(t)}>
                        Edit
                      </button>
                    )}
                    {isSuperAdmin && t.status === 'in_review' && (
                      <>
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => void reviewTip(t.id, 'approve')}>
                          Approve &amp; publish
                        </button>
                        <button type="button" className="btn btn-glass btn-sm" onClick={() => void reviewTip(t.id, 'reject')}>
                          Send back
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
