// Buttons that help and buttons that are easy to hit: missing bread from the bubble, a double click in the bakery, yes and no in the same
// place for everybody, and the row at the top on tablets and on a phone on its side.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pause } from './browser.mjs';
import { askFor, assertNoProblems, options, SIZES, tapWithFinger, useBrowser } from './realm-page.mjs';

const page = useBrowser();
const HUNGRY = { gold: 200, bread: 0, wood: 50, people: 20, happiness: 60 };
const WANTS_BREAD = { bread: -15, happiness: 5 };
const bubbleNow = (tab) => tab.run(`(() => {
  const button = document.querySelector('#bake-bread');
  return {
    isBakeShown: button.offsetWidth > 0,
    says: button.innerText.replace(/\\s+/g, ' ').trim(),
    isReasonShown: document.querySelector('#why-not').offsetWidth > 0,
    canAccept: document.querySelector('#accept').getAttribute('aria-disabled') === 'false',
    decisions: game.decisions,
    ...stockBar.amounts(),
  };
})()`);
const boxOf = (tab, selector) => tab.run(`(() => { const { left, top, right, bottom, width, height } = document.querySelector('${selector}').getBoundingClientRect(); return { left, top, right, bottom, width, height }; })()`);

for (const [name, size] of Object.entries(SIZES)) {
  test(`${name}: the baker makes the missing bread with one press, and then a yes is possible`, options, async () => {
    const tab = await page.open(size);
    await tab.run('audience.bakery.isOpen = true');
    await askFor(tab, WANTS_BREAD, HUNGRY);
    const asked = await bubbleNow(tab);
    assert.deepEqual([asked.isBakeShown, asked.isReasonShown, asked.canAccept], [true, false, false]);
    assert.match(asked.says, /^Bake 15.* 15/);
    if (size.isPhone) await tapWithFinger(tab, '#bake-bread');
    else await tab.click('#bake-bread');
    await pause(300);
    const baked = await bubbleNow(tab);
    assert.deepEqual([baked.bread, baked.gold], [15, 185]);
    assert.deepEqual([baked.isBakeShown, baked.canAccept, baked.decisions], [false, true, asked.decisions], 'nobody has got an answer yet');
    await pause(500);
    if (size.isPhone) await tapWithFinger(tab, '#accept');
    else await tab.click('#accept');
    const after = await bubbleNow(tab);
    assert.deepEqual([after.bread, after.decisions], [0, asked.decisions + 1]);
    assertNoProblems(tab);
  });
}

test('without gold for the flour the reason stands there as always', options, async () => {
  const tab = await page.open();
  await tab.run('audience.bakery.isOpen = true');
  await askFor(tab, WANTS_BREAD, { ...HUNGRY, gold: 3 });
  const { isBakeShown, isReasonShown } = await bubbleNow(tab);
  assert.deepEqual([isBakeShown, isReasonShown], [false, true]);
});

test('a double click in the bakery bakes once, and buys one level', options, async () => {
  const tab = await page.open();
  await tab.run("goTo('asking'); audience.bakery.isOpen = true; setStock({ gold: 900, wood: 500, people: 20, bread: 0 }); audience.bakery.bought = { oven: 2, worker: 0, shelf: 0 }; places.arrive('food'); step(4)");
  const twice = (selector) => tab.run(`document.querySelector('${selector}').click(); document.querySelector('${selector}').click()`);
  await tab.run("{ const slider = document.querySelector('.place-food .workshop-slider'); slider.value = 10; slider.dispatchEvent(new Event('input')); }");
  await twice('.place-food .workshop-make');
  assert.equal((await bubbleNow(tab)).bread, 10);
  await pause(500);
  await twice('.place-food .workshop-row:nth-of-type(2) .workshop-part');
  assert.equal(await tab.run('audience.bakery.bought.worker'), 1);
  await pause(500);
  await twice('.place-food .workshop-row:nth-of-type(2) .workshop-part');
  assert.equal(await tab.run('audience.bakery.bought.worker'), 2, 'later it counts again');
  assertNoProblems(tab);
});

