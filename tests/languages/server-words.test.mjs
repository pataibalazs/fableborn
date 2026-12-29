// Everything that the server says to the page in many days of many towns, large and small: the page can show it in every language. A
// larger town hears other prices, so these sentences stand in no file, see stepsTo() in src/quests/town-prices.js.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadRules } from '../../lib/kingdom/rules.mjs';
import { loadGame } from '../load-game.mjs';
import { Chance, chooseAction } from '../server/quiet-game.mjs';

const TOWNS = [15, 60, 200, 744, 2000]; // people
const DAYS = 45;
const NOW = Date.parse('2027-01-10T12:00:00Z');
const ENOUGH = { gold: 3000, bread: 500, wood: 400, happiness: 60 };
const NEVER_SHOWN = ['id', 'look', 'voice', 'speaker', 'by', 'mark', 'picture', 'names', 'name'];
const rules = loadRules();
const bubblesOf = rules.run('bubblesOf');

// Whatever has more than one word, wherever it stands.
function sentencesIn(value, key = '') {
  if (NEVER_SHOWN.includes(key)) return [];
  if (typeof value === 'string') return value.includes(' ') ? bubblesOf({ words: value }) : []; // the herald can have two bubbles
  if (!value || typeof value !== 'object') return [];
  const isList = Array.isArray(value);
  return Object.entries(value).flatMap(([name, part]) => sentencesIn(part, isList ? key : name));
}

// What the page shows of an answer, and how the changed sentences in it were made.
function shownIn({ view, reply }) {
  const { guest, ...others } = view;
  const { words, bubbles, retold = [], ...about } = guest ?? {};
  const said = guest ? bubblesOf({ words, bubbles }) : [];
  return { retold, sentences: [...said, ...sentencesIn([about, others, reply])] };
}

function playTown(people) {
  const seed = `town of ${people}`.padEnd(64, '0');
  const { next: roll } = new Chance(people);
  const today = { date: '2027-01-10', guests: null };
  let { state, view, reply } = rules.begin({ seed, today, now: NOW });
  const heard = [];
  for (let turn = 0; view.day < DAYS; turn += 1) {
    heard.push(shownIn({ view, reply }));
    const action = chooseAction(view, roll);
    if (action.type === 'sleep') Object.assign(state.stock, ENOUGH, { people, gold: view.day % 3 === 0 ? 90 : ENOUGH.gold, bread: view.day % 4 === 0 ? 17 : ENOUGH.bread });
    ({ state, view, reply } = rules.play({ state, seed, turn, action, today, now: NOW }));
  }
  return heard;
}

const heard = TOWNS.flatMap(playTown);

test('towns of every size hear prices that stand in no file', () => {
  const retold = heard.flatMap((one) => one.retold);
  assert.ok(retold.length > 100, `only ${retold.length}`);
  assert.ok(retold.some(({ numbers }) => numbers));
  assert.ok(retold.some(({ note }) => note));
});

for (const id of ['es', 'hu', 'de']) {
  test(`everything that the server says can be read in ${id}`, () => {
    const run = loadGame({ last: 'src/save.js', without: ['src/sound.js', 'src/day-plan.js'], more: [`src/languages/${id}.js`] });
    const retell = run('retell');
    const isTranslated = run('isTranslated');
    const missing = new Set();
    heard.forEach(({ retold, sentences }) => {
      retold.forEach(retell);
      sentences.filter((text) => !isTranslated(text)).forEach((text) => missing.add(text));
    });
    assert.deepEqual([...missing].slice(0, 12), [], `${missing.size} sentences`);
  });
}
