// The kingdoms of the players. The server keeps them and counts everything in them. A browser sends the number of the turn that it
// sees and what the king does, and gets back only what the king may know, see view() in kingdom/server-kingdom.js.
import { createHash, randomBytes } from 'node:crypto';
import { gunzipSync, gzipSync } from 'node:zlib';
import { HttpError, isObject, json, readJsonObject, requireSameOrigin } from './http.mjs';
import { loadRules } from './kingdom/rules.mjs';

const MOST_PER_MINUTE = 120; // nobody answers so fast, but a program could
const MOST_STATE_BYTES = 4 * 1024 * 1024; // unpacked; a kingdom of a hundred days has about 30 KB
const KING_LIVES_IN = 'Europe/Budapest'; // his midnight decides which guests come today
const WELCOME = { type: 'welcome' };
export const RANKED_GAME = 3; // goes up when a new ranking begins: only the kingdoms that began in this game are in it

// What an action may bring along. Everything else in it is left out before anybody looks at it.
const ACTION_PARTS = {
  answer: ['accepted', 'isConfirmed'],
  third: [],
  guess: ['index'],
  buy: ['count'],
  stop: ['deal'],
  hide: ['deal'],
  growDeal: ['deal'],
  bake: ['count'],
  bakeAlone: ['isAutomatic'],
  grow: ['part'],
  cut: ['count'],
  growYard: ['part'],
  sleep: ['release'],
  readAlbum: ['pages'],
  restart: [],
};
const BEGINS_DAY = ['sleep', 'restart', 'welcome'];

let rules = null; // read with the first request and kept while the function is warm
export function rulesOfGame() {
  rules ??= loadRules();
  return rules;
}

// ---- keeping a kingdom
export function pack(state) {
  const text = JSON.stringify(state);
  const packed = gzipSync(text);
  return packed.toString('base64');
}

export function unpack(packed) {
  const bytes = Buffer.from(packed, 'base64');
  const text = gunzipSync(bytes, { maxOutputLength: MOST_STATE_BYTES });
  return JSON.parse(text.toString('utf8'));
}

// What the ranking shows of it, and which game counts here, see supabase/migrations/20270101090000_third_game_ranking.sql.
export function numbersOf({ stock, day, panelChanges = 0 }) {
  return { gold: Math.floor(stock.gold), people: Math.floor(stock.people), day, isChanged: panelChanges > 0, game: RANKED_GAME };
}

const makeSeed = () => randomBytes(32).toString('hex');

// Says whose kingdom a page shows, and nothing about who he is. The page sends it back with every answer: when somebody else has signed in
// in another window of the same browser, an answer to his own guest must not reach the other kingdom.
function markOf(player) {
  const hash = createHash('sha256').update(`kingdom of ${player.id}`);
  return hash.digest('hex').slice(0, 16);
}

export async function openKingdom(database, player) {
  const known = await database.call('open_kingdom', { player: player.id, most_per_minute: MOST_PER_MINUTE });
  if (!known) return null;
  if (known.trouble) throw new HttpError(429, 'That was too fast. Wait a minute.');
  return { ...known, state: unpack(known.state) };
}

// The guests of today's date. Nobody else hears of them before they stand in the queue.
async function planOf(database, now) {
  const date = new Date(now).toLocaleDateString('sv-SE', { timeZone: KING_LIVES_IN }); // 2026-01-31
  const days = await database.call('find_day_plans', { first_day: date, last_day: date });
  return { date, guests: days[date] ?? null };
}

// ---- the first time
// Null when it cannot be read, also when it is damaged in a way that nobody has thought of.
function takenOver(old) {
  try {
    return rulesOfGame().takeOver(old);
  } catch (error) {
    console.error('A kingdom of the first game is damaged', error);
    return null;
  }
}

// Who played the first game goes on with the last kingdom that the server has from it. What the browser still has counts for
// nothing. The save itself stays as it is, and a copy of it goes along with the kingdom. One that cannot be read stays where it is,
// and nobody loses it to a new one without being asked.
async function makeFirstKingdom(database, player, now) {
  const seed = makeSeed();
  const save = await database.call('find_save', { player: player.id });
  if (!save) {
    const today = await planOf(database, now);
    return { seed, isFromFirstGame: false, ...rulesOfGame().begin({ seed, today, now }) };
  }
  const taken = takenOver({ saved: save.kingdom, seed, now });
  if (!taken) throw new HttpError(500, 'The kingdom of the first game cannot be read', { trouble: 'unreadable' });
  return { seed, isFromFirstGame: true, ...taken };
}

async function beginKingdom(database, player, now, { isRestart = false } = {}) {
  const seed = makeSeed();
  const today = isRestart ? await planOf(database, now) : null;
  const first = isRestart ? { seed, isFromFirstGame: false, ...rulesOfGame().begin({ seed, today, now }) } : await makeFirstKingdom(database, player, now);
  const { state, isFromFirstGame } = first;
  const values = { player: player.id, new_seed: first.seed, new_state: pack(state), from_first_game: isFromFirstGame, numbers: numbersOf(state) };
  await database.call('begin_kingdom', values); // when another window was faster, its kingdom counts
}

