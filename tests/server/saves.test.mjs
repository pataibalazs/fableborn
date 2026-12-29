// Nobody can save from outside any more, and a page of the first game that was left open cannot spoil anything.
import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import * as door from '../../api/turn.mjs';
import { playTurn } from '../../lib/kingdom.mjs';
import { readSave, refuseSave } from '../../lib/saves.mjs';
import { requireSameOrigin } from '../../lib/http.mjs';
import { FakeSupabase, addPlayer, call, makeDatabase, makeRequest, makeServices } from './helpers.mjs';
import { readFileSync, readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';

const [{ kingdom: OLD_KINGDOM }] = JSON.parse(await readFile(new URL('./older-kingdoms.json', import.meta.url), 'utf8'));
let database;
let services;
let player;
before(async () => {
  database = await makeDatabase();
  services = makeServices(new FakeSupabase(), database);
});
beforeEach(async () => {
  await database.postgres.exec('DELETE FROM auth.users');
  player = await addPlayer(services);
});
after(() => database.postgres.close());

const read = (cookie = player.cookie) => call(readSave, makeRequest('/api/save', { cookie }), services);
const write = (body, options) => call(refuseSave, makeRequest('/api/save', { method: 'PUT', cookie: player.cookie, body, ...options }), services);
const play = (body = {}) => call(playTurn, makeRequest('/api/turn', { method: 'POST', cookie: player.cookie, body }), services);
const everything = async () => {
  const tables = ['saves', 'kingdoms', 'ranking', 'kingdom_names'];
  const rows = await Promise.all(tables.map((table) => database.postgres.query(`SELECT * FROM public.${table}`)));
  return JSON.stringify(rows.map((result) => result.rows));
};

test('nothing that is sent there changes anything, whatever it is', async () => {
  await database.call('write_save', { player: player.user.id, new_kingdom: OLD_KINGDOM, new_saved_at: 100, base_saved_at: null });
  await play();
  const before = await everything();
  const richer = { ...OLD_KINGDOM, day: 500, stock: { ...OLD_KINGDOM.stock, gold: 1e9 } };
  const bodies = [
    { kingdom: richer, savedAt: 200, baseSavedAt: 100 }, { kingdom: richer, savedAt: 200, baseSavedAt: 1, isChosen: true }, { kingdom: richer, savedAt: 200, baseSavedAt: null },
    { kingdom: { version: 2, day: 1 }, savedAt: Date.now(), baseSavedAt: 100, isChosen: true }, {}, '{not json', { kingdom: { ...richer, words: 'x'.repeat(70 * 1024) } },
  ];
  for (const body of bodies) assert.equal((await write(body)).status, 401);
  assert.equal(await everything(), before);
});

test('a page of the first game hears of a newer game and of an ended session in both answers, so it stops and loads itself again', async () => {
  for (const { status, body } of [await read(), await read(null), await write({})]) {
    assert.equal(status, 401);
    assert.deepEqual(body.kingdom, { version: 3, day: 1 });
    assert.equal(Number.isSafeInteger(body.savedAt), true);
  }
  assert.deepEqual(Object.keys(door).sort(), ['GET', 'POST', 'PUT']);
  const settings = JSON.parse(readFileSync(new URL('../../vercel.json', import.meta.url), 'utf8'));
  assert.equal(settings.rewrites.find(({ source }) => source === '/api/save').destination, '/api/turn');
});

test('there are not more functions than the plan of the site allows', () => {
  const functions = readdirSync(new URL('../../api/', import.meta.url), { recursive: true }).filter((name) => name.endsWith('.mjs'));
  assert.ok(functions.length <= 12, `${functions.length} functions`);
});

test('the save that a kingdom was made from can be brought back, also when somebody has written over it', async () => {
  await database.call('write_save', { player: player.user.id, new_kingdom: OLD_KINGDOM, new_saved_at: 100, base_saved_at: null });
  await play();
  await database.call('write_save', { player: player.user.id, new_kingdom: { version: 2, day: 1 }, new_saved_at: 200, base_saved_at: 100 });
  const { body } = await play();
  await play({ turn: body.turn, action: { type: 'restart' } });
  const { rows } = await database.postgres.query('SELECT first_save FROM public.kingdoms');
  assert.deepEqual(rows, [{ first_save: OLD_KINGDOM }]);
});

test('a page that is still open at the old address can ask there, and nowhere else', () => {
  const OLD = 'https://king-game-beta.vercel.app';
  const NEW = 'https://fableborn.vercel.app';
  const askFrom = (origin, asked) => () => requireSameOrigin(new Request(`${asked}/api/turn`, { headers: { origin } }), NEW);
  assert.doesNotThrow(askFrom(NEW, NEW));
  assert.doesNotThrow(askFrom(OLD, OLD));
  assert.throws(askFrom(OLD, NEW), /another site/);
  assert.throws(askFrom('https://evil.example', OLD), /another site/);
});
