// A guest can speak in several bubbles: " // " stands between them in the tables, and nowhere else.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { shownBubbles, shownTexts } from './languages/shown-texts.mjs';
import { gameFile, loadGame } from './load-game.mjs';
import { openPage } from './open-page.mjs';

const LONGEST_BUBBLE = 180;
const SIGN = '//';
const START = { gold: 100, bread: 40, wood: 20, people: 10, happiness: 50 };
const plain = (value) => JSON.parse(JSON.stringify(value));

// The game as if every visit in its tables had one bubble more: the first word stands alone.
const TABLES = ['src/quests/todays-cast.js', 'src/quests/envoys.js', 'src/quests/missions.js', 'src/cast/realm.js'];
const WITHOUT_SERVER = ['src/day-plan.js'];

function withOneMore(code) {
  const inLists = code.replace(/(\bwords: ['"])(\S+) /g, `$1$2 ${SIGN} `);
  return inLists.replace(/^(?!#|\/\/)(\S+) (?=.* \| .* \| )/gm, `$1 ${SIGN} `); // the lines of the cast
}

function tablesWithBubbles() {
  const entries = TABLES.map((file) => {
    const code = readFileSync(gameFile(file), 'utf8');
    return [file, withOneMore(code)];
  });
  return new Map(entries);
}

test('spokenWords cuts at the sign, and the words without it are one line', () => {
  const run = loadGame({ last: 'src/quests/bubbles.js', without: WITHOUT_SERVER });
  const read = (text) => plain(run('spokenWords')(text));
  assert.deepEqual(read('One.'), { words: 'One.', bubbles: ['One.'] });
  assert.deepEqual(read('One. // Two! // Three?'), { words: 'One. Two! Three?', bubbles: ['One.', 'Two!', 'Three?'] });
  const bubblesOf = (request) => plain(run('bubblesOf')(request));
  assert.deepEqual(bubblesOf({ words: 'A villager.' }), ['A villager.']);
  assert.deepEqual(bubblesOf({ words: 'One. // Two?' }), ['One.', 'Two?'], 'also in a request that was made by hand');
  assert.deepEqual(bubblesOf(run('spokenWords')('One. // Two?')), ['One.', 'Two?']);
});

test('every table can have several bubbles, and the numbers of now stand in them', () => {
  const replace = tablesWithBubbles();
  const run = loadGame({ replace, without: WITHOUT_SERVER });
  const visitOf = (id, index = 0) => run('new GuestBook()').guests.get(id).visits[index];
  const ready = (request, amounts = START) => plain(run('readyRequest')(request, 0, { ...START, ...amounts }));
  const realm = (id) => run('realmRequest')({ id });
  const asked = [
    visitOf('granny-purl'),
    ready(realm('tax-collector'), { gold: -50 }),
    ready(realm('angry-villagers')),
    ready(realm('envoy-desert-queen')),
    ready(realm('stop-telon-pusk')),
    ready({ ...visitOf('griselda-the-witch'), id: 'griselda-the-witch' }, { gold: 0 }),
    ready({ ...visitOf('griselda-the-witch'), id: 'griselda-the-witch' }, { gold: 5000 }),
  ];
  asked.forEach(({ words, bubbles }) => {
    assert.ok(bubbles.length >= 2, words);
    assert.doesNotMatch(bubbles[0], / /, 'the first word stands alone');
    assert.equal(bubbles.join(' '), words);
    assert.doesNotMatch(words, /\/\/|[{}]/);
  });
});

test('nothing that can be read has the sign in it, and no bubble is too long or empty', () => {
  const everything = Object.values(shownTexts()).flat();
  const withSign = everything.filter((text) => text.includes(` ${SIGN} `));
  assert.deepEqual(withSign, [], 'the sign only works in the words of a visit');
  const bubbles = shownBubbles();
  assert.ok(bubbles.length > 200);
  const wrong = bubbles.filter((text) => text.trim() === '' || text.length > LONGEST_BUBBLE);
  assert.deepEqual(wrong, []);
});

test('a kingdom that is saved keeps only who comes, and the bubbles are there again', async () => {
  const page = await openPage();
  const saved = page.save();
  assert.doesNotMatch(JSON.stringify(saved), /"bubbles"/);
  const again = await openPage({ saved });
  const wordsOf = ({ queue }) => queue.map(({ words, bubbles }) => ({ words, bubbles: [...bubbles] }));
  assert.deepEqual(wordsOf(again), wordsOf(page));
});
