-- Tests for the Menu Kit migration: tenant isolation, constraints, publishing.
--
-- Plain SQL, no extensions. Everything runs in ONE transaction that is rolled back at the
-- end, so it leaves nothing behind. Run it as the project owner (the `postgres` role) after
-- applying 20261127120000_menu_kit_menus.sql, in a development database or branch:
--
--   psql "$DATABASE_URL" -f supabase/tests/menus.test.sql
--
-- (or paste it into the Supabase SQL editor). Each passing check prints "NOTICE: ok - ...".
-- The first failing check aborts with "TEST FAILED: ...".
--
-- It impersonates users the way PostgREST does: set request.jwt.claims, then SET ROLE.
-- It creates two throwaway rows in auth.users; on a project whose auth.users has required
-- columns or triggers beyond (id, email), adjust the two INSERTs below.

begin;

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'owner-a@example.test'),
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'owner-b@example.test');

-- =========================================================================================
-- 1. Constraints (as the table owner, so row level security is out of the picture)
-- =========================================================================================
do $$
declare s text;
begin
  -- bad slugs
  foreach s in array array['ab', 'Alpha-cafe', '-alpha', 'alpha-', 'al_pha', 'al pha', 'alpha.cafe', '']
  loop
    begin
      insert into public.menus (owner_id, slug, draft)
      values ('aaaaaaaa-0000-0000-0000-00000000000a', s,
              jsonb_build_object('version', 1, 'slug', s, 'categories', '[]'::jsonb));
      raise exception 'TEST FAILED: slug % was accepted', s;
    exception when check_violation then null;
    end;
  end loop;
  raise notice 'ok - malformed slugs are rejected';

  -- reserved slugs
  foreach s in array array['api', 'admin', 'www', 'login']
  loop
    begin
      insert into public.menus (owner_id, slug, draft)
      values ('aaaaaaaa-0000-0000-0000-00000000000a', s,
              jsonb_build_object('version', 1, 'slug', s, 'categories', '[]'::jsonb));
      raise exception 'TEST FAILED: reserved slug % was accepted', s;
    exception when check_violation then null;
    end;
  end loop;
  raise notice 'ok - reserved slugs are rejected';
end $$;

do $$
declare d jsonb;
begin
  -- every one of these documents must be refused for slug "doc-checks"
  foreach d in array array[
    '{"version":2,"slug":"doc-checks","categories":[]}'::jsonb,                  -- wrong version
    '{"version":"1","slug":"doc-checks","categories":[]}'::jsonb,                -- version is a string
    '{"slug":"doc-checks","categories":[]}'::jsonb,                              -- no version
    '{"version":1,"slug":"someone-else","categories":[]}'::jsonb,                -- document for another slug
    '{"version":1,"categories":[]}'::jsonb,                                      -- no slug
    '{"version":1,"slug":"doc-checks"}'::jsonb,                                  -- no categories
    '{"version":1,"slug":"doc-checks","categories":{}}'::jsonb,                  -- categories not a list
    '[1,2,3]'::jsonb,                                                            -- not an object
    '"text"'::jsonb,                                                             -- not an object
    (select jsonb_build_object('version', 1, 'slug', 'doc-checks',
              'categories', jsonb_agg(jsonb_build_object('id', 'c' || g, 'items', '[]'::jsonb)))
       from generate_series(1, 201) g),                                          -- 201 categories
    (select jsonb_build_object('version', 1, 'slug', 'doc-checks', 'categories',
              jsonb_build_array(jsonb_build_object('id', 'big', 'items',
                (select jsonb_agg(jsonb_build_object('id', 'i' || g)) from generate_series(1, 501) g))))),  -- 501 items
    jsonb_build_object('version', 1, 'slug', 'doc-checks', 'categories', '[]'::jsonb,
                       'padding', repeat('x', 1100000))                          -- over 1 MB
  ]
  loop
    begin
      insert into public.menus (owner_id, slug, draft)
      values ('aaaaaaaa-0000-0000-0000-00000000000a', 'doc-checks', d);
      raise exception 'TEST FAILED: an invalid document was accepted: %', left(d::text, 80);
    exception when check_violation then null;
    end;
  end loop;
  raise notice 'ok - invalid or oversized documents are rejected (12 cases)';

  -- the limits themselves are allowed: exactly 200 categories, exactly 500 items
  insert into public.menus (owner_id, slug, draft)
  values ('aaaaaaaa-0000-0000-0000-00000000000a', 'doc-limits',
          (select jsonb_build_object('version', 1, 'slug', 'doc-limits',
                    'categories', jsonb_agg(jsonb_build_object('id', 'c' || g, 'items', '[]'::jsonb)))
             from generate_series(1, 200) g));
  insert into public.menus (owner_id, slug, draft)
  values ('aaaaaaaa-0000-0000-0000-00000000000a', 'item-limit',
          (select jsonb_build_object('version', 1, 'slug', 'item-limit', 'categories',
                    jsonb_build_array(jsonb_build_object('id', 'big', 'items',
                      (select jsonb_agg(jsonb_build_object('id', 'i' || g)) from generate_series(1, 500) g))))));
  raise notice 'ok - exactly 200 categories and exactly 500 items are accepted';
