-- With 3.0 a new ranking begins, and the one of 2.0 stays as a memory. This file can run while 2.0 is still played: nothing that 2.0 calls
-- goes away or answers differently, and it has to run before 3.0 goes live. Whoever calls begin_kingdom, take_turn or change_with_panel
-- from now on says in "numbers" which game is played ("game"); 2.0 says nothing, and that means 2.

-- The game in which a kingdom began. It never changes until the king begins again.
alter table public.kingdoms add column game smallint not null default 2;

-- The last numbers that a kingdom had in the game in which it began. They are written once, in the moment in which a later game counts with
-- it for the first time. A kingdom that nobody has opened since then still has them itself.
create table public.closed_kingdoms (
  game smallint not null,
  player_id uuid not null references auth.users (id) on delete cascade,
  gold bigint not null,
  people bigint not null,
  day bigint not null,
  primary key (game, player_id)
);
alter table public.closed_kingdoms enable row level security;

create function public.game_of(numbers jsonb) returns smallint
language sql immutable security invoker set search_path = ''
as $$
  select coalesce((numbers ->> 'game')::smallint, 2::smallint);
$$;

-- Only what could be ranked is remembered: no kingdom of the first game, and none that was changed with the admin panel.
create function public.close_kingdom(player uuid, known_turn bigint, numbers jsonb) returns void
language sql volatile security invoker set search_path = ''
as $$
  insert into public.closed_kingdoms (game, player_id, gold, people, day)
  select kingdoms.game, kingdoms.player_id, kingdoms.gold, kingdoms.people, kingdoms.day
  from public.kingdoms
  where kingdoms.player_id = player and kingdoms.turn = known_turn and kingdoms.game < public.game_of(numbers)
    and not kingdoms.is_from_first_game and not kingdoms.is_changed_by_admin
  on conflict do nothing;
$$;

-- ---- the same three functions as before, and they know the game
create or replace function public.begin_kingdom(player uuid, new_seed text, new_state text, from_first_game boolean, numbers jsonb) returns boolean
language plpgsql volatile security invoker set search_path = ''
as $$
begin
  insert into public.kingdoms (player_id, seed, state, is_from_first_game, first_save, is_changed_by_admin, gold, people, day, game)
  values (
    player, new_seed, decode(new_state, 'base64'), from_first_game,
    (select saves.kingdom from public.saves where saves.player_id = player),
    (numbers ->> 'isChanged')::boolean, (numbers ->> 'gold')::bigint, (numbers ->> 'people')::bigint, (numbers ->> 'day')::bigint,
    public.game_of(numbers)
  )
  on conflict (player_id) do nothing;
  return found;
end;
$$;

create or replace function public.take_turn(player uuid, known_turn bigint, new_state text, new_action text, new_reply text, new_seed text, numbers jsonb) returns boolean
language plpgsql volatile security invoker set search_path = ''
as $$
begin
  perform public.close_kingdom(player, known_turn, numbers);
  update public.kingdoms
  set turn = kingdoms.turn + 1, earlier_state = kingdoms.state, state = decode(new_state, 'base64'), last_action = new_action, last_reply = new_reply,
      before_panel = case when new_seed is null then kingdoms.before_panel end,
      game = case when new_seed is null then kingdoms.game else public.game_of(numbers) end,
      seed = coalesce(new_seed, kingdoms.seed), is_from_first_game = kingdoms.is_from_first_game and new_seed is null, updated_at = now(),
      is_changed_by_admin = (numbers ->> 'isChanged')::boolean, gold = (numbers ->> 'gold')::bigint, people = (numbers ->> 'people')::bigint, day = (numbers ->> 'day')::bigint
  where kingdoms.player_id = player and kingdoms.turn = known_turn;
  return found;
end;
$$;

create or replace function public.change_with_panel(player uuid, known_turn bigint, new_state text, numbers jsonb, is_back boolean) returns boolean
language plpgsql volatile security invoker set search_path = ''
as $$
begin
  perform public.close_kingdom(player, known_turn, numbers);
  update public.kingdoms
  set turn = kingdoms.turn + 1, earlier_state = kingdoms.state, state = decode(new_state, 'base64'), last_action = null, last_reply = null, updated_at = now(),
      before_panel = case when is_back then null else coalesce(kingdoms.before_panel, kingdoms.state) end,
      is_changed_by_admin = (numbers ->> 'isChanged')::boolean, gold = (numbers ->> 'gold')::bigint, people = (numbers ->> 'people')::bigint, day = (numbers ->> 'day')::bigint
  where kingdoms.player_id = player and kingdoms.turn = known_turn;
  return found;
end;
$$;

