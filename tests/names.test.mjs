// All scripts of the game share their names, so a name that two files declare stops the second file.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gameFile, gameScripts } from './load-game.mjs';

const DECLARATION = /^(?:const|let|class|function|async function) (\w+)/gm;
const PANEL = ['things', 'kingdom', 'distant-kingdom', 'parts', 'guests', 'window'].map((name) => `src/panel/${name}.js`); // see account.js
const STARTED_LATER = ['src/main.js', 'src/account.js', ...PANEL]; // see start.js

// The names that more than one of these files declares.
function problemsIn(addresses) {
  const owners = new Map();
  const problems = [];
  addresses.forEach((address) => {
    const code = readFileSync(gameFile(address), 'utf8');
    [...code.matchAll(DECLARATION)].forEach(([, name]) => {
      if (owners.has(name)) problems.push(`${name}: ${owners.get(name)} and ${address}`);
      owners.set(name, address);
    });
  });
  return { count: owners.size, problems };
}

test('no name is declared in two scripts', () => {
  const addresses = new Set([...gameScripts('src/start.js'), ...STARTED_LATER]);
  const { count, problems } = problemsIn(addresses);
  assert.ok(count > 100);
  assert.deepEqual(problems, []);
});

test('nor in two scripts of the page Tell the king', () => {
  const page = readFileSync(gameFile('ideas.html'), 'utf8');
  const addresses = [...page.matchAll(/<script src="([^"]+)"/g)].map(([, address]) => address);
  const { problems } = problemsIn(addresses);
  assert.equal(addresses.length, 10);
  assert.deepEqual(problems, []);
});

test('nor in two scripts of the page of the characters', () => {
  const page = readFileSync(gameFile('characters.html'), 'utf8');
  const addresses = [...page.matchAll(/<script src="([^"]+)"/g)].map(([, address]) => address);
  const { problems } = problemsIn(addresses);
  assert.ok(addresses.length > 40);
  assert.deepEqual(problems, []);
});

test('the page of the characters loads the same rules as the game, in the same order', () => {
  const NOT_THERE = ['src/late/dice-throw.js', 'src/late/quest-room.js', 'src/late/quest-place.js']; // they only draw
  const rulesOf = (name) => {
    const page = readFileSync(gameFile(name), 'utf8');
    const addresses = [...page.matchAll(/<script src="(src\/(?:quests|late)\/[^"]+)"/g)].map(([, address]) => address);
    return addresses.filter((address) => !NOT_THERE.includes(address));
  };
  assert.deepEqual(rulesOf('characters.html'), rulesOf('index.html'));
});
