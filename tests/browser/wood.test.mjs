// The room of the lumber yard, and the bakery that has the same paper: when they are there, what the king makes and buys in them.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pause } from './browser.mjs';
import { assertNoProblems, options, SIZES, tapWithFinger, useBrowser, whenReady } from './realm-page.mjs';

const folder = process.env.PICTURES;
const page = useBrowser();
const RICH = { gold: 1000, wood: 200, bread: 100, people: 100, happiness: 60 };
const isSeen = (tab, selector) => tab.run(`document.querySelector('${selector}').offsetWidth > 0`);
const stockOf = (tab) => tab.run('stockBar.amounts()');

async function openTown(size, { language, place, bought = { cart: 0, axe: 0, cutter: 0 } } = {}) {
  const tab = await page.open(language ? { ...size, languages: language } : size);
  await tab.run(`goTo('asking'); audience.yard.unpack({ isOpen: true, bought: ${JSON.stringify(bought)} }); audience.bakery.isOpen = true; setStock(${JSON.stringify(RICH)})`);
  if (place) await enter(tab, place);
  return tab;
}

async function enter(tab, place) {
  await tab.until(`document.querySelector('#${place}-button').offsetWidth > 0 && !document.querySelector('#${place}-button').disabled`);
  await tab.click(`#${place}-button`);
  await tab.until(`places.now === '${place}'`);
}

const paperNow = (tab) => tab.run(`(() => {
  const paper = places.room.paper;
  const textOf = (node) => node?.textContent.trim();
  const rows = [...paper.querySelectorAll('.workshop-row')].map((row) => ({
    level: row.querySelectorAll('.is-reached').length, levels: row.querySelectorAll('.workshop-steps i').length, price: textOf(row.querySelector('.workshop-part')), canBuy: !row.querySelector('.workshop-part').disabled,
  }));
  return { title: textOf(paper.querySelector('h3')), left: textOf(paper.querySelector('.workshop-left b')), make: textOf(paper.querySelector('.workshop-make')), capacity: textOf(paper.querySelector('h4 b')), rows };
})()`);

test('there is no yard and no bakery until the woodcutter and the baker have got a yes', options, async () => {
  const tab = await page.open();
  await tab.run("goTo('asking')");
  assert.deepEqual([await isSeen(tab, '#yard-button'), await isSeen(tab, '#food-button')], [false, false]);
  const answerUntil = (founder) => tab.run(`(() => {
    for (let i = 0; i < 60; i += 1) {
      if (goTo('asking', 'summary') === 'summary') goOn();
      const { id } = game.queue.first.request;
      setStock({ gold: 500, wood: 100, people: 50, bread: 100, happiness: 60 });
      step(0.1);
      game.decide(id === '${founder}' ? true : !game.choice.canRefuse);
      if (id === '${founder}') return true;
    }
    return false;
  })()`);
  assert.equal(await answerUntil('founder-yard'), true);
  await tab.until("document.querySelector('#yard-button').offsetWidth > 0");
  assert.equal(await isSeen(tab, '#food-button'), false);
  assert.equal(await answerUntil('founder-bakery'), true);
  await tab.until("document.querySelector('#food-button').offsetWidth > 0");
  assertNoProblems(tab);
});

test('the king cuts as much as he wants, for one gold a log, and never more than the yard can cut in a day', options, async () => {
  const tab = await openTown(SIZES.wide, { place: 'yard' });
  assert.deepEqual(await paperNow(tab).then(({ title, left, capacity }) => [title, left, capacity]), ['Lumber yard', '10', '10']);
  await tab.run("{ const slider = document.querySelector('.place-yard .workshop-slider'); slider.value = 4; slider.dispatchEvent(new Event('input')); }");
  assert.match((await paperNow(tab)).make, /^Cut4 wood4 gold$/);
  await tab.click('.place-yard .workshop-make');
  const { gold, wood } = await stockOf(tab);
  assert.deepEqual([gold, wood], [RICH.gold - 4, RICH.wood + 4]);
  assert.equal((await paperNow(tab)).left, '6');
  await pause(500); // a double click cuts only once
  await tab.click('.place-yard .workshop-make');
  assert.equal((await stockOf(tab)).wood, RICH.wood + 10);
  const done = await paperNow(tab);
  assert.deepEqual([done.left, done.make], ['0', 'No more today']);
  assert.equal(await tab.run("document.querySelector('.place-yard .workshop-make').disabled"), true);
  assert.match(await tab.run("document.querySelector('.place-yard .secretary-words').textContent"), /Enough for today/);
  assertNoProblems(tab);
});

