import { plain } from '../words';
import React, { useEffect, useState } from 'react';
import { AdminApiError, adminFetch, RoleRecord } from '../api';
import { useAdminAuth } from '../authContext';
import { ReauthModal } from '../components/ReauthModal';

interface TeamMember {
  id: string;
  email: string;
  name: string;
  status: 'active' | 'disabled';
  created_at: number;
  last_login_at: number | null;
  roles: Array<{ id: string; name: string }>;
}

interface PendingInvite {
  id: string;
  email: string;
  name: string;
  role_ids: string[];
  created_at: number;
  expires_at: number;
}

export function TeamPage() {
  const { hasPerm } = useAdminAuth();
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [invites, setInvites] = useState<PendingInvite[]>([]);
  const [roles, setRoles] = useState<RoleRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  // Invite form
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteRoles, setInviteRoles] = useState<string[]>(['viewer']);
  const [latestInviteLink, setLatestInviteLink] = useState<string | null>(null);

  // Role edit modal
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
  const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>([]);

  // Password re-confirmation modal when 15-min window expired
  const [pendingAction, setPendingAction] = useState<((pw: string) => Promise<void>) | null>(null);

  const load = async () => {
    try {
      const [teamRes, rolesRes] = await Promise.all([
        adminFetch<{ members: TeamMember[]; pending_invites: PendingInvite[] }>('/v1/admin/team'),
        adminFetch<{ roles: RoleRecord[] }>('/v1/admin/roles'),
      ]);
      setMembers(teamRes.members);
      setInvites(teamRes.pending_invites);
      setRoles(rolesRes.roles);
    } catch (err: any) {
      setError(err?.message || 'Could not load team.');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const runSensitive = async (fn: (confirmPassword?: string) => Promise<void>) => {
    setError(null);
    try {
      await fn();
    } catch (err: any) {
      if (err instanceof AdminApiError && err.code === 'reauth_required') {
        setPendingAction(() => async (pw: string) => {
          await fn(pw);
          setPendingAction(null);
        });
        return;
      }
      setError(err?.message || 'Action failed.');
    }
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setInfo(null);
    await runSensitive(async (confirmPassword) => {
      const res = await adminFetch<{ invite: { email: string; invite_token: string } }>('/v1/admin/team/invite', {
        method: 'POST',
        body: JSON.stringify({
          email: inviteEmail,
          name: inviteName,
          role_ids: inviteRoles,
          ...(confirmPassword ? { confirm_password: confirmPassword } : {}),
        }),
      });
      const link = `${window.location.origin}/login?invite=${encodeURIComponent(res.invite.invite_token)}`;
      setLatestInviteLink(link);
      setInfo(`Invite created for ${res.invite.email}. Share the invite link below with them.`);
      setInviteEmail('');
      setInviteName('');
      await load();
    });
  };

  const saveMemberRoles = async () => {
    if (!editingMember) return;
    await runSensitive(async (confirmPassword) => {
      await adminFetch(`/v1/admin/team/${editingMember.id}/roles`, {
        method: 'PUT',
        body: JSON.stringify({
          role_ids: selectedRoleIds,
          ...(confirmPassword ? { confirm_password: confirmPassword } : {}),
        }),
      });
      setInfo(`Updated roles for ${editingMember.email}.`);
      setEditingMember(null);
      await load();
    });
  };

  const toggleStatus = async (m: TeamMember) => {
    const nextStatus = m.status === 'active' ? 'disabled' : 'active';
    await runSensitive(async (confirmPassword) => {
      await adminFetch(`/v1/admin/team/${m.id}/status`, {
        method: 'PUT',
        body: JSON.stringify({
          status: nextStatus,
          ...(confirmPassword ? { confirm_password: confirmPassword } : {}),
        }),
      });
      setInfo(`${m.email} is now ${nextStatus}.`);
      await load();
    });
  };

  const assignableRoles = roles.filter((r) => {
    if (r.id === 'super_admin') return hasPerm('superadmin.grant');
    if (r.id === 'admin') return hasPerm('roles.grant_admin');
    return true;
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Team</h1>
          <p className="page-subtitle">
            Invite staff members, assign roles, or add a backup super admin. The last super admin cannot be removed.
          </p>
        </div>
      </div>

      {error && <div className="banner-error">{error}</div>}
      {info && <div className="banner-info">{info}</div>}
      {latestInviteLink && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>One-time staff invite link</div>
          <input
            className="field-input"
            readOnly
            value={latestInviteLink}
            onFocus={(e) => e.currentTarget.select()}
          />
        </div>
      )}

      {hasPerm('staff.invite') && (
        <div className="card" style={{ marginBottom: 24 }}>
          <h2 style={{ fontSize: 20, marginBottom: 14 }}>Invite staff member</h2>
          <form onSubmit={handleInvite} className="cols-2">
            <div className="field-group" style={{ marginBottom: 0 }}>
              <label className="field-label">Email address</label>
              <input
                type="email"
                className="field-input"
                placeholder="colleague@example.com"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                required
              />
            </div>
            <div className="field-group" style={{ marginBottom: 0 }}>
              <label className="field-label">Name</label>
              <input
                className="field-input"
                placeholder="Full name"
                value={inviteName}
                onChange={(e) => setInviteName(e.target.value)}
              />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <div className="field-label" style={{ marginBottom: 8 }}>
                Roles (pick Super admin here to add your backup super admin)
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {assignableRoles.map((r) => {
                  const active = inviteRoles.includes(r.id);
                  return (
                    <button
                      type="button"
                      key={r.id}
                      className={`chip ${active ? 'active' : ''}`}
                      onClick={() =>
                        setInviteRoles((prev) =>
                          prev.includes(r.id) ? prev.filter((x) => x !== r.id) : [...prev, r.id],
                        )
                      }
                    >
                      {active ? '✓ ' : '+ '}
                      {r.name}
                    </button>
                  );
                })}
              </div>
            </div>
            <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn-primary" disabled={inviteRoles.length === 0}>
                Send staff invite
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card card-flush" style={{ marginBottom: 24 }}>
        <table className="table rows">
          <thead>
            <tr>
              <th>Staff member</th>
              <th>Roles</th>
              <th>Status</th>
              <th>Last sign-in</th>
              {hasPerm('roles.grant') && <th style={{ textAlign: 'right' }}>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.id}>
                <td>
                  <div style={{ fontWeight: 600 }}>{m.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--ink2)' }}>{m.email}</div>
                </td>
                <td>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {m.roles.map((r) => (
                      <span key={r.id} className="pill">
                        {r.name}
                      </span>
                    ))}
                  </div>
                </td>
                <td>
                  <span className={`pill ${m.status === 'active' ? '' : 'pill-error'}`}>{plain(m.status)}</span>
                </td>
                <td style={{ color: 'var(--ink2)', fontSize: 13 }}>
                  {m.last_login_at ? new Date(m.last_login_at * 1000).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : 'Never'}
                </td>
                {hasPerm('roles.grant') && (
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: 8 }}>
                      <button
                        type="button"
                        className="btn btn-glass btn-sm"
                        onClick={() => {
                          setEditingMember(m);
                          setSelectedRoleIds(m.roles.map((r) => r.id));
                        }}
                      >
                        Edit roles
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${m.status === 'active' ? 'btn-danger' : 'btn-glass'}`}
                        onClick={() => void toggleStatus(m)}
                      >
                        {m.status === 'active' ? 'Disable' : 'Restore'}
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {invites.length > 0 && (
        <div className="card card-flush">
          <table className="table rows">
            <thead>
              <tr>
                <th>Pending invite</th>
                <th>Roles</th>
                <th>Expires</th>
              </tr>
            </thead>
            <tbody>
              {invites.map((inv) => (
                <tr key={inv.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{inv.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--ink2)' }}>{inv.email}</div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {inv.role_ids.map((rid) => (
                        <span key={rid} className="pill pill-neutral">
                          {rid}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td style={{ color: 'var(--ink2)', fontSize: 13 }}>
                    {new Date(inv.expires_at * 1000).toLocaleDateString('en-GB', { dateStyle: 'medium' })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editingMember && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <h3 style={{ fontSize: 22, marginBottom: 6 }}>Roles for {editingMember.name}</h3>
            <p style={{ color: 'var(--ink2)', margin: '0 0 16px' }}>{editingMember.email}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 22 }}>
              {assignableRoles.map((r) => {
                const active = selectedRoleIds.includes(r.id);
                return (
                  <button
                    type="button"
                    key={r.id}
                    className={`chip ${active ? 'active' : ''}`}
                    onClick={() =>
                      setSelectedRoleIds((prev) =>
                        prev.includes(r.id) ? prev.filter((x) => x !== r.id) : [...prev, r.id],
                      )
                    }
                  >
                    {active ? '✓ ' : '+ '}
                    {r.name}
                  </button>
                );
              })}
            </div>
            <div className="form-end">
              <button type="button" className="btn btn-glass" onClick={() => setEditingMember(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={selectedRoleIds.length === 0}
                onClick={() => void saveMemberRoles()}
              >
                Save roles
              </button>
            </div>
          </div>
        </div>
      )}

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
