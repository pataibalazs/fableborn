// The admin panel of the game. An admin changes only the kingdom of his own, and it gets a mark, so it is in no ranking any more.
import { HttpError, isObject, json, readJsonObject, requireSameOrigin } from './http.mjs';
import { numbersOf, openKingdom, pack, rulesOfGame, unpack } from './kingdom.mjs';

const MOST_COMMANDS = 1000; // all faces of a group are switched at once
const MOST_VALUES = 4; // the name of a command and what comes along

function readCommands(value) {
  if (value === undefined) return [];
  const isList = Array.isArray(value) && value.length > 0 && value.length <= MOST_COMMANDS;
  const areSimple = isList && value.every((command) => (
    Array.isArray(command) && command.length <= MOST_VALUES && command.every((part) => ['string', 'number', 'boolean'].includes(typeof part))
  ));
  if (!areSimple) throw new HttpError(400, 'commands must be a short list');
  return value;
}

async function copyOf(database, player) {
  const packed = await database.call('find_panel_copy', { player: player.id });
  return packed === null ? null : unpack(packed);
}

function change(known, commands) {
  const { RefusedAction, changeWithPanel } = rulesOfGame();
  try {
    return changeWithPanel({ ...known, commands });
  } catch (error) {
    if (error instanceof RefusedAction) throw new HttpError(422, error.message);
    throw error;
  }
}

async function write(database, player, { turn }, state, isBack) {
  const values = { player: player.id, known_turn: turn, new_state: pack(state), numbers: numbersOf(state), is_back: isBack };
  const isWritten = await database.call('change_with_panel', values);
  if (!isWritten) throw new HttpError(409, 'The kingdom has gone on');
}

// Without anything it only looks. "isBack": everything as it was before the first change.
export async function usePanel(request, { config, database, visitor }) {
  requireSameOrigin(request, config.appOrigin);
  const player = await visitor.requireAdmin();
  const body = await readJsonObject(request);
  const commands = readCommands(body.commands);
  const isBack = body.isBack === true;
  const isChange = isBack || commands.length > 0;
  const known = await openKingdom(database, player);
  if (!isObject(known)) throw new HttpError(404, 'There is no kingdom yet');
  if (isChange && body.turn !== known.turn) throw new HttpError(409, 'The kingdom has gone on');
  const copy = await copyOf(database, player);
  if (isBack && copy === null) throw new HttpError(422, 'There is nothing to put back');
  const wanted = isBack ? { ...known, state: copy } : known;
  const { state, view } = change(wanted, commands);
  if (isChange) await write(database, player, known, state, isBack);
  const firstCopy = copy ?? (isChange ? known.state : null);
  const copyNow = isBack ? null : firstCopy;
  return json({ turn: known.turn + Number(isChange), ...view, album: state.album, copy: copyNow && { day: copyNow.day } });
}
