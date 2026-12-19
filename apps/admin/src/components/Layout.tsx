import React, { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { canAlert, currentSubscription, readySound, turnOnHere, useWaiting } from '../alerts';
import { useAdminAuth } from '../authContext';
import { BrandMark, Icon, type IconName } from './Icon';

/** Until it is done once on this computer, or put away for this visit. */
function TurnOnAlerts() {
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!canAlert() || sessionStorage.getItem('grove_alerts_later')) return;
    void currentSubscription().then((sub) => setShow(!sub || Notification.permission !== 'granted')).catch(() => undefined);
  }, []);
  if (!show) return null;
  const on = async () => {
    readySound();
    setBusy(true); setError(null);
    try { await turnOnHere(); setShow(false); } catch (err: any) { setError(err?.message || 'That did not work.'); } finally { setBusy(false); }
  };
  return (
    <div className="banner-info banner-row" role="region" aria-label="Turn on alerts">
      <span>{error || 'Get an alert on this computer when a request arrives, also with this window closed.'}</span>
      <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => void on()}>Turn on alerts</button>
      <button type="button" className="btn btn-glass btn-sm" onClick={() => { sessionStorage.setItem('grove_alerts_later', '1'); setShow(false); }}>Not now</button>
    </div>
  );
}

interface Page { to: string; label: string; icon: IconName; show: boolean }

export function AdminLayout() {
  const { staff, hasPerm, signOut } = useAdminAuth();
  const waiting = useWaiting();
  const { pathname } = useLocation();
  // On a phone or a narrow window the menu slides in from the side.
  const [open, setOpen] = useState(false);
  const content = useRef<HTMLDivElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  const any = (...perms: string[]) => perms.some((p) => hasPerm(p));
  const groups: { title: string; pages: Page[] }[] = [
    { title: 'Insights', pages: [
      { to: '/insights/overview', label: 'Overview', icon: 'overview', show: any('insights.view') },
      { to: '/insights/people', label: 'People', icon: 'people', show: any('insights.view', 'users.view') },
      { to: '/insights/training', label: 'Training', icon: 'training', show: any('insights.view') },
      { to: '/insights/leaderboard', label: 'Leaderboard', icon: 'leaderboard', show: any('leaderboard.view') },
    ] },
    { title: 'Content', pages: ([
      ['/content/exercises', 'Exercises', 'exercises'], ['/content/lessons', 'Lessons & quizzes', 'lessons'], ['/content/tips', 'Daily tips', 'tips'], ['/content/media', 'Media', 'media'],
    ] as const).map(([to, label, icon]) => ({ to, label, icon, show: any('content.edit', 'content.publish', 'content.pause', 'media.upload') })) },
    { title: 'Community', pages: [
      { to: '/safety', label: 'Feedback and safety', icon: 'safety', show: any('feedback.handle', 'content.pause') },
      { to: '/community', label: 'Community posts', icon: 'community', show: any('community.moderate') },
      { to: '/announcements', label: 'Announcements', icon: 'announcements', show: any('announcements.send') },
      { to: '/requests', label: 'Requests', icon: 'requests', show: any('users.recover', 'leaderboard.moderate') },
      { to: '/accounts', label: 'Delete accounts', icon: 'remove', show: any('users.delete') },
    ] },
    { title: 'Access & Records', pages: [
      { to: '/team', label: 'Team', icon: 'team', show: any('staff.invite', 'roles.grant') },
      { to: '/roles', label: 'Roles', icon: 'roles', show: any('roles.grant', 'roles.create', 'staff.invite') },
      { to: '/settings', label: 'Settings', icon: 'settings', show: any('settings.points', 'settings.switches') },
      { to: '/system', label: 'System health', icon: 'system', show: any('system.view') },
      { to: '/audit', label: 'Audit log', icon: 'audit', show: any('audit.view') },
      { to: '/profile', label: 'My admin profile', icon: 'profile', show: true },
    ] },
  ];
  const shown = groups.map((g) => ({ ...g, pages: g.pages.filter((p) => p.show) })).filter((g) => g.pages.length);
  const all = shown.flatMap((g) => g.pages).reduce((sum, p) => sum + (waiting?.pages[p.to] ?? 0), 0);

  const menu = useRef<HTMLElement>(null);
  useEffect(() => {
    setOpen(false);
    menu.current?.querySelector('.nav-link.active')?.scrollIntoView({ block: 'nearest' });
  }, [pathname, shown.length]);
  useEffect(() => {
    if (content.current) content.current.inert = open;
    if (!open) return undefined;
    closeButton.current?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    const wide = window.matchMedia('(min-width: 1000px)');
    const grown = () => { if (wide.matches) setOpen(false); };
    window.addEventListener('keydown', key);
    wide.addEventListener('change', grown);
    return () => {
      window.removeEventListener('keydown', key);
      wide.removeEventListener('change', grown);
      if (content.current) content.current.inert = false;
      menuButton.current?.focus();
    };
  }, [open]);

  return (
    <div className="shell">
      {open ? <div className="menu-shade" onClick={() => setOpen(false)} /> : null}
      <aside ref={menu} className={`sidebar ${open ? 'open' : ''}`}>
        <div className="brand-row">
          <div className="brand-logo"><BrandMark /><span>Grove admin</span></div>
          <button ref={closeButton} type="button" className="btn btn-glass btn-round menu-close" aria-label="Close menu" onClick={() => setOpen(false)}><Icon name="close" /></button>
        </div>
        <nav className="nav" aria-label="Pages">
          {shown.map((g) => (
            <div key={g.title} className="nav-group">
              <div className="nav-label">{g.title}</div>
              {g.pages.map((p) => {
                const n = waiting?.pages[p.to];
                return (
                  <NavLink key={p.to} to={p.to} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                    <Icon name={p.icon} />
                    <span>{p.label}</span>
                    {n ? <span className="nav-count" aria-label={`${n} waiting`}>{n}</span> : null}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="privacy-note">
          <strong>Privacy boundary</strong>
          Health answers and progress photos are never accessible from the admin site.
        </div>
      </aside>

      <div className="main-area" ref={content}>
        <header className="topbar">
          <button ref={menuButton} type="button" className="btn btn-glass btn-round menu-open" aria-label={all ? `Menu, ${all} waiting` : 'Menu'} aria-expanded={open} onClick={() => setOpen(true)}>
            <Icon name="menu" />{all ? <span className="menu-dot" /> : null}
          </button>
          <div className="who">
            <span className="who-name">{staff?.name}</span>
            {staff?.roles?.map((r) => <span key={r.id} className="pill">{r.name}</span>)}
          </div>
          <button type="button" className="btn btn-glass btn-sm" onClick={signOut}>Sign out</button>
        </header>

        <main className="content-wrap">
          <TurnOnAlerts />
          <Outlet />
        </main>
      </div>
    </div>
  );
}
