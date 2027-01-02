// The hall in the real game: keys, a tap that skips waiting, the guests in the evening, and the row of buttons.
import assert from 'node:assert/strict';
import { after, afterEach, before, test } from 'node:test';
import { ONE_PRESS_DECIDES, CHROME, openBrowser, pause, startServer } from './browser.mjs';
import { openWindow } from './windows.mjs';

const options = { skip: CHROME ? false : 'no Chrome on this computer' };
const WIDE = { width: 1400, height: 788 };
const SIZES = [WIDE, { width: 390, height: 844, dots: 2, isPhone: true }, { width: 844, height: 390, dots: 2, isPhone: true }];
const GUESTS_A_DAY = 7;
const IS_READY = "typeof places === 'object' && document.querySelector('#day').textContent !== '' && !document.querySelector('#account').hidden";
// The clock of the game only moves when a test wants it.
const HELP = `
  ${ONE_PRESS_DECIDES}
  places.realUpdate = places.update;
  places.update = () => {};
  const step = (seconds) => { for (let i = 0; i < seconds * 20; i += 1) places.realUpdate(1 / 20); };
  const waitFor = (state) => { for (let i = 0; i < 1200 && game.state !== state; i += 1) { if (game.state === 'news') game.skipNews(); step(0.05); } return game.state; };
  const waitForGuest = () => { const state = waitFor('asking'); step(1); return state; };
  const playUntilEvening = (isYes) => {
    while (!game.isDayOver) {
      waitForGuest();
      stockBar.set({ ...stockBar.amounts(), gold: 5000, bread: 500, wood: 500, people: 100, happiness: 60 }); // so every yes can be paid
      game.decide(isYes(game.decisions));
    }
    return waitFor('summary');
  };
`;
const CAN_PAY = 'stockBar.set({ ...stockBar.amounts(), gold: 1000, wood: 100 })'; // the first guest is a surprise: he may want to build, and a debt calls Bill Overdue
const HALL = { x: 700, y: 740 }; // the floor, where nothing can be pressed
const ONE_MOMENT = 450; // longer than a double click, see hall-input.js
let browser;
let server;
let openTab = null;

before(async () => {
  if (!CHROME) return;
  browser = await openBrowser();
  server = await startServer((request) => {
    const { pathname, searchParams } = new URL(request.url, 'http://localhost');
    if (pathname === '/api/me') return { body: { loginReady: true, user: null } };
    return { body: { date: searchParams.get('date'), guests: null } };
  });
});
afterEach(async () => {
  await openTab?.send('Page.close').catch(() => {}); // a test may have closed it already
  openTab = null;
});
after(async () => {
  await browser?.close();
  server?.close();
});

async function whenReady(tab) {
  await tab.until(IS_READY);
  await tab.run(HELP);
}
async function openGame(size = WIDE) {
  const tab = await browser.newPage(size);
  openTab = tab;
  await tab.goTo(`${server.address}/play`);
  await whenReady(tab);
  return tab;
}
async function openAtGuest(size) {
  const tab = await openGame(size);
  await tab.run(CAN_PAY);
  assert.equal(await tab.run('waitForGuest()'), 'asking');
  await pause(ONE_MOMENT); // the buttons have sprung out
  return tab;
}
const stateOf = (tab) => tab.run('[game.state, game.decisions, game.today.map(({ accepted }) => accepted)]');
const placeOf = (tab, selector) => tab.run(`(() => {
  const { left, top, width, height } = document.querySelector('${selector}').getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
})()`);
const realProblems = (tab) => tab.problems.filter((text) => !text.includes('favicon'));

test('A accepts, D refuses, also as big letters, and once for one press', options, async () => {
  const tab = await openAtGuest();
  await tab.press('a', { times: 6 });
  assert.deepEqual(await stateOf(tab), ['reacting', 1, [true]]);
  await tab.run('waitForGuest()');
  await pause(ONE_MOMENT);
  await tab.press('d');
  await tab.press('a'); // too late, the guest has an answer
  assert.deepEqual(await stateOf(tab), ['reacting', 2, [true, false]]);
  await tab.run('waitForGuest()');
  await pause(ONE_MOMENT);
  await tab.run("document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'D', bubbles: true }))");
  assert.deepEqual(await stateOf(tab), ['reacting', 3, [true, false, false]]);
  assert.deepEqual(realProblems(tab), []);
});

