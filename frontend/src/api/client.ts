// Typed fetch for the backend's JSON API. Everything goes through /api,
// which Vite proxies to the backend.

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public field: string | null = null,
    public errors: { field: string; message: string }[] = [],
  ) {
    super(message);
  }
}

const UNREACHABLE = "Couldn't reach the app. Check it's running, then try again.";

export async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, UNREACHABLE);
  }
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 422 && data)
      throw new ApiError(422, data.message, data.field, data.errors ?? []);
    if (response.status === 404) throw new ApiError(404, 'That record no longer exists.');
    throw new ApiError(response.status, UNREACHABLE);
  }
  return data as T;
}

export const get = <T>(path: string) => api<T>('GET', path);
