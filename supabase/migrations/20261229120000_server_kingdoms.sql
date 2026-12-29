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
-- "result" is what judge() in lib/ranking-rules.mjs says about it, or null.
create function public.begin_kingdom(player uuid, new_seed text, new_state text, from_first_game boolean, result jsonb) returns boolean
language plpgsql volatile security invoker set search_path = ''
as $$
begin
  insert into public.kingdoms (player_id, seed, state, is_from_first_game)
  values (player, new_seed, decode(new_state, 'base64'), from_first_game)
  on conflict (player_id) do nothing;
  if not found then return false; end if;
  if result is not null then perform public.note_ranking(player, result); end if;
  return true;
end;
$$;

-- One step of the game, written only over the turn that it began with: of two answers to the same guest the first one counts. Says
-- whether it was written. A kingdom that begins again gets a new seed, otherwise "new_seed" is null. "result" as above.
create function public.take_turn(player uuid, known_turn bigint, new_state text, new_action text, new_reply text, new_seed text, result jsonb) returns boolean
language plpgsql volatile security invoker set search_path = ''
as $$
begin
  update public.kingdoms
  set turn = kingdoms.turn + 1, earlier_state = kingdoms.state, state = decode(new_state, 'base64'), last_action = new_action, last_reply = new_reply,
      seed = coalesce(new_seed, kingdoms.seed), is_from_first_game = kingdoms.is_from_first_game and new_seed is null, updated_at = now()
  where kingdoms.player_id = player and kingdoms.turn = known_turn;
  if not found then return false; end if;
  if result is not null then perform public.note_ranking(player, result); end if;
  return true;
end;
$$;

-- ---- the ranking stays as it is. Only "isSaved" has to know the kingdoms of the server as well.
create or replace function public.find_kingdom_rankings(reader uuid, with_hidden boolean, most int) returns jsonb
language sql stable security invoker set search_path = ''
as $$
  select jsonb_build_object(
    'people', public.find_named(false, reader, most),
    'gold', public.find_named(true, reader, most),
    'mine', case when reader is null then null else jsonb_build_object(
      'name', public.find_kingdom_name(reader),
      'isHidden', exists (select 1 from public.ranking where ranking.player_id = reader and ranking.is_hidden),
      'isSaved', exists (select 1 from public.saves where saves.player_id = reader) or exists (select 1 from public.kingdoms where kingdoms.player_id = reader),
      'trouble', (select ranking.trouble from public.ranking where ranking.player_id = reader)
    ) end,
    'hidden', case when with_hidden then coalesce(
      (select jsonb_agg(kingdom_names.name order by kingdom_names.name_key)
       from public.ranking join public.kingdom_names on kingdom_names.player_id = ranking.player_id where ranking.is_hidden),
      '[]'::jsonb) end
  );
$$;

-- ---- the same two locks as on the saves
revoke all on table public.kingdoms from public, anon, authenticated, service_role;
grant select, insert, update, delete on table public.kingdoms to service_role;

revoke all on function
  public.open_kingdom(uuid, int),
  public.begin_kingdom(uuid, text, text, boolean, jsonb),
  public.take_turn(uuid, bigint, text, text, text, text, jsonb)
from public, anon, authenticated, service_role;
grant execute on function
  public.open_kingdom(uuid, int),
  public.begin_kingdom(uuid, text, text, boolean, jsonb),
  public.take_turn(uuid, bigint, text, text, text, text, jsonb)
to service_role;
