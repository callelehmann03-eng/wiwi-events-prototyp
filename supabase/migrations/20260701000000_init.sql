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
