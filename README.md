# DermaWise AI

Scan or search a skincare product and see how its ingredients fit your skin before you buy it.

**Stack:** TypeScript, React Native with Expo (SDK 58), Expo Router API routes, PostgreSQL on Supabase, Drizzle ORM.

## Run it

```bash
npm install
cp .env.example .env     # add your Supabase connection string (already done on the original machine)
npm run db:setup         # create tables, load ingredients and the starter catalog
npm start
```

Press `w` for the web version, or scan the QR code with Expo Go. The phone and computer must be on the same Wi-Fi.
The API runs inside the same dev server, so there is no separate backend to start.

**Demo account:** tap **Try the demo account** on the welcome or sign-in screen. It opens a normal account with sample data, no password needed. Everyone who uses it shares the same account, so do not put personal details in it. To reset it, delete the account from its Profile screen: the next tap creates a fresh one. To switch the feature off, delete `src/app/api/auth/demo+api.ts` and the `<DemoButton />` lines in `src/app/welcome.tsx` and `src/ui/auth-form.tsx`.

| Command | What it does |
|---|---|
| `npm run db:generate` | Create a migration after editing `src/server/db/schema.ts` |
| `npm run db:migrate` / `db:seed` | Apply migrations / load data (safe to repeat) |
| `npm test` | Scoring engine tests, no server needed |
| `npm run test:api` | End-to-end API tests against a running server. Creates and deletes its own accounts |
| `npm run typecheck` / `npm run lint` | Static checks |

## How it works

1. A barcode or search looks in our `products` table first, then in [Open Beauty Facts](https://world.openbeautyfacts.org), and keeps what it finds.
2. `src/shared/parse.ts` splits the label into ingredients. `src/shared/analyze.ts` matches them to the `ingredients` table and scores them against the user's skin profile.
3. A declared sensitivity always gives **Avoid**. If fewer than 40% of ingredients are recognized, there is no score.

Fixed rules decide every result, so the same input always gives the same output and each score lists its steps.

### The AI part is optional

**Explain this result** works without any key, using text built from the findings. To have Claude write it instead, add `ANTHROPIC_API_KEY` to `.env` and restart. It is a paid API, called only when someone taps the button, and results are cached. The app tells users that their skin type, goals and ingredients to avoid are sent to Anthropic. Name and email are not. AI cannot change a verdict. The model used (`claude-opus-5-6`) requires 30-day data retention.

## Where things are

```
src/app/          Screens. src/app/api/ holds the API routes
src/server/       Database, auth, product lookup, explanations (never bundled into the app)
src/shared/       Scoring engine, label parser, shared types
src/ui/, src/lib/ Components, session and API client
drizzle/          SQL migrations
```

## Security

- `DATABASE_URL` and `ANTHROPIC_API_KEY` are only read on the server. `.env` is git-ignored. Never prefix them with `EXPO_PUBLIC_`.
- Every table has row level security on with no policies, so Supabase's public REST API cannot read them.
- Passwords are hashed with scrypt. Session tokens are stored hashed and expire after 30 days.
- Rate limits are held in memory, which suits one server. Use a shared store if you run several.
- There is no email verification or password reset yet. Both need an email provider.

## Deploy

```bash
npx expo export --platform web   # website and API in dist/
npx expo serve                   # try the production build locally
npx eas-cli@latest deploy        # or host it elsewhere, see the Expo Router docs
```

Set `DATABASE_URL` on the host, ideally in a region near your Supabase project. For store builds, also set the deployed address as `origin` in the `expo-router` plugin in `app.json`, so the phone app can find the API.

## Before real users

The ingredient notes in `src/server/data/ingredients.ts` are a starter set written from general knowledge. Have a qualified skincare professional review them. DermaWise supports informed decisions and does not replace a dermatologist.

Product data © Open Beauty Facts contributors, [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/).