test('a key that is held down since the last guest does not answer the next one', options, async () => {
  const tab = await openAtGuest();
  await tab.press('a');
  await tab.run('waitForGuest()');
  await pause(ONE_MOMENT);
  await tab.run("for (let i = 0; i < 9; i += 1) document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', repeat: true, bubbles: true }))");
  assert.deepEqual(await stateOf(tab), ['asking', 1, [true]]);
});

test('the keys do nothing in a window, in a field, with Ctrl, on the way or in another place', options, async () => {
  const tab = await openAtGuest();
  const untouched = ['asking', 0, []];
  for (const [button, dialog] of [['#gear', '#wardrobe'], ['#account', '.account-window']]) {
    await openWindow(tab, button, dialog);
    await pause(ONE_MOMENT);
    await tab.press('a');
    await tab.press('d');
    assert.deepEqual(await stateOf(tab), untouched, dialog);
    await tab.run("document.querySelector('dialog[open]').close()");
  }
  await pause(ONE_MOMENT);
  await tab.press('a', { withControl: true });
  assert.deepEqual(await stateOf(tab), untouched, 'with Ctrl');
  await tab.run("document.querySelector('.stage').insertAdjacentHTML('beforeend', '<input id=\"field\">'); document.querySelector('#field').focus()");
  await pause(ONE_MOMENT);
  await tab.press('a');
  await tab.press('d');
  assert.equal(await tab.run("document.querySelector('#field').value"), 'ad');
  assert.deepEqual(await stateOf(tab), untouched, 'in a field');
  await tab.run("document.querySelector('#field').remove(); places.go('quests'); step(0.2)");
  await pause(ONE_MOMENT);
  await tab.press('a');
  assert.deepEqual(await stateOf(tab), untouched, 'on the way');
  await tab.run('step(4)');
  await pause(ONE_MOMENT);
  assert.equal(await tab.run('places.isAway'), true);
  await tab.press('d');
  assert.deepEqual(await stateOf(tab), untouched, 'in another place');
});

test('the letters stand on the buttons for a mouse, not for a finger', options, async () => {
  const letters = "[...document.querySelectorAll('.answer-key')].filter((key) => key.offsetWidth > 0).map((key) => key.textContent)";
  const tab = await openAtGuest();
  if (await tab.run("matchMedia('(hover: hover) and (pointer: fine)').matches")) assert.deepEqual(await tab.run(letters), ['A', 'D']);
  await tab.send('Page.close');
  const phone = await openAtGuest(SIZES[1]);
  if (await phone.run("!matchMedia('(hover: hover) and (pointer: fine)').matches")) assert.deepEqual(await phone.run(letters), []);
});

test('a tap shows the whole sentence, and after an answer it brings the next guest', options, async () => {
  const tab = await openGame();
  await tab.run(CAN_PAY);
  await tab.run("waitFor('asking')");
  assert.ok(await tab.run('game.bubble.whatIsNext !== null && Boolean(game.bubble.whatIsNext)'));
  await tab.clickAt(HALL);
  assert.ok(await tab.run('!game.bubble.whatIsNext'), 'the sentence is whole');
  assert.deepEqual(await stateOf(tab), ['asking', 0, []]);
  await tab.run('step(1)');
  const [first, second] = await tab.run('game.queue.visitors.map(({ request }) => request.name)');
  await pause(ONE_MOMENT);
  await tab.click('#accept');
  assert.equal(await tab.run("game.queue.first.request.name"), first);
  const stockAfter = await tab.run('stockBar.amounts()');
  await tab.run('step(0.5)');
  await tab.run('game.wisdomLeft = null'); // some say one thing more after their thanks, and the next tap leads to that
  await tab.clickAt(HALL);
  assert.equal(await tab.run('game.queue.first.request.name'), second);
  const seconds = await tab.run("(() => { let i = 0; while (game.state !== 'asking' && i < 200) { step(0.05); i += 1; } return i / 20; })()");
  assert.ok(seconds < 1.2, `the next guest needed ${seconds} seconds`);
  await tab.run('step(4)');
  assert.deepEqual(await tab.run('stockBar.amounts()'), stockAfter);
  assert.deepEqual(await tab.run("[...document.querySelectorAll('.stock-label b')].map((node) => Number(node.textContent.replace('\u2212', '-')))"), Object.values(stockAfter));
  assert.deepEqual(realProblems(tab), []);
});

