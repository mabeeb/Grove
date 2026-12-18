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
import { LessonEditPage } from './pages/LessonEditPage';
import { LessonsPage } from './pages/LessonsPage';
import { MediaPage } from './pages/MediaPage';
import { ProfilePage } from './pages/ProfilePage';
import { RoleEditPage } from './pages/RoleEditPage';
import { RolesPage } from './pages/RolesPage';
import { SignInPage } from './pages/SignInPage';
import { TeamPage } from './pages/TeamPage';
import { TipsPage } from './pages/TipsPage';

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
              <Route path="/" element={<Navigate to="/content/exercises" replace />} />
              <Route path="/content/exercises" element={<ExercisesPage />} />
              <Route path="/content/exercises/new" element={<ExerciseEditPage />} />
              <Route path="/content/exercises/:exerciseId" element={<ExerciseEditPage />} />
              <Route path="/content/lessons" element={<LessonsPage />} />
              <Route path="/content/lessons/new" element={<LessonEditPage />} />
              <Route path="/content/lessons/:lessonId" element={<LessonEditPage />} />
              <Route path="/content/tips" element={<TipsPage />} />
              <Route path="/content/media" element={<MediaPage />} />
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
