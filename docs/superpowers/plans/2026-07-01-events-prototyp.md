# WiWi Events Prototyp Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a working web prototype where verified friends can post meetups (parties, sport, study groups, announcements), browse/filter them in a feed, join with one click, and coordinate via a per-event group chat.

**Architecture:** React + TypeScript SPA (Vite) talking directly to Supabase (Postgres + Auth + Realtime) via `@supabase/supabase-js`. No custom backend server. Row Level Security enforces all access control at the database layer. Mapbox Geocoding API provides location search.

**Tech Stack:** React 18, TypeScript, Vite, Tailwind CSS, react-router-dom v6, @supabase/supabase-js v2, Vitest + @testing-library/react, Mapbox Geocoding API.

## Global Constraints

- All application UI text is in German.
- Event categories are fixed to exactly: `party`, `sport`, `lerngruppe`, `ankuendigung`, `sonstiges` — this exact set must match the Postgres enum in the migration and the `CATEGORY_ORDER` constant.
- Backend is Supabase only (Postgres + Auth + Realtime) — no custom server.
- Row Level Security must be enabled on every table, with every policy scoped to the `authenticated` role.
- TypeScript runs in `strict` mode.
- Every automated test mocks the Supabase client — no real network or database calls in tests.
- Required environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_MAPBOX_TOKEN`.
- Out of scope (per design spec, deferred to later work): university email verification, the 1:1 matching feature, native app, push notifications, moderation/reporting, the later "professional" modular rewrite architecture.

---

## File Structure

```
package.json, vite.config.ts, tsconfig.json, tailwind.config.js, postcss.config.js
index.html, .gitignore, .env.example, .env.test, README.md
supabase/migrations/20260701000000_init.sql
src/
  main.tsx, App.tsx, App.test.tsx, index.css
  lib/supabaseClient.ts, lib/supabaseClient.test.ts
  types/database.ts
  test/setup.ts, test/mockSupabaseQuery.ts
  features/
    auth/AuthContext.tsx, AuthContext.test.tsx
    auth/LoginPage.tsx, LoginPage.test.tsx
    auth/ProtectedRoute.tsx, ProtectedRoute.test.tsx
    events/categories.ts, categories.test.ts
    events/api.ts, api.test.ts
    events/EventCard.tsx, EventCard.test.tsx
    events/EventFeedPage.tsx, EventFeedPage.test.tsx
    events/CreateEventPage.tsx, CreateEventPage.test.tsx
    events/JoinButton.tsx, JoinButton.test.tsx
    events/EventDetailPage.tsx, EventDetailPage.test.tsx
    map/LocationPicker.tsx, LocationPicker.test.tsx
    chat/api.ts, api.test.ts
    chat/ChatPanel.tsx, ChatPanel.test.tsx
```

Each `features/<domain>` folder owns one responsibility: `auth` (who you are), `events` (create/browse/join), `map` (location search, reusable), `chat` (per-event messaging). `api.ts` files are the only place that talk to Supabase for that domain — components never call `supabase` directly.

---

## Task 1: Project Scaffolding

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `tailwind.config.js`, `postcss.config.js`, `index.html`, `.gitignore`, `.env.example`, `.env.test`
- Create: `src/main.tsx`, `src/index.css`, `src/test/setup.ts`
- Create: `src/App.tsx` (placeholder), `src/App.test.tsx` (placeholder — replaced in Task 12)

**Interfaces:**
- Produces: a working `npm install`, `npm test`, `npm run build`, `npm run dev` toolchain that every later task relies on.

- [ ] **Step 1: Write configuration files**

`package.json`:
```json
{
  "name": "wiwi-events-prototyp",
  "private": true,
  "version": "0.0.1",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "@supabase/supabase-js": "^2.45.0",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^6.26.0"
  },
  "devDependencies": {
    "@testing-library/jest-dom": "^6.5.0",
    "@testing-library/react": "^16.0.1",
    "@testing-library/user-event": "^14.5.2",
    "@types/react": "^18.3.5",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.1",
    "autoprefixer": "^10.4.20",
    "jsdom": "^25.0.0",
    "postcss": "^8.4.45",
    "supabase": "^1.200.3",
    "tailwindcss": "^3.4.10",
    "typescript": "^5.5.4",
    "vite": "^5.4.3",
    "vitest": "^2.0.5"
  }
}
```

`vite.config.ts`:
```ts
/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
  },
});
```

`tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "types": ["vitest/globals", "@testing-library/jest-dom"]
  },
  "include": ["src"]
}
```

`tailwind.config.js`:
```js
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: { extend: {} },
  plugins: [],
};
```

`postcss.config.js`:
```js
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
```

`index.html`:
```html
<!doctype html>
<html lang="de">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>WiWi Events</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

`.gitignore`:
```
node_modules
dist
.env
.env.local
```

`.env.example`:
```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_MAPBOX_TOKEN=
```

`.env.test`:
```
VITE_SUPABASE_URL=http://localhost:54321
VITE_SUPABASE_ANON_KEY=test-anon-key
VITE_MAPBOX_TOKEN=test-mapbox-token
```

`src/index.css`:
```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

`src/test/setup.ts`:
```ts
import '@testing-library/jest-dom';
```

`src/main.tsx`:
```tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

- [ ] **Step 2: Run `npm install`**

Run: `npm install`
Expected: installs without errors, creates `node_modules` and `package-lock.json`.

- [ ] **Step 3: Write the failing smoke test**

`src/App.test.tsx`:
```tsx
import { render, screen } from '@testing-library/react';
import App from './App';

describe('App', () => {
  it('renders the app title', () => {
    render(<App />);
    expect(screen.getByText('WiWi Events')).toBeInTheDocument();
  });
});
```

- [ ] **Step 4: Run test to verify it fails**

Run: `npm test`
Expected: FAIL — `Failed to resolve import "./App"` (App.tsx does not exist yet).

- [ ] **Step 5: Write the minimal placeholder App**

`src/App.tsx`:
```tsx
export default function App() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <h1 className="text-2xl font-bold">WiWi Events</h1>
    </div>
  );
}
```

- [ ] **Step 6: Run test to verify it passes**

Run: `npm test`
Expected: PASS (1 test).

- [ ] **Step 7: Verify the build works**

Run: `npm run build`
Expected: exits 0, creates `dist/`.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "chore: scaffold Vite + React + TypeScript + Tailwind + Vitest project"
```

---

## Task 2: Supabase Schema & Row Level Security

**Files:**
- Create: `supabase/migrations/20260701000000_init.sql`
- Create (generated): `supabase/config.toml` via `npx supabase init`

**Interfaces:**
- Produces: tables `events`, `event_participants`, `messages`, `profiles`; views `events_with_counts`, `event_participants_with_names`; RLS policies restricting all writes to the authenticated user's own rows and chat visibility to event participants only.

This task has no Docker available in this environment, so the migration cannot be applied to a local Postgres instance here — see the note at the end of this task. The SQL is still written and reviewed now so every later task can build against its exact shape, and it becomes the first thing to apply against a real Supabase Cloud project (see Task 12's deployment checklist).

- [ ] **Step 1: Initialize the Supabase CLI project structure**

Run: `npx supabase init`
Expected: creates `supabase/config.toml` and `supabase/.gitignore`.

- [ ] **Step 2: Write the migration**

`supabase/migrations/20260701000000_init.sql`:
```sql
create extension if not exists pgcrypto;

create type public.event_category as enum ('party', 'sport', 'lerngruppe', 'ankuendigung', 'sonstiges');

-- Profiles mirror auth.users with the public data we need to display (name).
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  category public.event_category not null,
  location_text text not null,
  location_lat double precision not null,
  location_lng double precision not null,
  starts_at timestamptz not null,
  max_participants int,
  created_at timestamptz not null default now()
);

create table public.event_participants (
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);

create view public.events_with_counts
  with (security_invoker = true) as
  select e.*, count(ep.user_id) as participant_count
  from public.events e
  left join public.event_participants ep on ep.event_id = e.id
  group by e.id;

create view public.event_participants_with_names
  with (security_invoker = true) as
  select ep.event_id, ep.user_id, ep.joined_at, p.name
  from public.event_participants ep
  join public.profiles p on p.id = ep.user_id;

-- Create a profile row whenever a new auth user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', new.email));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Auto-join the creator as the first participant of their own event.
create or replace function public.handle_new_event()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.event_participants (event_id, user_id)
  values (new.id, new.creator_id);
  return new;
end;
$$;

create trigger on_event_created
  after insert on public.events
  for each row execute function public.handle_new_event();

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.event_participants enable row level security;
alter table public.messages enable row level security;

create policy "profiles are readable by authenticated users"
  on public.profiles for select
  to authenticated
  using (true);

create policy "events are readable by authenticated users"
  on public.events for select
  to authenticated
  using (true);

create policy "authenticated users can create events as themselves"
  on public.events for insert
  to authenticated
  with check (creator_id = auth.uid());

create policy "participants are readable by authenticated users"
  on public.event_participants for select
  to authenticated
  using (true);

create policy "authenticated users can join events as themselves"
  on public.event_participants for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "only event participants can read messages"
  on public.messages for select
  to authenticated
  using (
    exists (
      select 1 from public.event_participants ep
      where ep.event_id = messages.event_id
      and ep.user_id = auth.uid()
    )
  );

