-- From the second game on the server keeps every kingdom and counts everything in it; the browser only sends answers. As before,
-- only the server of the game comes here, with the role service_role. Nothing that is here already is changed or taken away:
-- public.saves stays as the first game has left it, and every kingdom in it is taken over once, see lib/kingdom.mjs.

create table public.kingdoms (
  player_id uuid primary key references auth.users (id) on delete cascade,
  turn bigint not null default 0, -- goes up with everything the king does, so nothing can be done twice or taken back
  seed text not null check (char_length(seed) = 64), -- all chance comes from it; it never leaves the server
  state bytea not null, -- the kingdom as JSON, packed with gzip
  earlier_state bytea, -- the one before the last turn, in case a kingdom gets damaged
  last_action text, -- what the king did last, and what came of it: whoever asks for the same again gets the same answer
  last_reply text,
  is_from_first_game boolean not null, -- it began in the first game, where the browser counted and could be changed
  is_changed_by_admin boolean not null, -- with the admin panel
  gold bigint not null, -- these three are for the ranking, and the same as in the state
  people bigint not null,
  day bigint not null,
  first_save json, -- the save that it was made from, as it was then, whatever still happens to public.saves; for bringing it back
  before_panel bytea, -- the state before the admin panel changed something, for "Put everything back"
  asked_since timestamptz not null default now(), -- the minute in which the requests are counted, and how many they are
  asks int not null default 0,
  begun_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.kingdoms enable row level security;

-- What a request needs to know, or null when the player has no kingdom yet. Every look counts, and after too many of them in one
-- minute the answer is only { trouble }.
create function public.open_kingdom(player uuid, most_per_minute int) returns jsonb
language plpgsql volatile security invoker set search_path = ''
as $$
declare
  known public.kingdoms;
begin
  update public.kingdoms
  set asks = case when kingdoms.asked_since > now() - interval '1 minute' then kingdoms.asks + 1 else 1 end,
      asked_since = case when kingdoms.asked_since > now() - interval '1 minute' then kingdoms.asked_since else now() end
  where kingdoms.player_id = player
  returning * into known;
  if not found then return null; end if;
  if known.asks > most_per_minute then return jsonb_build_object('trouble', 'too_many'); end if;
  return jsonb_build_object(
    'turn', known.turn, 'seed', known.seed, 'state', encode(known.state, 'base64'),
    'lastAction', known.last_action, 'lastReply', known.last_reply, 'isFromFirstGame', known.is_from_first_game
  );
end;
$$;

-- The first kingdom of a player. When two windows begin at the same moment only one of them does, and both open the same one.
-- "numbers" are { gold, people, day, isChanged } of the state.
create function public.begin_kingdom(player uuid, new_seed text, new_state text, from_first_game boolean, numbers jsonb) returns boolean
language plpgsql volatile security invoker set search_path = ''
as $$
begin
  insert into public.kingdoms (player_id, seed, state, is_from_first_game, first_save, is_changed_by_admin, gold, people, day)
  values (
    player, new_seed, decode(new_state, 'base64'), from_first_game,
    (select saves.kingdom from public.saves where saves.player_id = player),
    (numbers ->> 'isChanged')::boolean, (numbers ->> 'gold')::bigint, (numbers ->> 'people')::bigint, (numbers ->> 'day')::bigint
  )
  on conflict (player_id) do nothing;
  return found;
end;
$$;

-- One step of the game, written only over the turn that it began with: of two answers to the same guest the first one counts. Says
-- whether it was written. A kingdom that begins again gets a new seed, otherwise "new_seed" is null. "numbers" as above.
create function public.take_turn(player uuid, known_turn bigint, new_state text, new_action text, new_reply text, new_seed text, numbers jsonb) returns boolean
language plpgsql volatile security invoker set search_path = ''
as $$
begin
  update public.kingdoms
  set turn = kingdoms.turn + 1, earlier_state = kingdoms.state, state = decode(new_state, 'base64'), last_action = new_action, last_reply = new_reply,
      before_panel = case when new_seed is null then kingdoms.before_panel end,
      seed = coalesce(new_seed, kingdoms.seed), is_from_first_game = kingdoms.is_from_first_game and new_seed is null, updated_at = now(),
      is_changed_by_admin = (numbers ->> 'isChanged')::boolean, gold = (numbers ->> 'gold')::bigint, people = (numbers ->> 'people')::bigint, day = (numbers ->> 'day')::bigint
  where kingdoms.player_id = player and kingdoms.turn = known_turn;
  return found;
end;
$$;

-- ---- the admin panel. It is a turn as well, so nothing else can be answered at the same moment. "is_back": the state is that copy.
create function public.change_with_panel(player uuid, known_turn bigint, new_state text, numbers jsonb, is_back boolean) returns boolean
language plpgsql volatile security invoker set search_path = ''
as $$
begin
  update public.kingdoms
  set turn = kingdoms.turn + 1, earlier_state = kingdoms.state, state = decode(new_state, 'base64'), last_action = null, last_reply = null, updated_at = now(),
      before_panel = case when is_back then null else coalesce(kingdoms.before_panel, kingdoms.state) end,
      is_changed_by_admin = (numbers ->> 'isChanged')::boolean, gold = (numbers ->> 'gold')::bigint, people = (numbers ->> 'people')::bigint, day = (numbers ->> 'day')::bigint
  where kingdoms.player_id = player and kingdoms.turn = known_turn;
  return found;
end;
$$;

create function public.find_panel_copy(player uuid) returns text
language sql stable security invoker set search_path = ''
as $$
  select encode(kingdoms.before_panel, 'base64') from public.kingdoms where kingdoms.player_id = player;
$$;

-- ---- the ranking. From now on it shows only kingdoms that began on the server, with the numbers of now; nobody has to judge whether
-- they can be real. "is_hidden" still stands in public.ranking, so whom an admin has hidden before stays hidden.
create or replace function public.named_kingdoms(by_gold boolean) returns table (player_id uuid, name text, amount bigint, day bigint, place bigint)
language sql stable security invoker set search_path = ''
as $$
  with shown as (
    select kingdoms.player_id, kingdom_names.name, case when by_gold then kingdoms.gold else kingdoms.people end as amount, kingdoms.day
    from public.kingdoms join public.kingdom_names on kingdom_names.player_id = kingdoms.player_id
    where not kingdoms.is_from_first_game and not kingdoms.is_changed_by_admin
      and not exists (select 1 from public.ranking where ranking.player_id = kingdoms.player_id and ranking.is_hidden)
  )
  select shown.player_id, shown.name, shown.amount, shown.day, rank() over (order by shown.amount desc, shown.day) from shown;
$$;

-- { people, gold } for everybody; "mine" only for somebody who is signed in, and "hidden" only for an admin. "firstGame" is the ranking
-- of the first game as it was in its last moment, with the names of the kingdoms. Nothing writes into it any more.
create or replace function public.find_kingdom_rankings(reader uuid, with_hidden boolean, most int) returns jsonb
language sql stable security invoker set search_path = ''
as $$
  select jsonb_build_object(
    'people', public.find_named(false, reader, most),
    'gold', public.find_named(true, reader, most),
    'firstGame', jsonb_build_object('people', public.find_ranked(false, reader, most), 'gold', public.find_ranked(true, reader, most)),
    'mine', case when reader is null then null else jsonb_build_object(
      'name', public.find_kingdom_name(reader),
      'isHidden', exists (select 1 from public.ranking where ranking.player_id = reader and ranking.is_hidden),
      'trouble', (
        select case when kingdoms.is_changed_by_admin then 'marked' when kingdoms.is_from_first_game then 'old' end
        from public.kingdoms where kingdoms.player_id = reader
      )
    ) end,
    'hidden', case when with_hidden then coalesce(
      (select jsonb_agg(kingdom_names.name order by kingdom_names.name_key)
       from public.ranking join public.kingdom_names on kingdom_names.player_id = ranking.player_id where ranking.is_hidden),
      '[]'::jsonb) end
  );
$$;

-- The closed ranking is the one that the first game showed last: every kingdom that has a name and that its judge found real.
create or replace function public.ranked_kingdoms(by_gold boolean) returns table (player_id uuid, name text, amount bigint, day bigint, place bigint)
language sql stable security invoker set search_path = ''
as $$
  with shown as (
    select ranking.player_id, kingdom_names.name, case when by_gold then ranking.gold else ranking.people end as amount, ranking.day
    from public.ranking join public.kingdom_names on kingdom_names.player_id = ranking.player_id
    where not ranking.is_hidden and ranking.trouble is null and ranking.gold is not null
  )
  select shown.player_id, shown.name, shown.amount, shown.day, rank() over (order by shown.amount desc, shown.day) from shown;
$$;

-- ---- the same two locks as on the saves
revoke all on table public.kingdoms from public, anon, authenticated, service_role;
grant select, insert, update, delete on table public.kingdoms to service_role;

revoke all on function
  public.open_kingdom(uuid, int),
  public.begin_kingdom(uuid, text, text, boolean, jsonb),
  public.take_turn(uuid, bigint, text, text, text, text, jsonb),
  public.change_with_panel(uuid, bigint, text, jsonb, boolean),
  public.find_panel_copy(uuid)
from public, anon, authenticated, service_role;
grant execute on function
  public.open_kingdom(uuid, int),
  public.begin_kingdom(uuid, text, text, boolean, jsonb),
  public.take_turn(uuid, bigint, text, text, text, text, jsonb),
  public.change_with_panel(uuid, bigint, text, jsonb, boolean),
  public.find_panel_copy(uuid)
to service_role;
