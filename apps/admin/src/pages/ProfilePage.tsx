import React, { useState } from 'react';
import { adminFetch, setAdminToken } from '../api';
import { useAdminAuth } from '../authContext';
import { AlertsCard } from '../components/AlertsCard';

export function ProfilePage() {
  const { staff, allPermissions, refreshMe } = useAdminAuth();
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!staff) return null;

  const handleReauth = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setError(null);
    setBusy(true);
    try {
      const res = await adminFetch<{ access_token: string }>('/v1/admin/auth/reauth', {
        method: 'POST',
        body: JSON.stringify({ password }),
      });
      setAdminToken(res.access_token);
      setPassword('');
      await refreshMe();
      setMsg('Password verified. Sensitive actions are unlocked for the next 15 minutes.');
    } catch (err: any) {
      setError(err?.message || 'Password check failed.');
    } finally {
      setBusy(false);
    }
  };

  const descMap = new Map(allPermissions.map((p) => [p.key, p.description]));

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My admin profile</h1>
          <p className="page-subtitle">Your staff account details, assigned roles, and active permissions.</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 24 }}>
        <div className="card">
          <h2 style={{ fontSize: 20, marginBottom: 14 }}>Account details</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div>
              <div style={{ fontSize: 12, color: 'var(--ink2)' }}>Name</div>
              <div style={{ fontWeight: 600 }}>{staff.name}</div>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--ink2)' }}>Staff email</div>
              <div style={{ fontWeight: 600 }}>{staff.email}</div>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--ink2)' }}>Assigned roles</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                {staff.roles.map((r) => (
                  <span key={r.id} className="pill">
                    {r.name}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <h2 style={{ fontSize: 20, marginBottom: 6 }}>Sensitive-action check</h2>
          <p style={{ color: 'var(--ink2)', margin: '0 0 14px', fontSize: 13 }}>
            Granting roles, creating roles, or inviting staff requires a password check within the last 15 minutes.
          </p>
          {msg && <div className="banner-info">{msg}</div>}
          {error && <div className="banner-error">{error}</div>}
          <form onSubmit={handleReauth}>
            <div className="field-group">
              <label className="field-label">Confirm password</label>
              <input
                type="password"
                className="field-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={busy || !password}>
              {busy ? 'Checking...' : 'Refresh 15-minute window'}
            </button>
          </form>
        </div>
      </div>

      <AlertsCard />

      <div className="card card-flush">
        <table className="table">
          <thead>
            <tr>
              <th>Permission key</th>
              <th>What it allows</th>
            </tr>
          </thead>
          <tbody>
            {staff.permissions.map((perm) => (
              <tr key={perm}>
                <td style={{ fontWeight: 600 }}>{perm}</td>
                <td style={{ color: 'var(--ink2)' }}>{descMap.get(perm) || ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
