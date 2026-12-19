const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api";

type RequestOptions = {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
};

export async function api<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const token = typeof window !== "undefined" ? localStorage.getItem("protru_token") : null;
  const userStr = typeof window !== "undefined" ? localStorage.getItem("protru_user") : null;
  const userIdHeader: Record<string, string> = {};

  if (userStr) {
    try {
      const user = JSON.parse(userStr);
      if (user?.id) {
        userIdHeader["X-User-Id"] = String(user.id);
      }
    } catch {
      // ignore
    }
  }

  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;

  const config: RequestInit = {
    method: options.method || "GET",
    headers: {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...userIdHeader,
      ...options.headers,
    },
  };

  if (options.body !== undefined) {
    config.body = isFormData ? (options.body as FormData) : JSON.stringify(options.body);
  }

  const res = await fetch(`${API_BASE}${endpoint}`, config);

  if (!res.ok) {
    const error = await res
      .json()
      .catch(() => ({ detail: `Request failed with status ${res.status}` }));
    throw new Error(error.detail || error.message || `API Error: ${res.status}`);
  }

  return res.json();
}