create policy "only event participants can send messages as themselves"
  on public.messages for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.event_participants ep
      where ep.event_id = messages.event_id
      and ep.user_id = auth.uid()
    )
  );
```

- [ ] **Step 3: Local verification (only if Docker is available)**

Run: `npx supabase start` then `npx supabase db reset`
Expected: migration applies with no errors.

Verify with psql (connection string is Supabase CLI's fixed local default):
```bash
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -c \
  "select table_name from information_schema.tables where table_schema = 'public' order by table_name;"
```
Expected rows: `event_participants`, `event_participants_with_names`, `events`, `events_with_counts`, `messages`, `profiles`.

```bash
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -c \
  "select relname, relrowsecurity from pg_class where relname in ('events','event_participants','messages','profiles') order by relname;"
```
Expected: `relrowsecurity` is `t` for all four rows.

If Docker is not available, skip this step — the same migration is applied to the real Supabase Cloud project in Task 12, which is where it gets its first real execution.

- [ ] **Step 4: Commit**

```bash
git add supabase
git commit -m "feat: add Supabase schema, RLS policies and auto-join/profile triggers"
```

---

## Task 3: Supabase Client, Database Types, Category Metadata

**Files:**
- Create: `src/lib/supabaseClient.ts`, `src/lib/supabaseClient.test.ts`
- Create: `src/types/database.ts`
- Create: `src/test/mockSupabaseQuery.ts`
- Create: `src/features/events/categories.ts`, `src/features/events/categories.test.ts`

**Interfaces:**
- Produces: `supabase` client instance (`src/lib/supabaseClient.ts`), types `EventCategory`, `EventRow`, `EventWithCount`, `EventParticipantRow`, `MessageRow` (`src/types/database.ts`), `CATEGORIES` and `CATEGORY_ORDER` (`src/features/events/categories.ts`), test helper `createMockQuery` (`src/test/mockSupabaseQuery.ts`).

- [ ] **Step 1: Write the failing categories test**

`src/features/events/categories.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { CATEGORIES, CATEGORY_ORDER } from './categories';

