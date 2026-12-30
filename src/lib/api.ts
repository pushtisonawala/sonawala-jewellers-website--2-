export class ApiError extends Error {
  constructor(message: string, public code: string, public status: number, public details?: Record<string, string>) {
    super(message);
  }
}
/** Browser-side call to our JSON API. Throws ApiError with a message fit to show. */
export async function api<T = unknown>(url: string, method = "GET", body?: unknown): Promise<T> {
  const form = body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(url, { method, headers: body && !form ? { "Content-Type": "application/json" } : undefined, body: form ? body : body ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiError("We could not reach the shop. Check your connection and try again.", "OFFLINE", 0);
  }
  const json = await res.json().catch(() => null);
  if (!json?.ok) throw new ApiError(json?.error?.message ?? "Something went wrong. Please try again.", json?.error?.code ?? "UNKNOWN", res.status, json?.error?.details);
  return json.data as T;
}
