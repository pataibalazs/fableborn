// The rhyme about the two maps and the throw of the two dice, in the real hall.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pause } from './browser.mjs';
import { assertNoProblems, options, reopen, SIZES, useBrowser } from './realm-page.mjs';

const page = useBrowser();
const CALM = 700; // milliseconds
const RHYME = "LATE_STORIES.get('treasure').words.rhymes.lake[1]";
const NO_MAP_YET = { place: 'lake', isRhymeKnown: false, bought: [], isMapOffered: false };
const DICE = { round: 0, offer: { from: 8, times: 2.5 }, faces: [6, 3], comesDay: 1 };

// The guest of a late story stands before the king with the memory of that story.
const guestOf = (story, own, guest) => `
  goTo('asking');
  setStock({ gold: 1000, wood: 100 });
  audience.late.running['${story}'] = ${JSON.stringify(own)};
  if ('${story}' === 'treasure') audience.late.running.treasure.rhyme = ${RHYME};
  audience.late.expected['${guest}'] = '${story}';
  game.queue.first.request = realmRequest({ id: '${guest}' });
  game.queue.first.look = game.queue.first.request.look;
  game.startAsking();
  talkOver();
  step(1);
`;
const noteNow = (tab) => tab.run("(() => { const note = document.querySelector('.heard-note'); return note.hidden ? '' : note.textContent; })()");
const isRiddleShown = (tab) => tab.run('speechBubble.isRiddle');

for (const [name, size] of Object.entries({ wide: SIZES.wide, upright: SIZES.upright })) {
  test(`the rhyme waits for the king, and both brothers bring it back, also after a reload (${name})`, options, async () => {
    const tab = await page.open(size);
    await tab.run(guestOf('treasure', NO_MAP_YET, 'late-gossip'));
    await tab.run("game.answer(true); step(4); wholeBubble()");
    await tab.run('step(60)');
    assert.equal(await isRiddleShown(tab), true, 'a minute later it still stands there');
    await pause(CALM);
    await tab.click('#continue');
    await tab.run('step(1)');
    assert.equal(await isRiddleShown(tab), false);

    await tab.run("goTo('asking')");
    await reopen(tab);
    const isKnown = await tab.run('audience.late.running.treasure.isRhymeKnown');
    assert.equal(isKnown, true);
    const memory = await tab.run('({ ...audience.late.running.treasure })');
    for (const brother of ['late-treasure-left', 'late-treasure-right']) {
      await tab.run(guestOf('treasure', memory, brother));
      const note = await noteNow(tab);
      assert.match(note, /cherries/);
    }
    assertNoProblems(tab);
  });
}

test('a king who did not pay for the gossip sees no rhyme at the brothers', options, async () => {
  const tab = await page.open();
  await tab.run(guestOf('treasure', NO_MAP_YET, 'late-treasure-left'));
  assert.equal(await noteNow(tab), '');
  assertNoProblems(tab);
});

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
  assert.doesNotMatch(rolling.gold, /1250/, 'nobody knows the throw yet');
  assert.match(still.words, /That makes 9\. You win/);
  assert.match(atLast.gold, /1250/);
  assertNoProblems(tab);
});
