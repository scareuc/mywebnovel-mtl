
-- Enums
create type public.app_role as enum ('reader', 'translator', 'admin');
create type public.application_status as enum ('pending', 'approved', 'rejected');
create type public.novel_status as enum ('ongoing', 'completed', 'hiatus', 'dropped');

-- updated_at helper
create or replace function public.update_updated_at_column()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end; $$;

-- profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Reader',
  bio text,
  avatar_url text,
  kofi_url text,
  patreon_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.profiles to anon;
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Profiles are viewable by everyone" on public.profiles for select using (true);
create policy "Users can insert their own profile" on public.profiles for insert with check (auth.uid() = id);
create policy "Users can update their own profile" on public.profiles for update using (auth.uid() = id);
create trigger trg_profiles_updated before update on public.profiles for each row execute function public.update_updated_at_column();

-- user_roles
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique(user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users can view their own roles" on public.user_roles for select to authenticated using (auth.uid() = user_id);

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create policy "Admins can view all roles" on public.user_roles for select to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "Admins can manage roles" on public.user_roles for all to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

-- handle_new_user trigger
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1), 'Reader'));
  insert into public.user_roles (user_id, role) values (new.id, 'reader');
  return new;
end; $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- translator_applications
create table public.translator_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  sample_url text,
  message text not null,
  status public.application_status not null default 'pending',
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.translator_applications to authenticated;
grant all on public.translator_applications to service_role;
alter table public.translator_applications enable row level security;
create policy "Users see their own applications" on public.translator_applications for select to authenticated using (auth.uid() = user_id);
create policy "Users create their own applications" on public.translator_applications for insert to authenticated with check (auth.uid() = user_id);
create policy "Admins see all applications" on public.translator_applications for select to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "Admins update applications" on public.translator_applications for update to authenticated using (public.has_role(auth.uid(), 'admin'));
create trigger trg_apps_updated before update on public.translator_applications for each row execute function public.update_updated_at_column();

-- novels
create table public.novels (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  original_title text,
  source_language text not null default 'zh',
  synopsis text,
  cover_path text,
  status public.novel_status not null default 'ongoing',
  tags text[] not null default '{}',
  kofi_url text,
  patreon_url text,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.novels to anon, authenticated;
grant insert, update, delete on public.novels to authenticated;
grant all on public.novels to service_role;
alter table public.novels enable row level security;
create policy "Published novels visible to all" on public.novels for select using (published = true);
create policy "Owners view their novels" on public.novels for select to authenticated using (auth.uid() = owner_id);
create policy "Admins view all novels" on public.novels for select to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "Translators create novels" on public.novels for insert to authenticated with check (auth.uid() = owner_id and (public.has_role(auth.uid(), 'translator') or public.has_role(auth.uid(), 'admin')));
create policy "Owners update novels" on public.novels for update to authenticated using (auth.uid() = owner_id or public.has_role(auth.uid(), 'admin'));
create policy "Owners delete novels" on public.novels for delete to authenticated using (auth.uid() = owner_id or public.has_role(auth.uid(), 'admin'));
create trigger trg_novels_updated before update on public.novels for each row execute function public.update_updated_at_column();
create index novels_owner_idx on public.novels(owner_id);
create index novels_updated_idx on public.novels(updated_at desc);

-- chapters
create table public.chapters (
  id uuid primary key default gen_random_uuid(),
  novel_id uuid not null references public.novels(id) on delete cascade,
  number integer not null,
  title text not null,
  pairs jsonb not null default '[]'::jsonb,
  translated_text text not null default '',
  original_text text not null default '',
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(novel_id, number)
);
grant select on public.chapters to anon, authenticated;
grant insert, update, delete on public.chapters to authenticated;
grant all on public.chapters to service_role;
alter table public.chapters enable row level security;
create policy "Published chapters visible to all" on public.chapters for select using (
  published = true and exists (select 1 from public.novels n where n.id = novel_id and n.published = true)
);
create policy "Owners view chapters" on public.chapters for select to authenticated using (
  exists (select 1 from public.novels n where n.id = novel_id and n.owner_id = auth.uid())
);
create policy "Admins view chapters" on public.chapters for select to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "Owners insert chapters" on public.chapters for insert to authenticated with check (
  exists (select 1 from public.novels n where n.id = novel_id and (n.owner_id = auth.uid() or public.has_role(auth.uid(), 'admin')))
);
create policy "Owners update chapters" on public.chapters for update to authenticated using (
  exists (select 1 from public.novels n where n.id = novel_id and (n.owner_id = auth.uid() or public.has_role(auth.uid(), 'admin')))
);
create policy "Owners delete chapters" on public.chapters for delete to authenticated using (
  exists (select 1 from public.novels n where n.id = novel_id and (n.owner_id = auth.uid() or public.has_role(auth.uid(), 'admin')))
);
create trigger trg_chapters_updated before update on public.chapters for each row execute function public.update_updated_at_column();
create index chapters_novel_idx on public.chapters(novel_id, number);

-- reading_progress
create table public.reading_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  novel_id uuid not null references public.novels(id) on delete cascade,
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  scroll_pct numeric not null default 0,
  updated_at timestamptz not null default now(),
  primary key(user_id, novel_id)
);
grant select, insert, update, delete on public.reading_progress to authenticated;
grant all on public.reading_progress to service_role;
alter table public.reading_progress enable row level security;
create policy "Users manage own progress" on public.reading_progress for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- bookmarks
create table public.bookmarks (
  user_id uuid not null references auth.users(id) on delete cascade,
  novel_id uuid not null references public.novels(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(user_id, novel_id)
);
grant select, insert, delete on public.bookmarks to authenticated;
grant all on public.bookmarks to service_role;
alter table public.bookmarks enable row level security;
create policy "Users manage own bookmarks" on public.bookmarks for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
