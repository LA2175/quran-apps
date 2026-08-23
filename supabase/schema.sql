-- ============================================================
-- QURAN TAUJIH TRAINER — GEN 2 DATABASE SCHEMA
-- Jalankan ini dalam Supabase SQL Editor
-- ============================================================

-- 1. GROUPS (kumpulan/halaqah)
create table if not exists public.groups (
  id          uuid    default gen_random_uuid() primary key,
  name        text    not null,
  description text,
  invite_code text    unique not null default upper(substr(md5(random()::text), 1, 6)),
  created_by  uuid    references auth.users(id),
  created_at  timestamptz default now()
);

-- 2. PROFILES (extend Supabase auth.users)
create table if not exists public.profiles (
  id              uuid references auth.users(id) on delete cascade primary key,
  name            text not null,
  email           text not null,
  role            text not null default 'student'
                    check (role in ('admin', 'teacher', 'student')),
  group_id        uuid references public.groups(id),
  streak          integer default 0,
  last_active_date date,
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

-- 3. AYAT (Quran reference — shared, no duplicates)
create table if not exists public.ayat (
  id            uuid    default gen_random_uuid() primary key,
  reference     text    unique not null,
  surah_number  integer not null,
  ayah_number   integer not null,
  arabic_text   text,
  translation   text,
  created_at    timestamptz default now()
);

-- 4. USER_AYAT (personal collection per user)
create table if not exists public.user_ayat (
  id                  uuid default gen_random_uuid() primary key,
  user_id             uuid references public.profiles(id) on delete cascade not null,
  ayah_id             uuid references public.ayat(id) not null,
  theme               text,
  context             text,
  tadabbur            text,
  why_saved           text,
  tags                text[] default '{}',
  recall_score        float  default 0,
  attempts            integer default 0,
  consecutive_ingat   integer default 0,
  last_tested_at      timestamptz,
  next_review_at      timestamptz,
  created_at          timestamptz default now(),
  updated_at          timestamptz default now(),
  unique(user_id, ayah_id)
);

-- 5. TEST_ATTEMPTS (setiap ujian direkod)
create table if not exists public.test_attempts (
  id            uuid default gen_random_uuid() primary key,
  user_id       uuid references public.profiles(id) on delete cascade not null,
  user_ayah_id  uuid references public.user_ayat(id) on delete cascade not null,
  grade         text not null check (grade in ('lupa', 'teragak-agak', 'ingat')),
  score         integer not null check (score in (0, 1, 2)),
  tested_at     timestamptz default now()
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

alter table public.profiles    enable row level security;
alter table public.groups      enable row level security;
alter table public.user_ayat   enable row level security;
alter table public.test_attempts enable row level security;
alter table public.ayat        enable row level security;

-- PROFILES
create policy "Users can view own profile"
  on public.profiles for select using (auth.uid() = id);
create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);
create policy "Teachers/admins can view group members"
  on public.profiles for select using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.role in ('teacher', 'admin')
        and p.group_id = profiles.group_id
    )
  );

-- GROUPS
create policy "Anyone authenticated can view groups"
  on public.groups for select using (auth.role() = 'authenticated');
create policy "Admins/teachers can create groups"
  on public.groups for insert with check (auth.uid() = created_by);

-- AYAT (public read, authenticated write)
create policy "Anyone can read ayat"
  on public.ayat for select using (true);
create policy "Authenticated can insert ayat"
  on public.ayat for insert with check (auth.role() = 'authenticated');

-- USER_AYAT
create policy "Users can manage own ayat"
  on public.user_ayat for all using (auth.uid() = user_id);
create policy "Teachers can view group member ayat"
  on public.user_ayat for select using (
    exists (
      select 1 from public.profiles me
      join public.profiles member on member.id = user_ayat.user_id
      where me.id = auth.uid()
        and me.role in ('teacher', 'admin')
        and me.group_id = member.group_id
    )
  );

-- TEST_ATTEMPTS
create policy "Users can manage own attempts"
  on public.test_attempts for all using (auth.uid() = user_id);
create policy "Teachers can view group member attempts"
  on public.test_attempts for select using (
    exists (
      select 1 from public.profiles me
      join public.profiles member on member.id = test_attempts.user_id
      where me.id = auth.uid()
        and me.role in ('teacher', 'admin')
        and me.group_id = member.group_id
    )
  );

-- ============================================================
-- AUTO-CREATE PROFILE ON SIGNUP
-- ============================================================
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    new.email
  );
  return new;
end;
$$ language plpgsql security definer;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================================
-- AUTO-UPDATE streak
-- ============================================================
create or replace function public.update_streak()
returns trigger as $$
declare
  last_date date;
  today date := current_date;
begin
  select last_active_date into last_date
  from public.profiles where id = new.user_id;

  if last_date = today then
    -- already updated today
    return new;
  elsif last_date = today - interval '1 day' then
    -- consecutive day
    update public.profiles
    set streak = streak + 1, last_active_date = today, updated_at = now()
    where id = new.user_id;
  else
    -- streak broken
    update public.profiles
    set streak = 1, last_active_date = today, updated_at = now()
    where id = new.user_id;
  end if;

  return new;
end;
$$ language plpgsql security definer;

create or replace trigger on_test_attempt
  after insert on public.test_attempts
  for each row execute procedure public.update_streak();
