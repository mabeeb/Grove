import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminFetch, RoleRecord } from '../api';
import { useAdminAuth } from '../authContext';

export function RolesPage() {
  const { hasPerm } = useAdminAuth();
  const [roles, setRoles] = useState<RoleRecord[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminFetch<{ roles: RoleRecord[] }>('/v1/admin/roles')
      .then((res) => setRoles(res.roles))
      .catch((err: any) => setError(err?.message || 'Could not load roles.'));
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Roles</h1>
          <p className="page-subtitle">
            Built-in roles and custom roles. No role can ever read member health answers or progress photos.
          </p>
        </div>
        {hasPerm('roles.create') && (
          <Link to="/roles/new" className="btn btn-primary">
            + Create custom role
          </Link>
        )}
      </div>

      {error && <div className="banner-error">{error}</div>}

      <div className="card card-flush">
        <table className="table rows">
          <thead>
            <tr>
              <th>Role</th>
              <th>Type</th>
              <th>Permissions</th>
              <th>Staff</th>
              {hasPerm('roles.create') && <th style={{ textAlign: 'right' }}>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {roles.map((role) => (
              <tr key={role.id}>
                <td style={{ maxWidth: 320 }}>
                  <div style={{ fontWeight: 600 }}>{role.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--ink2)' }}>{role.description}</div>
                </td>
                <td>
                  <span className={`pill ${role.built_in ? 'pill-neutral' : ''}`}>
                    {role.built_in ? 'Built-in' : 'Custom'}
                  </span>
                </td>
                <td>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, maxWidth: 420 }}>
                    {role.permissions.slice(0, 6).map((p) => (
                      <span key={p} className="pill pill-neutral" style={{ fontSize: 11 }}>
                        {p}
                      </span>
                    ))}
                    {role.permissions.length > 6 && (
                      <span className="pill" style={{ fontSize: 11 }}>
                        +{role.permissions.length - 6} more
                      </span>
                    )}
                  </div>
                </td>
                <td data-label="staff">{role.member_count}</td>
                {hasPerm('roles.create') && (
                  <td style={{ textAlign: 'right' }}>
                    {!role.built_in ? (
                      <Link to={`/roles/${role.id}`} className="btn btn-glass btn-sm">
                        Edit role
                      </Link>
                    ) : (
                      <span style={{ fontSize: 12, color: 'var(--ink3)' }}>Locked</span>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