test('every part has five levels, costs gold and wood, and is seen in the forest', options, async () => {
  const tab = await openTown(SIZES.wide, { place: 'yard' });
  const before = await paperNow(tab);
  assert.deepEqual(before.rows.map(({ level, levels }) => [level, levels]), [[1, 5], [1, 5], [1, 5]]);
  assert.equal(before.rows[0].price, '120 gold30 wood');
  await tab.click('.place-yard .workshop-row:nth-of-type(1) .workshop-part');
  const { gold, wood } = await stockOf(tab);
  assert.deepEqual([gold, wood], [RICH.gold - 120, RICH.wood - 30]);
  const after = await paperNow(tab);
  assert.deepEqual([after.rows[0].level, after.capacity], [2, '20']);
  await tab.run('setStock({ gold: 100000, wood: 10000 }); places.room.showNumbers()');
  for (const row of [1, 2, 3]) {
    for (let level = (await paperNow(tab)).rows[row - 1].level; level < 5; level += 1) {
      await pause(500); // two presses at once buy only once
      await tab.click(`.place-yard .workshop-row:nth-of-type(${row}) .workshop-part`);
    }
  }
  const complete = await paperNow(tab);
  assert.deepEqual(complete.rows.map(({ level, price, canBuy }) => [level, price, canBuy]), [[5, 'All bought', false], [5, 'All bought', false], [5, 'All bought', false]]);
  assert.equal(complete.capacity, '160');
  await tab.until("places.room.cartLoad.crew === '5 5 97'"); // drawn with the next frame
  if (folder) await tab.picture(`${folder}/yard-complete.png`);
  assertNoProblems(tab);
});

test('a small yellow sign on the button says that something can be bought', options, async () => {
  const tab = await openTown(SIZES.wide);
  const signOf = () => tab.run("(({ dataset, ariaLabel }) => [dataset.count, ariaLabel])(document.querySelector('#yard-button'))");
  await tab.until("document.querySelector('#yard-button').dataset.count === '+'");
  assert.deepEqual(await signOf(), ['+', 'Lumber yard, it can grow']);
  assert.equal(await tab.run("getComputedStyle(document.querySelector('#yard-button'), '::after').backgroundColor"), 'rgb(252, 203, 66)');
  for (const amounts of [{ gold: 59 }, { gold: 1000, wood: 19 }]) {
    await tab.run(`setStock(${JSON.stringify(amounts)})`);
    await tab.until("document.querySelector('#yard-button').dataset.count === ''");
    assert.deepEqual(await signOf(), ['', 'Lumber yard']);
  }
  assertNoProblems(tab);
});

test('the keyboard is enough: the slider, the button of the cutting and the way back', options, async () => {
  const tab = await openTown(SIZES.wide, { place: 'yard' });
  await tab.run("document.querySelector('.place-yard .workshop-slider').focus()");
  await tab.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowLeft', code: 'ArrowLeft', windowsVirtualKeyCode: 37 });
  assert.match((await paperNow(tab)).make, /^Cut9 wood9 gold$/);
  await tab.run("document.querySelector('.place-yard .workshop-make').focus()");
  await tab.press('Enter');
  assert.equal((await stockOf(tab)).wood, RICH.wood + 9);
  await tab.press('Escape');
  await tab.until("places.now === 'hall'");
  await tab.until("document.activeElement.id === 'yard-button'");
  assertNoProblems(tab);
});

test('whoever wants less motion sees the forest standing still', options, async () => {
  const tab = await openTown(SIZES.wide, { bought: { cart: 2, axe: 2, cutter: 4 } });
  await tab.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await enter(tab, 'yard');
  const picture = () => tab.run("places.draw(); document.querySelector('#room').toDataURL().length + document.querySelector('#room').toDataURL().slice(-5000)");
  const first = await picture();
  await pause(600);
  assert.equal(await picture(), first);
  await tab.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
  await pause(600);
  assert.notEqual(await picture(), first);
  assertNoProblems(tab);
});

