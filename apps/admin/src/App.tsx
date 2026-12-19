import React from 'react';
import { Refine } from '@refinedev/core';
import routerBindings from '@refinedev/react-router';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { adminFetch } from './api';
import { AdminAuthProvider, useAdminAuth } from './authContext';
import { AdminLayout } from './components/Layout';
import { AuditPage } from './pages/AuditPage';
import { ExerciseEditPage } from './pages/ExerciseEditPage';
import { ExercisesPage } from './pages/ExercisesPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { LessonEditPage } from './pages/LessonEditPage';
import { LessonsPage } from './pages/LessonsPage';
import { MediaPage } from './pages/MediaPage';
import { OverviewPage } from './pages/OverviewPage';
import { PeoplePage } from './pages/PeoplePage';
import { ProfilePage } from './pages/ProfilePage';
import { AnnouncementsPage } from './pages/AnnouncementsPage';
import { DeleteAccountsPage } from './pages/DeleteAccountsPage';
import { CommunityPage } from './pages/CommunityPage';
import { SafetyPage } from './pages/SafetyPage';
import { RequestsPage } from './pages/RequestsPage';
import { SettingsPage } from './pages/SettingsPage';
import { SystemPage } from './pages/SystemPage';
import { RoleEditPage } from './pages/RoleEditPage';
import { RolesPage } from './pages/RolesPage';
import { SignInPage } from './pages/SignInPage';
import { TeamPage } from './pages/TeamPage';
import { TipsPage } from './pages/TipsPage';
import { TrainingPage } from './pages/TrainingPage';

const dataProvider: any = {
  getList: async ({ resource }: { resource: string }) => {
    const res = await adminFetch<any>(`/v1/admin/${resource}`);
    const list = res.members || res.roles || res.entries || res.exercises || res.lessons || res.tips || res.media || [];
    return { data: list, total: list.length };
  },
  getOne: async ({ resource }: { resource: string }) => {
    const data = await adminFetch<any>(`/v1/admin/${resource}`);
    return { data };
  },
  create: async ({ resource, variables }: { resource: string; variables: any }) => {
    const data = await adminFetch<any>(`/v1/admin/${resource}`, {
      method: 'POST',
      body: JSON.stringify(variables),
    });
    return { data };
  },
  update: async ({ resource, id, variables }: { resource: string; id: string; variables: any }) => {
    const data = await adminFetch<any>(`/v1/admin/${resource}/${id}`, {
      method: 'PUT',
      body: JSON.stringify(variables),
    });
    return { data };
  },
  deleteOne: async () => ({ data: {} }),
  getApiUrl: () => '/v1/admin',
};

function ProtectedShell() {
  const { staff, loading } = useAdminAuth();
  if (loading) {
    return (
      <div className="auth-center">
        <div style={{ color: 'var(--ink2)', fontWeight: 600 }}>Loading Grove admin...</div>
      </div>
    );
  }
  if (!staff) {
    return <Navigate to="/login" replace />;
  }
  return <AdminLayout />;
}

/** Staff start on the first page their roles let them open. */
function FirstPage() {
  const { hasPerm } = useAdminAuth();
  const to = hasPerm('insights.view') ? '/insights/overview'
    : hasPerm('content.edit') || hasPerm('content.publish') || hasPerm('content.pause') ? '/content/exercises'
      : hasPerm('media.upload') ? '/content/media'
        : hasPerm('users.recover') || hasPerm('leaderboard.moderate') ? '/requests'
          : hasPerm('leaderboard.view') ? '/insights/leaderboard'
          : hasPerm('users.view') ? '/insights/people'
          : hasPerm('users.delete') ? '/accounts'
          : hasPerm('feedback.handle') ? '/safety'
          : hasPerm('community.moderate') ? '/community'
          : hasPerm('announcements.send') ? '/announcements'
          : hasPerm('settings.points') || hasPerm('settings.switches') ? '/settings'
          : hasPerm('system.view') ? '/system' : '/profile';
  return <Navigate to={to} replace />;
}

function Only({ perms, children }: { perms: string[]; children: React.ReactNode }) {
  const { hasPerm } = useAdminAuth();
  return perms.some(hasPerm) ? <>{children}</> : <Navigate to="/" replace />;
}

export function App() {
  return (
    <BrowserRouter>
      <AdminAuthProvider>
        <Refine
          routerProvider={routerBindings}
          dataProvider={dataProvider}
          resources={[
            { name: 'content/exercises', list: '/content/exercises', create: '/content/exercises/new', edit: '/content/exercises/:exerciseId' },
            { name: 'content/lessons', list: '/content/lessons', create: '/content/lessons/new', edit: '/content/lessons/:lessonId' },
            { name: 'content/tips', list: '/content/tips' },
            { name: 'content/media', list: '/content/media' },
            { name: 'team', list: '/team' },
            { name: 'roles', list: '/roles', create: '/roles/new', edit: '/roles/:roleId' },
            { name: 'audit', list: '/audit' },
          ]}
          options={{ disableTelemetry: true }}
        >
          <Routes>
            <Route path="/login" element={<SignInPage />} />
            <Route element={<ProtectedShell />}>
              <Route path="/" element={<FirstPage />} />
              <Route path="/insights/overview" element={<Only perms={['insights.view']}><OverviewPage /></Only>} />
              <Route path="/insights/people" element={<Only perms={['insights.view', 'users.view']}><PeoplePage /></Only>} />
              <Route path="/insights/training" element={<Only perms={['insights.view']}><TrainingPage /></Only>} />
              <Route path="/insights/leaderboard" element={<Only perms={['leaderboard.view']}><LeaderboardPage /></Only>} />
              <Route path="/content/exercises" element={<ExercisesPage />} />
              <Route path="/content/exercises/new" element={<ExerciseEditPage />} />
              <Route path="/content/exercises/:exerciseId" element={<ExerciseEditPage />} />
              <Route path="/content/lessons" element={<LessonsPage />} />
              <Route path="/content/lessons/new" element={<LessonEditPage />} />
              <Route path="/content/lessons/:lessonId" element={<LessonEditPage />} />
              <Route path="/content/tips" element={<TipsPage />} />
              <Route path="/content/media" element={<MediaPage />} />
              <Route path="/requests" element={<Only perms={['users.recover', 'leaderboard.moderate']}><RequestsPage /></Only>} />
              <Route path="/community" element={<Only perms={['community.moderate']}><CommunityPage /></Only>} />
              <Route path="/accounts" element={<Only perms={['users.delete']}><DeleteAccountsPage /></Only>} />
              <Route path="/announcements" element={<Only perms={['announcements.send']}><AnnouncementsPage /></Only>} />
              <Route path="/safety" element={<Only perms={['feedback.handle', 'content.pause']}><SafetyPage /></Only>} />
              <Route path="/settings" element={<Only perms={['settings.points', 'settings.switches']}><SettingsPage /></Only>} />
              <Route path="/system" element={<Only perms={['system.view']}><SystemPage /></Only>} />
              <Route path="/team" element={<TeamPage />} />
              <Route path="/roles" element={<RolesPage />} />
              <Route path="/roles/new" element={<RoleEditPage />} />
              <Route path="/roles/:roleId" element={<RoleEditPage />} />
              <Route path="/audit" element={<AuditPage />} />
              <Route path="/profile" element={<ProfilePage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Refine>
      </AdminAuthProvider>
    </BrowserRouter>
  );
}