test('whoever has one more thought says it after a yes, and not after a no', options, async () => {
  for (const isYes of [true, false]) {
    const tab = await openAtGuest();
    await tab.run("Object.assign(game.queue.first.request, audience.guestBook.requestOf('a-quiet-stranger'), { look: game.queue.first.request.look })");
    const wisdom = 'The sun has no throne, and still everybody looks up at it.';
    await tab.run(`game.queue.first.request.wisdom = '${wisdom}'`);
    await tab.press(isYes ? 'a' : 'd');
    await tab.run('step(2.9)');
    await tab.run('step(1)');
    const words = await tab.run("document.querySelector('.words').textContent.trim()");
    assert.equal(words === wisdom, isYes);
    await tab.run('step(5)');
    assert.notEqual(await tab.run('game.state'), 'reacting');
    await tab.close();
  }
});

test('fast clicks on the same place never answer the next guest', options, async () => {
  const tab = await openAtGuest();
  const accept = await placeOf(tab, '#accept');
  await tab.clickAt(accept);
  await tab.clickAt(accept); // a double click
  await tab.clickAt(accept);
  assert.deepEqual(await stateOf(tab), ['reacting', 1, [true]], 'the thanks can still be read');
  await tab.run('step(0.7)'); // the buttons are gone, so this lands in the hall
  await pause(ONE_MOMENT);
  await tab.clickAt(HALL);
  await tab.run("waitFor('asking')");
  await pause(ONE_MOMENT);
  await tab.click('#accept'); // the buttons are just springing up
  assert.deepEqual(await stateOf(tab), ['asking', 1, [true]]);
});

test('impatient presses: the first ones may come too soon, but one of them counts', options, async () => {
  const tab = await openAtGuest();
  await tab.run('hallInput.lastPress = performance.now() / 1000'); // a press has just counted
  for (let i = 0; i < 6 && await tab.run('game.decisions') === 0; i += 1) {
    await tab.press('d');
    await pause(150); // never as long as the calm moment
  }
  assert.deepEqual(await stateOf(tab), ['reacting', 1, [false]]);
});

test('a mouse sees the names of the buttons and the numbers, a finger does not', options, async () => {
  const tab = await openAtGuest();
  const nameAt = (place, pointerType) => tab.run(`(() => {
    const thing = document.querySelector('${place}');
    thing.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: '${pointerType}' }));
    const plate = document.querySelector('.name-tip');
    const { left, right, top } = plate.getBoundingClientRect();
    const isInWindow = plate.hidden || (left >= 0 && right <= innerWidth && top >= 0);
    const lines = [...plate.childNodes].map(({ textContent }) => textContent);
    return [plate.hidden ? '' : lines.join(' / '), isInWindow];
  })()`);
  const names = { '#gear': 'Settings', '[data-key="wood"]': 'Wood / Your guests build things with it.', '[data-key="happiness"]': 'Happiness / Happy people bring new people every evening.', '.day-dots i': '0 of 7 decisions made' };
  for (const [place, name] of Object.entries(names)) {
    assert.deepEqual(await nameAt(place, 'mouse'), [name, true]);
    assert.deepEqual(await nameAt(place, 'touch'), ['', true]);
  }
  await nameAt('#gear', 'mouse');
  assert.deepEqual(await nameAt('#room', 'mouse'), ['', true]);
});

test('a message waits until the window in front of it is closed', options, async () => {
  const tab = await openAtGuest();
  const isShown = () => tab.run("document.getElementById('toast').classList.contains('is-open')");
  await tab.run("places.messages = []; places.announce('Hello'); settingsWindow.open(); step(20)");
  assert.equal(await isShown(), false);
  await tab.run("settingsWindow.dialog.close(); step(0.5)");
  assert.equal(await isShown(), true);
  await tab.run('settingsWindow.open(); step(20)');
  assert.equal(await isShown(), true, 'its time stands still');
  await tab.run('settingsWindow.dialog.close(); step(20)');
  assert.equal(await isShown(), false);
});

