import { z } from 'zod';

import { requireUser } from '@/server/auth';
import { getDb, skinProfiles } from '@/server/db';
import { readBody, route } from '@/server/http';
import { CONCERN_KEYS, SENSITIVITY_KEYS, SKIN_TYPE_KEYS } from '@/shared/constants';
import type { SkinProfile } from '@/shared/types';

const unique = <T>(items: T[]) => [...new Set(items)];
const Body = z.object({
  skinType: z.enum(SKIN_TYPE_KEYS, 'Choose your skin type.'),
  concerns: z.array(z.enum(CONCERN_KEYS)).transform(unique),
  sensitivities: z.array(z.enum(SENSITIVITY_KEYS)).transform(unique),
  customSensitivities: z
    .array(z.string().trim().min(2, 'Ingredient names need at least 2 characters.').max(80, 'That ingredient name is too long.'))
    .max(30, 'You can add up to 30 ingredients.')
    .transform(unique),
});

export const PUT = route(async (request): Promise<SkinProfile> => {
  const user = await requireUser(request);
  const profile = await readBody(request, Body);
  await getDb()
    .insert(skinProfiles)
    .values({ userId: user.id, ...profile })
    .onConflictDoUpdate({ target: skinProfiles.userId, set: { ...profile, updatedAt: new Date() } });
  return profile;
});
