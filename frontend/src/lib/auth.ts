import { User } from "@/types";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("protru_token");
}

export function setAuth(token: string, user: User) {
  if (typeof window === "undefined") return;
  localStorage.setItem("protru_token", token);
  localStorage.setItem("protru_user", JSON.stringify(user));
}

export function getUser(): User | null {
  if (typeof window === "undefined") return null;
  const data = localStorage.getItem("protru_user");
  try {
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
}

export function updateUser(user: Partial<User>) {
  if (typeof window === "undefined") return;
  const current = getUser();
  if (current) {
    const updated = { ...current, ...user };
    localStorage.setItem("protru_user", JSON.stringify(updated));
  }
}

export function clearAuth() {
  if (typeof window === "undefined") return;
  localStorage.removeItem("protru_token");
  localStorage.removeItem("protru_user");
}