test('a new place has a shining frame until the king goes there, and what is made there flies to the numbers', options, async () => {
  for (const size of [SIZES.wide, SIZES.upright]) {
    const tab = await page.open(size);
    await tab.run("goTo('asking'); setStock({ gold: 900, wood: 500, people: 20, bread: 0 }); audience.bakery.isOpen = true; audience.yard.isOpen = true; step(1)");
    const calling = () => tab.run("[...document.querySelectorAll('.is-calling')].map(({ id }) => id).join()");
    await tab.until("document.querySelectorAll('.is-calling').length === 2");
    assert.equal(await calling(), 'food-button,yard-button');
    for (const place of ['food', 'yard']) {
      await tab.run(`places.arrive('${place}'); step(1)`);
      await pause(500); // the second half of a double click makes nothing
      await tab.run(`document.querySelector('.place-${place} .workshop-make').click()`);
      assert.equal(await tab.run('goods.isBusy'), true, place);
      await tab.run('step(3)');
      assert.equal(await tab.run("goods.isBusy || [...stockBar.entries.values()].some(({ amount, shown }) => amount !== shown)"), false, 'and everything lands');
      const offsets = await tab.run(`[...document.querySelectorAll('.place-${place} .workshop-part .face')].map((face) => {
        const range = document.createRange();
        range.selectNodeContents(face.querySelector('.deal-change:last-child'));
        const box = face.getBoundingClientRect();
        const pictures = [...face.querySelectorAll('img')].map((image) => image.getBoundingClientRect().left);
        const right = Math.max(...[...face.querySelectorAll('.deal-change')].map((part) => { const texts = document.createRange(); texts.selectNode(part.childNodes[1]); return texts.getBoundingClientRect().right; }));
        return Math.abs(Math.min(...pictures) - box.left - (box.right - right)) / box.width;
      })`);
      assert.ok(offsets.every((offset) => offset < 0.1), `the prices are in the middle: ${offsets}`);
    }
    await tab.run("places.arrive('hall'); step(1)");
    await tab.until("document.querySelectorAll('.is-calling').length === 0");
    assertNoProblems(tab);
  }
});

test('yes and no stand in the middle of every bubble, equally large, and the mouse on one of them is on the same one in a wide bubble', options, async () => {
  for (const size of [SIZES.wide, SIZES.flat]) {
    const tab = await page.open(size);
    await askFor(tab, { gold: 5 }, HUNGRY);
    await tab.run("speechBubble.root.classList.remove('is-long')");
    const usual = [await boxOf(tab, '#accept'), await boxOf(tab, '#refuse')];
    await tab.run("speechBubble.root.classList.add('is-long')");
    await pause(400);
    const wide = [await boxOf(tab, '#accept'), await boxOf(tab, '#refuse')];
    const bubble = await boxOf(tab, '#bubble');
    const [yes, no] = wide;
    const besideYes = yes.left - bubble.left;
    const besideNo = bubble.right - no.right;
    assert.ok(Math.abs(besideYes - besideNo) < 1.5, `${besideYes} and ${besideNo}`);
    usual.forEach((button, i) => {
      const mouse = (button.left + button.right) / 2;
      const widthBefore = button.right - button.left;
      const widthNow = wide[i].right - wide[i].left;
      assert.ok(mouse > wide[i].left && mouse < wide[i].right, `${mouse} in ${JSON.stringify(wide[i])}`);
      assert.ok(Math.abs(widthBefore - widthNow) < 1 && Math.abs(button.height - wide[i].height) < 1);
    });
  }
});

const UPRIGHT = { mini: [375, 553], small: [360, 640], phone: [390, 844], tablet: [768, 1024], larger: [820, 1180], largest: [1024, 1366] };
for (const [name, [width, height]] of Object.entries(UPRIGHT)) {
  test(`${name}, upright: the day, all buttons at the top and at the foot, and the whole bubble are on the page`, options, async () => {
    const tab = await page.open({ width, height, isPhone: true });
    await tab.run('audience.bakery.isOpen = true; audience.yard.isOpen = true');
    await askFor(tab, WANTS_BREAD, HUNGRY);
    const outside = await tab.run(`[...document.querySelectorAll('.gear, .day, .stock-label, .answers .answer, #bubble')].filter((node) => node.offsetWidth > 0).filter((node) => {
      const { left, top, right, bottom } = node.getBoundingClientRect();
      return left < -1 || top < 0 || right > innerWidth + 1 || bottom > innerHeight;
    }).map((node) => node.id || node.className)`);
    assert.deepEqual(outside, []);
  });
}

test('on a phone on its side the buttons at the top are large enough and do not touch', options, async () => {
  for (const [width, height] of [[844, 390], [667, 375]]) {
    const tab = await page.open({ width, height, dots: 2, isPhone: true });
    await tab.run("goTo('asking'); step(1)");
    const row = await tab.run(`[...document.querySelectorAll('.gear:not(.deals-button)')].filter((node) => node.offsetWidth > 0).map((node) => { const { left, right, height } = node.getBoundingClientRect(); return { left, right, height }; }).sort((one, other) => one.left - other.left)`);
    assert.ok(row.length >= 3);
    row.forEach(({ left, right, height: high }) => assert.deepEqual([Math.round(right - left), Math.round(high)], [36, 36]));
    row.slice(1).forEach(({ left }, i) => assert.ok(left - row[i].right >= 7.5));
  }
});

