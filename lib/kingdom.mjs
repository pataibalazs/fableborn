// The kingdoms of the players. The server keeps them and counts everything in them. A browser sends the number of the turn that it
// sees and what the king does, and gets back only what the king may know, see view() in kingdom/server-kingdom.js.
import { randomBytes } from 'node:crypto';
import { gunzipSync, gzipSync } from 'node:zlib';
import { HttpError, isObject, json, readJsonObject, requireSameOrigin } from './http.mjs';
import { judgeSave } from './ranking.mjs';
import { loadRules } from './kingdom/rules.mjs';

const MOST_PER_MINUTE = 120; // nobody answers so fast, but a program could
const MOST_STATE_BYTES = 4 * 1024 * 1024; // unpacked; a kingdom of a hundred days has about 30 KB
const KING_LIVES_IN = 'Europe/Budapest'; // his midnight decides which guests come today
const WELCOME = { type: 'welcome' };

// What an action may bring along. Everything else in it is left out before anybody looks at it.
const ACTION_PARTS = {
  answer: ['accepted', 'isConfirmed'],
  third: [],
  guess: ['index'],
  buy: ['count'],
  stop: ['deal'],
  hide: ['deal'],
  sleep: [],
  readAlbum: [],
  restart: [],
};
const BEGINS_DAY = ['sleep', 'restart', 'welcome'];
const FOR_RANKING = ['sleep', 'restart']; // the ranking hears of a kingdom once a night

let rules = null; // read with the first request and kept while the function is warm
function rulesOfGame() {
  rules ??= loadRules();
  return rules;
}

// ---- keeping a kingdom
function pack(state) {
  const text = JSON.stringify(state);
  const packed = gzipSync(text);
  return packed.toString('base64');
}

function unpack(packed) {
  const bytes = Buffer.from(packed, 'base64');
  const text = gunzipSync(bytes, { maxOutputLength: MOST_STATE_BYTES });
  return JSON.parse(text.toString('utf8'));
}

const makeSeed = () => randomBytes(32).toString('hex');

async function openKingdom(database, player) {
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
// Who played the first game goes on with the last kingdom that the server has from it. What the browser still has counts for
// nothing. A kingdom that cannot be read stays where it is, and nobody loses it to a new one without being asked.
async function makeFirstKingdom(database, player, now) {
  const seed = makeSeed();
  const save = await database.call('find_save', { player: player.id });
  if (!save) {
    const today = await planOf(database, now);
    return { seed, isFromFirstGame: false, ...rulesOfGame().begin({ seed, today, now }) };
  }
  const taken = rulesOfGame().takeOver({ saved: save.kingdom, seed, now });
  if (!taken) throw new HttpError(500, 'The kingdom of the first game cannot be read', { trouble: 'unreadable' });
  return { seed, isFromFirstGame: true, ...taken };
}

async function beginKingdom(database, player, now, { isRestart = false } = {}) {
  const seed = makeSeed();
  const today = isRestart ? await planOf(database, now) : null;
  const first = isRestart ? { seed, isFromFirstGame: false, ...rulesOfGame().begin({ seed, today, now }) } : await makeFirstKingdom(database, player, now);
  const result = await judgeSave(database, player, { kingdom: first.state, savedAt: now, isChosen: isRestart }, now);
  const values = { player: player.id, new_seed: first.seed, new_state: pack(first.state), from_first_game: first.isFromFirstGame, result };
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
  const isForRanking = FOR_RANKING.includes(action.type);
  const save = { kingdom: state, savedAt: now, isChosen: action.type === 'restart' };
  const result = isForRanking ? await judgeSave(database, player, save, now) : null;
  const values = {
    player: player.id, known_turn: known.turn, new_state: pack(state), new_action: JSON.stringify(action), new_reply: JSON.stringify(reply), new_seed: newSeed, result,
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
  const moment = now();
  let known = await openKingdom(database, player);
  if (!known) {
    const isRestart = action?.type === 'restart';
    await beginKingdom(database, player, moment, { isRestart });
    known = await openKingdom(database, player);
    if (isRestart) return json({ ...(await look({ database, player, known, now: moment })), reply: null });
  }
  if (action === null) return json(await look({ database, player, known, now: moment }));
  const isNext = askedTurn === known.turn;
  const taken = isNext ? await takeTurn({ database, player, known, action, now: moment }) : null;
  if (taken) return json(taken);
  // Too late: either this very request was here already, or another window has played on.
  const latest = isNext ? await openKingdom(database, player) : known;
  const seen = await look({ database, player, known: latest, now: moment });
  const repeated = repeatedReply(latest, action, askedTurn);
  if (repeated) return json({ ...seen, ...repeated });
  throw new HttpError(409, 'The kingdom has gone on', seen);
}
