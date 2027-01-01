// The tip of the seer and the throw of the two dice, in the real hall.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pause } from './browser.mjs';
import { assertNoProblems, options, reopen, SIZES, useBrowser } from './realm-page.mjs';

const page = useBrowser();
const CALM = 700; // milliseconds
const DICE = { round: 0, faces: [2, 3], comesDay: 1 };

// The guest of a late story stands before the king with the memory of that story.
const guestOf = (story, own, guest) => `
  goTo('asking');
  setStock({ gold: 1000, wood: 100 });
  audience.late.running['${story}'] = ${JSON.stringify(own)};
  audience.late.expected['${guest}'] = '${story}';
  game.queue.first.request = realmRequest({ id: '${guest}' });
  game.queue.first.look = game.queue.first.request.look;
  game.startAsking();
  talkOver();
  step(1);
`;
const isRiddleShown = (tab) => tab.run('speechBubble.isRiddle');

for (const [name, size] of Object.entries({ wide: SIZES.wide, upright: SIZES.upright })) {
  test(`what the seer says waits for the king, and it is known after a reload (${name})`, options, async () => {
    const tab = await page.open(size);
    await tab.run(guestOf('seer', {}, 'late-seer'));
    await tab.run("game.answer(true); step(4); wholeBubble()");
    await tab.run('step(60)');
    assert.equal(await isRiddleShown(tab), true, 'a minute later it still stands there');
    await pause(CALM);
    await tab.click('#continue');
    await tab.run('step(1)');
    assert.equal(await isRiddleShown(tab), false);

    await tab.run("goTo('asking')");
    await reopen(tab);
    const isOver = await tab.run("audience.late.running.seer === undefined && [...audience.storybook.facts].some((fact) => fact.startsWith('seer-has-told-'))");
    assert.equal(isOver, true);
    assertNoProblems(tab);
  });
}

test('the dice roll first, stop on the saved throw, and only then the gold comes', options, async () => {
  const tab = await page.open();
  await tab.run(guestOf('dice', DICE, 'late-dice'));
  // In one go, because the clock of the page runs on between two questions to it.
  const { atFirst, rolling, still, atLast } = await tab.run(`(() => {
    const now = () => ({
      gold: document.querySelector('#stock').textContent,
      isDiceShown: !document.querySelector('.dice').hidden,
      words: speechBubble.root.textContent,
    });
    const atFirst = now();
    game.answer(true);
    step(1.1); // the seal of the king is over, the dice are in the air
    const rolling = now();
    step(1.2);
    speechBubble.update(3);
    const still = now();
    step(3);
    const atLast = now();
    return { atFirst, rolling, still, atLast };
  })()`);
  assert.match(atFirst.gold, /1000/);
  assert.equal(rolling.isDiceShown, true);
  assert.doesNotMatch(rolling.gold, /1200/, 'nobody knows the throw yet');
  assert.match(still.words, /That makes 5\. You win/);
  assert.match(atLast.gold, /1200/);
  assertNoProblems(tab);
});