// ---- one turn
function readAction(value) {
  if (value === undefined || value === null) return null;
  const isKnown = isObject(value) && typeof value.type === 'string' && Object.hasOwn(ACTION_PARTS, value.type);
  if (!isKnown) throw new HttpError(400, 'There is no such action');
  const parts = ACTION_PARTS[value.type].filter((name) => value[name] !== undefined);
  const wanted = parts.map((name) => [name, value[name]]);
  const areSimple = wanted.every(([, part]) => ['boolean', 'number', 'string'].includes(typeof part));
  if (!areSimple) throw new HttpError(400, 'This action is not complete');
  return { type: value.type, ...Object.fromEntries(wanted) };
}

function readTurn(value, action) {
  if (action === null) return null;
  const isTurn = Number.isSafeInteger(value) && value >= 0;
  if (!isTurn) throw new HttpError(400, 'The number of the turn is missing');
  return value;
}

// A page that was left open knows only the rules of its time, but the server counts with those of today. So before the next night it has to
// load the new game: every page loads itself again when it is refused like this.
function requireLatestPage({ type, release = 0 }) {
  const latest = rulesOfGame().run('GAME_RELEASE');
  const isOld = type === 'sleep' && release < latest;
  if (isOld) throw new HttpError(409, 'The game has changed. Please load the page again.');
}

function count(known, action, today, now) {
  const { state, seed, turn } = known;
  if (action.type === 'restart') {
    const newSeed = makeSeed();
    return { newSeed, ...rulesOfGame().begin({ seed: newSeed, today, now }) };
  }
  try {
    return { newSeed: null, ...rulesOfGame().play({ state, seed, turn, action, today, now }) };
  } catch (error) {
    if (error instanceof rulesOfGame().RefusedAction) throw new HttpError(422, error.message);
    throw error;
  }
}

// Null when somebody else was faster and nothing has been written.
async function takeTurn({ database, player, known, action, now }) {
  const today = BEGINS_DAY.includes(action.type) ? await planOf(database, now) : undefined;
  const { newSeed, state, view, reply } = count(known, action, today, now);
  const values = {
    player: player.id, known_turn: known.turn, new_state: pack(state), new_action: JSON.stringify(action), new_reply: JSON.stringify(reply), new_seed: newSeed,
    numbers: numbersOf(state),
  };
  const isWritten = await database.call('take_turn', values);
  return isWritten ? { turn: known.turn + 1, view, reply } : null;
}

// How the kingdom is now, with the book of faces. On a day that has not begun yet the guests of today's date come first.
async function look({ database, player, known, now }) {
  const { state, seed, turn } = known;
  const isBeforeDoors = state.decisions === 0;
  const today = isBeforeDoors ? await planOf(database, now) : undefined;
  const { view, isWelcoming } = rulesOfGame().look({ state, seed, turn, today, now });
  const { album } = state;
  if (!isWelcoming || !isBeforeDoors) return { turn, view, album };
  const welcomed = await takeTurn({ database, player, known, action: WELCOME, now });
  if (!welcomed) throw new HttpError(503, 'Please ask again'); // another window does the same at this moment
  return { turn: welcomed.turn, view: welcomed.view, album };
}

// The same request can come twice, when the answer to the first one got lost on the way.
function repeatedReply({ turn, lastAction, lastReply }, action, askedTurn) {
  const isRepeated = askedTurn === turn - 1 && lastAction === JSON.stringify(action);
  return isRepeated ? { reply: JSON.parse(lastReply) } : null;
}

export async function playTurn(request, { config, database, visitor, now = Date.now }) {
  requireSameOrigin(request, config.appOrigin);
  const player = await visitor.requirePlayer();
  const body = await readJsonObject(request);
  const action = readAction(body.action);
  const askedTurn = readTurn(body.turn, action);
  const king = markOf(player);
  const isOfSomebodyElse = action !== null && body.king !== undefined && body.king !== king;
  if (isOfSomebodyElse) throw new HttpError(409, 'Somebody else has signed in');
  if (action !== null) requireLatestPage(action);
  const moment = now();
  let known = await openKingdom(database, player);
  if (!known) {
    const isRestart = action?.type === 'restart';
    await beginKingdom(database, player, moment, { isRestart });
    known = await openKingdom(database, player);
    if (isRestart) return json({ king, ...(await look({ database, player, known, now: moment })), reply: null });
  }
  if (action === null) return json({ king, ...(await look({ database, player, known, now: moment })) });
  const isNext = askedTurn === known.turn;
  const taken = isNext ? await takeTurn({ database, player, known, action, now: moment }) : null;
  if (taken) return json({ king, ...taken });
  // Too late: either this very request was here already, or another window has played on.
  const latest = isNext ? await openKingdom(database, player) : known;
  const seen = await look({ database, player, known: latest, now: moment });
  const repeated = repeatedReply(latest, action, askedTurn);
  if (repeated) return json({ king, ...seen, ...repeated });
  throw new HttpError(409, 'The kingdom has gone on', seen);
}
