import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { adminFetch, getAdminToken, PermissionDef, setAdminToken, StaffProfile } from './api';

interface AdminAuthContextValue {
  staff: StaffProfile | null;
  allPermissions: PermissionDef[];
  loading: boolean;
  hasPerm: (perm: string) => boolean;
  completeAuth: (token: string, profile: StaffProfile) => void;
  refreshMe: () => Promise<void>;
  signOut: () => void;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [staff, setStaff] = useState<StaffProfile | null>(null);
  const [allPermissions, setAllPermissions] = useState<PermissionDef[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const refreshMe = useCallback(async () => {
    const token = getAdminToken();
    if (!token) {
      setStaff(null);
      setLoading(false);
      return;
    }
    try {
      const res = await adminFetch<{ staff: StaffProfile; all_permissions: PermissionDef[] }>('/v1/admin/me');
      setStaff(res.staff);
      setAllPermissions(res.all_permissions || []);
    } catch {
      setAdminToken(null);
      setStaff(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshMe();
  }, [refreshMe]);

  const completeAuth = useCallback((token: string, profile: StaffProfile) => {
    setAdminToken(token);
    setStaff(profile);
    void refreshMe();
  }, [refreshMe]);

  const signOut = useCallback(() => {
    // Ends the session on the server too, so a copied token stops working. Offline, it ends by itself in 8 hours.
    if (getAdminToken()) void adminFetch('/v1/admin/auth/logout', { method: 'POST' }).catch(() => undefined);
    setAdminToken(null);
    setStaff(null);
  }, []);

  const hasPerm = useCallback(
    (perm: string) => Boolean(staff?.permissions?.includes(perm)),
    [staff],
  );

  return (
    <AdminAuthContext.Provider value={{ staff, allPermissions, loading, hasPerm, completeAuth, refreshMe, signOut }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth(): AdminAuthContextValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used inside AdminAuthProvider');
  return ctx;
}
