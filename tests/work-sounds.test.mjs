// What is heard in the forest while the woodcutters work: every hit, every falling tree and every log, and nothing else.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gameFile, loadGame } from './load-game.mjs';

const EVERY = 1 / 60;
const SECONDS = 300;
const WITHOUT = ['src/day-plan.js', 'src/sound.js', 'src/save.js'];
const played = [];
const loaded = { all: true };
const sound = { play: (file, { volume }) => played.push({ file, volume }), canPlayNow: () => loaded.all };
const game = loadGame({ last: 'src/wood/place.js', without: WITHOUT, world: { sound }, before: 'var BACKGROUND = {};' });
const yard = game('YARD_PLACES.wide');
const cutterRound = game('cutterRound');
const cutterStepAt = game('cutterStepAt');

// Plays some minutes, picture by picture, and returns every sound with the time of its picture, and when a log has landed.
function listenInForest(count) {
  const crew = Array.from({ length: count }, (_, index) => index);
  const cart = game('new CartLoad()');
  const work = game('new WorkSounds()');
  const heard = [];
  const landed = [];
  for (let i = 1; i < SECONDS / EVERY; i += 1) {
    const time = i * EVERY;
    const brought = crew.reduce((sum, index) => sum + game('logsBroughtBy')(index, yard, time), 0);
    cart.update(brought, { level: 3, crew: `${count}` }, time);
    const hasLanded = cart.hasLogLanded(work.time, time);
    if (hasLanded) landed.push(time);
    const rounds = crew.map((index) => cutterRound(index, yard));
    played.length = 0;
    work.update(time, rounds, hasLanded ? ['log'] : []);
    played.forEach(({ file, volume }) => heard.push({ file, volume, time }));
  }
  return { heard, landed, crew };
}

// What the eye sees: the moments when an axe of the crew is in the tree, and when a tree begins to fall.
function seenInForest(crew) {
  const { hitAt, seconds } = game('CHOP');
  const hits = [];
  const falls = [];
  const before = crew.map((index) => cutterStepAt(index, yard, 0));
  for (let i = 1; i < SECONDS / EVERY; i += 1) {
    const time = i * EVERY;
    crew.forEach((index) => {
      const last = before[index];
      const now = cutterStepAt(index, yard, time);
      const hitsUntil = ({ name, over }) => (name === 'chop' ? Math.floor((over - hitAt) / seconds) : -1);
      const isHit = now.name === 'chop' && hitsUntil(now) > (last.name === 'chop' ? hitsUntil(last) : -1);
      const isFalling = now.name === 'fall' && last.name !== 'fall';
      if (isHit) hits.push(time);
      if (isFalling) falls.push(time);
      before[index] = now;
    });
  }
  return { hits, falls };
}

const timesOf = (heard, wanted) => heard.filter(({ file }) => file === wanted).map(({ time }) => time);

for (const count of [1, 3, 5]) {
  test(`with ${count} woodcutters every hit, every falling tree and every log is heard in the same picture, and nothing else`, () => {
    const { heard, landed, crew } = listenInForest(count);
    const { hits, falls } = seenInForest(crew);
    const assertTogether = (file, seen) => {
      const times = timesOf(heard, file);
      assert.equal(times.length, seen.length, file);
      times.forEach((time, i) => assert.ok(Math.abs(time - seen[i]) < EVERY * 1.5, `${file} at ${time}, seen at ${seen[i]}`));
    };
    assert.ok(hits.length > 50 && falls.length > 10 && landed.length > 5);
    assertTogether('chop', hits);
    assertTogether('treefall', falls);
    assertTogether('log1', landed);
  });
}

test('nothing is heard when nobody works, when nobody moves, after a long gap, and before the sounds are loaded', () => {
  const rounds = [0, 1, 2, 3, 4].map((index) => cutterRound(index, yard));
  const work = game('new WorkSounds()');
  played.length = 0;
  for (let time = 0; time < 60; time += EVERY) work.update(time, []);
  for (let i = 0; i < 1000; i += 1) work.update(0, rounds); // less motion: the time stands still
  for (let time = 0; time < 300; time += 1) work.update(time, rounds);
  loaded.all = false;
  work.enter();
  for (let time = 0; time < 60; time += EVERY) work.update(time, rounds);
  loaded.all = true;
  assert.equal(played.length, 0);
});

test('the work is quieter than an answer of the king, softer when many work, and the files are small', () => {
  const alone = listenInForest(1).heard;
  const many = listenInForest(5).heard;
  const volumeOfChop = (heard) => heard.find(({ file }) => file === 'chop').volume;
  assert.ok(volumeOfChop(many) < volumeOfChop(alone) / 2);
  Object.values(game('WORK_SOUNDS')).forEach(({ file, volume }) => {
    const { length } = readFileSync(gameFile(`sound/${file}.mp3`));
    assert.ok(volume <= 0.16 && length < 30000, file);
  });
  assert.ok(readFileSync(gameFile('sound/music-forest.mp3')).length < 1000000);
});
