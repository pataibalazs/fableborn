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
  await tab.until("places.now === 'deals' && !places.veil.isActive");
};
const leaveRoom = async (tab) => {
  await tab.click('#home');
  await tab.until("places.now === 'hall' && !places.veil.isActive");
};
const PAPERS = "[...document.querySelectorAll('.deal-list li')].map((paper) => paper.innerText)";
const firstNow = (tab) => tab.run('({ id: game.queue.first.request.id, words: game.queue.first.request.words, canRefuse: game.choice.canRefuse })');

// The first tap asks, the second one ends the deal.
async function endDeal(tab, button) {
  await tab.click(button);
  await pause(650);
  await tab.click(button);
}

test('nothing runs at first, and the board says so', options, async () => {
  const tab = await page.open();
  await tab.run("goTo('asking')");
  await openRoom(tab);
  assert.equal(await tab.run("document.querySelectorAll('.deal-list li').length"), 0);
  assert.equal(await tab.run("document.querySelector('.deal-empty').hidden"), false);
  assertNoProblems(tab);
});

test('an ended deal rests, its owner comes next and wants to sign again, and after a no it stays ended and costs nothing', options, async () => {
  const tab = await page.open();
  await tab.run('Object.keys(EATERS).forEach((id) => { delete EATERS[id]; })'); // an attacker keeps his place, and then the owner comes after him
  await tab.run(START);
  await tab.until("document.querySelector('#deals-button').dataset.count === '2'"); // written with the next frame
  await openRoom(tab);
  const papers = await tab.run(PAPERS);
  assert.match(papers[0], /Data center[^]*with Telon Pusk[^]*Since day 1[^]*every evening[^]*\+10[^]*−3[^]*End the deal/);
  assert.match(papers[1], /Night market[^]*with Shady Sid[^]*Since day 1[^]*\+25[^]*End the deal/);
  if (process.env.PICTURES) await tab.picture(`${process.env.PICTURES}/deals.png`);
  await tab.click('.deal-list li:first-child .deal-end');
  assert.match((await tab.run(PAPERS))[0], /Really end it\?/);
  await tab.click('.deal-list li:first-child .deal-end'); // the second half of a double click
  assert.equal(await tab.run("audience.effects.missionOf('telon-pusk').isStopping === undefined"), true);
  await tab.run('places.room.takeQuestionBack()'); // as after some seconds
  assert.match((await tab.run(PAPERS))[0], /End the deal/);
  await endDeal(tab, '.deal-list li:first-child .deal-end');
  assert.match((await tab.run(PAPERS))[0], /Over\. An angry visit is coming/);
  assert.equal(await tab.run("document.querySelector('.deal-end').disabled"), true);
  assert.match(await tab.run("document.querySelector('.secretary-words').textContent"), /Telon Pusk knows it/);
  await leaveRoom(tab);
  await tab.until("document.querySelector('#deals-button').dataset.count === '1'"); // the ended one does not count
  await openRoom(tab);
  assert.match(await tab.run("document.querySelector('.secretary-words').textContent"), /^One deal/);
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
  await tab.until("document.querySelector('#deals-button').dataset.count === '1'");
  await tab.run('finishDay(false)');
  assert.equal(await tab.run('game.decisions'), 7);
  assertNoProblems(tab);
});

test('the papers scroll, every one has its button, and nothing covers the secretary', options, async () => {
  const tab = await page.open();
  await tab.run(`goTo('asking'); setStock({ gold: 900, people: 30, happiness: 50 });
    ['telon-pusk', 'shady-sid', 'barnaby-bugg', 'adam-wondra', 'al-liance', 'zark-muckerberg', 'doctor-downside'].forEach((id) => audience.begin(audience.guestBook.requestOf(id), game.day)); places.update(1 / 20);`);
  await openRoom(tab);
  const seen = await tab.run(`(() => {
    const box = (node) => { const { left, right, top, bottom } = node.getBoundingClientRect(); return { left, right, top, bottom }; };
    const board = document.querySelector('.deal-board');
    const stage = document.querySelector('#room').getBoundingClientRect();
    const square = stage.width / VIEW.width;
    const desk = { left: stage.left + DEAL_DESK.x * square, right: stage.left + (DEAL_DESK.x + DEAL_DESK.width) * square, top: stage.top + (SECRETARY.footY - 28) * square, bottom: stage.bottom };
    const others = ['.deal-board', '.secretary-words', '#home', '.hud'].map((name) => box(document.querySelector(name)));
    const buttons = [...document.querySelectorAll('.deal-end')].map(box);
    return { desk, others, buttons, board: box(board), papers: document.querySelectorAll('.deal-list li').length, canScroll: board.scrollHeight > board.clientHeight + 50, isWide: board.scrollWidth > board.clientWidth };
  })()`);
  assert.deepEqual([seen.papers, seen.buttons.length, seen.canScroll, seen.isWide], [7, 7, true, false]);
  const isApart = (one, other) => one.right <= other.left + 1 || other.right <= one.left + 1 || one.bottom <= other.top + 1 || other.bottom <= one.top + 1;
  seen.others.forEach((other, i) => assert.ok(isApart(seen.desk, other), `${i} covers the secretary ${JSON.stringify([seen.desk, other])}`));
  seen.buttons.slice(0, 3).forEach(({ bottom }) => assert.ok(bottom <= seen.board.bottom, 'the first buttons are in sight at once'));
  await tab.run("document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))");
  await tab.until("document.querySelector('.deal-board').scrollTop > 50");
  assertNoProblems(tab);
});