end $$;

-- published / published_at must come as a pair, and published is checked like the draft
do $$
begin
  begin
    insert into public.menus (owner_id, slug, draft, published)
    values ('aaaaaaaa-0000-0000-0000-00000000000a', 'pair-one',
            '{"version":1,"slug":"pair-one","categories":[]}', '{"version":1,"slug":"pair-one","categories":[]}');
    raise exception 'TEST FAILED: published without published_at was accepted';
  exception when check_violation then null;
  end;
  begin
    insert into public.menus (owner_id, slug, draft, published_at)
    values ('aaaaaaaa-0000-0000-0000-00000000000a', 'pair-two',
            '{"version":1,"slug":"pair-two","categories":[]}', now());
    raise exception 'TEST FAILED: published_at without published was accepted';
  exception when check_violation then null;
  end;
  begin
    insert into public.menus (owner_id, slug, draft, published, published_at)
    values ('aaaaaaaa-0000-0000-0000-00000000000a', 'pair-three',
            '{"version":1,"slug":"pair-three","categories":[]}', '{"version":9,"slug":"pair-three","categories":[]}', now());
    raise exception 'TEST FAILED: an invalid published document was accepted';
  exception when check_violation then null;
  end;
  raise notice 'ok - published and published_at travel together, and published is validated';
end $$;

-- the trigger: updated_at is maintained; slug and owner are frozen
insert into public.menus (owner_id, slug, draft)
values ('aaaaaaaa-0000-0000-0000-00000000000a', 'frozen-ids',
        '{"version":1,"slug":"frozen-ids","categories":[]}');

do $$
declare t timestamptz;
begin
  update public.menus set updated_at = '2000-01-01' where slug = 'frozen-ids';
  select updated_at into t from public.menus where slug = 'frozen-ids';
  assert t > '2020-01-01', 'TEST FAILED: updated_at was not maintained by the trigger';
  raise notice 'ok - updated_at is maintained by the database';

  begin
    update public.menus set slug = 'renamed-ids',
           draft = '{"version":1,"slug":"renamed-ids","categories":[]}' where slug = 'frozen-ids';
    raise exception 'TEST FAILED: a slug change was accepted';
  exception when check_violation then null;
  end;
  begin
    update public.menus set owner_id = 'bbbbbbbb-0000-0000-0000-00000000000b' where slug = 'frozen-ids';
    raise exception 'TEST FAILED: an owner change was accepted';
  exception when check_violation then null;
  end;
  raise notice 'ok - slug and owner cannot be changed';
end $$;

-- =========================================================================================
-- 2. Tenant isolation: owner A, owner B, the website (anon)
-- =========================================================================================

-- ---- A creates a menu ----
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-0000-0000-0000-00000000000a","role":"authenticated"}', true);
set local role authenticated;

insert into public.menus (slug, draft)             -- owner_id is filled in from the token
values ('alpha-cafe', '{"version":1,"slug":"alpha-cafe","categories":[{"id":"coffee","items":[]}]}');

