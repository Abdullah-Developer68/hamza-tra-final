import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

import * as schema from './schema';

type Database = ReturnType<typeof connect>;

function connect() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set. Copy .env.example to .env and add your Supabase connection string.');
  const client = postgres(url, {
    ssl: 'require',
    // Supabase's transaction pooler (port 6543) does not support prepared statements.
    prepare: false,
    // It also stalls when several queries are pipelined on one connection, which hangs concurrent
    // requests forever. Send one at a time per connection. Do not remove this.
    max_pipeline: 1,
    max: 10,
    idle_timeout: 300,
    connect_timeout: 15,
    queue_timeout: 20,
  });
  return drizzle(client, { schema });
}

// Fast Refresh re-evaluates modules in development; reuse one pool instead of leaking connections.
const store = globalThis as typeof globalThis & { __dermawiseDb?: Database };
export const getDb = () => (store.__dermawiseDb ??= connect());

export * from './schema';