-- ---- reading. 2.0 goes on with named_kingdoms, find_named and find_kingdom_rankings, and it can come back at any time.
-- Every named kingdom that began in this game: with its last numbers there when a later game has gone on with it, otherwise with those of now.
create function public.kingdoms_of_game(wanted_game int, by_gold boolean) returns table (player_id uuid, name text, amount bigint, day bigint, place bigint)
language sql stable security invoker set search_path = ''
as $$
  with counted as (
    select closed_kingdoms.player_id, closed_kingdoms.gold, closed_kingdoms.people, closed_kingdoms.day
    from public.closed_kingdoms where closed_kingdoms.game = wanted_game
    union all
    select kingdoms.player_id, kingdoms.gold, kingdoms.people, kingdoms.day
    from public.kingdoms
    where kingdoms.game = wanted_game and not kingdoms.is_from_first_game and not kingdoms.is_changed_by_admin
      and not exists (select 1 from public.closed_kingdoms where closed_kingdoms.player_id = kingdoms.player_id and closed_kingdoms.game = wanted_game)
  ), shown as (
    select counted.player_id, kingdom_names.name, case when by_gold then counted.gold else counted.people end as amount, counted.day
    from counted join public.kingdom_names on kingdom_names.player_id = counted.player_id
    where not exists (select 1 from public.ranking where ranking.player_id = counted.player_id and ranking.is_hidden)
  )
  select shown.player_id, shown.name, shown.amount, shown.day, rank() over (order by shown.amount desc, shown.day) from shown;
$$;

-- The first ones, and the reader's own place when it is further down. Never a player's id.
create function public.find_in_game(wanted_game int, by_gold boolean, reader uuid, most int) returns jsonb
language sql stable security invoker set search_path = ''
as $$
  with ranked as (
    select *, row_number() over (order by kingdoms.place, kingdoms.name) as line from public.kingdoms_of_game(wanted_game, by_gold) as kingdoms
  )
  select coalesce(
    jsonb_agg(
      jsonb_build_object('place', ranked.place, 'name', ranked.name, 'amount', ranked.amount, 'day', ranked.day, 'isMine', ranked.player_id is not distinct from reader)
      order by ranked.line
    ), '[]'::jsonb)
  from ranked where ranked.line <= most or ranked.player_id = reader;
$$;

-- { people, gold } of the game of now for everybody, and the two closed ones. "mine" only for somebody who is signed in, "hidden" only for
-- an admin. A page of 2.0 that is still open reads the same names.
create function public.find_game_rankings(this_game int, reader uuid, with_hidden boolean, most int) returns jsonb
language sql stable security invoker set search_path = ''
as $$
  select jsonb_build_object(
    'people', public.find_in_game(this_game, false, reader, most),
    'gold', public.find_in_game(this_game, true, reader, most),
    'secondGame', jsonb_build_object('people', public.find_in_game(2, false, reader, most), 'gold', public.find_in_game(2, true, reader, most)),
    'firstGame', jsonb_build_object('people', public.find_ranked(false, reader, most), 'gold', public.find_ranked(true, reader, most)),
    'mine', case when reader is null then null else jsonb_build_object(
      'name', public.find_kingdom_name(reader),
      'isHidden', exists (select 1 from public.ranking where ranking.player_id = reader and ranking.is_hidden),
      'trouble', (
        select case when kingdoms.is_changed_by_admin then 'marked' when kingdoms.is_from_first_game or kingdoms.game < this_game then 'old' end
        from public.kingdoms where kingdoms.player_id = reader
      )
    ) end,
    'hidden', case when with_hidden then coalesce(
      (select jsonb_agg(kingdom_names.name order by kingdom_names.name_key)
       from public.ranking join public.kingdom_names on kingdom_names.player_id = ranking.player_id where ranking.is_hidden),
      '[]'::jsonb) end
  );
$$;

-- ---- the same two locks as on the kingdoms
revoke all on table public.closed_kingdoms from public, anon, authenticated, service_role;
grant select, insert, update, delete on table public.closed_kingdoms to service_role;

revoke all on function
  public.game_of(jsonb),
  public.close_kingdom(uuid, bigint, jsonb),
  public.kingdoms_of_game(int, boolean),
  public.find_in_game(int, boolean, uuid, int),
  public.find_game_rankings(int, uuid, boolean, int)
from public, anon, authenticated, service_role;
grant execute on function
  public.game_of(jsonb),
  public.close_kingdom(uuid, bigint, jsonb),
  public.kingdoms_of_game(int, boolean),
  public.find_in_game(int, boolean, uuid, int),
  public.find_game_rankings(int, uuid, boolean, int)
to service_role;
