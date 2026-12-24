import { createSession } from '@/server/auth';
import { getDemoUserId } from '@/server/demo';
import { route } from '@/server/http';

/** Signs in to the shared demo account without a password. */
export const POST = route(async () => ({ token: await createSession(await getDemoUserId()) }));
