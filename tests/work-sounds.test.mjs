// What is heard in the bakery and in the forest while somebody works: each sound belongs to a movement, and there are only a few.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gameFile, loadGame } from './load-game.mjs';

const EVERY = 1 / 60;
const SECONDS = 600;
const WITHOUT = ['src/day-plan.js', 'src/sound.js', 'src/save.js'];
const played = [];
const loaded = { all: true };
const sound = { play: (file, { volume }) => played.push({ file, volume }), canPlayNow: () => loaded.all };
const game = loadGame({ last: 'src/wood/place.js', without: WITHOUT, world: { sound }, before: 'var BACKGROUND = {};' });
const yard = game('YARD_PLACES.wide');
const cutterRound = game('cutterRound');
const cutterStepAt = game('cutterStepAt');
const crewRound = game('crewRound');
const crewStepAt = game('crewStepAt');
const crewPlaces = game('CREW_PLACES');
const { least, most } = game('WORK_REST');

// Plays some minutes and returns every sound with its moment. frame(time, before) gives the rounds and what has happened besides.
function listen(frame) {
  const work = game('new WorkSounds()');
  const heard = [];
  for (let i = 0; i < SECONDS / EVERY; i += 1) {
    const time = i * EVERY;
    const { rounds, others = [] } = frame(time, work.time);
    played.length = 0;
    work.update(time, rounds, others);
    assert.ok(played.length <= 1, 'one sound at a time');
    played.forEach(({ file, volume }) => heard.push({ file, volume, time }));
  }
  return heard;
}

function listenInForest(count) {
  const crew = Array.from({ length: count }, (_, index) => index);
  const cart = game('new CartLoad()');
  const landed = [];
  const heard = listen((time, before) => {
    const brought = crew.reduce((sum, index) => sum + game('logsBroughtBy')(index, yard, time), 0);
    cart.update(brought, { level: 3, crew: `${count}` }, time);
    const hasLanded = cart.hasLogLanded(before, time);
    if (hasLanded) landed.push(time);
    const rounds = crew.map((index) => cutterRound(index, yard));
    return { rounds, others: hasLanded ? ['log'] : [] };
  });
  return { heard, landed, crew };
}

const listenInBakery = (workers, ovens) => listen(() => ({ rounds: crewPlaces.slice(0, workers).map((place) => crewRound(place, ovens)) }));

function assertFew(heard, name) {
  const rests = heard.slice(1).map(({ time }, i) => time - heard[i].time);
  const shortest = Math.min(...rests);
  assert.ok(shortest >= least - 1e-6, `${name}: ${shortest} seconds between two sounds`);
  assert.ok(rests.some((rest) => rest > 2.5), `${name}: there are pauses`);
  assert.ok(heard.length > SECONDS / 20, `${name}: ${heard.length} sounds`);
}

test('however many people work, there is a rest after every sound', () => {
  assert.ok(least >= 1.5 && most > least);
  [1, 3, 5].forEach((count) => assertFew(listenInForest(count).heard, `${count} woodcutters`));
  [[1, 1], [4, 3], [7, 7]].forEach(([workers, ovens]) => assertFew(listenInBakery(workers, ovens), `${workers} bakers`));
});

test('in the forest an axe hits, a tree lands or a log comes to rest in the same picture', () => {
  const { heard, landed, crew } = listenInForest(5);
  const { hitAt, seconds } = game('CHOP');
  const isHitting = (index, time) => {
    const { name, over } = cutterStepAt(index, yard, time);
    const sinceHit = (over % seconds) - hitAt;
    return name === 'chop' && sinceHit >= -1e-6 && sinceHit < EVERY * 1.2;
  };
  const isLanding = (index, time) => {
    const { name, share } = cutterStepAt(index, yard, time);
    return name === 'fall' && Math.abs(share - game('TREE_LANDS')) < EVERY * 1.2;
  };
  const checks = {
    chop: (time) => crew.some((index) => isHitting(index, time)),
    treefall: (time) => crew.some((index) => isLanding(index, time)),
    log1: (time) => landed.includes(time),
  };
  heard.forEach(({ file, time }) => assert.ok(checks[file](time), `${file} at ${time}`));
  const files = new Set(heard.map(({ file }) => file));
  assert.deepEqual([...files].sort(), ['chop', 'log1', 'treefall']);
});

test('in the bakery the dough lands, the bread goes into the oven or lies on the rack in the same picture', () => {
  const ovens = 4;
  const heard = listenInBakery(7, ovens);
  const justBegan = (place, time, wanted) => {
    const { name, share, seconds } = crewStepAt(place, ovens, time);
    return name === wanted && share * seconds < EVERY * 1.5;
  };
  const isCaught = (place, time) => {
    const before = crewStepAt(place, ovens, time - EVERY);
    const throwSeconds = game('CREW_SECONDS').throw;
    const left = throwSeconds - ((before.share * before.seconds) % throwSeconds);
    return before.name === 'throw' && left < EVERY * 1.5;
  };
  const delivered = game('deliveredBy');
  const checks = {
    dough: (place, time) => justBegan(place, time, 'roll') || isCaught(place, time),
    oven: (place, time) => justBegan(place, time, 'wait'),
    sit: (place, time) => delivered(place, ovens, time) > delivered(place, ovens, time - EVERY),
  };
  heard.forEach(({ file, time }) => assert.ok(crewPlaces.some((place) => checks[file](place, time)), `${file} at ${time}`));
  const files = new Set(heard.map(({ file }) => file));
  assert.deepEqual([...files].sort(), ['dough', 'oven', 'sit']);
});

test('nothing is heard when nobody works, when nobody moves, after a long gap, and before the sounds are loaded', () => {
  const rounds = [0, 1, 2, 3, 4].map((index) => cutterRound(index, yard));
  assert.equal(listen(() => ({ rounds: [] })).length, 0);
  const work = game('new WorkSounds()');
  played.length = 0;
  for (let i = 0; i < 1000; i += 1) work.update(0, rounds); // less motion: the time stands still
  for (let time = 0; time < 300; time += 1) work.update(time, rounds);
  assert.equal(played.length, 0);
  loaded.all = false;
  assert.equal(listen(() => ({ rounds })).length, 0);
  loaded.all = true;
});

test('the work is quieter than an answer of the king, and its files are small', () => {
  Object.values(game('WORK_SOUNDS')).forEach(({ file, volume }) => {
    const { length } = readFileSync(gameFile(`sound/${file}.mp3`));
    assert.ok(volume <= 0.16 && length < 30000, file);
  });
  ['music-forest', 'music-bakery'].forEach((name) => assert.ok(readFileSync(gameFile(`sound/${name}.mp3`)).length < 1000000, name));
});