// Brings a guest as the next one before the king.
const bring = (id) => `goTo('asking'); { const next = game.queue.visitors[1]; next.request = audience.guestBook.requestOf('${id}'); next.look = next.request.look; }
  game.decide(false); goTo('reacting'); goTo('asking'); talkOver();`;

for (const seller of ['timber-tom', 'crumbs']) {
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
  assert.deepEqual(await field(), { isOpen: true, value: '10', cost: '= 20', hasFocus: true });
  assert.equal(await tab.run('game.decisions'), before.decisions); // nothing is decided yet
  const type = (text) => tab.run(`{ const input = document.querySelector('.pieces input'); input.value = '${text}'; input.dispatchEvent(new Event('input')); }`);
  await type('99');
  assert.equal((await field()).value, '20'); // the king can borrow forty gold more
  await type('x');
  await tab.run('game.answer(true)');
  assert.equal(await tab.run('game.state'), 'asking'); // without a number nothing is bought
  await type('7');
  await pause(500); // the bubble stands still
  await tab.click('.pieces-more');
  assert.deepEqual([(await field()).value, (await field()).cost], ['8', '= 16']);
  await tab.run("document.querySelector('.pieces input').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))");
  await tab.until("game.state === 'reacting'");
  const after = await tab.run('({ ...stockBar.amounts(), decisions: game.decisions })');
  assert.deepEqual([after.gold - before.gold, after.wood - before.wood, after.decisions - before.decisions], [-16, 8, 1]);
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

test('two right guesses bring a fifth of the gold from the Dark One and are one decision, a wrong one ends it, with keys and buttons', options, async () => {
  const tab = await page.open();
  await tab.run(`goTo('asking'); setStock({ gold: 1000, happiness: 50 }); ${bring('the-dark-one')}`);
  const now = () => tab.run('({ gold: stockBar.amounts().gold, happiness: stockBar.amounts().happiness, decisions: game.decisions, state: game.state })');
  const before = await now();
  const buttons = () => tab.run("[...document.querySelectorAll('.answers .answer')].filter((button) => button.offsetWidth > 0).map((button) => button.querySelector('.face').textContent.trim())");
  const [firstAnswers, secondAnswers] = await tab.run('game.queue.first.request.questions.answers');
  assert.deepEqual(await buttons(), firstAnswers);
  await tab.run('game.answer(true); game.answer(false); audience.riddle.right.splice(0, 2, 1, 2)'); // a yes or a no is no answer to him
  assert.deepEqual(await now(), before);
  const press = (key) => tab.run(`document.dispatchEvent(new KeyboardEvent('keydown', { key: '${key}', bubbles: true }))`);
  await pause(1100); // the buttons need a calm moment
  await press('d');
  assert.deepEqual(await now(), before);
  await press('b');
  assert.deepEqual(await now(), before);
  assert.deepEqual(await buttons(), secondAnswers);
  assert.match(await tab.run("document.querySelector('.words').textContent"), /last question/);
  await press('3');
  assert.deepEqual(await now(), before, 'too soon after the first one');
  await pause(1100);
  await press('3');
  assert.deepEqual(await now(), { ...before, gold: before.gold + 200, decisions: before.decisions + 1, state: 'reacting' });
  await tab.run(bring('the-dark-one'));
  const again = await now();
  await tab.run('game.guess((audience.riddle.right[0] + 1) % 3)');
  const wrong = await now();
  assert.deepEqual([wrong.gold, wrong.happiness, wrong.decisions, wrong.state], [again.gold, again.happiness, again.decisions + 1, 'reacting']);
  assertNoProblems(tab);
});

test('an invention is shown only after its first evening, and the device that floats can be ended', options, async () => {
  const tab = await page.open();
  await tab.run(`goTo('asking'); setStock({ gold: 600, people: 30, happiness: 50 });
    ['professor-oops', 'doctor-downside'].forEach((id) => audience.begin(audience.guestBook.requestOf(id), game.day)); places.update(1 / 20);`);
  await tab.until("document.querySelector('#deals-button').dataset.count === '2'");
  await openRoom(tab);
  const rows = () => tab.run(PAPERS);
  const [secret, device] = await rows();
  assert.match(secret, /An invention[^]*we will see tonight/);
  assert.match(secret, /At once[^]*−60/);
  assert.match(device, /Floating machine[^]*until you end it[^]*Each time[^]*−15/);
  if (process.env.PICTURES) await tab.picture(`${process.env.PICTURES}/missions-more.png`);
  await endDeal(tab, '.deal-list li:last-child .deal-end');
  await leaveRoom(tab);
  await tab.run("game.decide(false); goTo('reacting'); goTo('asking')");
  assert.equal((await firstNow(tab)).id, 'stop-doctor-downside');
  await tab.run("game.decide(false); goTo('asking')");
  await tab.run('finishDay(false); goOn()');
  await openRoom(tab);
  const [known, ...others] = await rows();
  assert.deepEqual(others, []);
  assert.match(known, /9 more evenings/);
  assert.doesNotMatch(known, /An invention/);
  assert.match(known, /So far[^]*−|So far[^]*\+/);
  const sum = await tab.run('sumOfMission(audience.effects.missions[0])');
  const [mission] = await tab.run('audience.effects.missions');
  Object.entries(sum).forEach(([key, amount]) => assert.equal(amount, (mission.atOnce[key] ?? 0) + (mission.soFar[key] ?? 0)));
  assertNoProblems(tab);
});

test('with the last guest of the day the owner is the first one of tomorrow', options, async () => {
  const tab = await page.open();
  await tab.run(START);
  await tab.run("while (game.decisionsWanted - game.decisions > 1) { game.decide(false); goTo('asking'); }");
  // The secret group comes to a king with more than 600 gold, and one of them could stand before everybody else.
  await tab.run("game.stopMission('shady-sid'); finishDay(false); setStock({ gold: 500 }); Math.random = () => 0.99; goOn()"); // no attack by chance
  assert.equal((await firstNow(tab)).id, 'stop-shady-sid');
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
  assert.match((await tab.run(PAPERS))[0], /Close the mine/);
  await tab.click('.deal-end');
  assert.match((await tab.run(PAPERS))[0], /Eight people are inside! Close it\?/);
  if (process.env.PICTURES) await tab.picture(`${process.env.PICTURES}/close-mine.png`);
  assert.equal(await tab.run('stockBar.amounts().people'), 60, 'one tap closes nothing');
  await pause(650);
  await tab.click('.deal-end');
  assert.deepEqual(await tab.run('[stockBar.amounts().people, stockBar.amounts().happiness]'), [52, 40]);
  assert.match(await tab.run("document.querySelector('.secretary-words').textContent"), /did not come home/);
  if (process.env.PICTURES) await tab.picture(`${process.env.PICTURES}/closed-mine.png`);
  await endDeal(tab, '.deal-end');
  assert.equal(await tab.run('audience.effects.missionOf(MINE.guest) === undefined'), true, 'then the deal can be ended as well');
  assert.equal(await tab.run('stockBar.amounts().people'), 52);
  await leaveRoom(tab);
  assertNoProblems(tab);
});

test('a deal that is not paid says so on its card, and in the list when its picture is hidden', options, async () => {
  const tab = await page.open();
  await tab.run(`goTo('asking'); setStock({ gold: -200, people: 5, happiness: 50, bread: 50 });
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
      const board = document.querySelector('.place-deals .deal-board');
      board.scrollTop = board.scrollHeight;
      const { top, bottom } = [...board.querySelectorAll('.deal-end')].at(-1).getBoundingClientRect();
      return { top, bottom };
    })()`);
    assert.ok(button.top > 0 && button.bottom <= height, `${width} x ${height}: the button ends at ${button.bottom}`);
    assertNoProblems(tab);
  }
});