// Nothing may stand outside of its button or outside of the screen.
const tooLong = (tab) => tab.run(`[...document.querySelectorAll('.board-buttons span, .workshop-paper h3, .workshop-paper h4 span, .workshop-at-once > span, .workshop-left, .workshop-row p, .workshop-paper .face')].filter((node) => {
  const { left, right, width } = node.getBoundingClientRect();
  const around = node.parentElement.getBoundingClientRect();
  const isOutside = left < Math.max(0, around.left) - 1 || right > Math.min(innerWidth, around.right) + 1;
  return width > 0 && (isOutside || node.scrollWidth > node.clientWidth + 1);
}).map(({ textContent, className }) => className + ': ' + textContent)`);

test('everything has room on a phone, in every language', options, async () => {
  const problems = [];
  for (const [name, size] of Object.entries(SIZES)) {
    for (const language of ['en-US', 'es-ES', 'hu-HU', 'de-DE']) {
      const tab = await openTown(size, { language, bought: { cart: 3, axe: 3, cutter: 3 } });
      await tab.run('audience.bakery.bought = { oven: 5, worker: 5, shelf: 5 }'); // the longest prices
      await tab.until("document.querySelector('#yard-button').offsetWidth > 0 && document.querySelector('#food-button').offsetWidth > 0");
      problems.push(...(await tooLong(tab)).map((text) => `${name} hall ${language} ${text}`));
      for (const place of ['yard', 'food']) {
        await tab.run(`places.arrive('${place}')`);
        problems.push(...(await tooLong(tab)).map((text) => `${name} ${place} ${language} ${text}`));
        if (folder) await tab.picture(`${folder}/${place}-${name}-${language}.png`);
      }
      await tab.close();
    }
  }
  assert.deepEqual(problems, []);
});

test('a finger cuts wood on an upright phone', options, async () => {
  const tab = await openTown(SIZES.upright, { place: 'yard' });
  const high = await tab.run("document.querySelector('.place-yard .workshop-make').getBoundingClientRect().height");
  assert.ok(high >= 36, `the button is ${high} pixels high`);
  await tapWithFinger(tab, '.place-yard .workshop-make');
  assert.equal((await stockOf(tab)).wood, RICH.wood + 10);
  assertNoProblems(tab);
});

test('the bakery shows its prices in gold and in wood, and takes both', options, async () => {
  const tab = await openTown(SIZES.wide, { place: 'food' });
  const { title, rows } = await paperNow(tab);
  assert.deepEqual([title, rows[0].price], ['Bakery', '250 gold50 wood']);
  const headings = await tab.run("[...document.querySelectorAll('.place-food .workshop-paper h4')].map((head) => head.textContent)");
  const lastPart = await tab.run("document.querySelector('.place-food .workshop-paper').lastElementChild.className");
  assert.match(headings[0], /^Bread for tonight\d+$/);
  assert.equal(headings[1], 'The baker can make20');
  assert.equal(lastPart, 'workshop-at-once'); // he bakes by himself in the evening, so this comes last
  await tab.click('.place-food .workshop-row:nth-of-type(1) .workshop-part');
  const { gold, wood } = await stockOf(tab);
  assert.deepEqual([gold, wood], [RICH.gold - 250, RICH.wood - 50]);
  await tab.run('setStock({ gold: 5000, wood: 0 }); places.room.showNumbers()');
  assert.deepEqual((await paperNow(tab)).rows.map(({ canBuy }) => canBuy), [false, false, false]);
  assertNoProblems(tab);
});

// Which loops are on, and which of these files the page has asked for.
const ROOM_SOUNDS = ['music-forest', 'forest', 'music-bakery', 'kitchen', 'dough', 'oven'];
const loopsNow = (tab) => tab.run("[...sound.loops].filter(([, { isOn }]) => isOn).map(([name]) => name).sort()");
const askedFor = (tab) => tab.run(`${JSON.stringify(ROOM_SOUNDS)}.filter((name) => sound.loading.has(name) || sound.files.has(name))`);