test('the light in the morning only comes when nothing is poorer', options, async () => {
  const tab = await openAtGuest();
  const before = { gold: 1, wood: 1, bread: 1 };
  const examples = [[{ gold: 2, wood: 1, bread: 1 }, true], [{ gold: 0, wood: 1, bread: 2 }, false], [{ gold: 0, wood: 1, bread: 1 }, false], [before, false]];
  for (const [levels, isBetter] of examples) {
    assert.equal(await tab.run(`isBetterHall(${JSON.stringify(levels)}, ${JSON.stringify(before)})`), isBetter);
  }
});

test('somebody who taps the hall without a pause gets every sentence at once and never answers', options, async () => {
  const tab = await openAtGuest();
  await tab.press('a');
  await tab.run('step(0.5)');
  const next = await tab.run('game.queue.visitors[1].request.name');
  for (let i = 0; i < 12; i += 1) {
    await tab.clickAt(HALL);
    await tab.run('step(0.25)');
  }
  assert.deepEqual(await stateOf(tab), ['asking', 1, [true]]);
  assert.equal(await tab.run('game.queue.first.request.name'), next);
  assert.ok(await tab.run('!game.bubble.whatIsNext'));
});

test('an impatient player who hammers on everything has seven guests a day, and the evening waits', options, async () => {
  const tab = await openAtGuest();
  await tab.run('stockBar.set({ ...stockBar.amounts(), gold: 5000, bread: 500, wood: 500, people: 100 })'); // he always presses Accept first, so he has to be able to pay
  for (let i = 0; i < 200 && await tab.run("game.state !== 'summary'"); i += 1) {
    const accept = await placeOf(tab, '#accept');
    await tab.clickAt(i % 2 === 0 ? accept : HALL);
    await tab.press('d');
    await tab.run('step(0.25)');
    if (i % 2 === 1) await pause(ONE_MOMENT);
  }
  const [state, decisions, answers] = await stateOf(tab);
  assert.equal(state, 'summary');
  assert.equal(decisions, GUESTS_A_DAY);
  assert.equal(answers.length, GUESTS_A_DAY);
  await tab.clickAt(HALL);
  await tab.press('Enter');
  await tab.press(' ');
  assert.equal(await tab.run('game.state'), 'summary');
});

test('in the evening space or Enter goes on, but not before the button is there', options, async () => {
  for (const key of [' ', 'Enter']) {
    const tab = await openGame();
    await tab.run('playUntilEvening(() => true)');
    assert.equal(await tab.run('document.activeElement.id'), 'next-day');
    await tab.press(key);
    assert.equal(await tab.run('game.state'), 'summary');
    await tab.run('step(5)');
    await pause(ONE_MOMENT);
    await tab.press(key);
    assert.equal(await tab.run('game.state'), 'night');
    assert.equal(await tab.run('game.day'), 1);
    await tab.run("waitFor('asking')");
    assert.deepEqual(await tab.run('[game.day, game.decisions, game.today.length]'), [2, 0, 0]);
    await tab.send('Page.close');
  }
  openTab = null;
});

test('a window in the evening gives the focus back to the button', options, async () => {
  const tab = await openGame();
  await tab.run('playUntilEvening(() => true); step(5)');
  await openWindow(tab, '#stock [data-key=wood]', '#goods-window');
  await tab.press('Enter'); // for the window
  await tab.run("document.querySelector('dialog[open]')?.close()");
  await tab.until("document.activeElement.id === 'next-day'", 2);
  assert.equal(await tab.run('game.state'), 'summary');
});

test("today's guests stand in the evening, and still do after loading again", options, async () => {
  const tab = await openGame();
  await tab.run('playUntilEvening((i) => i % 3 !== 1); saveKingdom()');
  const look = `({
    refused: [...document.querySelectorAll('.summary-guests canvas')].map((canvas) => canvas.classList.contains('is-refused')),
    text: document.querySelector('.summary-guests').getAttribute('aria-label'),
    mood: document.querySelector('.summary-mood').textContent,
  })`;
  const seen = await tab.run(look);
  assert.deepEqual(seen.refused, [false, true, false, false, true, false, false]);
  assert.equal(seen.mood, '5 went home happy, 2 did not.');
  await tab.reload();
  await whenReady(tab);
  assert.equal(await tab.run("waitFor('summary')"), 'summary');
  assert.deepEqual(await tab.run(look), seen);
  assert.deepEqual(realProblems(tab), []);
});

