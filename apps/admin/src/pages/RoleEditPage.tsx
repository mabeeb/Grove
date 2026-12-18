import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AdminApiError, adminFetch, PermissionDef, RoleRecord } from '../api';
import { ReauthModal } from '../components/ReauthModal';

export function RoleEditPage() {
  const { roleId } = useParams();
  const isNew = !roleId || roleId === 'new';
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [allPermissions, setAllPermissions] = useState<PermissionDef[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pendingAction, setPendingAction] = useState<((pw: string) => Promise<void>) | null>(null);

  useEffect(() => {
    adminFetch<{ roles: RoleRecord[]; all_permissions: PermissionDef[] }>('/v1/admin/roles')
      .then((res) => {
        setAllPermissions(res.all_permissions || []);
        if (!isNew) {
          const found = res.roles.find((r) => r.id === roleId);
          if (found) {
            setName(found.name);
            setDescription(found.description);
            setSelected(found.permissions);
          }
        }
      })
      .catch((err: any) => setError(err?.message || 'Could not load permissions.'));
  }, [isNew, roleId]);

  const grouped = useMemo(() => {
    const map = new Map<string, PermissionDef[]>();
    for (const p of allPermissions) {
      const list = map.get(p.area) || [];
      list.push(p);
      map.set(p.area, list);
    }
    return Array.from(map.entries());
  }, [allPermissions]);

  const save = async (confirmPassword?: string) => {
    setError(null);
    setBusy(true);
    try {
      await adminFetch(isNew ? '/v1/admin/roles' : `/v1/admin/roles/${roleId}`, {
        method: isNew ? 'POST' : 'PUT',
        body: JSON.stringify({
          name,
          description,
          permissions: selected,
          ...(confirmPassword ? { confirm_password: confirmPassword } : {}),
        }),
      });
      navigate('/roles');
    } catch (err: any) {
      if (err instanceof AdminApiError && err.code === 'reauth_required') {
        setPendingAction(() => async (pw: string) => {
          await save(pw);
          setPendingAction(null);
        });
        return;
      }
      setError(err?.message || 'Could not save role.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{isNew ? 'Create custom role' : 'Edit custom role'}</h1>
          <p className="page-subtitle">Tick the exact permissions this role grants.</p>
        </div>
        <Link to="/roles" className="btn btn-glass">
          Back to roles
        </Link>
      </div>

      {error && <div className="banner-error">{error}</div>}

      <div className="card">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div className="field-group">
              <label className="field-label">Role name</label>
              <input
                className="field-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Content Lead"
                required
              />
            </div>
            <div className="field-group">
              <label className="field-label">Description</label>
              <input
                className="field-input"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short summary of what this role handles"
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16, marginTop: 12 }}>
            {grouped.map(([area, perms]) => (
              <div
                key={area}
                style={{
                  padding: 16,
                  borderRadius: 16,
                  background: 'var(--field)',
                  border: '1px solid var(--border)',
                }}
              >
                <div style={{ fontWeight: 700, marginBottom: 10 }}>{area}</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {perms.map((p) => {
                    const checked = selected.includes(p.key);
                    return (
                      <label
                        key={p.key}
                        style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer' }}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelected((prev) =>
                              prev.includes(p.key) ? prev.filter((x) => x !== p.key) : [...prev, p.key],
                            )
                          }
                          style={{ marginTop: 3 }}
                        />
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 13 }}>{p.key}</div>
                          <div style={{ fontSize: 12, color: 'var(--ink2)' }}>{p.description}</div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 24 }}>
            <Link to="/roles" className="btn btn-glass">
              Cancel
            </Link>
            <button type="submit" className="btn btn-primary" disabled={busy || selected.length === 0}>
              {busy ? 'Saving...' : 'Save role'}
            </button>
          </div>
        </form>
      </div>

      <ReauthModal
        open={Boolean(pendingAction)}
        onCancel={() => setPendingAction(null)}
        onConfirm={async (pw) => {
          if (pendingAction) await pendingAction(pw);
        }}
      />
    </div>
  );
}