do $$
begin
  assert (select owner_id from public.menus where slug = 'alpha-cafe')
         = 'aaaaaaaa-0000-0000-0000-00000000000a', 'TEST FAILED: owner_id was not taken from the token';
  raise notice 'ok - owner A creates a menu; owner_id comes from the token';

  begin
    insert into public.menus (owner_id, slug, draft)
    values ('bbbbbbbb-0000-0000-0000-00000000000b', 'forged-owner',
            '{"version":1,"slug":"forged-owner","categories":[]}');
    raise exception 'TEST FAILED: A created a menu owned by B';
  exception when insufficient_privilege then null;
  end;
  raise notice 'ok - A cannot create a menu in B''s name';
end $$;

-- ---- B tries to touch A's menu ----
reset role;
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-0000-0000-0000-00000000000b","role":"authenticated"}', true);
set local role authenticated;

do $$
declare n int;
begin
  assert (select count(*) from public.menus where slug = 'alpha-cafe') = 0,
    'TEST FAILED: B can see A''s menu';
  assert (select count(*) from public.menus) = 0, 'TEST FAILED: B can see rows that are not theirs';
  raise notice 'ok - B cannot see A''s menu';

  update public.menus set draft = '{"version":1,"slug":"alpha-cafe","categories":[]}' where slug = 'alpha-cafe';
  get diagnostics n = row_count;
  assert n = 0, 'TEST FAILED: B updated A''s menu';
  delete from public.menus where slug = 'alpha-cafe';
  get diagnostics n = row_count;
  assert n = 0, 'TEST FAILED: B deleted A''s menu';
  raise notice 'ok - B can neither update nor delete A''s menu';

  begin
    insert into public.menus (slug, draft)
    values ('alpha-cafe', '{"version":1,"slug":"alpha-cafe","categories":[]}');
    raise exception 'TEST FAILED: B claimed A''s slug';
  exception when unique_violation then null;
  end;
  raise notice 'ok - B cannot claim a slug that is taken';

  insert into public.menus (slug, draft)
  values ('bravo-bakery', '{"version":1,"slug":"bravo-bakery","categories":[]}');
  assert (select count(*) from public.menus) = 1, 'TEST FAILED: B should see exactly their own menu';
  raise notice 'ok - B creates and sees only their own menu';

  begin
    perform public.publish_menu('alpha-cafe');
    raise exception 'TEST FAILED: B published A''s menu';
  exception when no_data_found then null;
  end;
  begin
    perform public.unpublish_menu('alpha-cafe');
    raise exception 'TEST FAILED: B unpublished A''s menu';
  exception when no_data_found then null;
  end;
  begin
    perform public.publish_menu('does-not-exist');
    raise exception 'TEST FAILED: publishing a missing menu did not fail';
  exception when no_data_found then null;
  end;
  raise notice 'ok - B cannot publish or unpublish A''s menu; "not yours" looks the same as "missing"';
end $$;

-- ---- the website (anon) before anything is published ----
reset role;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;

do $$
begin
  begin
    perform count(*) from public.menus;
    raise exception 'TEST FAILED: anon can read the menus table';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.menus (owner_id, slug, draft)
    values ('aaaaaaaa-0000-0000-0000-00000000000a', 'anon-made',
            '{"version":1,"slug":"anon-made","categories":[]}');
    raise exception 'TEST FAILED: anon inserted a menu';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.menus set draft = '{}' where true;
    raise exception 'TEST FAILED: anon updated the menus table';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from public.menus where true;
    raise exception 'TEST FAILED: anon deleted from the menus table';
  exception when insufficient_privilege then null;
  end;
  raise notice 'ok - anon has no access to the menus table at all';

  assert public.get_published_menu('alpha-cafe') is null,
    'TEST FAILED: an unpublished menu (a draft) was served to the public';
  assert public.get_published_menu('does-not-exist') is null, 'TEST FAILED: unknown slug did not return null';
  raise notice 'ok - an unpublished draft is invisible to the public; unknown slug gives null';

  begin
    perform public.publish_menu('alpha-cafe');
    raise exception 'TEST FAILED: anon can call publish_menu';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.unpublish_menu('alpha-cafe');
    raise exception 'TEST FAILED: anon can call unpublish_menu';
  exception when insufficient_privilege then null;
  end;
  raise notice 'ok - anon cannot publish or unpublish';
