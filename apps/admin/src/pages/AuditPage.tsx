import React, { useEffect, useState } from 'react';
import { adminFetch, AuditEntry } from '../api';

export function AuditPage() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [filter, setFilter] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminFetch<{ entries: AuditEntry[] }>('/v1/admin/audit?limit=200')
      .then((res) => setEntries(res.entries))
      .catch((err: any) => setError(err?.message || 'Could not load audit log.'));
  }, []);

  const visible = entries.filter((e) => {
    if (!filter.trim()) return true;
    const q = filter.toLowerCase();
    return (
      e.action.toLowerCase().includes(q) ||
      (e.actor_email || '').toLowerCase().includes(q) ||
      JSON.stringify(e.details).toLowerCase().includes(q)
    );
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Audit log</h1>
          <p className="page-subtitle">Immutable record of staff sign-ins, invites, role grants, and custom roles.</p>
        </div>
        <div style={{ width: 280 }}>
          <input
            className="field-input"
            placeholder="Filter by action or staff email..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </div>
      </div>

      {error && <div className="banner-error">{error}</div>}

      <div className="card card-flush">
        <table className="table">
          <thead>
            <tr>
              <th>Time</th>
              <th>Staff</th>
              <th>Action</th>
              <th>Target</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((e) => (
              <tr key={e.id}>
                <td style={{ whiteSpace: 'nowrap', fontSize: 13, color: 'var(--ink2)' }}>
                  {new Date(e.created_at * 1000).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
                </td>
                <td style={{ fontWeight: 500 }}>{e.actor_email || 'system'}</td>
                <td>
                  <span className="pill">{e.action}</span>
                </td>
                <td style={{ fontSize: 13, color: 'var(--ink2)' }}>
                  {e.target_type ? `${e.target_type}:${e.target_id}` : '—'}
                </td>
                <td style={{ fontSize: 12, color: 'var(--ink2)', maxWidth: 320, wordBreak: 'break-word' }}>
                  {Object.keys(e.details).length > 0 ? JSON.stringify(e.details) : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
