// The room of the deals, and what happens after the king has ended one, in the real game.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pause } from './browser.mjs';
import { assertNoProblems, options, useBrowser } from './realm-page.mjs';

const page = useBrowser();
const START = `goTo('asking'); setStock({ gold: 600, people: 30, happiness: 50 });
  ['telon-pusk', 'shady-sid'].forEach((id) => { const [visit] = audience.guestBook.guests.get(id).visits; audience.begin({ ...visit, id }, game.day); });
  places.update(1 / 20);`;
const openRoom = async (tab) => {
  await tab.click('#deals-button');
  await tab.until("places.now === 'deals'");
};
const leaveRoom = async (tab) => {
  await tab.click('#home');
  await tab.until("places.now === 'hall'");
};
const SHEET = "document.querySelector('.deal-sheet').innerText";
const TILES = "[...document.querySelectorAll('.deal-tile')].map((tile) => tile.getAttribute('aria-label'))";
const BADGE = "document.querySelector('#deals-button').dataset.count";
const callDeal = (tab, id) => tab.click(`.deal-tile[data-deal="${id}"]`);
const firstNow = (tab) => tab.run('({ id: game.queue.first.request.id, words: game.queue.first.request.words, canRefuse: game.choice.canRefuse })');

async function openQuestion(tab) {
  await tab.click('.deal-leave');
  await tab.until("document.querySelector('.deal-question').open");
  await pause(300); // it springs open
}

// The button asks in a window, and only the answer there ends the deal.
async function endDeal(tab) {
  await openQuestion(tab);
  await tab.click('.deal-sure');
}

// Deals that run already: { id: level }.
const withDeals = (levels, amounts) => `goTo('asking'); setStock(${JSON.stringify({ gold: 600, people: 30, happiness: 50, ...amounts })});
  Object.entries(${JSON.stringify(levels)}).forEach(([id, level]) => { audience.begin(audience.guestBook.requestOf(id), game.day); audience.effects.missionOf(id).level = level; });
  setStock(${JSON.stringify(amounts)}); places.update(1 / 20);`;
const EIGHT_DEALS = { 'cole-digwell': 4, 'telon-pusk': 3, 'zark-muckerberg': 2, 'adam-wondra': 2, 'shady-sid': 3, 'barnaby-bugg': 1, 'doctor-downside': 1, 'al-liance': 1 };

test('nothing runs at first, and the board says so', options, async () => {
  const tab = await page.open();
  await tab.run("goTo('asking')");
  await openRoom(tab);
  assert.deepEqual(await tab.run(TILES), []);
  assert.match(await tab.run(SHEET), /No deals now/);
  await tab.press('ArrowRight');
  assertNoProblems(tab);
});

// Nobody takes the place of a founder or of an attacker, see withVisitorNext(). On this day all of them stay at home.
const ONLY_PLAIN_GUESTS = `game.queue.visitors.slice(1)
  .filter(({ request }) => isOfTheRealm(request) || isAttacker(request))
  .forEach((visitor) => { visitor.request = audience.guestBook.requestOf('timber-tom'); });`;