end $$;

-- ---- A publishes; the public sees exactly the published document ----
reset role;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-0000-0000-0000-00000000000a","role":"authenticated"}', true);
set local role authenticated;

do $$
declare v_at timestamptz; v_draft jsonb;
begin
  select draft into v_draft from public.menus where slug = 'alpha-cafe';
  v_at := public.publish_menu('alpha-cafe');
  assert v_at is not null, 'TEST FAILED: publish_menu returned no timestamp';
  assert (select published = v_draft and published_at = v_at from public.menus where slug = 'alpha-cafe'),
    'TEST FAILED: publish_menu did not copy draft to published';
  raise notice 'ok - A publishes: published = draft, published_at is set';

  -- keep editing the draft after publishing
  update public.menus
     set draft = '{"version":1,"slug":"alpha-cafe","categories":[{"id":"coffee","items":[]},{"id":"new-section","items":[]}]}'
   where slug = 'alpha-cafe';
end $$;

reset role;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;

do $$
declare doc jsonb;
begin
  doc := public.get_published_menu('alpha-cafe');
  assert doc is not null, 'TEST FAILED: the published menu is not served';
  assert jsonb_array_length(doc -> 'categories') = 1,
    'TEST FAILED: the public sees edits that were not published (' || doc::text || ')';
  raise notice 'ok - the public sees the published document; later draft edits stay private';

  -- hostile or sloppy input never behaves like a pattern or a wildcard
  assert public.get_published_menu('%') is null
     and public.get_published_menu('alpha-cafe%') is null
     and public.get_published_menu('alpha-cafe '' or ''1''=''1') is null
     and public.get_published_menu('ALPHA-CAFE') is null
     and public.get_published_menu('') is null
     and public.get_published_menu(null) is null,
    'TEST FAILED: get_published_menu matched something other than an exact slug';
  raise notice 'ok - get_published_menu matches exact slugs only';
end $$;

-- ---- B cannot reach A's data through the public function beyond what is published ----
reset role;
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-0000-0000-0000-00000000000b","role":"authenticated"}', true);
set local role authenticated;

do $$
declare doc jsonb;
begin
  doc := public.get_published_menu('alpha-cafe');
  assert jsonb_array_length(doc -> 'categories') = 1, 'TEST FAILED: B sees A''s draft through the public function';
  assert (select count(*) from public.menus where slug = 'alpha-cafe') = 0, 'TEST FAILED: B can read A''s row';
  raise notice 'ok - B can read A''s published menu (public) but never the draft or the row';
end $$;

-- ---- A unpublishes and deletes ----
reset role;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-0000-0000-0000-00000000000a","role":"authenticated"}', true);
set local role authenticated;

do $$
declare n int;
begin
  perform public.unpublish_menu('alpha-cafe');
  assert (select published is null and published_at is null from public.menus where slug = 'alpha-cafe'),
    'TEST FAILED: unpublish_menu did not clear the published columns';
  raise notice 'ok - A unpublishes';

  delete from public.menus where slug = 'alpha-cafe';
  get diagnostics n = row_count;
  assert n = 1, 'TEST FAILED: A could not delete their own menu';
  raise notice 'ok - A deletes their own menu';
end $$;

reset role;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
do $$
begin
  assert public.get_published_menu('alpha-cafe') is null, 'TEST FAILED: a deleted menu is still served';
  raise notice 'ok - once unpublished or deleted, the public gets nothing';
end $$;

-- ---- deleting a user removes their menus ----
reset role;
do $$
begin
  delete from auth.users where id = 'bbbbbbbb-0000-0000-0000-00000000000b';
  assert (select count(*) from public.menus where owner_id = 'bbbbbbbb-0000-0000-0000-00000000000b') = 0,
    'TEST FAILED: a deleted user''s menus were left behind';
  raise notice 'ok - deleting a user deletes their menus';
  raise notice 'ALL MENU KIT DATABASE TESTS PASSED';
end $$;

rollback;
