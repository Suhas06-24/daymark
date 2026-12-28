-- Daymark native foundation: apply only after reviewing the target Supabase project.
-- This migration does not include sync outbox operations or billing entitlements.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  days integer[] not null check (
    cardinality(days) > 0 and days <@ array[0,1,2,3,4,5,6]::integer[]
  ),
  archived boolean not null default false,
  version integer not null default 1 check (version > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 100),
  target numeric not null check (target > 0),
  current numeric not null default 0 check (current >= 0),
  version integer not null default 1 check (version > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.check_ins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  habit_id uuid not null references public.habits(id) on delete cascade,
  local_date date not null,
  status text not null check (status in ('full', 'small', 'rest')),
  version integer not null default 1 check (version > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (habit_id, local_date)
);

create index if not exists habits_user_id_idx on public.habits(user_id);
create index if not exists goals_user_id_idx on public.goals(user_id);
create index if not exists check_ins_user_date_idx on public.check_ins(user_id, local_date);
create index if not exists check_ins_habit_date_idx on public.check_ins(habit_id, local_date);

alter table public.profiles enable row level security;
alter table public.habits enable row level security;
alter table public.goals enable row level security;
alter table public.check_ins enable row level security;

create policy "Profiles are private to their owner"
on public.profiles for select to authenticated
using ((select auth.uid()) = id);

create policy "Users can insert their own profile"
on public.profiles for insert to authenticated
with check ((select auth.uid()) = id);

create policy "Users can update their own profile"
on public.profiles for update to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

create policy "Users can read their own habits"
on public.habits for select to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their own habits"
on public.habits for insert to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update their own habits"
on public.habits for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can delete their own habits"
on public.habits for delete to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can read their own goals"
on public.goals for select to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their own goals"
on public.goals for insert to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update their own goals"
on public.goals for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can delete their own goals"
on public.goals for delete to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can read their own check-ins"
on public.check_ins for select to authenticated
using (
  (select auth.uid()) = user_id and
  exists (
    select 1 from public.habits h
    where h.id = habit_id and h.user_id = (select auth.uid())
  )
);

create policy "Users can create their own check-ins"
on public.check_ins for insert to authenticated
with check (
  (select auth.uid()) = user_id and
  exists (
    select 1 from public.habits h
    where h.id = habit_id and h.user_id = (select auth.uid())
  )
);

create policy "Users can update their own check-ins"
on public.check_ins for update to authenticated
using (
  (select auth.uid()) = user_id and
  exists (
    select 1 from public.habits h
    where h.id = habit_id and h.user_id = (select auth.uid())
  )
)
with check (
  (select auth.uid()) = user_id and
  exists (
    select 1 from public.habits h
    where h.id = habit_id and h.user_id = (select auth.uid())
  )
);

create policy "Users can delete their own check-ins"
on public.check_ins for delete to authenticated
using (
  (select auth.uid()) = user_id and
  exists (
    select 1 from public.habits h
    where h.id = habit_id and h.user_id = (select auth.uid())
  )
);

-- Revoke inherited/public table privileges before granting only the
-- authenticated operations required by the policies above.
revoke all on public.profiles, public.habits, public.goals, public.check_ins from public, anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.habits, public.goals, public.check_ins to authenticated;
