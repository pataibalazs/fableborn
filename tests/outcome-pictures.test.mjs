// The picture on the evening card of what was left to luck: the card has to know how it went, also after a save.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gameFile } from './load-game.mjs';
import { openPage } from './open-page.mjs';

const START = { gold: 500, bread: 50, wood: 50, people: 100, happiness: 50 };
const LAST_VISIT = -1; // the cat leaves nothing to luck on the first visit
const plain = (value) => JSON.parse(JSON.stringify(value));

function requestOf(page, id) {
  const { visits } = page.audience.guestBook.guests.get(id);
  return { ...visits.at(LAST_VISIT), id };
}

const cardOf = (page, id) => plain(page.audience.effects.arrived).find((gift) => gift.id === id && gift.line);

test('the evening knows the outcome, and it belongs to the line', async () => {
  const page = await openPage();
  const luck = plain(page.run('LUCK'));
  Object.entries(luck).forEach(([id, { outcomes, good, bad }]) => {
    const linesOf = outcomes ? outcomes.map(({ lines }) => lines) : { good: good.lines, bad: bad.lines };
    const seen = new Set();
    for (let day = 1; day <= 200; day += 1) {
      page.audience.begin(requestOf(page, id), day);
      page.audience.endDay(day, START);
      const { outcome, line } = cardOf(page, id);
      assert.ok(linesOf[outcome].includes(line), `${id}: ${outcome}, ${line}`);
      seen.add(String(outcome));
    }
    assert.deepEqual([...seen].sort(), Object.keys(linesOf).sort(), id);
  });
});

test('an illness is an outcome as well, and what happens in any case has none', async () => {
  const page = await openPage();
  ['coughing-carl', 'glitchy-glenn'].forEach((id) => page.audience.begin(requestOf(page, id), 1));
  page.audience.endDay(1, START);
  assert.equal(cardOf(page, 'coughing-carl').outcome, 'ill');
  assert.equal('outcome' in cardOf(page, 'glitchy-glenn'), false);
});

test('a save keeps the outcome before the evening and in the middle of it', async () => {
  const ids = ['kingsley-knockoff', 'granny-purl', 'coughing-carl'];
  const page = await openPage();
  ids.forEach((id) => page.audience.begin(requestOf(page, id), 1));
  const before = await openPage({ saved: plain(page.save()) });
  page.audience.endDay(1, START);
  before.audience.endDay(1, START);
  const inTheEvening = await openPage({ saved: plain(page.save()) });
  ids.forEach((id) => {
    const { outcome } = cardOf(page, id);
    assert.notEqual(outcome, undefined, id);
    assert.equal(cardOf(before, id).outcome, outcome, id);
    assert.equal(cardOf(inTheEvening, id).outcome, outcome, id);
  });
});

test('an older kingdom without outcomes is still opened, and nonsense is not', async () => {
  const page = await openPage();
  page.audience.begin(requestOf(page, 'granny-purl'), 1);
  const saved = plain(page.save());
  saved.effects.running.forEach((effect) => { delete effect.outcome; });
  const older = await openPage({ saved });
  older.audience.endDay(1, START);
  assert.equal(cardOf(older, 'granny-purl').outcome, undefined);
  saved.effects.running[0].outcome = { good: true };
  assert.equal(page.run('isKingdom')(saved), false);
});

test('the table is empty until the king has chosen, and both pages load it after the drawings', () => {
  const code = readFileSync(gameFile('src/deals/outcome-pictures.js'), 'utf8');
  assert.match(code, /const OUTCOME_PICTURES = \{\};/);
  const inOrder = ['src/deals/pictures.js', 'src/deals/luck-pictures.js', 'src/deals/outcome-pictures.js'];
  const pages = ['index.html', 'characters.html'].map((address) => readFileSync(gameFile(address), 'utf8'));
  pages.forEach((page) => {
    const places = inOrder.map((address) => page.indexOf(`<script src="${address}"`));
    assert.ok(places.every((place) => place > 0));
    assert.deepEqual([...places].sort((one, other) => one - other), places);
  });
});
