// Typed fetch for the backend's JSON API. Everything goes through /api,
// which Vite proxies to the backend in development.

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

let tokenProvider: () => string | null = () => null;
let unauthorizedHandler: (() => void) | null = null;

export function setAuthTokenProvider(provider: () => string | null): void {
  tokenProvider = provider;
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

function buildHeaders(body: unknown): Record<string, string> | undefined {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = tokenProvider();
  if (token) headers.Authorization = `Bearer ${token}`;
  return Object.keys(headers).length > 0 ? headers : undefined;
}

interface ErrorPayload {
  message?: string;
  detail?: string;
  field?: string;
  errors?: { field: string; message: string }[];
}

function toApiError(status: number, data: ErrorPayload | null): ApiError {
  if (status === 401) {
    unauthorizedHandler?.();
    return new ApiError(401, data?.message ?? data?.detail ?? 'Sign in to continue');
  }
  if (status === 422 && data) {
    return new ApiError(422, data.message ?? UNREACHABLE, data.field ?? null, data.errors ?? []);
  }
  if (status === 404) return new ApiError(404, 'That record no longer exists.');
  return new ApiError(status, UNREACHABLE);
}

export async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: buildHeaders(body),
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, UNREACHABLE);
  }
  if (response.status === 204) return undefined as T;
  const data = (await response.json().catch(() => null)) as ErrorPayload | null;
  if (!response.ok) throw toApiError(response.status, data);
  return data as T;
}

export const get = <T>(path: string) => api<T>('GET', path);