test('the forest and the bakery have a music of their own, and it is loaded with the first visit', options, async () => {
  const tab = await openTown(SIZES.wide, { bought: { cart: 2, axe: 2, cutter: 4 } });
  await tab.click('#day');
  await tab.until("sound.context?.state === 'running' && sound.loops.get('music-day').isOn");
  assert.deepEqual(await askedFor(tab), []);
  await enter(tab, 'yard');
  await tab.until("sound.loops.get('music-forest')?.source?.loop && !sound.loops.get('music-day').isOn");
  assert.deepEqual(await loopsNow(tab), ['forest', 'music-forest']);
  assert.deepEqual(await askedFor(tab), ['music-forest', 'forest']);
  const round = await tab.run("(({ loopStart, loopEnd, buffer }) => [loopStart, loopEnd, buffer.duration])(sound.loops.get('music-forest').source)");
  assert.ok(round[0] > 0 && round[1] < round[2], 'the round lies inside of the file');
  await tab.press('Escape');
  await tab.until("places.now === 'hall'");
  await enter(tab, 'food');
  await tab.until("sound.loops.get('music-bakery')?.source?.loop && !sound.loops.get('music-forest').isOn && !sound.loops.get('music-day').isOn");
  assert.deepEqual(await loopsNow(tab), ['kitchen', 'music-bakery']);
  await tab.until("sound.buffers.has('dough') && sound.buffers.has('oven')");
  await tab.press('Escape');
  await tab.until("sound.loops.get('music-day').isOn && !sound.loops.get('music-bakery').isOn");
  assert.deepEqual(await loopsNow(tab), ['hall', 'music-day']);
  assertNoProblems(tab);
});

// Notes every sound of the work that is really given to the loudspeaker, with the clock of the room.
const LISTEN = `{
  window.heard = [];
  const usual = sound.playBuffer.bind(sound);
  sound.playBuffer = (buffer, ...rest) => {
    const [file] = [...sound.buffers].find(([, known]) => known === buffer);
    if (places.room) heard.push({ file, time: places.room.time });
    return usual(buffer, ...rest);
  };
}`;
const workHeard = (tab) => tab.run("heard.filter(({ file }) => ['chop', 'treefall', 'log1', 'dough', 'oven', 'sit'].includes(file))");

test('the axes and the bread are heard now and then, and not at all without motion or without sound', options, async () => {
  const tab = await openTown(SIZES.wide, { bought: { cart: 4, axe: 4, cutter: 4 } });
  await tab.run('audience.bakery.bought = { oven: 5, worker: 5, shelf: 5 }');
  await tab.click('#day');
  await tab.until("sound.context?.state === 'running' && ['chop', 'treefall', 'log1', 'sit'].every((name) => sound.buffers.has(name))");
  await tab.run(LISTEN);
  for (const place of ['yard', 'food']) {
    await tab.run('heard.length = 0');
    await enter(tab, place);
    await pause(9000);
    const heard = await workHeard(tab);
    const rests = heard.slice(1).map(({ time }, i) => time - heard[i].time);
    assert.ok(heard.length >= 2 && heard.length <= 6, `${place}: ${heard.length} sounds`);
    assert.ok(rests.every((rest) => rest >= 1.5), `${place}: ${rests}`);
    await tab.press('Escape');
    await tab.until("places.now === 'hall'");
  }
  await tab.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await tab.run('heard.length = 0');
  await enter(tab, 'yard');
  await pause(4000);
  assert.deepEqual(await workHeard(tab), []);
  await tab.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
  await tab.run('sound.setMuted(true); heard.length = 0');
  await pause(4000);
  assert.deepEqual(await workHeard(tab), []);
  assert.equal(await tab.run('sound.context.state'), 'suspended');
  assertNoProblems(tab);
});

test('whoever plays without sound loads nothing in these rooms', options, async () => {
  const tab = await openTown(SIZES.wide);
  await tab.run('sound.setMuted(true)');
  await tab.reload();
  await whenReady(tab);
  await tab.run("goTo('asking'); audience.yard.isOpen = true; audience.bakery.isOpen = true");
  for (const place of ['yard', 'food']) {
    await enter(tab, place);
    await pause(1500);
    await tab.press('Escape');
    await tab.until("places.now === 'hall'");
  }
  const files = await tab.run('[...sound.loading.keys(), ...sound.files.keys()]');
  const isQuiet = await tab.run('[...sound.loops.values()].every(({ isOn }) => !isOn)');
  assert.deepEqual([files, isQuiet], [[], true]);
  assertNoProblems(tab);
});
