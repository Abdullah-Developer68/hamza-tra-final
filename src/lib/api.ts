let token: string | null = null;
let onSignedOut: () => void = () => {};

export const setToken = (value: string | null) => {
  token = value;
};
export const onUnauthorized = (listener: () => void) => {
  onSignedOut = listener;
};

/** Longer than the slowest server call, an AI explanation with one retry. */
const TIMEOUT_MS = 100_000;

export class ApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

/** Relative URLs reach the dev server in development and the `origin` set in app.json in production builds. */
export async function api<T = void>(method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, body?: unknown): Promise<T> {
  const sentToken = token;
  let response: Response;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: {
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(sentToken ? { Authorization: `Bearer ${sentToken}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch {
    throw new ApiError(0, 'We could not reach DermaWise. Check your connection and try again.');
  } finally {
    clearTimeout(timer);
  }
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && sentToken && sentToken === token) onSignedOut();
    throw new ApiError(response.status, data?.error ?? 'Something went wrong. Please try again.');
  }
  return data as T;
}
