// The big window before a yes that ends other deals: CONFLICT, both of them against each other, and the question.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pause } from './browser.mjs';
import { assertNoProblems, options, reopen, SIZES, useBrowser } from './realm-page.mjs';

const page = useBrowser();
const folder = process.env.PICTURES;
const CALM = 700; // milliseconds
const bringing = (id, running) => `
  goTo('asking');
  setStock({ gold: 600 });
  ${JSON.stringify(running)}.forEach((other) => audience.begin(audience.guestBook.requestOf(other), game.day));
  game.queue.first.look = audience.personOf('${id}').look;
  game.queue.first.request = { ...game.queue.first.request, ...audience.guestBook.requestOf('${id}'), isForced: false };
  game.startAsking(); talkOver(); step(1);
`;
const windowNow = (tab) => tab.run(`(() => {
  const dialog = document.querySelector('#conflict');
  const textsOf = (place) => [...dialog.querySelectorAll(place)].map((node) => node.textContent);
  return { isOpen: dialog.open, title: textsOf('h2')[0], left: textsOf('.conflict-left figcaption'), right: textsOf('.conflict-right figcaption'), warnings: textsOf('.conflict-warnings p') };
})()`);
const dealsNow = (tab) => tab.run('audience.effects.missions.map(({ id, isStopping }) => [id, isStopping === true])');

test('a yes to the bath asks first, a no in the window changes nothing, and a yes ends the data center at once', options, async () => {
  const tab = await page.open();
  await tab.run(bringing('baron-bubbles', ['telon-pusk']));
  await pause(CALM);
  await tab.click('#accept');
  const shown = await windowNow(tab);
  assert.equal(shown.isOpen, true);
  assert.equal(shown.title, 'Conflict!');
  assert.deepEqual([shown.left, shown.right], [['Telon PuskData center'], ['Baron BubblesTown bath']]);
  assert.deepEqual(shown.warnings, ['Telon Pusk loses the deal and comes back angry tomorrow.']);
  await tab.click('#conflict-yes'); // the second half of a double click
  assert.equal((await windowNow(tab)).isOpen, true);
  await pause(CALM);
  await tab.click('#conflict-no');
  assert.equal((await windowNow(tab)).isOpen, false);
  assert.deepEqual([await tab.run('game.decisions'), await dealsNow(tab)], [0, [['telon-pusk', false]]]);

  await pause(CALM);
  await tab.press('a');
  assert.equal((await windowNow(tab)).isOpen, true);
  await pause(CALM);
  await tab.press('a');
  assert.equal((await windowNow(tab)).isOpen, false);
  assert.deepEqual([await tab.run('game.decisions'), await dealsNow(tab)], [1, [['telon-pusk', true], ['baron-bubbles', false]]]);

  await tab.run('finishDay(false); goOn()');
  const tomorrow = await tab.run("game.queue.visitors.map(({ request }) => request.id).includes('power-telon-pusk')");
  assert.equal(tomorrow, true);
  assertNoProblems(tab);
});

test('without a rival nobody is asked twice', options, async () => {
  const tab = await page.open();
  await tab.run(bringing('sven-sweatson', ['baron-bubbles']));
  await pause(CALM);
  await tab.click('#accept');
  assert.equal((await windowNow(tab)).isOpen, false);
  assert.equal(await tab.run('game.decisions'), 1);
  assertNoProblems(tab);
});

for (const [name, size] of Object.entries(SIZES)) {
  for (const language of ['en', 'hu', 'de']) {
    test(`${name}, ${language}: also with two rivals everything in the window can be seen`, options, async () => {
      const tab = await page.open(size);
      await tab.run(`localStorage.setItem('king-game-language', '${language}')`);
      await reopen(tab);
      await tab.run(bringing('sven-sweatson', ['telon-pusk', 'zark-muckerberg']));
      await tab.run("document.querySelector('#accept').click()");
      await pause(CALM);
      const problems = await tab.run(`(() => {
        const dialog = document.querySelector('#conflict');
        const frame = dialog.getBoundingClientRect();
        const parts = [...dialog.querySelectorAll('h2, figure, figcaption, p, button')];
        const outside = parts.filter((part) => {
          const { left, top, right, bottom } = part.getBoundingClientRect();
          return left < frame.left || top < frame.top || right > frame.right || bottom > frame.bottom;
        });
        const isOnScreen = frame.left >= 0 && frame.top >= 0 && frame.right <= innerWidth && frame.bottom <= innerHeight;
        return { isOpen: dialog.open, outside: outside.map((part) => part.textContent), isOnScreen };
      })()`);
      if (folder) await tab.picture(`${folder}/conflict-${name}-${language}.png`);
      assert.deepEqual(problems, { isOpen: true, outside: [], isOnScreen: true });
    });
  }
}
