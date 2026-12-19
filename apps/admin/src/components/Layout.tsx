import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAdminAuth } from '../authContext';

export function AdminLayout() {
  const { staff, hasPerm, signOut } = useAdminAuth();

  const insights = [
    { to: '/insights/overview', label: 'Overview', show: hasPerm('insights.view') },
    { to: '/insights/people', label: 'People', show: hasPerm('insights.view') || hasPerm('users.view') },
    { to: '/insights/training', label: 'Training', show: hasPerm('insights.view') },
    { to: '/insights/leaderboard', label: 'Leaderboard', show: hasPerm('leaderboard.view') },
  ].filter((page) => page.show);
  const canContent = hasPerm('content.edit') || hasPerm('content.publish') || hasPerm('content.pause') || hasPerm('media.upload');
  const canSafety = hasPerm('feedback.handle') || hasPerm('content.pause');
  const canAnnounce = hasPerm('announcements.send');
  const canRequests = hasPerm('users.recover') || hasPerm('leaderboard.moderate');
  const canTeam = hasPerm('staff.invite') || hasPerm('roles.grant');
  const canRoles = hasPerm('roles.grant') || hasPerm('roles.create') || hasPerm('staff.invite');
  const canSettings = hasPerm('settings.points') || hasPerm('settings.switches');
  const canAudit = hasPerm('audit.view');

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand-logo">
          <span className="brand-dot" />
          <span>Grove admin</span>
        </div>

        {insights.length > 0 && (
          <div className="nav-group">
            <div className="nav-label">Insights</div>
            {insights.map((page) => (
              <NavLink key={page.to} to={page.to} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <span>{page.label}</span>
              </NavLink>
            ))}
          </div>
        )}

        {canContent && (
          <div className="nav-group">
            <div className="nav-label">Content</div>
            <NavLink to="/content/exercises" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span>Exercises</span>
            </NavLink>
            <NavLink to="/content/lessons" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span>Lessons &amp; quizzes</span>
            </NavLink>
            <NavLink to="/content/tips" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span>Daily tips</span>
            </NavLink>
            <NavLink to="/content/media" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span>Media</span>
            </NavLink>
          </div>
        )}

        {(canRequests || canAnnounce || canSafety || hasPerm('community.moderate')) && (
          <div className="nav-group">
            <div className="nav-label">Community</div>
            {canSafety && (
              <NavLink to="/safety" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <span>Feedback and safety</span>
              </NavLink>
            )}
            {hasPerm('community.moderate') && (
              <NavLink to="/community" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <span>Community posts</span>
              </NavLink>
            )}
            {canAnnounce && (
              <NavLink to="/announcements" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <span>Announcements</span>
              </NavLink>
            )}
            {canRequests && (
              <NavLink to="/requests" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <span>Requests</span>
              </NavLink>
            )}
          </div>
        )}

        <div className="nav-group">
          <div className="nav-label">Access &amp; Records</div>
          {canTeam && (
            <NavLink to="/team" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span>Team</span>
            </NavLink>
          )}
          {canRoles && (
            <NavLink to="/roles" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span>Roles</span>
            </NavLink>
          )}
          {canSettings && (
            <NavLink to="/settings" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span>Settings</span>
            </NavLink>
          )}
          {hasPerm('system.view') && (
            <NavLink to="/system" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span>System health</span>
            </NavLink>
          )}
          {canAudit && (
            <NavLink to="/audit" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span>Audit log</span>
            </NavLink>
          )}
          <NavLink to="/profile" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <span>My admin profile</span>
          </NavLink>
        </div>

        <div style={{ marginTop: 'auto', padding: '12px', borderRadius: 16, background: 'rgba(255,255,255,0.55)', fontSize: 12, color: 'var(--ink2)' }}>
          <div style={{ fontWeight: 600, color: 'var(--ink)', marginBottom: 4 }}>Privacy boundary</div>
          Health answers and progress photos are never accessible from the admin site.
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontWeight: 600 }}>{staff?.name}</span>
            {staff?.roles?.map((r) => (
              <span key={r.id} className="pill">
                {r.name}
              </span>
            ))}
          </div>
          <button type="button" className="btn btn-glass btn-sm" onClick={signOut}>
            Sign out
          </button>
        </header>

        <main className="content-wrap">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