test('an evening that an older version has saved opens without the guests', options, async () => {
  const tab = await openGame();
  await tab.run('playUntilEvening(() => true); saveKingdom()');
  const saved = await tab.run("Object.keys(localStorage).find((key) => localStorage.getItem(key).includes('\"today\"'))");
  assert.ok(saved, 'the save has the guests');
  await tab.run('window.addEventListener("pagehide", (event) => event.stopImmediatePropagation(), { capture: true })');
  const old = await tab.run(`(() => { const { today, ...rest } = JSON.parse(localStorage.getItem('${saved}')); return JSON.stringify(rest); })()`);
  const before = `if (!sessionStorage.isOld) { sessionStorage.isOld = 1; localStorage.setItem('${saved}', ${JSON.stringify(old)}); }`;
  await tab.send('Page.addScriptToEvaluateOnNewDocument', { source: before });
  await tab.reload();
  await whenReady(tab);
  assert.equal(await tab.run("waitFor('summary')"), 'summary');
  assert.deepEqual(await tab.run("[game.day, game.decisions, document.querySelectorAll('.summary-guests canvas').length, document.querySelector('.summary-guests').hidden]"), [1, 7, 0, true]);
});

// Where nothing but the thing is drawn: the first and last column (0 to 11 is the body, facing right), the first and last row.
const CARRIED = {
  'odo-bigpumpkin': [14, 26, 28, 55], 'scarlet-the-pirate': [-8, -4, 36, 55], 'cole-digwell': [14, 16, 38, 55], 'sir-osbert-rustwick': [14, 16, 0, 55],
  'timber-tom': [13, 15, 30, 55], 'coughing-carl': [14, 19, 36, 55], 'brother-gabriel': [13, 18, 0, 55], 'ragnar-lothbrok': [13, 23, 34, 55],
  'telon-pusk': [-14, -3, 0, 55], 'adam-wondra': [16, 27, 0, 55], 'sven-sweatson': [13, 21, 41, 55], 'doctor-downside': [-10, -2, 41, 55],
  'goldie-the-wish-fish': [-5, 16, 0, 55], 'al-liance': [-4, -3, 0, 55], 'al-liance drummer': [18, 27, 36, 55], 'al-liance northerner': [17, 28, 0, 55],
};
test('whatever a guest carries is one piece in every step, hop and nod', options, async () => {
  const tab = await openGame();
  // Legs, body and head move apart. So a thing keeps its height when all its squares belong to one of them.
  const partsOfThings = await tab.run(`(() => {
    const partsIn = (sprite, [left, right, top, bottom], flipped) => {
      const wide = right - left + 1;
      const firstColumn = SPRITE.footX - 6 + left;
      const x = flipped ? SPRITE.width - firstColumn - wide : firstColumn;
      const isThere = ([, { context }]) => context.getImageData(x, top, wide, bottom - top + 1).data.some((value) => value > 0);
      const there = Object.entries(sprite).filter(isThere);
      return there.map(([part]) => part);
    };
    const poses = ['stand', ...STEP_DRAWINGS].map((legs) => ({ ...STANDING, legs }));
    return Object.entries(${JSON.stringify(CARRIED)}).map(([id, place]) => {
      const look = TODAYS_LOOKS[id] ?? audience.personOf(id).look;
      const parts = new Set();
      for (const pose of poses) for (const flipped of [false, true]) {
        const sprite = personSprite(look, pose, flipped, 1);
        const seen = partsIn(sprite, place, flipped);
        seen.forEach((part) => parts.add(part));
      }
      return [id, [...parts]];
    });
  })()`);
  partsOfThings.forEach(([id, parts]) => assert.equal(parts.length, 1, `${id}: ${parts}`));
  assert.deepEqual(realProblems(tab), []);
});

