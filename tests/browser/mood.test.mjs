// The happiness counter: its heart, and the small window behind it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pause } from './browser.mjs';
import { assertNoProblems, options, pressKey, SIZES, tapWithFinger, useBrowser } from './realm-page.mjs';

const folder = process.env.PICTURES;
const page = useBrowser();
const COUNTER = '[data-key="happiness"]';
const windowNow = (tab) => tab.run(`(() => {
  const dialog = document.querySelector('#mood');
  const textOf = (name) => dialog.querySelector(name).textContent;
  return { isOpen: dialog.open, word: textOf('.mood-word'), amount: textOf('.mood-amount'), news: textOf('.mood-news'), mark: dialog.querySelector('.mood-mark').style.left };
})()`);
// The window slides in, and its button can only be hit when it stands still.
const openWindow = async (tab) => {
  await tab.click(COUNTER);
  await tab.until("document.querySelector('#mood').open && document.querySelector('#mood').getAnimations({ subtree: true }).every(({ playState }) => playState === 'finished')");
};
const setAmounts = (tab, amounts) => tab.run(`setStock(${JSON.stringify(amounts)})`);

test('the window says how content the people are, and how many come or go', options, async () => {
  const tab = await page.open();
  await tab.run("goTo('asking')");
  await tab.run('audience.bakery.isOpen = true; audience.bakery.bought = { oven: 6, worker: 0, shelf: 0 }'); // with bread for everybody
  await setAmounts(tab, { gold: 5000, bread: 5000 });
  const examples = [
    [{ people: 100, happiness: 10 }, 'Angry', /14 people leave in the evening/],
    [{ people: 10, happiness: 29 }, 'Angry', /1 person leaves in the evening/],
    [{ people: 100, happiness: 30 }, 'Grumpy', /1 new person comes in the evening/],
    [{ people: 100, happiness: 38 }, 'Grumpy', /4 new people come in the evening/],
    [{ people: 10, happiness: 50 }, 'Content', /1 new person comes in the evening/],
    [{ people: 1000, happiness: 50 }, 'Content', /40 new people come in the evening/],
    [{ people: 100, happiness: 70 }, 'Happy', /12 new people come in the evening/],
    [{ people: 1000, happiness: 100 }, 'Delighted', /80 new people come in the evening/],
  ];
  for (const [amounts, word, news] of examples) {
    await setAmounts(tab, amounts);
    await openWindow(tab);
    const shown = await windowNow(tab);
    assert.equal(shown.isOpen, true);
    assert.equal(shown.word, word);
    assert.equal(shown.amount, `${amounts.happiness} of 100`);
    assert.equal(shown.mark, `${amounts.happiness}%`);
    assert.match(shown.news, news);
    await tab.click('#mood-close');
    assert.equal((await windowNow(tab)).isOpen, false);
  }
  assertNoProblems(tab);
});

test('below 40 the window tells what helps', options, async () => {
  const tab = await page.open();
  await tab.run("goTo('asking')");
  for (const [happiness, isHelping] of [[0, true], [39, true], [40, false], [80, false]]) {
    await setAmounts(tab, { people: 100, happiness });
    await openWindow(tab);
    const help = await tab.run("(({ textContent, offsetParent }) => ({ textContent, isSeen: offsetParent !== null }))(document.querySelector('.mood-help'))");
    assert.equal(help.isSeen, isHelping, `at ${happiness}`);
    assert.equal(help.textContent, 'Some answers make them sad, and some deals do it every evening.');
    const isScrolling = await tab.run("(({ scrollHeight, clientHeight }) => scrollHeight > clientHeight + 1)(document.querySelector('#mood .mood-page'))");
    assert.equal(isScrolling, false, `everything is seen at once at ${happiness}`);
    await tab.click('#mood-close');
  }
});

test('the window tells the truth about the evening', options, async () => {
  const tab = await page.open();
  await tab.run("goTo('asking')");
  for (const happiness of [80, 30, 25, 12]) {
    await tab.run('audience.bakery.unpack({ bought: { oven: 2, worker: 0, shelf: 0 }, bakedToday: 0 })');
    await setAmounts(tab, { people: 400, happiness, bread: 90, gold: 100 });
    const baked = await tab.run('audience.bakery.planFor(stockBar.amounts()).baked');
    await openWindow(tab);
    const { news } = await windowNow(tab);
    await tab.click('#mood-close');
    const count = Number(news.match(/\d+/)?.[0] ?? 0);
    const promised = news.includes('leave') ? -count : count;
    assert.equal(happiness < 30, promised < 0, news);
    await tab.run('audience.effects.running = []; audience.effects.paidOn = 0; game.receiveLateGifts()');
    const { gold, people } = await tab.run('stockBar.amounts()');
    const tax = await tab.run(`taxOf({ people: 400, happiness: ${happiness} })`); // unhappy people pay less
    assert.deepEqual([gold, people], [100 + tax - baked, 400 + promised]);
  }
});

test('the window always tells the rule of the evening, with the numbers of the rules', options, async () => {
  const tab = await page.open();
  await tab.run("goTo('asking')");
  await openWindow(tab);
  const text = await tab.run("document.querySelector('.mood-melt').textContent");
  const { average, everyEvening } = await tab.run('HAPPINESS_RULES');
  const most = await tab.run('MOST_USED_TO');
  const numbers = text.match(/\d+/g).map(Number);
  assert.deepEqual(numbers, [everyEvening, average, average, everyEvening, most]);
});