test('an ended deal rests, its owner comes next and wants to sign again, and after a no it stays ended and costs nothing', options, async () => {
  const tab = await page.open();
  await tab.run(START);
  await tab.run(ONLY_PLAIN_GUESTS);
  await openRoom(tab);
  assert.deepEqual(await tab.run(TILES), ['Data center, Level 1', 'Night market, Level 1']);
  assert.match(await tab.run(SHEET), /Data center[^]*What it brings each evening[^]*\+25[^]*\u22123[^]*End the deal/);
  await callDeal(tab, 'shady-sid');
  assert.match(await tab.run(SHEET), /Night market[^]*\+20[^]*End the deal/);
  await callDeal(tab, 'telon-pusk');
  await openQuestion(tab);
  assert.match(await tab.run("document.querySelector('.deal-question').innerText"), /Really end it\?[^]*Data center, each evening[^]*\u221225[^]*\+3/);
  if (process.env.PICTURES) await tab.picture(`${process.env.PICTURES}/end-deal.png`);
  await tab.click('.deal-stay');
  await tab.until("!document.querySelector('.deal-question').open");
  assert.equal(await tab.run("audience.effects.missionOf('telon-pusk').isStopping === undefined"), true);
  await endDeal(tab);
  assert.deepEqual(await tab.run(TILES), ['Data center, Level 1, Closed', 'Night market, Level 1']);
  assert.match(await tab.run(SHEET), /The owner is on the way to you[^]*Ended/);
  assert.equal(await tab.run("document.querySelector('button.deal-leave') === null && document.querySelector('.deal-grow').disabled"), true);
  await leaveRoom(tab);
  await tab.run("game.decide(false); goTo('reacting'); goTo('asking')");
  const angry = await firstNow(tab);
  assert.equal(angry.id, 'stop-telon-pusk');
  assert.match(angry.words, /Will you sign/);
  await tab.run("talkOver(); game.decide(true); goTo('asking')");
  assert.equal(await tab.run("audience.effects.missionOf('telon-pusk').isStopping === undefined"), true); // it goes on
  await tab.run("game.stopMission('telon-pusk'); game.decide(false); goTo('reacting'); goTo('asking')");
  assert.equal((await firstNow(tab)).id, 'stop-telon-pusk');
  const before = await tab.run('stockBar.amounts().gold');
  await tab.run("game.decide(false); goTo('asking')");
  assert.notEqual((await firstNow(tab)).id, 'stop-telon-pusk'); // nobody comes back for it
  assert.equal(await tab.run('stockBar.amounts().gold'), before);
  assert.equal(await tab.run("audience.effects.missionOf('telon-pusk') === undefined"), true);
  await tab.run('finishDay(false)');
  assert.equal(await tab.run('game.decisions'), 7);
  assertNoProblems(tab);
});

test('the king enlarges a deal, and the number on the button says how many can grow, until he has been there', options, async () => {
  const tab = await page.open();
  await tab.run(withDeals({ 'cole-digwell': 2, 'sven-sweatson': 1, 'shady-sid': 1 }, { gold: 420, wood: 130, people: 640, happiness: 50 }));
  await tab.until(`${BADGE} === '2'`);
  assert.equal(await tab.run("document.querySelector('#deals-button').getAttribute('aria-label')"), 'Deals, 2 can grow');
  await openRoom(tab);
  assert.deepEqual(await tab.run(TILES), ['Gold mine, Level 2', 'Sauna, Level 1, can grow', 'Night market, Level 1, can grow']);
  assert.match(await tab.run(SHEET), /^Sauna/, 'the first one that can grow is open');
  assert.equal(await tab.run("[...document.querySelectorAll('.deal-can-grow')].map((mark) => mark.parentElement.dataset.deal).join()"), 'shady-sid', 'no sign on the open tile');
  await tab.click('.deal-grow');
  assert.deepEqual(await tab.run("[audience.effects.missionOf('sven-sweatson').level, stockBar.amounts().gold, stockBar.amounts().wood]"), [2, 320, 80]);
  assert.match(await tab.run("document.querySelector('.deal-level.is-now').innerText"), /\+20[^]*\+2/);
  assert.match(await tab.run(SHEET), /Level 3 needs[^]*640 \/ 1000/);
  assert.equal(await tab.run("document.querySelector('.deal-grow').disabled"), true);
  await leaveRoom(tab);
  await tab.until(`${BADGE} === ''`); // he has just seen in there that another one can grow
  assertNoProblems(tab);
});