test('after the end of the day no window promises what has come already, and there is no way to the bakery', options, async () => {
  const tab = await page.open();
  const newsOf = async (key) => {
    await tab.run(`document.querySelector('[data-key="${key}"]').click()`);
    const seen = await tab.run("(() => { const dialog = document.querySelector('dialog[open]'); const news = dialog.querySelector('.mood-news'); const way = dialog.querySelector('#goods-bakery'); const seen = [!news.hidden, way !== null && !way.hidden]; dialog.close(); return seen; })()");
    return seen;
  };
  await tab.run("audience.bakery.isOpen = true; goTo('asking')");
  assert.deepEqual([await newsOf('gold'), await newsOf('bread'), await newsOf('happiness')], [[true, false], [true, true], [true, false]]);
  await tab.run("places.arrive('food'); step(1)");
  assert.deepEqual(await newsOf('bread'), [true, false], 'he is there already');
  await tab.run("places.arrive('hall'); finishDay(false)");
  assert.deepEqual([await newsOf('gold'), await newsOf('bread'), await newsOf('people'), await newsOf('happiness')], [[false, false], [false, false], [false, false], [false, false]]);
  assertNoProblems(tab);
});

test('the way to switch off a picture stands in the corner, never where the way past the cards is', options, async () => {
  for (const size of Object.values(SIZES)) {
    const tab = await page.open(size);
    await tab.run("goTo('asking'); for (const id of ['shady-sid', 'telon-pusk']) audience.begin({ ...audience.guestBook.guests.get(id).visits[0], id }, game.day); { for (let i = 0; i < 4000 && game.state !== 'news'; i += 1) { if (game.state === 'announcing') game.goOn(); if (game.state === 'asking') game.decide(!game.choice.canRefuse); places.update(1 / 20); } }");
    await tab.run("Promise.all(document.querySelector('.news-cards').getAnimations().map((opening) => opening.finished)).then(() => true)"); // the window has risen to its place
    const skip = await boxOf(tab, '#skip-news');
    let seen = 0;
    for (let i = 0; i < 20; i += 1) {
      if (await tab.run("!document.querySelector('#hide-deal').hidden")) {
        const hide = await boxOf(tab, '#hide-deal');
        assert.ok(hide.right <= skip.left + 1, `${hide.right} and ${skip.left}`);
        seen += 1;
      }
      const now = await boxOf(tab, '#skip-news');
      assert.ok(Math.abs(now.left - skip.left) < 1, 'its place never moves');
      if (await tab.run('newsCards.isLast')) break;
      await tab.run('game.nextNews(); step(0.5)');
    }
    assert.ok(seen >= 2, `${seen} pictures`);
    assertNoProblems(tab);
  }
});

test('the hint and the short messages lie over no button of the hall', options, async () => {
  for (const [name, size] of Object.entries(SIZES)) {
    const tab = await page.open(size);
    await askFor(tab, { gold: 5 }, HUNGRY);
    const covered = await tab.run(`(() => {
      const hint = document.querySelector('#hurry-hint');
      hint.textContent = translated('In a hurry? Click on the floor!');
      hint.classList.add('is-open');
      const toast = document.querySelector('#toast');
      toast.textContent = translated('In a hurry? Click on the floor!');
      toast.style.cssText = 'opacity: 1; transform: translate(-50%, 0); transition: none;';
      const buttons = [...document.querySelectorAll('.gear, .answers .answer')].filter((node) => node.offsetWidth > 0);
      const isOver = (one, other) => one.left < other.right && other.left < one.right && one.top < other.bottom && other.top < one.bottom;
      return [hint, toast].flatMap((label) => buttons.filter((button) => isOver(label.getBoundingClientRect(), button.getBoundingClientRect())).map((button) => label.id + ' over ' + button.id));
    })()`);
    assert.deepEqual(covered, [], name);
  }
});

test('the window of the gold says how much less tax comes because the people are not happy', options, async () => {
  const tab = await page.open();
  await tab.run("goTo('asking'); setStock({ gold: 100, wood: 10, people: 300, happiness: 24, bread: 300 }); document.querySelector('[data-key=\"gold\"]').click()");
  const news = await tab.run("(() => { const line = document.querySelector('dialog[open] .mood-news'); return { words: line.innerText, hearts: line.querySelectorAll('canvas, img, svg').length }; })()");
  const [, now, full] = news.words.replace(/\s+/g, ' ').match(/(\d+).*?(\d+)/);
  assert.ok(Number(now) < Number(full), news.words);
  assert.ok(news.hearts >= 1);
  assertNoProblems(tab);
});
