// The drawn coins behind "a few coins", and the rows in the window of the gold that say where the gold of the day came from.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadGame } from './load-game.mjs';

const run = loadGame({ last: 'src/name-tips.js', without: ['src/day-plan.js', 'src/sound.js'], more: ['src/light.js', 'src/wealth-signs.js', 'src/goods-window.js'] });
const plain = (value) => JSON.parse(JSON.stringify(value));
const coinsOf = run('coinsOf');
const sourcesOfGold = run('sourcesOfGold');
const asks = (gold, words = 'It costs a few coins. Yes?') => ({ words, change: { gold } });

test('cheap, middle and dear are one, two and three coins', () => {
  const counts = [-5, -15, -20, -30, -35, -49].map((gold) => coinsOf(asks(gold)));
  assert.deepEqual(counts, [1, 1, 2, 2, 3, 3]);
});

test('there are none when nothing is paid or when he says the number', () => {
  assert.equal(coinsOf(asks(30)), 0);
  assert.equal(coinsOf({ words: 'May I sing?' }), 0);
  assert.equal(coinsOf(asks(-80, 'For 80 gold I talk to the town.')), 0);
  assert.equal(coinsOf({ ...asks(-20), sells: {} }), 0);
  assert.equal(coinsOf({ ...asks(-20), isForced: true }), 0);
});

test('the rows of the gold add up to the difference of the day', () => {
  const answered = [{ gold: -30 }, { gold: 50 }, { gold: 0 }];
  const gifts = [
    { id: run('TAXES'), change: { gold: 40 } }, { id: run('SUPPER'), change: { bread: -9 } }, { id: 'adam-wondra', isDeal: true, change: { gold: 12 } },
    { id: 'bridget-again', change: { gold: 5 } }, { id: run('WAR'), change: { gold: -7 } },
  ];
  const rows = plain(sourcesOfGold({ answered, gifts, difference: 50 }));
  assert.deepEqual(rows, [
    { label: 'Guests', gold: 25 }, { label: 'Taxes', gold: 40 }, { label: 'Deals', gold: 12 }, { label: 'War with the Great Kingdom', gold: -7 }, { label: 'Bakery and buildings', gold: -20 },
  ]);
});

test('a day that an older version has begun shows no rows', () => {
  assert.deepEqual(plain(sourcesOfGold({ answered: [{ gold: 5 }, {}], gifts: [], difference: 5 })), []);
});