test('a level rests while the town is too small, and a sad town pays less', options, async () => {
  const tab = await page.open();
  await tab.run(withDeals({ 'cole-digwell': 3, 'doctor-downside': 1, 'al-liance': 1 }, { gold: 300, wood: 90, people: 940, happiness: 50 }));
  await openRoom(tab);
  assert.match(await tab.run(SHEET), /Level 3 rests now[^]*940 \/ 1000/);
  assert.match(await tab.run("document.querySelector('.deal-level.is-now').innerText"), /\+40/);
  await tab.run('setStock({ happiness: 20 }); places.room.write()');
  assert.match(await tab.run(SHEET), /Sad town: half the gold/);
  assert.match(await tab.run("document.querySelector('.deal-level.is-now').innerText"), /\+20/);
  await tab.run('setStock({ happiness: 5 }); places.room.write()');
  assert.match(await tab.run(SHEET), /Sad town: no gold/);
  await callDeal(tab, 'doctor-downside');
  assert.match(await tab.run(SHEET), /Floating machine[^]*What it costs each evening[^]*\u221215/);
  assert.equal(await tab.run("document.querySelector('.deal-grow') === null"), true, 'it has no levels');
  await callDeal(tab, 'al-liance');
  assert.match(await tab.run(SHEET), /Now and then a friend comes with a present/);
  assertNoProblems(tab);
});

test('the board with the keys: the arrows go from deal to deal, Escape takes only the question away', options, async () => {
  const tab = await page.open();
  await tab.run(withDeals({ 'cole-digwell': 1, 'shady-sid': 1 }, { gold: 10, wood: 10, people: 100, happiness: 50 }));
  await openRoom(tab);
  const inUse = () => tab.run('document.activeElement.dataset.part ?? document.activeElement.className');
  await tab.press('ArrowRight');
  assert.equal(await inUse(), 'shady-sid');
  await tab.press('ArrowRight');
  assert.equal(await inUse(), 'cole-digwell');
  await tab.run("document.querySelector('.deal-leave').focus()");
  await tab.press('Enter');
  await tab.until("document.querySelector('.deal-question').open");
  assert.equal(await inUse(), 'deal-stay', 'a slip ends nothing');
  await tab.press('Escape');
  await tab.until("!document.querySelector('.deal-question').open");
  assert.deepEqual([await inUse(), await tab.run('places.now'), await tab.run('audience.effects.workingMissions.length')], ['end', 'deals', 2]);
  assertNoProblems(tab);
});

test('with less motion everybody on the board stands still', options, async () => {
  const tab = await page.open();
  await tab.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await tab.run(withDeals({ 'cole-digwell': 1, 'shady-sid': 1 }, { gold: 900, wood: 90, people: 300, happiness: 50 }));
  await openRoom(tab);
  await callDeal(tab, 'shady-sid');
  const looks = "[...document.querySelectorAll('.deals-board canvas, #room')].map((canvas) => canvas.toDataURL()).join()";
  const first = await tab.run(looks);
  for (let i = 0; i < 12; i += 1) {
    await tab.run('places.update(0.4)');
    assert.ok(await tab.run(looks) === first, `something moved in step ${i}`);
  }
  assertNoProblems(tab);
});

