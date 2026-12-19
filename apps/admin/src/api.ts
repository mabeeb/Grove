export const ADMIN_API_BASE =
  (import.meta as any).env?.VITE_API_URL || 'http://127.0.0.1:8000';

const TOKEN_KEY = 'grove_admin_token';

export interface StaffRoleRef {
  id: string;
  name: string;
  description?: string;
  built_in?: boolean;
}

export interface StaffProfile {
  id: string;
  email: string;
  name: string;
  status: 'active' | 'disabled';
  created_at: number;
  last_login_at: number | null;
  roles: StaffRoleRef[];
  permissions: string[];
}

export interface PermissionDef {
  key: string;
  area: string;
  description: string;
}

export interface RoleRecord {
  id: string;
  name: string;
  description: string;
  built_in: boolean;
  permissions: string[];
  member_count: number;
}

export interface AuditEntry {
  id: string;
  actor_id: string | null;
  actor_email: string | null;
  action: string;
  target_type: string | null;
  target_id: string | null;
  details: Record<string, any>;
  ip: string | null;
  created_at: number;
}

export class AdminApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

// sessionStorage: closing the tab signs staff out, so the admin site isn't left open on a computer.
localStorage.removeItem(TOKEN_KEY); // where it was kept before 19 Dec 2026

export function getAdminToken(): string | null {
  return sessionStorage.getItem(TOKEN_KEY);
}

export function setAdminToken(token: string | null): void {
  if (token) {
    sessionStorage.setItem(TOKEN_KEY, token);
  } else {
    sessionStorage.removeItem(TOKEN_KEY);
  }
}

export async function adminFetch<T = any>(
  path: string,
  options: RequestInit & { confirmPassword?: string } = {},
): Promise<T> {
  const token = getAdminToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (options.confirmPassword) {
    headers['X-Admin-Password'] = options.confirmPassword;
  }

  const res = await fetch(`${ADMIN_API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = data?.detail;
    if (detail && typeof detail === 'object') {
      throw new AdminApiError(
        res.status,
        detail.code || 'error',
        detail.message || `Request failed (${res.status})`,
      );
    }
    throw new AdminApiError(
      res.status,
      'error',
      typeof detail === 'string' ? detail : `Request failed (${res.status})`,
    );
  }
  return data as T;
}
