// The Dark One asks for one of three doors: they stand in the dark hall, and the king opens one himself.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pause } from './browser.mjs';
import { assertNoProblems, options, SIZES, useBrowser } from './realm-page.mjs';

const page = useBrowser();
const ASK_FOR = (first) => `
  goTo('asking');
  audience.riddle = { day: game.day, questions: [${first}, 0], right: [0, 1], done: 0 };
  { const { x, y } = game.queue.first;
    const usual = { ...audience.guestBook.guests.get('the-dark-one'), ...audience.guestBook.requestOf('the-dark-one') };
    game.queue.visitors[0] = new Visitor(withRiddle(usual, audience.riddle), x, y); }
  game.startAsking(); game.finishTalk(); step(1); 0`;
const CLICK_ON = (index) => `document.querySelectorAll('.door')[${index}].click(); 0`;
const DOORS = "document.querySelector('.doors')";
const ONE_MOMENT = 450; // longer than a double click, see hall-input.js

for (const [name, size] of Object.entries(SIZES)) {
  test(`${name}: three doors stand in the picture, and neither the words nor a button lies on them`, options, async () => {
    const tab = await page.open(size);
    await tab.run(ASK_FOR(0));
    await pause(1200); // they come one after the other
    const { doors, others } = await tab.run(`(() => {
      const boxOf = (node) => { const { left, right, top, bottom } = node.getBoundingClientRect(); return { left, right, top, bottom }; };
      const shown = [...document.querySelectorAll('.stage > button, .bubble, .board-buttons button, .hud')].filter(({ offsetWidth }) => offsetWidth > 0);
      return { doors: [...document.querySelectorAll('.door')].map(boxOf), others: shown.map(boxOf) };
    })()`);
    assert.equal(doors.length, 3);
    doors.forEach((door) => {
      assert.ok(door.left >= 0 && door.right <= size.width && door.top >= 0 && door.bottom <= size.height, JSON.stringify(door));
      assert.ok(door.right - door.left >= 40, 'wide enough for a finger');
      others.forEach((other) => {
        const isApart = door.right <= other.left || other.right <= door.left || door.bottom <= other.top || other.bottom <= door.top;
        assert.ok(isApart, JSON.stringify([door, other]));
      });
    });
    assert.equal(await tab.run("document.querySelector('.guess').offsetWidth"), 0, 'the doors are the answers');
    assertNoProblems(tab);
  });
}

test('behind the right door something shines, then he offers the small prize and asks his last question with the usual buttons', options, async () => {
  const tab = await page.open();
  await tab.run(ASK_FOR(0));
  await pause(ONE_MOMENT);
  await tab.run(CLICK_ON(0));
  assert.equal(await tab.run('game.questionsDone'), 1);
  await pause(ONE_MOMENT);
  await tab.run(CLICK_ON(1));
  assert.deepEqual(await tab.run('[game.state, game.questionsDone]'), ['asking', 1], 'nobody answers while it opens');
  await tab.run('step(0.7)');
  assert.equal(await tab.run(`${DOORS}.className`), 'doors is-chosen is-open is-right');
  await tab.run('step(2)');
  assert.deepEqual(await tab.run(`[${DOORS}.hidden, document.querySelector('.stage').classList.contains('has-doors'), document.querySelector('.guess').offsetWidth > 0]`), [true, false, true]);
  await pause(ONE_MOMENT);
  await tab.run('step(1); hallInput.guess(1); step(0.1)'); // the king plays on
  assert.deepEqual(await tab.run('[game.state, game.questionsDone]'), ['asking', 2]);
  await pause(ONE_MOMENT);
  await tab.run('step(1); hallInput.guess(1); step(0.1)');
  assert.deepEqual(await tab.run('[game.state, game.today.at(-1).accepted]'), ['reacting', true]);
  assertNoProblems(tab);
});

test('from a wrong door two eyes look back, and he goes; a key opens a door as well', options, async () => {
  const tab = await page.open();
  await tab.run(ASK_FOR(0));
  await pause(ONE_MOMENT);
  await tab.press('c');
  assert.deepEqual(await tab.run('[game.state, game.today.at(-1).accepted]'), ['reacting', false]);
  await tab.run('step(0.7)');
  assert.equal(await tab.run(`${DOORS}.className`), 'doors is-chosen is-open is-wrong');
  await tab.run('step(2)');
  assert.equal(await tab.run(`${DOORS}.hidden`), true);
  assert.match(await tab.run("document.querySelector('#announcer').textContent"), /That was wrong/);
  assertNoProblems(tab);
});

test('his other riddles have no doors', options, async () => {
  const tab = await page.open();
  await tab.run(ASK_FOR(1));
  assert.deepEqual(await tab.run(`[${DOORS}.hidden, document.querySelector('.guess').offsetWidth > 0]`), [true, true]);
});