test('up to ten deals hang on the board, everything on it is in its place, and nothing covers the secretary', options, async () => {
  const tab = await page.open();
  const BOXES = `(() => {
    const box = (node) => { const { left, right, top, bottom } = node.getBoundingClientRect(); return { left, right, top, bottom }; };
    const stage = document.querySelector('#room').getBoundingClientRect();
    const square = stage.width / VIEW.width;
    const clerk = { left: stage.left + CLERK.x * square, right: stage.left + (CLERK.x + CLERK.width) * square, top: stage.top + CLERK.y * square, bottom: stage.top + (CLERK.y + CLERK.height) * square };
    const others = ['.deal-scene', '.deal-tiles', '.deal-sheet', '#home', '.hud'].map((name) => box(document.querySelector(name)));
    const tiles = [...document.querySelectorAll('.deal-tile')].map((tile) => ({ tile: box(tile), owner: box(tile.querySelector('canvas')) }));
    const sheet = document.querySelector('.deal-sheet');
    return { clerk, others, tiles, isFull: sheet.scrollHeight > sheet.clientHeight + 1 };
  })()`;
  const isApart = (one, other) => one.right <= other.left + 1 || other.right <= one.left + 1 || one.bottom <= other.top + 1 || other.bottom <= one.top + 1;
  const middleOf = ({ left, right, top, bottom }) => [(left + right) / 2, (top + bottom) / 2];
  await tab.run(withDeals({ 'cole-digwell': 2, 'telon-pusk': 1 }, { gold: 900, wood: 900, people: 4200, happiness: 20 }));
  await openRoom(tab);
  const look = async (count, rows) => {
    const { clerk, others, tiles, isFull } = await tab.run(BOXES);
    const [scene, , sheet] = others;
    others.forEach((other, i) => assert.ok(isApart(clerk, other), `${i} covers the secretary ${JSON.stringify([clerk, other])}`));
    assert.deepEqual([tiles.length, new Set(tiles.map(({ tile }) => tile.top)).size, isFull], [count, rows, false]);
    assert.ok(Math.abs(scene.top - sheet.top) < 1 && Math.abs(tiles.at(-1).tile.bottom - sheet.bottom) < 1, 'both sides are equally high');
    tiles.forEach(({ tile, owner }) => {
      const [x] = middleOf(tile);
      const [ownerX] = middleOf(owner);
      assert.ok(Math.abs(x - ownerX) < 1, 'he stands in the middle');
      const ground = tile.bottom - owner.bottom;
      assert.ok(Math.abs(ground - (tiles[0].tile.bottom - tiles[0].owner.bottom)) < 1, 'all feet are on one line');
      assert.ok(owner.left > tile.left && owner.right < tile.right && owner.top > tile.top && owner.bottom < tile.bottom, 'nothing of him touches the edge');
    });
  };
  await look(2, 1);
  const begin = (levels) => tab.run(`Object.entries(${JSON.stringify(levels)}).forEach(([id, level]) => { if (!audience.effects.missionOf(id)) audience.begin(audience.guestBook.requestOf(id), game.day); audience.effects.missionOf(id).level = level; }); places.room.write()`);
  await begin(EIGHT_DEALS);
  await look(8, 2);
  if (process.env.PICTURES) await tab.picture(`${process.env.PICTURES}/deals.png`);
  await tab.run("['telon-pusk', 'zark-muckerberg'].forEach((id) => audience.effects.cutOff(id))"); // there is not enough power for ten
  await begin({ 'sven-sweatson': 1, 'baron-bubbles': 1 });
  await look(10, 2);
  await callDeal(tab, 'telon-pusk');
  assert.match(await tab.run("document.querySelector('.deal-scene').innerText"), /No power/);
  assert.match(await tab.run(SHEET), /The owner comes tomorrow/);
  assertNoProblems(tab);
});

// Brings a guest as the next one before the king.
const bring = (id) => `goTo('asking'); { const next = game.queue.visitors[1]; next.request = audience.guestBook.requestOf('${id}'); next.look = next.request.look; }
  game.decide(false); goTo('reacting'); goTo('asking'); talkOver();`;

for (const seller of ['timber-tom', 'lumber-jill']) {
  test(`${seller}: the key A opens the field with its number, and the letter is not written into it`, options, async () => {
    const tab = await page.open();
    await tab.run(`goTo('asking'); ${bring(seller)} setStock({ gold: 200, wood: 10, bread: 10 }); talkOver(); step(1);`);
    const valueNow = () => tab.run("document.querySelector('.pieces input').value");
    await tab.press('a');
    assert.equal(await tab.run("document.querySelector('.pieces').hidden"), false);
    assert.equal(await valueNow(), '10');
    await pause(500); // the bubble stands still
    await tab.press('Enter');
    await tab.until("game.state === 'reacting'");
    assertNoProblems(tab);
  });
}