test('the other four numbers have a window, too', options, async () => {
  const tab = await page.open();
  await tab.run("goTo('asking')");
  await tab.run('audience.bakery.isOpen = true; audience.bakery.bought = { oven: 1, worker: 0, shelf: 0 }');
  await setAmounts(tab, { gold: -20, bread: 40, wood: 12000, people: 100, happiness: 50 });
  const examples = [
    ['gold', 'Gold', '−20', /pay 55 gold/, /owe up to 300/], ['bread', 'Bread', '40', /eat 20 loaves/, /Without bread your people get sad/],
    ['wood', 'Wood', '12.0K', /^$/, /^$/], ['people', 'People', '100', /8 new people/, /unhappy people leave/],
  ];
  for (const [key, title, amount, news, rule] of examples) {
    await tab.click(`[data-key="${key}"]`);
    const shown = await tab.run(`(() => {
      const dialog = document.querySelector('#goods-window');
      const textOf = (name) => dialog.querySelector(name).textContent;
      return { isOpen: dialog.open, title: textOf('h2'), amount: textOf('.goods-amount'), news: textOf('.goods-news'), rule: textOf('.goods-rule') };
    })()`);
    assert.equal(shown.isOpen, true, key);
    assert.deepEqual([shown.title, shown.amount], [title, amount]);
    assert.match(shown.news, news);
    assert.match(shown.rule, rule);
    await tab.until("document.querySelector('#goods-window').getAnimations({ subtree: true }).every(({ playState }) => playState === 'finished')");
    await tab.click('#goods-close');
  }
  assert.equal(await tab.run('game.decisions'), 0);
  assertNoProblems(tab);
});

test('the heart is sad, calm or happy', options, async () => {
  const tab = await page.open();
  const pictureAt = async (happiness) => {
    await setAmounts(tab, { happiness });
    return tab.run(`[document.querySelector('${COUNTER} img').src, document.querySelector('${COUNTER}').getAttribute('aria-label')]`);
  };
  const [sad, sadLabel] = await pictureAt(39);
  const [calm] = await pictureAt(40);
  const [stillCalm] = await pictureAt(59);
  const [happy] = await pictureAt(60);
  const [sadAgain] = await pictureAt(0);
  assert.equal(new Set([sad, calm, happy]).size, 3);
  assert.equal(calm, stillCalm);
  assert.equal(sad, sadAgain);
  assert.equal(sadLabel, 'Happiness: 39 of 100');
});

test('the keyboard opens and closes the window, and answers nobody meanwhile', options, async () => {
  const tab = await page.open();
  await tab.run("goTo('asking'); step(1); talkOver(); step(1)");
  await tab.run(`document.querySelector('${COUNTER}').focus()`);
  await pressKey(tab, 'Enter', 'Enter', '\r');
  assert.equal((await windowNow(tab)).isOpen, true);
  await pressKey(tab, 'a', 'KeyA', 'a');
  assert.equal(await tab.run('game.decisions'), 0);
  await tab.run("document.querySelector('#mood').close()");
  assert.equal(await tab.run(`document.activeElement === document.querySelector('${COUNTER}')`), true);
  assertNoProblems(tab);
});

for (const [name, size] of Object.entries(SIZES)) {
  test(`${name}: the counter can be hit, and everything in the window fits`, options, async () => {
    const tab = await page.open(size);
    await tab.run("goTo('asking'); step(1); talkOver()");
    await setAmounts(tab, { people: 88888, happiness: 20 });
    if (size.isPhone) await tapWithFinger(tab, COUNTER);
    else await tab.click(COUNTER);
    assert.equal((await windowNow(tab)).isOpen, true);
    const problems = await tab.run(`(() => {
      const dialog = document.querySelector('#mood');
      const frame = dialog.getBoundingClientRect();
      const parts = [...dialog.querySelectorAll('h2, button, p:not([hidden]), .mood-scale')];
      const outside = parts.filter((part) => {
        const { left, top, right, bottom } = part.getBoundingClientRect();
        return left < frame.left || top < frame.top || right > frame.right || bottom > frame.bottom;
      });
      const isOnScreen = frame.left >= 0 && frame.top >= 0 && frame.right <= innerWidth && frame.bottom <= innerHeight;
      const wordPage = dialog.querySelector('.mood-page');
      return { outside: outside.map((part) => part.className || part.tagName), isOnScreen, isScrolled: wordPage.scrollHeight > wordPage.clientHeight + 1, hasEmptyRest: frame.bottom - dialog.querySelector('.mood-melt').getBoundingClientRect().bottom > frame.height / 6 };
    })()`);
    assert.deepEqual(problems, { outside: [], isOnScreen: true, isScrolled: false, hasEmptyRest: false });
    if (folder) {
      for (const happiness of [20, 50, 85]) {
        await tab.run("document.querySelector('#mood').close()");
        await setAmounts(tab, { people: 240, happiness });
        if (happiness === 50) await tab.picture(`${folder}/hud-${name}.png`);
        await tab.run(`document.querySelector('${COUNTER}').click()`);
        await pause(700); // the window has opened
        await tab.picture(`${folder}/mood-${name}-${happiness}.png`);
      }
    }
    assertNoProblems(tab);
  });
}
