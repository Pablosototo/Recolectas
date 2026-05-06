const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5000";

export type LoginResponse = {
  token: string;
  user: {
    id: string;
    username: string;
    name: string;
    role: string;
  };
};

export async function login(
  username: string,
  password: string
): Promise<LoginResponse> {
  const res = await fetch(`${API_URL}/api/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ username, password }),
  });

  if (!res.ok) {
    const msg = await res.text().catch(() => "Login inválido");
    throw new Error(msg);
  }

  const data = await res.json();

  // ✅ Guardar token y usuario
  localStorage.setItem("token", data.token);
  localStorage.setItem("user", JSON.stringify(data.user));

  return data;
}

export function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  window.dispatchEvent(new Event("auth:logout"));
}

export function getCurrentUser() {
  const user = localStorage.getItem("user");
  return user ? JSON.parse(user) : null;
}