test('the king says how many logs he wants, with the keys, the buttons and the field', options, async () => {
  const tab = await page.open();
  await tab.run(`goTo('asking'); ${bring('timber-tom')} setStock({ gold: -160, wood: 10 });`);
  const before = await tab.run('({ ...stockBar.amounts(), decisions: game.decisions })');
  await tab.run('game.answer(true)');
  const field = () => tab.run("({ isOpen: !document.querySelector('.pieces').hidden, value: document.querySelector('.pieces input').value, cost: document.querySelector('.pieces-cost').textContent.trim(), hasFocus: document.activeElement === document.querySelector('.pieces input') })");
  assert.deepEqual(await field(), { isOpen: true, value: '10', cost: '= 5', hasFocus: true });
  assert.equal(await tab.run('game.decisions'), before.decisions); // nothing is decided yet
  const type = (text) => tab.run(`{ const input = document.querySelector('.pieces input'); input.value = '${text}'; input.dispatchEvent(new Event('input')); }`);
  await type('299');
  assert.equal((await field()).value, '200'); // he has no more, and the king could borrow 140 gold
  await type('x');
  await tab.run('game.answer(true)');
  assert.equal(await tab.run('game.state'), 'asking'); // without a number nothing is bought
  await type('7');
  await pause(500); // the bubble stands still
  await tab.click('.pieces-more');
  assert.deepEqual([(await field()).value, (await field()).cost], ['8', '= 4']);
  await tab.run("document.querySelector('.pieces input').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))");
  await tab.until("game.state === 'reacting'");
  const after = await tab.run('({ ...stockBar.amounts(), decisions: game.decisions })');
  assert.deepEqual([after.gold - before.gold, after.wood - before.wood, after.decisions - before.decisions], [-4, 8, 1]);
  await tab.run("goTo('asking')");
  assert.equal((await field()).isOpen, false);
  assertNoProblems(tab);
});

test('the third button has the key S: the king flirts with Lumber Jill, F does nothing, and nobody else has that button', options, async () => {
  const tab = await page.open();
  await tab.run(`goTo('asking'); setStock({ gold: 100, wood: 10, happiness: 40 }); ${bring('lumber-jill')}`);
  const now = () => tab.run("({ gold: stockBar.amounts().gold, wood: stockBar.amounts().wood, happiness: stockBar.amounts().happiness, decisions: game.decisions, isThere: !document.querySelector('#third').hidden, button: [...document.querySelector('#third').children].map((part) => part.textContent.trim()).join(' '), keys: document.querySelector('#third').getAttribute('aria-keyshortcuts') })");
  const before = await now();
  assert.equal(before.isThere, true);
  await pause(1100); // the buttons need a calm moment
  assert.deepEqual([before.button, before.keys], ['Flirt S', 'S']);
  await tab.run("document.dispatchEvent(new KeyboardEvent('keydown', { key: 'f', bubbles: true }))");
  assert.equal(await tab.run('game.state'), 'asking');
  await tab.run("document.dispatchEvent(new KeyboardEvent('keydown', { key: 's', bubbles: true }))");
  await tab.until("game.state === 'reacting' && document.querySelector('.answers').hidden");
  assert.match(await tab.run("document.querySelector('.words').textContent"), /only work with wood/);
  assert.deepEqual(await now(), { ...before, happiness: before.happiness + 1, decisions: before.decisions + 1 });
  await tab.run(bring('timber-tom'));
  const next = await now();
  assert.equal(next.isThere, false);
  await tab.run("document.dispatchEvent(new KeyboardEvent('keydown', { key: 's', bubbles: true })); game.answerThird()");
  assert.equal(await tab.run('game.state'), 'asking');
  assertNoProblems(tab);
});