describe('CATEGORIES', () => {
  it('has metadata for every category in CATEGORY_ORDER', () => {
    for (const category of CATEGORY_ORDER) {
      expect(CATEGORIES[category]).toBeDefined();
      expect(CATEGORIES[category].label).toBeTruthy();
      expect(CATEGORIES[category].icon).toBeTruthy();
    }
  });

  it('contains exactly the 5 categories from the spec', () => {
    expect(CATEGORY_ORDER).toEqual([
      'party',
      'sport',
      'lerngruppe',
      'ankuendigung',
      'sonstiges',
    ]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test`
Expected: FAIL — `Failed to resolve import "./categories"`.

- [ ] **Step 3: Write the database types**

`src/types/database.ts`:
```ts
export type EventCategory =
  | 'party'
  | 'sport'
  | 'lerngruppe'
  | 'ankuendigung'
  | 'sonstiges';

export interface EventRow {
  id: string;
  creator_id: string;
  title: string;
  description: string | null;
  category: EventCategory;
  location_text: string;
  location_lat: number;
  location_lng: number;
  starts_at: string;
  max_participants: number | null;
  created_at: string;
}

export interface EventWithCount extends EventRow {
  participant_count: number;
}

export interface EventParticipantRow {
  event_id: string;
  user_id: string;
  joined_at: string;
  name: string;
}

export interface MessageRow {
  id: string;
  event_id: string;
  user_id: string;
  content: string;
  created_at: string;
}
```

- [ ] **Step 4: Write the category metadata**

`src/features/events/categories.ts`:
```ts
import type { EventCategory } from '../../types/database';

export interface CategoryMeta {
  label: string;
  icon: string;
}

export const CATEGORIES: Record<EventCategory, CategoryMeta> = {
  party: { label: 'Party / Sozial', icon: '🎉' },
  sport: { label: 'Sport & Bewegung', icon: '⚽' },
  lerngruppe: { label: 'Lerngruppe', icon: '📚' },
  ankuendigung: { label: 'Ankündigung', icon: '📢' },
  sonstiges: { label: 'Sonstiges', icon: '💬' },
};

export const CATEGORY_ORDER: EventCategory[] = [
  'party',
  'sport',
  'lerngruppe',
  'ankuendigung',
  'sonstiges',
];
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npm test`
Expected: PASS.

- [ ] **Step 6: Write the Supabase client and its test**

`src/lib/supabaseClient.ts`:
```ts
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
```

`src/lib/supabaseClient.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { supabase } from './supabaseClient';

describe('supabaseClient', () => {
  it('creates a client instance with a from() method', () => {
    expect(supabase).toBeDefined();
    expect(typeof supabase.from).toBe('function');
  });
});
```

- [ ] **Step 7: Run test to verify it passes**

Run: `npm test`
Expected: PASS (uses `.env.test` values automatically, since Vitest runs Vite in `test` mode).

- [ ] **Step 8: Write the shared Supabase query mock helper**

`src/test/mockSupabaseQuery.ts`:
```ts
import { vi } from 'vitest';

export interface MockQueryResult<T> {
  data: T;
  error: { message: string } | null;
}

export function createMockQuery<T>(result: MockQueryResult<T>) {
  const query: any = {};
  const chain = ['select', 'insert', 'update', 'eq', 'order'];
  for (const method of chain) {
    query[method] = vi.fn(() => query);
  }
  query.single = vi.fn(() => Promise.resolve(result));
  query.then = (
    resolve: (value: MockQueryResult<T>) => void,
    reject?: (reason: unknown) => void
  ) => Promise.resolve(result).then(resolve, reject);
  return query;
}
```

This has no test of its own — it is test infrastructure, exercised indirectly by every task that mocks `supabase.from`.

- [ ] **Step 9: Commit**

```bash
git add src/lib src/types src/test src/features/events/categories.ts src/features/events/categories.test.ts
git commit -m "feat: add Supabase client, database types and category metadata"
```

---

## Task 4: Auth — AuthContext

**Files:**
- Create: `src/features/auth/AuthContext.tsx`, `src/features/auth/AuthContext.test.tsx`

**Interfaces:**
- Consumes: `supabase.auth` from `src/lib/supabaseClient.ts` (Task 3).
- Produces: `AuthProvider` component and `useAuth()` hook returning `{ user: User | null, session: Session | null, loading: boolean, signUp(email, password, name): Promise<{error: string | null}>, signIn(email, password): Promise<{error: string | null}>, signOut(): Promise<void> }`.

- [ ] **Step 1: Write the failing test**

`src/features/auth/AuthContext.test.tsx`:
```tsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthProvider, useAuth } from './AuthContext';

vi.mock('../../lib/supabaseClient', () => {
  return {
    supabase: {
      auth: {
        getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
        onAuthStateChange: vi.fn().mockReturnValue({
          data: { subscription: { unsubscribe: vi.fn() } },
        }),
        signInWithPassword: vi.fn().mockResolvedValue({ error: null }),
        signUp: vi.fn().mockResolvedValue({ error: null }),
        signOut: vi.fn().mockResolvedValue({ error: null }),
      },
    },
  };
});

function TestConsumer() {
  const { user, loading, signIn } = useAuth();
  return (
    <div>
      <span data-testid="loading">{loading ? 'loading' : 'ready'}</span>
      <span data-testid="user">{user ? user.email : 'no-user'}</span>
      <button onClick={() => signIn('a@b.de', 'pw')}>login</button>
    </div>
  );
}

describe('AuthProvider', () => {
  beforeEach(() => vi.clearAllMocks());

  it('starts in loading state then resolves with no session', async () => {
    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );
    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('ready'));
    expect(screen.getByTestId('user')).toHaveTextContent('no-user');
  });

  it('calls supabase signInWithPassword on signIn', async () => {
    const { supabase } = await import('../../lib/supabaseClient');
    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );
    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('ready'));
    await userEvent.click(screen.getByText('login'));
    expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'a@b.de',
      password: 'pw',
    });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test`
Expected: FAIL — `Failed to resolve import "./AuthContext"`.

- [ ] **Step 3: Write AuthContext**

`src/features/auth/AuthContext.tsx`:
```tsx
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../../lib/supabaseClient';

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signUp: (email: string, password: string, name: string) => Promise<{ error: string | null }>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  async function signUp(email: string, password: string, name: string) {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name } },
    });
    return { error: error?.message ?? null };
  }

  async function signIn(email: string, password: string) {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error?.message ?? null };
  }

  async function signOut() {
    await supabase.auth.signOut();
  }

  const value: AuthContextValue = {
    user: session?.user ?? null,
    session,
    loading,
    signUp,
    signIn,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/auth/AuthContext.tsx src/features/auth/AuthContext.test.tsx
git commit -m "feat: add AuthContext with Supabase email/password auth"
```

---

## Task 5: Auth — LoginPage & ProtectedRoute

**Files:**
- Create: `src/features/auth/LoginPage.tsx`, `src/features/auth/LoginPage.test.tsx`
- Create: `src/features/auth/ProtectedRoute.tsx`, `src/features/auth/ProtectedRoute.test.tsx`

**Interfaces:**
- Consumes: `useAuth()` from `src/features/auth/AuthContext.tsx` (Task 4).
- Produces: `LoginPage` component (route `/login`), `ProtectedRoute` wrapper component that redirects to `/login` when `user` is null.

- [ ] **Step 1: Write the failing LoginPage test**

`src/features/auth/LoginPage.test.tsx`:
```tsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import LoginPage from './LoginPage';

const signIn = vi.fn().mockResolvedValue({ error: null });
const signUp = vi.fn().mockResolvedValue({ error: null });

vi.mock('./AuthContext', () => ({
  useAuth: () => ({ signIn, signUp }),
}));

function renderPage() {
  return render(
    <MemoryRouter>
      <LoginPage />
    </MemoryRouter>
  );
}

describe('LoginPage', () => {
  beforeEach(() => {
    signIn.mockClear();
    signUp.mockClear();
  });

  it('disables submit until email and password are filled', async () => {
    renderPage();
    const button = screen.getByRole('button', { name: 'Einloggen' });
    expect(button).toBeDisabled();

    await userEvent.type(screen.getByLabelText('E-Mail'), 'a@b.de');
    await userEvent.type(screen.getByLabelText('Passwort'), 'geheim123');

    expect(button).toBeEnabled();
  });

  it('calls signIn with entered credentials on submit', async () => {
    renderPage();
    await userEvent.type(screen.getByLabelText('E-Mail'), 'a@b.de');
    await userEvent.type(screen.getByLabelText('Passwort'), 'geheim123');
    await userEvent.click(screen.getByRole('button', { name: 'Einloggen' }));

    expect(signIn).toHaveBeenCalledWith('a@b.de', 'geheim123');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test`
Expected: FAIL — `Failed to resolve import "./LoginPage"`.

- [ ] **Step 3: Write LoginPage**

`src/features/auth/LoginPage.tsx`:
```tsx
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';

export default function LoginPage() {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();

  const canSubmit =
    email.trim().length > 0 &&
    password.trim().length > 0 &&
    (mode === 'login' || name.trim().length > 0);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const result =
      mode === 'login' ? await signIn(email, password) : await signUp(email, password, name);
    setSubmitting(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    navigate('/');
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow w-80 space-y-4">
        <h1 className="text-xl font-bold">{mode === 'login' ? 'Login' : 'Registrieren'}</h1>
        {mode === 'signup' && (
          <input
            aria-label="Name"
            className="w-full border rounded px-3 py-2"
            placeholder="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        )}
        <input
          aria-label="E-Mail"
          type="email"
          className="w-full border rounded px-3 py-2"
          placeholder="E-Mail"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          aria-label="Passwort"
          type="password"
          className="w-full border rounded px-3 py-2"
          placeholder="Passwort"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && <p className="text-red-600 text-sm">{error}</p>}
        <button
          type="submit"
          disabled={!canSubmit || submitting}
          className="w-full bg-blue-600 text-white rounded py-2 disabled:opacity-50"
        >
          {mode === 'login' ? 'Einloggen' : 'Registrieren'}
        </button>
        <button
          type="button"
          className="w-full text-sm text-blue-600"
          onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
        >
          {mode === 'login' ? 'Noch keinen Account? Registrieren' : 'Schon registriert? Einloggen'}
        </button>
      </form>
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Write the failing ProtectedRoute test**

`src/features/auth/ProtectedRoute.test.tsx`:
```tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';

const useAuthMock = vi.fn();
vi.mock('./AuthContext', () => ({
  useAuth: () => useAuthMock(),
}));

function renderWithAuth() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <div>Geschützter Inhalt</div>
            </ProtectedRoute>
          }
        />
        <Route path="/login" element={<div>Login-Seite</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('ProtectedRoute', () => {
  it('shows a loading state while auth is resolving', () => {
    useAuthMock.mockReturnValue({ user: null, loading: true });
    renderWithAuth();
    expect(screen.getByText('Lädt…')).toBeInTheDocument();
  });

  it('redirects to /login when there is no user', () => {
    useAuthMock.mockReturnValue({ user: null, loading: false });
    renderWithAuth();
    expect(screen.getByText('Login-Seite')).toBeInTheDocument();
  });

  it('renders children when a user is present', () => {
    useAuthMock.mockReturnValue({ user: { id: '1' }, loading: false });
    renderWithAuth();
    expect(screen.getByText('Geschützter Inhalt')).toBeInTheDocument();
  });
});
```

- [ ] **Step 6: Run test to verify it fails**

Run: `npm test`
Expected: FAIL — `Failed to resolve import "./ProtectedRoute"`.

- [ ] **Step 7: Write ProtectedRoute**

`src/features/auth/ProtectedRoute.tsx`:
```tsx
import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from './AuthContext';

export default function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Lädt…</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}
```

- [ ] **Step 8: Run test to verify it passes**

Run: `npm test`
Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add src/features/auth/LoginPage.tsx src/features/auth/LoginPage.test.tsx \
        src/features/auth/ProtectedRoute.tsx src/features/auth/ProtectedRoute.test.tsx
git commit -m "feat: add LoginPage and ProtectedRoute"
```

---

## Task 6: Events Data Layer

**Files:**
- Create: `src/features/events/api.ts`, `src/features/events/api.test.ts`

**Interfaces:**
- Consumes: `supabase` (Task 3), `EventCategory`, `EventRow`, `EventWithCount`, `EventParticipantRow` (Task 3), `createMockQuery` (Task 3, tests only).
- Produces: `listEvents(category?): Promise<EventWithCount[]>`, `getEvent(id): Promise<EventWithCount>`, `createEvent(input: CreateEventInput): Promise<EventRow>`, `listParticipants(eventId): Promise<EventParticipantRow[]>`, `joinEvent(eventId, userId): Promise<void>`, `isEventFull(event: EventWithCount): boolean`.

- [ ] **Step 1: Write the failing test**

`src/features/events/api.test.ts`:
```ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createMockQuery } from '../../test/mockSupabaseQuery';

const fromMock = vi.fn();

vi.mock('../../lib/supabaseClient', () => ({
  supabase: { from: (...args: unknown[]) => fromMock(...args) },
}));

import { listEvents, getEvent, createEvent, listParticipants, joinEvent, isEventFull } from './api';

describe('events api', () => {
  beforeEach(() => {
    fromMock.mockReset();
  });

  it('listEvents queries the events_with_counts view', async () => {
    const rows = [{ id: '1', title: 'Bierball', participant_count: 2 }];
    fromMock.mockReturnValue(createMockQuery({ data: rows, error: null }));

    const result = await listEvents();

    expect(fromMock).toHaveBeenCalledWith('events_with_counts');
    expect(result).toEqual(rows);
  });

  it('listEvents filters by category when provided', async () => {
    const query = createMockQuery({ data: [], error: null });
    fromMock.mockReturnValue(query);

    await listEvents('sport');

    expect(query.eq).toHaveBeenCalledWith('category', 'sport');
  });

  it('getEvent throws when supabase returns an error', async () => {
    fromMock.mockReturnValue(createMockQuery({ data: null, error: { message: 'not found' } }));

    await expect(getEvent('missing-id')).rejects.toEqual({ message: 'not found' });
  });

  it('createEvent inserts a row into events and returns the created event', async () => {
    const created = { id: '1', title: 'Bierball' };
    fromMock.mockReturnValue(createMockQuery({ data: created, error: null }));

    const result = await createEvent({
      creatorId: 'user-1',
      title: 'Bierball',
      description: 'Chillen im Park',
      category: 'sport',
      locationText: 'Treptower Park',
      locationLat: 52.5,
      locationLng: 13.45,
      startsAt: '2026-07-10T17:00:00.000Z',
      maxParticipants: 10,
    });

    expect(fromMock).toHaveBeenCalledWith('events');
    expect(result).toEqual(created);
  });

  it('joinEvent inserts a participant row', async () => {
    const query = createMockQuery({ data: null, error: null });
    fromMock.mockReturnValue(query);

    await joinEvent('event-1', 'user-1');

    expect(fromMock).toHaveBeenCalledWith('event_participants');
    expect(query.insert).toHaveBeenCalledWith({ event_id: 'event-1', user_id: 'user-1' });
  });

  it('listParticipants queries the event_participants_with_names view', async () => {
    const rows = [{ event_id: 'e1', user_id: 'u1', joined_at: 'now', name: 'Lisa' }];
    fromMock.mockReturnValue(createMockQuery({ data: rows, error: null }));

    const result = await listParticipants('e1');

    expect(fromMock).toHaveBeenCalledWith('event_participants_with_names');
    expect(result).toEqual(rows);
  });

  describe('isEventFull', () => {
    it('returns false when there is no limit', () => {
      expect(isEventFull({ max_participants: null, participant_count: 50 } as any)).toBe(false);
    });

    it('returns true when participant count reached the limit', () => {
      expect(isEventFull({ max_participants: 5, participant_count: 5 } as any)).toBe(true);
    });

    it('returns false when there is still room', () => {
      expect(isEventFull({ max_participants: 5, participant_count: 3 } as any)).toBe(false);
    });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test`
Expected: FAIL — `Failed to resolve import "./api"`.

- [ ] **Step 3: Write the events data layer**

`src/features/events/api.ts`:
```ts
import { supabase } from '../../lib/supabaseClient';
import type {
  EventCategory,
  EventRow,
  EventWithCount,
  EventParticipantRow,
} from '../../types/database';

export interface CreateEventInput {
  creatorId: string;
  title: string;
  description: string;
  category: EventCategory;
  locationText: string;
  locationLat: number;
  locationLng: number;
  startsAt: string;
  maxParticipants: number | null;
}

export async function listEvents(category?: EventCategory): Promise<EventWithCount[]> {
  let query = supabase
    .from('events_with_counts')
    .select('*')
    .order('starts_at', { ascending: true });

  if (category) {
    query = query.eq('category', category);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as EventWithCount[];
}

export async function getEvent(id: string): Promise<EventWithCount> {
  const { data, error } = await supabase
    .from('events_with_counts')
    .select('*')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data as EventWithCount;
}

export async function createEvent(input: CreateEventInput): Promise<EventRow> {
  const { data, error } = await supabase
    .from('events')
    .insert({
      creator_id: input.creatorId,
      title: input.title,
      description: input.description,
      category: input.category,
      location_text: input.locationText,
      location_lat: input.locationLat,
      location_lng: input.locationLng,
      starts_at: input.startsAt,
      max_participants: input.maxParticipants,
    })
    .select()
    .single();
  if (error) throw error;
  return data as EventRow;
}

export async function listParticipants(eventId: string): Promise<EventParticipantRow[]> {
  const { data, error } = await supabase
    .from('event_participants_with_names')
    .select('*')
    .eq('event_id', eventId);
  if (error) throw error;
  return (data ?? []) as EventParticipantRow[];
}

export async function joinEvent(eventId: string, userId: string): Promise<void> {
  const { error } = await supabase
    .from('event_participants')
    .insert({ event_id: eventId, user_id: userId });
  if (error) throw error;
}

export function isEventFull(event: EventWithCount): boolean {
  if (event.max_participants === null) return false;
  return event.participant_count >= event.max_participants;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/events/api.ts src/features/events/api.test.ts
git commit -m "feat: add events data layer (list, get, create, join, participants)"
```

---

## Task 7: EventCard & EventFeedPage

**Files:**
- Create: `src/features/events/EventCard.tsx`, `src/features/events/EventCard.test.tsx`
- Create: `src/features/events/EventFeedPage.tsx`, `src/features/events/EventFeedPage.test.tsx`

**Interfaces:**
- Consumes: `listEvents` (Task 6), `CATEGORIES`/`CATEGORY_ORDER` (Task 3), `EventWithCount`/`EventCategory` (Task 3).
- Produces: `EventCard` component (props: `{ event: EventWithCount }`), `EventFeedPage` component (route `/`).

- [ ] **Step 1: Write the failing EventCard test**

`src/features/events/EventCard.test.tsx`:
```tsx
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import EventCard from './EventCard';
import type { EventWithCount } from '../../types/database';

const baseEvent: EventWithCount = {
  id: 'e1',
  creator_id: 'u1',
  title: 'Bierball im Park',
  description: null,
  category: 'sport',
  location_text: 'Treptower Park',
  location_lat: 52.5,
  location_lng: 13.45,
  starts_at: '2026-07-10T17:00:00.000Z',
  max_participants: 10,
  created_at: '2026-07-01T00:00:00.000Z',
  participant_count: 5,
};

function renderCard(event: EventWithCount) {
  return render(
    <MemoryRouter>
      <EventCard event={event} />
    </MemoryRouter>
  );
}

describe('EventCard', () => {
  it('shows title, category label and capacity', () => {
    renderCard(baseEvent);
    expect(screen.getByText('Bierball im Park')).toBeInTheDocument();
    expect(screen.getByText('Sport & Bewegung')).toBeInTheDocument();
    expect(screen.getByText('5/10 dabei')).toBeInTheDocument();
  });

  it('shows an unbounded capacity label when there is no limit', () => {
    renderCard({ ...baseEvent, max_participants: null });
    expect(screen.getByText('5 dabei')).toBeInTheDocument();
  });

  it('links to the event detail page', () => {
    renderCard(baseEvent);
    expect(screen.getByRole('link')).toHaveAttribute('href', '/events/e1');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test`
Expected: FAIL — `Failed to resolve import "./EventCard"`.

- [ ] **Step 3: Write EventCard**

`src/features/events/EventCard.tsx`:
```tsx
import { Link } from 'react-router-dom';
import { CATEGORIES } from './categories';
import type { EventWithCount } from '../../types/database';

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('de-DE', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function EventCard({ event }: { event: EventWithCount }) {
  const meta = CATEGORIES[event.category];
  const capacityLabel =
    event.max_participants !== null
      ? `${event.participant_count}/${event.max_participants} dabei`
      : `${event.participant_count} dabei`;

  return (
    <Link
      to={`/events/${event.id}`}
      className="block bg-white rounded-lg shadow p-4 hover:shadow-md transition"
    >
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <span>{meta.icon}</span>
        <span>{meta.label}</span>
      </div>
      <h3 className="text-lg font-semibold mt-1">{event.title}</h3>
      <p className="text-sm text-gray-600 mt-1">{formatDateTime(event.starts_at)}</p>
      <p className="text-sm text-gray-600">{event.location_text}</p>
      <p className="text-sm font-medium mt-2">{capacityLabel}</p>
    </Link>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Write the failing EventFeedPage test**

`src/features/events/EventFeedPage.test.tsx`:
```tsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import EventFeedPage from './EventFeedPage';
import type { EventWithCount } from '../../types/database';

const listEvents = vi.fn();
vi.mock('./api', () => ({
  listEvents: (...args: unknown[]) => listEvents(...args),
}));

const sportEvent: EventWithCount = {
  id: 'e1',
  creator_id: 'u1',
  title: 'Bierball im Park',
  description: null,
  category: 'sport',
  location_text: 'Treptower Park',
  location_lat: 52.5,
  location_lng: 13.45,
  starts_at: '2026-07-10T17:00:00.000Z',
  max_participants: 10,
  created_at: '2026-07-01T00:00:00.000Z',
  participant_count: 5,
};

function renderPage() {
  return render(
    <MemoryRouter>
      <EventFeedPage />
    </MemoryRouter>
  );
}

describe('EventFeedPage', () => {
  beforeEach(() => listEvents.mockReset());

  it('loads and displays events on mount', async () => {
    listEvents.mockResolvedValue([sportEvent]);
    renderPage();

    await waitFor(() => expect(screen.getByText('Bierball im Park')).toBeInTheDocument());
    expect(listEvents).toHaveBeenCalledWith(undefined);
  });

  it('shows an empty state when there are no events', async () => {
    listEvents.mockResolvedValue([]);
    renderPage();

    await waitFor(() =>
      expect(screen.getByText('Noch keine Treffen. Leg das erste an!')).toBeInTheDocument()
    );
  });

  it('refetches with the selected category when a filter is clicked', async () => {
    listEvents.mockResolvedValue([]);
    renderPage();
    await waitFor(() => expect(listEvents).toHaveBeenCalledWith(undefined));

    await userEvent.click(screen.getByText(/Sport & Bewegung/));

    await waitFor(() => expect(listEvents).toHaveBeenCalledWith('sport'));
  });
});
```

- [ ] **Step 6: Run test to verify it fails**

Run: `npm test`
Expected: FAIL — `Failed to resolve import "./EventFeedPage"`.

- [ ] **Step 7: Write EventFeedPage**

`src/features/events/EventFeedPage.tsx`:
```tsx
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listEvents } from './api';
import { CATEGORIES, CATEGORY_ORDER } from './categories';
import EventCard from './EventCard';
import type { EventCategory, EventWithCount } from '../../types/database';

export default function EventFeedPage() {
  const [events, setEvents] = useState<EventWithCount[]>([]);
  const [activeCategory, setActiveCategory] = useState<EventCategory | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    listEvents(activeCategory ?? undefined)
      .then(setEvents)
      .catch(() => setError('Treffen konnten nicht geladen werden.'))
      .finally(() => setLoading(false));
  }, [activeCategory]);

  return (
    <div className="max-w-2xl mx-auto p-4">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-bold">Treffen</h1>
        <Link to="/events/new" className="bg-blue-600 text-white rounded px-4 py-2 text-sm">
          + Treffen erstellen
        </Link>
      </div>

      <div className="flex gap-2 mb-4 overflow-x-auto">
        <button
          className={`px-3 py-1 rounded-full text-sm border ${
            activeCategory === null ? 'bg-blue-600 text-white' : 'bg-white'
          }`}
          onClick={() => setActiveCategory(null)}
        >
          Alle
        </button>
        {CATEGORY_ORDER.map((category) => (
          <button
            key={category}
            className={`px-3 py-1 rounded-full text-sm border whitespace-nowrap ${
              activeCategory === category ? 'bg-blue-600 text-white' : 'bg-white'
            }`}
            onClick={() => setActiveCategory(category)}
          >
            {CATEGORIES[category].icon} {CATEGORIES[category].label}
          </button>
        ))}
      </div>

      {loading && <p>Lädt…</p>}
      {error && <p className="text-red-600">{error}</p>}
      {!loading && !error && events.length === 0 && <p>Noch keine Treffen. Leg das erste an!</p>}

      <div className="space-y-3">
        {events.map((event) => (
          <EventCard key={event.id} event={event} />
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 8: Run test to verify it passes**

Run: `npm test`
Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add src/features/events/EventCard.tsx src/features/events/EventCard.test.tsx \
        src/features/events/EventFeedPage.tsx src/features/events/EventFeedPage.test.tsx
git commit -m "feat: add EventCard and EventFeedPage with category filtering"
```

---

## Task 8: Location Picker (Mapbox)

**Files:**
- Create: `src/features/map/LocationPicker.tsx`, `src/features/map/LocationPicker.test.tsx`

**Interfaces:**
- Consumes: `VITE_MAPBOX_TOKEN` environment variable.
- Produces: `LocationValue` type (`{ text: string; lat: number; lng: number }`), `searchLocations(query): Promise<LocationValue[]>`, `LocationPicker` component (props: `{ value: LocationValue | null; onChange: (value: LocationValue) => void }`).

- [ ] **Step 1: Write the failing test**

`src/features/map/LocationPicker.test.tsx`:
```tsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LocationPicker from './LocationPicker';

describe('LocationPicker', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          features: [{ place_name: 'Treptower Park, Berlin', center: [13.45, 52.5] }],
        }),
      })
    );
  });

  it('searches and lists results, then reports the selection on click', async () => {
    const onChange = vi.fn();
    render(<LocationPicker value={null} onChange={onChange} />);

    await userEvent.type(screen.getByLabelText('Ort suchen'), 'Treptower Park');
    await userEvent.click(screen.getByText('Suchen'));

    const result = await screen.findByText('Treptower Park, Berlin');
    await userEvent.click(result);

    expect(onChange).toHaveBeenCalledWith({
      text: 'Treptower Park, Berlin',
      lat: 52.5,
      lng: 13.45,
    });
  });

  it('disables the search button until a query is entered', () => {
    render(<LocationPicker value={null} onChange={vi.fn()} />);
    expect(screen.getByText('Suchen')).toBeDisabled();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test`
Expected: FAIL — `Failed to resolve import "./LocationPicker"`.

- [ ] **Step 3: Write LocationPicker**

`src/features/map/LocationPicker.tsx`:
```tsx
import { useState } from 'react';

export interface LocationValue {
  text: string;
  lat: number;
  lng: number;
}

interface MapboxFeature {
  place_name: string;
  center: [number, number];
}

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN as string;

export async function searchLocations(query: string): Promise<LocationValue[]> {
  if (!query.trim()) return [];
  const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(
    query
  )}.json?access_token=${MAPBOX_TOKEN}&limit=5`;
  const response = await fetch(url);
  if (!response.ok) throw new Error('Mapbox-Suche fehlgeschlagen');
  const body = await response.json();
  return (body.features as MapboxFeature[]).map((feature) => ({
    text: feature.place_name,
    lat: feature.center[1],
    lng: feature.center[0],
  }));
}

interface LocationPickerProps {
  value: LocationValue | null;
  onChange: (value: LocationValue) => void;
}

export default function LocationPicker({ value, onChange }: LocationPickerProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<LocationValue[]>([]);
  const [searching, setSearching] = useState(false);

  async function handleSearch() {
    setSearching(true);
    try {
      const found = await searchLocations(query);
      setResults(found);
    } finally {
      setSearching(false);
    }
  }

  return (
    <div>
      <label className="block text-sm font-medium mb-1">Ort</label>
      <div className="flex gap-2">
        <input
          aria-label="Ort suchen"
          className="flex-1 border rounded px-3 py-2"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Adresse oder Ort suchen"
        />
        <button
          type="button"
          className="bg-gray-200 rounded px-3 py-2 text-sm"
          onClick={handleSearch}
          disabled={searching || !query.trim()}
        >
          Suchen
        </button>
      </div>

      {results.length > 0 && (
        <ul className="border rounded mt-2 divide-y">
          {results.map((result) => (
            <li key={`${result.lat}-${result.lng}`}>
              <button
                type="button"
                className="w-full text-left px-3 py-2 hover:bg-gray-50"
                onClick={() => {
                  onChange(result);
                  setResults([]);
                  setQuery(result.text);
                }}
              >
                {result.text}
              </button>
            </li>
          ))}
        </ul>
      )}

      {value && <p className="text-sm text-gray-600 mt-2">Ausgewählt: {value.text}</p>}
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/map/LocationPicker.tsx src/features/map/LocationPicker.test.tsx
git commit -m "feat: add Mapbox-backed LocationPicker"
```

---

## Task 9: CreateEventPage

**Files:**
- Create: `src/features/events/CreateEventPage.tsx`, `src/features/events/CreateEventPage.test.tsx`

**Interfaces:**
- Consumes: `useAuth()` (Task 4), `createEvent` (Task 6), `LocationPicker`/`LocationValue` (Task 8), `CATEGORIES`/`CATEGORY_ORDER` (Task 3).
- Produces: `CreateEventPage` component (route `/events/new`), navigates to `/events/:id` on success.

- [ ] **Step 1: Write the failing test**

`src/features/events/CreateEventPage.test.tsx`:
```tsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import CreateEventPage from './CreateEventPage';

const navigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return { ...actual, useNavigate: () => navigate };
});

vi.mock('../auth/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'user-1' } }),
}));

const createEvent = vi.fn();
vi.mock('./api', () => ({
  createEvent: (...args: unknown[]) => createEvent(...args),
}));

vi.mock('../map/LocationPicker', () => ({
  default: ({ onChange }: { onChange: (v: unknown) => void }) => (
    <button
      type="button"
      onClick={() => onChange({ text: 'Treptower Park', lat: 52.5, lng: 13.45 })}
    >
      Ort auswählen (Test)
    </button>
  ),
}));

function renderPage() {
  return render(
    <MemoryRouter>
      <CreateEventPage />
    </MemoryRouter>
  );
}

describe('CreateEventPage', () => {
  beforeEach(() => {
    navigate.mockReset();
    createEvent.mockReset();
  });

  it('disables submit until title, location and start time are set', async () => {
    renderPage();
    const button = screen.getByRole('button', { name: 'Treffen erstellen' });
    expect(button).toBeDisabled();

    await userEvent.type(screen.getByLabelText('Titel'), 'Bierball im Park');
    await userEvent.click(screen.getByText('Ort auswählen (Test)'));
    await userEvent.type(screen.getByLabelText('Datum & Uhrzeit'), '2026-07-10T17:00');

    expect(button).toBeEnabled();
  });

  it('creates the event and navigates to its detail page', async () => {
    createEvent.mockResolvedValue({ id: 'new-event-id' });
    renderPage();

    await userEvent.type(screen.getByLabelText('Titel'), 'Bierball im Park');
    await userEvent.click(screen.getByText('Ort auswählen (Test)'));
    await userEvent.type(screen.getByLabelText('Datum & Uhrzeit'), '2026-07-10T17:00');
    await userEvent.click(screen.getByRole('button', { name: 'Treffen erstellen' }));

    expect(createEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        creatorId: 'user-1',
        title: 'Bierball im Park',
        locationText: 'Treptower Park',
      })
    );
    expect(navigate).toHaveBeenCalledWith('/events/new-event-id');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test`
Expected: FAIL — `Failed to resolve import "./CreateEventPage"`.

- [ ] **Step 3: Write CreateEventPage**

`src/features/events/CreateEventPage.tsx`:
```tsx
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { createEvent } from './api';
import { CATEGORIES, CATEGORY_ORDER } from './categories';
import LocationPicker, { type LocationValue } from '../map/LocationPicker';
import type { EventCategory } from '../../types/database';

export default function CreateEventPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<EventCategory>('sonstiges');
  const [location, setLocation] = useState<LocationValue | null>(null);
  const [startsAt, setStartsAt] = useState('');
  const [maxParticipants, setMaxParticipants] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const canSubmit = title.trim().length > 0 && location !== null && startsAt.trim().length > 0;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user || !location) return;

    setSubmitting(true);
    setError(null);
    try {
      const event = await createEvent({
        creatorId: user.id,
        title,
        description,
        category,
        locationText: location.text,
        locationLat: location.lat,
        locationLng: location.lng,
        startsAt: new Date(startsAt).toISOString(),
        maxParticipants: maxParticipants ? Number(maxParticipants) : null,
      });
      navigate(`/events/${event.id}`);
    } catch {
      setError('Treffen konnte nicht erstellt werden.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-lg mx-auto p-4">
      <h1 className="text-xl font-bold mb-4">Treffen erstellen</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1" htmlFor="title">
            Titel
          </label>
          <input
            id="title"
            className="w-full border rounded px-3 py-2"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1" htmlFor="description">
            Beschreibung
          </label>
          <textarea
            id="description"
            className="w-full border rounded px-3 py-2"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1" htmlFor="category">
            Kategorie
          </label>
          <select
            id="category"
            className="w-full border rounded px-3 py-2"
            value={category}
            onChange={(e) => setCategory(e.target.value as EventCategory)}
          >
            {CATEGORY_ORDER.map((c) => (
              <option key={c} value={c}>
                {CATEGORIES[c].icon} {CATEGORIES[c].label}
              </option>
            ))}
          </select>
        </div>

        <LocationPicker value={location} onChange={setLocation} />

        <div>
          <label className="block text-sm font-medium mb-1" htmlFor="startsAt">
            Datum & Uhrzeit
          </label>
          <input
            id="startsAt"
            type="datetime-local"
            className="w-full border rounded px-3 py-2"
            value={startsAt}
            onChange={(e) => setStartsAt(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1" htmlFor="maxParticipants">
            Max. Teilnehmer (optional)
          </label>
          <input
            id="maxParticipants"
            type="number"
            min={1}
            className="w-full border rounded px-3 py-2"
            value={maxParticipants}
            onChange={(e) => setMaxParticipants(e.target.value)}
          />
        </div>

        {error && <p className="text-red-600 text-sm">{error}</p>}

        <button
          type="submit"
          disabled={!canSubmit || submitting}
          className="w-full bg-blue-600 text-white rounded py-2 disabled:opacity-50"
        >
          Treffen erstellen
        </button>
      </form>
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/events/CreateEventPage.tsx src/features/events/CreateEventPage.test.tsx
git commit -m "feat: add CreateEventPage"
```

---

## Task 10: JoinButton & EventDetailPage

**Files:**
- Create: `src/features/events/JoinButton.tsx`, `src/features/events/JoinButton.test.tsx`
- Create: `src/features/events/EventDetailPage.tsx`, `src/features/events/EventDetailPage.test.tsx`

**Interfaces:**
- Consumes: `joinEvent`, `isEventFull`, `getEvent`, `listParticipants` (Task 6), `useAuth()` (Task 4), `CATEGORIES` (Task 3).
- Produces: `JoinButton` component (props: `{ event: EventWithCount; userId: string; alreadyJoined: boolean; onJoined: () => void }`), `EventDetailPage` component (route `/events/:id`).

- [ ] **Step 1: Write the failing JoinButton test**

`src/features/events/JoinButton.test.tsx`:
```tsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import JoinButton from './JoinButton';
import type { EventWithCount } from '../../types/database';

const joinEvent = vi.fn();
vi.mock('./api', async () => {
  const actual = await vi.importActual<typeof import('./api')>('./api');
  return { ...actual, joinEvent: (...args: unknown[]) => joinEvent(...args) };
});

const baseEvent: EventWithCount = {
  id: 'e1',
  creator_id: 'creator-1',
  title: 'Bierball',
  description: null,
  category: 'sport',
  location_text: 'Park',
  location_lat: 0,
  location_lng: 0,
  starts_at: '2026-07-10T17:00:00.000Z',
  max_participants: 2,
  created_at: '2026-07-01T00:00:00.000Z',
  participant_count: 1,
};

describe('JoinButton', () => {
  beforeEach(() => joinEvent.mockReset());

  it('shows a confirmation message when the user already joined', () => {
    render(<JoinButton event={baseEvent} userId="user-1" alreadyJoined onJoined={vi.fn()} />);
    expect(screen.getByText('Du bist dabei!')).toBeInTheDocument();
  });

  it('joins the event and calls onJoined on click', async () => {
    joinEvent.mockResolvedValue(undefined);
    const onJoined = vi.fn();
    render(
      <JoinButton event={baseEvent} userId="user-1" alreadyJoined={false} onJoined={onJoined} />
    );

    await userEvent.click(screen.getByRole('button', { name: 'Dabei!' }));

    expect(joinEvent).toHaveBeenCalledWith('e1', 'user-1');
    expect(onJoined).toHaveBeenCalled();
  });

  it('disables the button and shows "Ausgebucht" when the event is full', () => {
    render(
      <JoinButton
        event={{ ...baseEvent, participant_count: 2 }}
        userId="user-1"
        alreadyJoined={false}
        onJoined={vi.fn()}
      />
    );
    const button = screen.getByRole('button', { name: 'Ausgebucht' });
    expect(button).toBeDisabled();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test`
Expected: FAIL — `Failed to resolve import "./JoinButton"`.

- [ ] **Step 3: Write JoinButton**

`src/features/events/JoinButton.tsx`:
```tsx
import { useState } from 'react';
import { joinEvent, isEventFull } from './api';
import type { EventWithCount } from '../../types/database';

interface JoinButtonProps {
  event: EventWithCount;
  userId: string;
  alreadyJoined: boolean;
  onJoined: () => void;
}

export default function JoinButton({ event, userId, alreadyJoined, onJoined }: JoinButtonProps) {
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const full = isEventFull(event);

  async function handleJoin() {
    setJoining(true);
    setError(null);
    try {
      await joinEvent(event.id, userId);
      onJoined();
    } catch {
      setError('Beitreten hat nicht geklappt.');
    } finally {
      setJoining(false);
    }
  }

  if (alreadyJoined) {
    return <p className="font-medium text-green-700">Du bist dabei!</p>;
  }

  return (
    <div>
      <button
        onClick={handleJoin}
        disabled={joining || full}
        className="bg-blue-600 text-white rounded px-4 py-2 disabled:opacity-50"
      >
        {full ? 'Ausgebucht' : 'Dabei!'}
      </button>
      {error && <p className="text-red-600 text-sm mt-1">{error}</p>}
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Write the failing EventDetailPage test**

`src/features/events/EventDetailPage.test.tsx`:
```tsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import EventDetailPage from './EventDetailPage';
import type { EventWithCount, EventParticipantRow } from '../../types/database';

const getEvent = vi.fn();
const listParticipants = vi.fn();
vi.mock('./api', async () => {
  const actual = await vi.importActual<typeof import('./api')>('./api');
  return {
    ...actual,
    getEvent: (...args: unknown[]) => getEvent(...args),
    listParticipants: (...args: unknown[]) => listParticipants(...args),
    joinEvent: vi.fn(),
  };
});

vi.mock('../auth/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'user-1' } }),
}));

const baseEvent: EventWithCount = {
  id: 'e1',
  creator_id: 'user-1',
  title: 'Bierball im Park',
  description: 'Bringt Getränke mit',
  category: 'sport',
  location_text: 'Treptower Park',
  location_lat: 52.5,
  location_lng: 13.45,
  starts_at: '2026-07-10T17:00:00.000Z',
  max_participants: 10,
  created_at: '2026-07-01T00:00:00.000Z',
  participant_count: 1,
};

const baseParticipants: EventParticipantRow[] = [
  { event_id: 'e1', user_id: 'user-1', joined_at: 'now', name: 'Carl' },
];

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/events/e1']}>
      <Routes>
        <Route path="/events/:id" element={<EventDetailPage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('EventDetailPage', () => {
  beforeEach(() => {
    getEvent.mockReset();
    listParticipants.mockReset();
  });

  it('loads and displays event details and participants', async () => {
    getEvent.mockResolvedValue(baseEvent);
    listParticipants.mockResolvedValue(baseParticipants);

    renderPage();

    await waitFor(() => expect(screen.getByText('Bierball im Park')).toBeInTheDocument());
    expect(screen.getByText('Treptower Park')).toBeInTheDocument();
    expect(screen.getByText('Du')).toBeInTheDocument();
  });

  it('shows an error message when loading fails', async () => {
    getEvent.mockRejectedValue(new Error('boom'));
    listParticipants.mockResolvedValue([]);

    renderPage();

    await waitFor(() =>
      expect(screen.getByText('Treffen konnte nicht geladen werden.')).toBeInTheDocument()
    );
  });
});
```

- [ ] **Step 6: Run test to verify it fails**

Run: `npm test`
Expected: FAIL — `Failed to resolve import "./EventDetailPage"`.

- [ ] **Step 7: Write EventDetailPage**

`src/features/events/EventDetailPage.tsx`:
```tsx
import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { getEvent, listParticipants } from './api';
import { CATEGORIES } from './categories';
import JoinButton from './JoinButton';
import type { EventParticipantRow, EventWithCount } from '../../types/database';

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('de-DE', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [event, setEvent] = useState<EventWithCount | null>(null);
  const [participants, setParticipants] = useState<EventParticipantRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [eventData, participantsData] = await Promise.all([
        getEvent(id),
        listParticipants(id),
      ]);
      setEvent(eventData);
      setParticipants(participantsData);
    } catch {
      setError('Treffen konnte nicht geladen werden.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <p className="p-4">Lädt…</p>;
  if (error || !event) {
    return <p className="p-4 text-red-600">{error ?? 'Treffen nicht gefunden.'}</p>;
  }

  const meta = CATEGORIES[event.category];
  const alreadyJoined = participants.some((p) => p.user_id === user?.id);

  return (
    <div className="max-w-lg mx-auto p-4">
      <div className="text-sm text-gray-500">
        {meta.icon} {meta.label}
      </div>
      <h1 className="text-xl font-bold mt-1">{event.title}</h1>
      <p className="text-gray-600 mt-1">{formatDateTime(event.starts_at)}</p>
      <p className="text-gray-600">{event.location_text}</p>
      {event.description && <p className="mt-3">{event.description}</p>}

      <div className="mt-4">
        {user && (
          <JoinButton event={event} userId={user.id} alreadyJoined={alreadyJoined} onJoined={load} />
        )}
      </div>

      <div className="mt-6">
        <h2 className="font-semibold mb-2">
          Teilnehmer ({participants.length}
          {event.max_participants !== null ? `/${event.max_participants}` : ''})
        </h2>
        <ul className="text-sm text-gray-700 space-y-1">
          {participants.map((p) => (
            <li key={p.user_id}>{p.user_id === user?.id ? 'Du' : p.name}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
```

- [ ] **Step 8: Run test to verify it passes**

Run: `npm test`
Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add src/features/events/JoinButton.tsx src/features/events/JoinButton.test.tsx \
        src/features/events/EventDetailPage.tsx src/features/events/EventDetailPage.test.tsx
git commit -m "feat: add JoinButton and EventDetailPage"
```

---

## Task 11: Chat (Realtime) & Integration into EventDetailPage

**Files:**
- Create: `src/features/chat/api.ts`, `src/features/chat/api.test.ts`
- Create: `src/features/chat/ChatPanel.tsx`, `src/features/chat/ChatPanel.test.tsx`
- Modify: `src/features/events/EventDetailPage.tsx` (add `ChatPanel`)
- Modify: `src/features/events/EventDetailPage.test.tsx` (mock `ChatPanel`, assert it renders)

**Interfaces:**
- Consumes: `supabase` (Task 3), `MessageRow` (Task 3).
- Produces: `listMessages(eventId): Promise<MessageRow[]>`, `sendMessage(eventId, userId, content): Promise<void>`, `subscribeToMessages(eventId, onMessage): () => void`, `ChatPanel` component (props: `{ eventId: string; userId: string; participantNames: Record<string, string> }`).

- [ ] **Step 1: Write the failing chat api test**

`src/features/chat/api.test.ts`:
```ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createMockQuery } from '../../test/mockSupabaseQuery';

const fromMock = vi.fn();
const onMock = vi.fn();
const subscribeMock = vi.fn();
const removeChannelMock = vi.fn();
const channelMock = vi.fn();

vi.mock('../../lib/supabaseClient', () => ({
  supabase: {
    from: (...args: unknown[]) => fromMock(...args),
    channel: (...args: unknown[]) => channelMock(...args),
    removeChannel: (...args: unknown[]) => removeChannelMock(...args),
  },
}));

import { listMessages, sendMessage, subscribeToMessages } from './api';

describe('chat api', () => {
  beforeEach(() => {
    fromMock.mockReset();
    onMock.mockReset();
    subscribeMock.mockReset();
    removeChannelMock.mockReset();
    channelMock.mockReset();

    const channelBuilder: any = {};
    channelBuilder.on = onMock.mockReturnValue(channelBuilder);
    channelBuilder.subscribe = subscribeMock.mockReturnValue(channelBuilder);
    channelMock.mockReturnValue(channelBuilder);
  });

  it('listMessages queries messages ordered by creation time', async () => {
    const rows = [{ id: 'm1', event_id: 'e1', user_id: 'u1', content: 'Hi', created_at: 'now' }];
    fromMock.mockReturnValue(createMockQuery({ data: rows, error: null }));

    const result = await listMessages('e1');

    expect(fromMock).toHaveBeenCalledWith('messages');
    expect(result).toEqual(rows);
  });

  it('sendMessage inserts a row with event, user and content', async () => {
    const query = createMockQuery({ data: null, error: null });
    fromMock.mockReturnValue(query);

    await sendMessage('e1', 'u1', 'Hi');

    expect(query.insert).toHaveBeenCalledWith({ event_id: 'e1', user_id: 'u1', content: 'Hi' });
  });

  it('subscribeToMessages subscribes to inserts for the given event and returns an unsubscribe function', () => {
    const onMessage = vi.fn();
    const unsubscribe = subscribeToMessages('e1', onMessage);

    expect(channelMock).toHaveBeenCalledWith('messages:e1');
    expect(onMock).toHaveBeenCalledWith(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'messages', filter: 'event_id=eq.e1' },
      expect.any(Function)
    );

    const handler = onMock.mock.calls[0][2];
    handler({ new: { id: 'm2', content: 'Hallo' } });
    expect(onMessage).toHaveBeenCalledWith({ id: 'm2', content: 'Hallo' });

    unsubscribe();
    expect(removeChannelMock).toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test`
Expected: FAIL — `Failed to resolve import "./api"`.

- [ ] **Step 3: Write the chat data layer**

`src/features/chat/api.ts`:
```ts
import { supabase } from '../../lib/supabaseClient';
import type { MessageRow } from '../../types/database';

export async function listMessages(eventId: string): Promise<MessageRow[]> {
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('event_id', eventId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as MessageRow[];
}

export async function sendMessage(eventId: string, userId: string, content: string): Promise<void> {
  const { error } = await supabase
    .from('messages')
    .insert({ event_id: eventId, user_id: userId, content });
  if (error) throw error;
}

export function subscribeToMessages(
  eventId: string,
  onMessage: (message: MessageRow) => void
): () => void {
  const channel = supabase
    .channel(`messages:${eventId}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'messages', filter: `event_id=eq.${eventId}` },
      (payload: { new: MessageRow }) => onMessage(payload.new)
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Write the failing ChatPanel test**

`src/features/chat/ChatPanel.test.tsx`:
```tsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ChatPanel from './ChatPanel';

const listMessages = vi.fn();
const sendMessage = vi.fn();
const subscribeToMessages = vi.fn();

vi.mock('./api', () => ({
  listMessages: (...args: unknown[]) => listMessages(...args),
  sendMessage: (...args: unknown[]) => sendMessage(...args),
  subscribeToMessages: (...args: unknown[]) => subscribeToMessages(...args),
}));

describe('ChatPanel', () => {
  beforeEach(() => {
    listMessages.mockReset();
    sendMessage.mockReset();
    subscribeToMessages.mockReset();
    subscribeToMessages.mockReturnValue(vi.fn());
  });

  it('loads and displays existing messages with resolved names', async () => {
    listMessages.mockResolvedValue([
      { id: 'm1', event_id: 'e1', user_id: 'other-user', content: 'Hallo!', created_at: 'now' },
    ]);

    render(<ChatPanel eventId="e1" userId="me" participantNames={{ 'other-user': 'Lisa' }} />);

    await waitFor(() => expect(screen.getByText('Hallo!')).toBeInTheDocument());
    expect(screen.getByText('Lisa:')).toBeInTheDocument();
  });

  it('sends a message and clears the input', async () => {
    listMessages.mockResolvedValue([]);
    sendMessage.mockResolvedValue(undefined);

    render(<ChatPanel eventId="e1" userId="me" participantNames={{}} />);
    await waitFor(() => expect(listMessages).toHaveBeenCalled());

    const input = screen.getByLabelText('Nachricht');
    await userEvent.type(input, 'Bringe ich noch was mit?');
    await userEvent.click(screen.getByRole('button', { name: 'Senden' }));

    expect(sendMessage).toHaveBeenCalledWith('e1', 'me', 'Bringe ich noch was mit?');
    expect(input).toHaveValue('');
  });

  it('appends realtime messages received via subscription', async () => {
    listMessages.mockResolvedValue([]);
    let receive: (message: unknown) => void = () => {};
    subscribeToMessages.mockImplementation((_eventId: string, cb: (m: unknown) => void) => {
      receive = cb;
      return vi.fn();
    });

    render(<ChatPanel eventId="e1" userId="me" participantNames={{ 'other-user': 'Tom' }} />);
    await waitFor(() => expect(listMessages).toHaveBeenCalled());

    receive({
      id: 'm2',
      event_id: 'e1',
      user_id: 'other-user',
      content: 'Bin gleich da',
      created_at: 'now',
    });

    await waitFor(() => expect(screen.getByText('Bin gleich da')).toBeInTheDocument());
    expect(screen.getByText('Tom:')).toBeInTheDocument();
  });
});
```

- [ ] **Step 6: Run test to verify it fails**

Run: `npm test`
Expected: FAIL — `Failed to resolve import "./ChatPanel"`.

- [ ] **Step 7: Write ChatPanel**

`src/features/chat/ChatPanel.tsx`:
```tsx
import { useEffect, useState, type FormEvent } from 'react';
import { listMessages, sendMessage, subscribeToMessages } from './api';
import type { MessageRow } from '../../types/database';

interface ChatPanelProps {
  eventId: string;
  userId: string;
  participantNames: Record<string, string>;
}

export default function ChatPanel({ eventId, userId, participantNames }: ChatPanelProps) {
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    listMessages(eventId).then((initial) => {
      if (active) {
        setMessages(initial);
        setLoading(false);
      }
    });

    const unsubscribe = subscribeToMessages(eventId, (message) => {
      setMessages((current) => [...current, message]);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [eventId]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const content = draft.trim();
    if (!content) return;
    setDraft('');
    await sendMessage(eventId, userId, content);
  }

  function nameFor(senderId: string): string {
    if (senderId === userId) return 'Du';
    return participantNames[senderId] ?? 'Unbekannt';
  }

  return (
    <div className="mt-6 border-t pt-4">
      <h2 className="font-semibold mb-2">Chat</h2>
      {loading && <p>Lädt…</p>}
      <ul className="space-y-1 max-h-64 overflow-y-auto text-sm">
        {messages.map((message) => (
          <li key={message.id}>
            <span className="font-medium">{nameFor(message.user_id)}: </span>
            <span>{message.content}</span>
          </li>
        ))}
      </ul>
      <form onSubmit={handleSubmit} className="flex gap-2 mt-3">
        <input
          aria-label="Nachricht"
          className="flex-1 border rounded px-3 py-2"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Nachricht schreiben…"
        />
        <button type="submit" className="bg-blue-600 text-white rounded px-4 py-2">
          Senden
        </button>
      </form>
    </div>
  );
}
```

- [ ] **Step 8: Run test to verify it passes**

Run: `npm test`
Expected: PASS.

- [ ] **Step 9: Integrate ChatPanel into EventDetailPage — update the test first**

Replace `src/features/events/EventDetailPage.test.tsx` with:
```tsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import EventDetailPage from './EventDetailPage';
import type { EventWithCount, EventParticipantRow } from '../../types/database';

const getEvent = vi.fn();
const listParticipants = vi.fn();
vi.mock('./api', async () => {
  const actual = await vi.importActual<typeof import('./api')>('./api');
  return {
    ...actual,
    getEvent: (...args: unknown[]) => getEvent(...args),
    listParticipants: (...args: unknown[]) => listParticipants(...args),
    joinEvent: vi.fn(),
  };
});

vi.mock('../auth/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'user-1' } }),
}));

vi.mock('../chat/ChatPanel', () => ({
  default: ({ eventId, userId, participantNames }: any) => (
    <div data-testid="chat-panel">
      chat for {eventId} as {userId} with {Object.keys(participantNames).length} names
    </div>
  ),
}));

const baseEvent: EventWithCount = {
  id: 'e1',
  creator_id: 'user-1',
  title: 'Bierball im Park',
  description: 'Bringt Getränke mit',
  category: 'sport',
  location_text: 'Treptower Park',
  location_lat: 52.5,
  location_lng: 13.45,
  starts_at: '2026-07-10T17:00:00.000Z',
  max_participants: 10,
  created_at: '2026-07-01T00:00:00.000Z',
  participant_count: 1,
};

const baseParticipants: EventParticipantRow[] = [
  { event_id: 'e1', user_id: 'user-1', joined_at: 'now', name: 'Carl' },
];

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/events/e1']}>
      <Routes>
        <Route path="/events/:id" element={<EventDetailPage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('EventDetailPage', () => {
  beforeEach(() => {
    getEvent.mockReset();
    listParticipants.mockReset();
  });

  it('loads and displays event details and participants', async () => {
    getEvent.mockResolvedValue(baseEvent);
    listParticipants.mockResolvedValue(baseParticipants);

    renderPage();

    await waitFor(() => expect(screen.getByText('Bierball im Park')).toBeInTheDocument());
    expect(screen.getByText('Treptower Park')).toBeInTheDocument();
    expect(screen.getByText('Du')).toBeInTheDocument();
  });

  it('shows an error message when loading fails', async () => {
    getEvent.mockRejectedValue(new Error('boom'));
    listParticipants.mockResolvedValue([]);

    renderPage();

    await waitFor(() =>
      expect(screen.getByText('Treffen konnte nicht geladen werden.')).toBeInTheDocument()
    );
  });

  it('renders the ChatPanel with the event id, user id and participant names', async () => {
    getEvent.mockResolvedValue(baseEvent);
    listParticipants.mockResolvedValue(baseParticipants);

    renderPage();

    await waitFor(() => expect(screen.getByTestId('chat-panel')).toBeInTheDocument());
    expect(screen.getByTestId('chat-panel')).toHaveTextContent('chat for e1 as user-1 with 1 names');
  });
});
```

- [ ] **Step 10: Run test to verify the new case fails**

Run: `npm test`
Expected: the first two tests still PASS, the new "renders the ChatPanel" test FAILS (no `chat-panel` test id yet).

- [ ] **Step 11: Modify EventDetailPage to render ChatPanel**

In `src/features/events/EventDetailPage.tsx`, add the import:
```tsx
import ChatPanel from '../chat/ChatPanel';
```

Add, right before the closing `</div>` of the component's returned JSX (after the participants `<ul>...</ul>` closes, still inside the outer `<div className="max-w-lg mx-auto p-4">`):
```tsx
      </div>

      {user && (
        <ChatPanel
          eventId={event.id}
          userId={user.id}
          participantNames={Object.fromEntries(participants.map((p) => [p.user_id, p.name]))}
        />
      )}
    </div>
```

(This replaces the previous final two lines — the closing `</div>` of the participants section followed by the closing `</div>` of the page — with the participants-section close, the new `ChatPanel` block, and the page's closing `</div>`.)

- [ ] **Step 12: Run test to verify it passes**

Run: `npm test`
Expected: PASS (all `EventDetailPage` tests, including the new ChatPanel one).

- [ ] **Step 13: Commit**

```bash
git add src/features/chat src/features/events/EventDetailPage.tsx src/features/events/EventDetailPage.test.tsx
git commit -m "feat: add per-event realtime group chat and wire it into EventDetailPage"
```

---

## Task 12: App Routing, Shell & Deployment Prep

**Files:**
- Modify: `src/App.tsx` (replace placeholder with real routing)
- Modify: `src/App.test.tsx` (replace smoke test with a routing test)
- Create: `README.md`

**Interfaces:**
- Consumes: `AuthProvider`/`useAuth` (Task 4), `ProtectedRoute` (Task 5), `LoginPage` (Task 5), `EventFeedPage` (Task 7), `CreateEventPage` (Task 9), `EventDetailPage` (Task 10/11).
- Produces: the full routed app — `/login`, `/` (feed), `/events/new`, `/events/:id`.

- [ ] **Step 1: Write the failing test**

Replace `src/App.test.tsx` with:
```tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import App from './App';

vi.mock('./lib/supabaseClient', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      onAuthStateChange: vi.fn().mockReturnValue({
        data: { subscription: { unsubscribe: vi.fn() } },
      }),
    },
  },
}));

describe('App', () => {
  it('redirects unauthenticated users to the login page', async () => {
    render(<App />);
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Login' })).toBeInTheDocument()
    );
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test`
Expected: FAIL — the current placeholder `App` renders "WiWi Events" as a heading, not "Login", and does not use routing.

- [ ] **Step 3: Write the real App**

Replace `src/App.tsx` with:
```tsx
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { AuthProvider, useAuth } from './features/auth/AuthContext';
import ProtectedRoute from './features/auth/ProtectedRoute';
import LoginPage from './features/auth/LoginPage';
import EventFeedPage from './features/events/EventFeedPage';
import CreateEventPage from './features/events/CreateEventPage';
import EventDetailPage from './features/events/EventDetailPage';

function Header() {
  const { user, signOut } = useAuth();
  if (!user) return null;
  return (
    <header className="border-b bg-white">
      <div className="max-w-2xl mx-auto p-4 flex items-center justify-between">
        <Link to="/" className="font-bold">
          WiWi Events
        </Link>
        <button onClick={signOut} className="text-sm text-gray-600">
          Ausloggen
        </button>
      </div>
    </header>
  );
}

function AppRoutes() {
  return (
    <>
      <Header />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <EventFeedPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/events/new"
          element={
            <ProtectedRoute>
              <CreateEventPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/events/:id"
          element={
            <ProtectedRoute>
              <EventDetailPage />
            </ProtectedRoute>
          }
        />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test`
Expected: PASS — all test files, all tests green.

- [ ] **Step 5: Type-check and build**

Run: `npm run build`
Expected: exits 0.

- [ ] **Step 6: Write the deployment README**

`README.md`:
```md
# WiWi Events – Prototyp

Web-Prototyp einer Event-/Treffen-Plattform für Studierende. Details siehe
[Design-Spec](docs/superpowers/specs/2026-07-01-events-prototyp-design.md).

## Setup (lokal, gegen Supabase Cloud)

1. `npm install`
2. Supabase-Projekt anlegen auf https://supabase.com/dashboard
3. `.env` aus `.env.example` erstellen und füllen:
   - `VITE_SUPABASE_URL` und `VITE_SUPABASE_ANON_KEY`: Supabase-Dashboard →
     Project Settings → API
   - `VITE_MAPBOX_TOKEN`: https://account.mapbox.com/access-tokens/ (Default
     Public Token reicht)
4. Migration auf das Cloud-Projekt anwenden:
   ```
   npx supabase link --project-ref <project-ref>
   npx supabase db push
   ```
5. `npm run dev` und im Browser öffnen

## Tests

`npm test`

## Deployment (Vercel)

1. Repo auf GitHub pushen
2. Auf https://vercel.com „New Project" → Repo auswählen
3. Environment Variables im Vercel-Projekt setzen (dieselben drei wie in `.env`)
4. Deploy — Vercel erkennt Vite automatisch (Build Command `npm run build`,
   Output-Verzeichnis `dist`)

## Lokale Supabase-Instanz (optional, nur für Migrationsentwicklung)

Erfordert Docker Desktop. `npx supabase start`, danach `npx supabase db reset`,
um Migrationen lokal statt gegen die Cloud zu testen.
```

- [ ] **Step 7: Commit**

```bash
git add src/App.tsx src/App.test.tsx README.md
git commit -m "feat: wire up app routing and add deployment README"
```

---

## Post-Plan Manual Checklist (account-gated, cannot be automated)

1. Create a Supabase project at supabase.com, copy URL + anon key into `.env`.
2. Create a Mapbox account, copy the default public token into `.env`.
3. `npx supabase link --project-ref <ref>` then `npx supabase db push` to apply `supabase/migrations/20260701000000_init.sql`.
4. `npm run dev`, sign up with your own account, create one test event, join it, send a chat message — confirm the full flow works against the real cloud backend.
5. Optional: push to GitHub + deploy to Vercel with the same three env vars, share the link with friends.