test('seven wide, tall or small guests fit under the button, on every screen', options, async () => {
  for (const size of SIZES) {
    const tab = await openGame(size);
    const rows = await tab.run(`(() => {
      const all = [...audience.guestBook.guests.values()];
      const sized = all.map(({ name, look }) => ({ name, look, accepted: true, canvas: eveningFigure({ look, accepted: true }) }));
      const by = (measure) => [...sized].sort((one, other) => other.canvas[measure] - one.canvas[measure]);
      const news = ['Nothing stopped the wind, and it flattened a wheat field.', 'The old kitchen is warm again. It is on the map now.', 'A stranger slept in the stable and left before dawn.', 'The signs are firewood now. It was a warm evening.'];
      playUntilEvening(() => true);
      const realm = ['tax-collector', 'angry-villagers'].map((id) => ({ ...audience.personOf(id), accepted: true }));
      const sevens = [[...realm, ...by('width').slice(0, 5)], by('width').slice(0, 7), by('height').slice(0, 7), by('height').slice(-7)];
      return sevens.map((guests) => {
        const keys = ['gold', 'bread', 'wood', 'people', 'happiness'];
        const results = keys.map((key) => ({ key, label: 'Happiness', amount: 4321, difference: -321 }));
        daySummary.open(3, results, guests, news);
        const box = (node) => node.getBoundingClientRect();
        const figures = [...document.querySelectorAll('.summary-guests canvas')].map(box);
        const outer = box(document.querySelector('.summary'));
        const button = document.querySelector('#next-day');
        const buttonBottom = outer.top + button.offsetTop + button.offsetHeight;
        return {
          count: figures.length, square: document.querySelector('.summary-guests canvas').offsetWidth / document.querySelector('.summary-guests canvas').width, width: Math.min(...figures.map(({ width }) => width)), buttonBottom,
          left: figures[0].left - outer.left, right: outer.right - figures[6].right, bottom: outer.bottom - figures[6].bottom,
          top: Math.min(...figures.map(({ top }) => top)),
        };
      });
    })()`);
    rows.forEach((row) => {
      const seen = JSON.stringify({ size, row });
      assert.equal(row.count, 7);
      assert.ok(row.square * (size.dots ?? 1) >= 2, seen); // still easy to recognise
      assert.ok(row.left > 0 && row.right > 0 && row.bottom > 0, seen);
      assert.ok(row.top >= row.buttonBottom - 0.5, seen);
    });
    await tab.send('Page.close');
  }
  openTab = null;
});

test('the account button stands in the row of the others, and nothing covers the row', options, async () => {
  const tab = await openAtGuest();
  const boxes = "['#gear', '#ranking-button', '#account', '#home', '.summary', '#deals-button'].map((name) => { const { left, top, right, bottom } = document.querySelector(name).getBoundingClientRect(); return { left, top, right, bottom }; })";
  const [gear, ranking, account, , , deals] = await tab.run(boxes);
  const row = [ranking, account, gear].filter(({ left, right }) => right > left); // the ranking can be hidden
  row.forEach(({ top }) => assert.equal(top, gear.top));
  const gaps = row.slice(1).map(({ left }, i) => left - row[i].right);
  gaps.forEach((gap) => assert.ok(Math.abs(gap - gaps[0]) < 1 && gap > 0, String(gaps)));
  assert.ok(deals.top > gear.bottom && deals.right > deals.left, 'the deals stand at the foot of the hall');
  await tab.run("places.go('quests'); step(4)");
  const home = (await tab.run(boxes))[3];
  await pause(800);
  assert.ok(home.right < account.left, 'the way to the throne stands beside it');
  await tab.run("places.go('hall'); step(4); playUntilEvening(() => false)");
  await pause(700);
  const summary = (await tab.run(boxes))[4];
  assert.ok(summary.top > gear.bottom, 'the evening window stands under the row');
});

test('nothing of the treasure is left', options, async () => {
  const tab = await openGame();
  assert.equal(await tab.run("[typeof drawTreasure, typeof buildTreasureLayer, 'treasure' in game.room].join()"), 'undefined,undefined,false');
});

test('the sound is a switch in the settings', options, async () => {
  const tab = await openGame();
  const read = () => tab.run("(() => { const button = document.querySelector('#sound'); return [sound.isMuted, button.innerText.trim(), button.getAttribute('aria-pressed')].join(); })()");
  assert.equal(await tab.run("document.querySelector('#sound').closest('dialog').id"), 'wardrobe');
  await tab.click('#gear');
  await pause(600);
  const before = await read();
  await tab.click('#sound');
  const after = await read();
  assert.deepEqual([before, after].sort(), ['false,On,true', 'true,Off,false']);
});