test('after a right guess the Dark One offers a small prize, a second right one brings the large one, and a wrong one ends it, with keys and buttons', options, async () => {
  const tab = await page.open();
  await tab.run(`goTo('asking'); setStock({ gold: 1000, happiness: 50 }); ${bring('the-dark-one')}`);
  const now = () => tab.run('({ gold: stockBar.amounts().gold, happiness: stockBar.amounts().happiness, decisions: game.decisions, state: game.state })');
  const before = await now();
  const buttons = () => tab.run("[...document.querySelectorAll('.answers .answer')].filter((button) => button.offsetWidth > 0).map((button) => button.querySelector('.face').textContent.trim())");
  const [firstAnswers, offered, secondAnswers] = await tab.run('game.queue.first.request.questions.answers');
  const doors = await tab.run("[...document.querySelectorAll('.door')].map((door) => door.getAttribute('aria-label'))");
  assert.deepEqual([await buttons(), doors], [[], firstAnswers], 'the first time the answers are doors, see doors.test.mjs');
  await tab.run('game.answer(true); game.answer(false); audience.riddle.right.splice(0, 2, 1, 2); game.queue.first.request.questions.right.splice(0, 3, 1, 1, 2)'); // a yes or a no is no answer to him
  assert.deepEqual(await now(), before);
  const press = (key) => tab.run(`document.dispatchEvent(new KeyboardEvent('keydown', { key: '${key}', bubbles: true }))`);
  await pause(1100); // the buttons need a calm moment
  await press('d');
  assert.deepEqual(await now(), before);
  await press('b');
  assert.deepEqual(await now(), before);
  await tab.run('step(3)'); // the door opens
  assert.deepEqual(await buttons(), offered);
  assert.match(await tab.run("document.querySelector('.words').textContent"), /Take \d+ gold and go/);
  await pause(1100);
  await press('b'); // the king plays on
  assert.deepEqual(await now(), before);
  await tab.run('talkOver()');
  assert.deepEqual(await buttons(), secondAnswers);
  await press('3');
  assert.deepEqual(await now(), before, 'too soon after the first one');
  await pause(1100);
  await press('3');
  assert.deepEqual(await now(), { ...before, gold: before.gold + 100, decisions: before.decisions + 1, state: 'reacting' }); // the large prize of a small village
  await tab.run(bring('the-dark-one'));
  const again = await now();
  await tab.run('game.guess((audience.riddle.right[0] + 1) % 3)');
  const wrong = await now();
  assert.deepEqual([wrong.gold, wrong.happiness, wrong.decisions, wrong.state], [again.gold, again.happiness, again.decisions + 1, 'reacting']);
  assertNoProblems(tab);
});

test('with the last guest of the day the owner is the first one of tomorrow', options, async () => {
  const tab = await page.open();
  await tab.run(START);
  await tab.run("while (game.decisionsWanted - game.decisions > 1) { game.decide(false); goTo('asking'); }");
  // The secret group comes to a king with more than 600 gold, and one of them could stand before everybody else.
  await tab.run("game.stopMission('shady-sid'); finishDay(false); setStock({ gold: 500 }); Math.random = () => 0.99; goOn()"); // no attack by chance
  const coming = await tab.run("game.queue.visitors.map(({ request }) => request.id).filter((id) => !(id in GUEST_SETTINGS.daysOfAttackers))"); // an attacker keeps his place
  assert.equal(coming[0], 'stop-shady-sid');
  assert.equal(await tab.run("finishDay(false).length"), 7);
  assertNoProblems(tab);
});

test('the mine can be closed while people are inside, and that costs them at once', options, async () => {
  const tab = await page.open();
  await tab.run(`goTo('asking'); setStock({ gold: 1200, wood: 100, people: 60, happiness: 50 });
    { const [visit] = audience.guestBook.guests.get(MINE.guest).visits; audience.begin({ ...visit, id: MINE.guest }, game.day); }
    Object.assign(audience.effects.missionOf(MINE.guest), { isCollapsed: true, isBuried: true, isAsking: true });
    places.update(1 / 20);`);
  await openRoom(tab);
  assert.match(await tab.run(SHEET), /The miners are inside![^]*Close the mine/);
  await openQuestion(tab);
  assert.match(await tab.run("document.querySelector('.deal-question').innerText"), /Really close the mine\?[^]*\u22128[^]*\u221220/);
  if (process.env.PICTURES) await tab.picture(`${process.env.PICTURES}/close-mine.png`);
  assert.equal(await tab.run('stockBar.amounts().people'), 60, 'the question closes nothing');
  await tab.click('.deal-sure');
  assert.deepEqual(await tab.run('[stockBar.amounts().people, stockBar.amounts().happiness]'), [52, 30]);
  assert.match(await tab.run(SHEET), /It brings nothing until you pay for the repair/);
  if (process.env.PICTURES) await tab.picture(`${process.env.PICTURES}/closed-mine.png`);
  await endDeal(tab);
  assert.equal(await tab.run('audience.effects.missionOf(MINE.guest) === undefined'), true, 'then the deal can be ended as well');
  assert.match(await tab.run(SHEET), /No deals now/);
  assert.equal(await tab.run('stockBar.amounts().people'), 52);
  await leaveRoom(tab);
  assertNoProblems(tab);
});

