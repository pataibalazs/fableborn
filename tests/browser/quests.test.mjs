// The room of the quests behind its button beside the deals, in the real game.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SIZES, assertNoProblems, options, pressKey, reopen, useBrowser } from './realm-page.mjs';

const page = useBrowser();
const LANGUAGES = ['en', 'hu', 'es', 'de'];
const BET = '{ beginDay: 1, evenings: 3, rival: 86, isOn: true }';
const WINTER = '{ beginDay: 1, coldDay: 4, evenings: 5, ruined: 0, wasHungry: false, isKnown: true, isPrepared: true }';
const beginQuest = (tab, id, own) => tab.run(`goTo('asking'); audience.late.running['${id}'] = ${own}; places.update(1 / 20); 0`);
const openRoom = async (tab) => {
  await tab.click('#quests-button');
  await tab.until("places.now === 'quests' && !places.veil.isActive");
};

test('without a quest the board has one sentence, and the button has no number', options, async () => {
  const tab = await page.open();
  await tab.run("goTo('asking')");
  assert.equal(await tab.run("document.querySelector('#quests-button').dataset.count"), '');
  await openRoom(tab);
  assert.equal(await tab.run("document.querySelectorAll('.quest-paper').length"), 0);
  assert.equal(await tab.run("[...document.querySelectorAll('.deal-empty')].filter((empty) => empty.checkVisibility()).map((empty) => empty.textContent).join()"), await tab.run('NO_QUESTS'));
  assertNoProblems(tab);
});

test('the winter counts only when the king has heard of it', options, async () => {
  const tab = await page.open();
  await beginQuest(tab, 'winter', '{ beginDay: 2, coldDay: 5, evenings: 5, ruined: 0, wasHungry: false }');
  assert.equal(await tab.run("document.querySelector('#quests-button').dataset.count"), '');
  await beginQuest(tab, 'winter', WINTER);
  await tab.until("document.querySelector('#quests-button').dataset.count === '1'");
  assert.equal(await tab.run("document.querySelector('#deals-button').dataset.count"), '', 'a quest is no deal');
  assertNoProblems(tab);
});

test('the paper of the bet shows both numbers, cannot be ended, and Escape leads back to the throne', options, async () => {
  const tab = await page.open();
  await beginQuest(tab, 'neighbour', BET);
  await openRoom(tab);
  const text = await tab.run("document.querySelector('.quest-paper').innerText");
  assert.match(text, /The bet with King Hops[^]*Your people[^]*\d+[^]*His people[^]*86[^]*Evenings left[^]*3/);
  assert.equal(await tab.run("document.querySelectorAll('.quest-paper button').length"), 0);
  assert.equal(await tab.run("document.querySelectorAll('.quest-bar').length"), 2);
  await pressKey(tab, 'Escape', 'Escape');
  await tab.until("places.now === 'hall' && !places.veil.isActive");
  assertNoProblems(tab);
});

test('button and papers fit on a narrow phone in every language', options, async () => {
  const tab = await page.open(SIZES.upright);
  for (const language of LANGUAGES) {
    await tab.run(`localStorage.setItem('king-game-language', '${language}')`);
    await reopen(tab);
    await beginQuest(tab, 'neighbour', BET);
    const buttons = await tab.run("['#deals-button', '#quests-button'].map((id) => { const { left, right, top } = document.querySelector(id).getBoundingClientRect(); return { left, right, top }; })");
    assert.ok(buttons[1].right <= SIZES.upright.width && buttons[0].right <= buttons[1].left && buttons[0].top === buttons[1].top, `${language}: ${JSON.stringify(buttons)}`);
    await beginQuest(tab, 'winter', WINTER);
    await openRoom(tab);
    const papers = await tab.run("[...document.querySelectorAll('.quest-paper')].map((paper) => { const { left, right } = paper.getBoundingClientRect(); return { left, right, isCut: paper.scrollWidth > paper.clientWidth + 1 }; })");
    assert.equal(papers.length, 2);
    papers.forEach(({ left, right, isCut }) => assert.ok(left >= 0 && right <= SIZES.upright.width && !isCut, `${language}: ${left} to ${right}, cut: ${isCut}`));
  }
  assertNoProblems(tab);
});

// A picture with a mistake would only be seen on the evening on which it is needed.
test('every picture of the late evenings can be drawn', options, async () => {
  const tab = await page.open();
  const broken = await tab.run(`(() => {
    const canDraw = (name) => {
      const layer = new PixelLayer(96, 52);
      const owner = { look: LATE_LOOKS.macs }; // the end of a deal shows whose deal it was
      try { LATE_PICTURES[name](layer, owner); return true; } catch (error) { return false; }
    };
    return Object.keys(LATE_PICTURES).filter((name) => !canDraw(name)).join();
  })()`);
  assert.equal(broken, '');
  assertNoProblems(tab);
});
