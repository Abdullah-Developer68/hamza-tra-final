import { z } from 'zod';

export class HttpError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

type Params = Record<string, string>;
type Handler = (request: Request, params: Params) => Promise<unknown>;

/** Wraps an API route: JSON in, JSON out, with errors turned into messages the app can show. */
export function route(handler: Handler) {
  return async (request: Request, params: Params = {}): Promise<Response> => {
    try {
      const result = await handler(request, params);
      return result === undefined
        ? new Response(null, { status: 204 })
        : Response.json(result, { headers: { 'Cache-Control': 'no-store' } });
    } catch (error) {
      if (error instanceof HttpError) return Response.json({ error: error.message }, { status: error.status });
      if (error instanceof z.ZodError) {
        return Response.json({ error: error.issues[0]?.message ?? 'Invalid request.' }, { status: 400 });
      }
      console.error(`${request.method} ${new URL(request.url).pathname} failed:`, error);
      return Response.json({ error: 'Something went wrong on our side. Please try again.' }, { status: 500 });
    }
  };
}

export async function readBody<T extends z.ZodType>(request: Request, schema: T): Promise<z.infer<T>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new HttpError(400, 'The request body must be JSON.');
  }
  return schema.parse(body);
}

const uuid = z.uuid();
export function parseId(value: string | undefined): string {
  const parsed = uuid.safeParse(value);
  if (!parsed.success) throw new HttpError(404, 'We could not find that.');
  return parsed.data;
}

/**
 * Simple in-memory limiter. It covers a single server process; if you deploy to several instances
 * or serverless functions, move the counters to a shared store.
 */
const hits = new Map<string, { count: number; resetAt: number }>();
export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  if (hits.size > 5000) for (const [k, v] of hits) if (v.resetAt < now) hits.delete(k);
  const entry = hits.get(key);
  if (!entry || entry.resetAt < now) {
    hits.set(key, { count: 1, resetAt: now + windowMs });
  } else if (++entry.count > limit) {
    throw new HttpError(429, 'Too many attempts. Please wait a few minutes and try again.');
  }
}
