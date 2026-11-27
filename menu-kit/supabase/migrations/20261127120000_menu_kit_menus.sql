-- Menu Kit — storage for businesses' menus.
--
-- One row per business (`menus`). It holds two documents in the Menu Kit `MenuData` shape:
--   draft      what the owner is editing in the app. Private.
--   published  what the website serves. Reachable only through get_published_menu().
-- Publishing copies draft -> published, so customers never see a half-edited menu.
--
-- Who can do what (enforced here, not in app code):
--   * An owner (role `authenticated`) reads and writes only their own rows.
--   * The website (role `anon`) cannot read the table at all. It can ask for ONE published
--     menu by slug and gets the published document only: never a draft, never a list of
--     businesses.
--   * A menu's slug and owner can never change.
--
-- Needs only Supabase's built-ins: the auth schema (auth.users, auth.uid()) and the
-- anon / authenticated roles.

-- ---------------------------------------------------------------------------------------
-- Structural guard for a MenuData document. The website validates everything in detail
-- (menu-kit/src/parse.ts); this only enforces what the database must be able to trust:
-- the document is for THIS slug, and it is not absurdly big. Limits match parse.ts.
-- ---------------------------------------------------------------------------------------
create or replace function public.menu_doc_ok(doc jsonb, p_slug text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case
    when jsonb_typeof(doc) is distinct from 'object'                       then false
    when (doc -> 'version') is distinct from '1'::jsonb                    then false
    when (doc ->> 'slug') is distinct from p_slug                          then false
    when jsonb_typeof(doc -> 'categories') is distinct from 'array'        then false
    when jsonb_array_length(doc -> 'categories') > 200                     then false
    when jsonb_array_length(
           jsonb_path_query_array(doc, '$.categories[*].items[*]')) > 500  then false
    when octet_length(doc::text) > 1000000                                 then false
    else true
  end
$$;

-- ---------------------------------------------------------------------------------------
-- The table
-- ---------------------------------------------------------------------------------------
create table public.menus (
  id           uuid        primary key default gen_random_uuid(),
  slug         text        not null,
  owner_id     uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  draft        jsonb       not null,
  published    jsonb,
  published_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),

  constraint menus_slug_key unique (slug),
  -- 3 to 63 chars, lowercase letters, digits and hyphens, no hyphen at either end.
  constraint menus_slug_format check (slug ~ '^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$'),
  -- Names the website itself uses as routes. Extend this list with yours.
  constraint menus_slug_not_reserved check (
    slug <> all (array['admin', 'api', 'app', 'assets', 'dashboard', 'login', 'menu', 'menus',
                       'signup', 'static', 'www'])
  ),
  constraint menus_draft_valid check (public.menu_doc_ok(draft, slug)),
  constraint menus_published_valid check (published is null or public.menu_doc_ok(published, slug)),
  constraint menus_published_pair check ((published is null) = (published_at is null))
);

comment on table public.menus is
  'One row per business: private draft and public published MenuData documents (Menu Kit).';

create index menus_owner_id_idx on public.menus (owner_id);

-- Keeps updated_at honest and freezes identity. "Has unpublished changes" for the app is
-- simply: updated_at > published_at (publishing sets both to the same instant).
create or replace function public.menus_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if new.slug is distinct from old.slug then
      raise exception 'a menu''s slug cannot be changed' using errcode = '23514';
    end if;
    if new.owner_id is distinct from old.owner_id then
      raise exception 'a menu cannot change owner' using errcode = '23514';
    end if;
  end if;
  new.updated_at := now();
  return new;
end
$$;

create trigger menus_before_write
  before insert or update on public.menus
  for each row execute function public.menus_before_write();

-- ---------------------------------------------------------------------------------------
-- Row level security: owners only. No policy for anon, and no table privilege either.
-- ---------------------------------------------------------------------------------------
alter table public.menus enable row level security;

revoke all on public.menus from anon;
grant select, insert, update, delete on public.menus to authenticated;

create policy menus_select_own on public.menus
  for select to authenticated
  using (owner_id = (select auth.uid()));

create policy menus_insert_own on public.menus
  for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy menus_update_own on public.menus
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy menus_delete_own on public.menus
  for delete to authenticated
  using (owner_id = (select auth.uid()));

-- ---------------------------------------------------------------------------------------
-- What the public website calls. SECURITY DEFINER on purpose: it is the ONLY way anon
-- reaches the table, and it returns one published document by exact slug. STABLE so
-- PostgREST accepts it over GET (cacheable by Next.js and CDNs).
--
-- Supabase's security advisor will flag a SECURITY DEFINER function that anon can execute.
-- That is the point of this one: it exposes published menus, which are public by nature.
-- ---------------------------------------------------------------------------------------
create or replace function public.get_published_menu(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select m.published
  from public.menus m
  where m.slug = p_slug and m.published is not null
$$;

revoke all on function public.get_published_menu(text) from public;
grant execute on function public.get_published_menu(text) to anon, authenticated;

-- ---------------------------------------------------------------------------------------
-- What the owner app calls. SECURITY INVOKER (the default), so row level security decides:
-- someone else's menu and a menu that does not exist look exactly the same ("not found").
-- ---------------------------------------------------------------------------------------
create or replace function public.publish_menu(p_slug text)
returns timestamptz
language plpgsql
set search_path = ''
as $$
declare
  v_published_at timestamptz;
begin
  update public.menus
     set published = draft, published_at = now()
   where slug = p_slug
  returning published_at into v_published_at;

  if not found then
    raise exception 'menu not found' using errcode = 'P0002';
  end if;
  return v_published_at;
end
$$;

create or replace function public.unpublish_menu(p_slug text)
returns void
language plpgsql
set search_path = ''
as $$
begin
  update public.menus set published = null, published_at = null where slug = p_slug;

  if not found then
    raise exception 'menu not found' using errcode = 'P0002';
  end if;
end
$$;

revoke all on function public.publish_menu(text) from public, anon;
revoke all on function public.unpublish_menu(text) from public, anon;
grant execute on function public.publish_menu(text) to authenticated;
grant execute on function public.unpublish_menu(text) to authenticated;