test('a deal that is not paid says so on its card, and in the list when its picture is hidden', options, async () => {
  const tab = await page.open();
  await tab.run(`goTo('asking'); setStock({ gold: -300, people: 5, happiness: 50, bread: 50 });
    ['barnaby-bugg', 'doctor-downside'].forEach((id) => { const [visit] = audience.guestBook.guests.get(id).visits; audience.begin({ ...visit, id }, game.day); });
    audience.effects.hidePicture('doctor-downside');
    audience.effects.endDay(game.day, stockBar.amounts(), []);`);
  const [card, ...others] = await tab.run('game.cardsOfDeals()');
  assert.equal(others.length, 0);
  assert.deepEqual([card.words, card.changes], ['There is not enough to pay for this. It rests tonight.', []]);
  await tab.run('newsCards.open(1, [...game.cardOfArrivals(), ...game.cardsOfDeals()], game.summary.sky)');
  const row = await tab.run("document.querySelector('.news-arrivals').innerText");
  assert.match(row, /Doctor Downside[^]*not paid, it rests/);
  if (process.env.PICTURES) await tab.picture(`${process.env.PICTURES}/unpaid-row.png`);
  await tab.run('newsCards.showNext()');
  assert.match(await tab.run("document.querySelector('#news-cards').innerText"), /not enough to pay for this/);
  await pause(900);
  if (process.env.PICTURES) await tab.picture(`${process.env.PICTURES}/unpaid-card.png`);
  assertNoProblems(tab);
});

test('on an upright phone the whole board can be seen, down to the button of the last deal', options, async () => {
  const words = "[...document.querySelectorAll('.toast, .messenger-line')].map((line) => { const { left, right } = line.getBoundingClientRect(); return [left, right]; })";
  for (const [width, height] of [[360, 668], [390, 664], [390, 844], [412, 915]]) {
    const tab = await page.open({ width, height, isPhone: true });
    await tab.run(START);
    await tab.run("document.querySelector('.toast').textContent = 'Neues Siegel in der Halle der Trophäen: Nein, nein und auch nein'");
    const [[left, right]] = await tab.run(words);
    assert.ok(left >= 0 && right <= width, `the line goes from ${left} to ${right} of ${width}`);
    await openRoom(tab);
    const button = await tab.run(`(() => {
      const board = document.querySelector('.deals-board');
      board.scrollTop = board.scrollHeight;
      const { top, bottom } = document.querySelector('.deal-leave').getBoundingClientRect();
      const home = document.querySelector('#home').getBoundingClientRect();
      const isWide = board.scrollWidth > board.clientWidth;
      return { top, bottom, homeTop: home.top, homeRight: home.right, boardTop: board.getBoundingClientRect().top, homeBottom: home.bottom, isWide };
    })()`);
    assert.ok(button.homeTop >= 0 && button.homeRight <= width && button.homeBottom <= button.boardTop && !button.isWide, JSON.stringify(button));
    assert.ok(button.top > 0 && button.bottom <= height, `${width} x ${height}: the button ends at ${button.bottom}`);
    assertNoProblems(tab);
  }
});
