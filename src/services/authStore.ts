// src/services/authStore.ts
export type AuthUser = {
  id: string;
  username: string;
  name: string;
  role: string; // ADMIN, SELLER, etc (RoleCode)
};

export type AuthSession = {
  token: string;
  user: AuthUser;
};

const KEY = "recolectas_auth";

export function saveAuth(session: AuthSession) {
  localStorage.setItem(KEY, JSON.stringify(session));
}

export function getStoredAuth(): AuthSession | null {
  const raw = localStorage.getItem(KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthSession;
  } catch {
    return null;
  }
}

export function getStoredUser(): AuthUser | null {
  return getStoredAuth()?.user ?? null;
}

export function getToken(): string | null {
  return getStoredAuth()?.token ?? null;
}

export function clearAuth() {
  localStorage.removeItem(KEY);
}
