// The news of the evening: one card after the other for the bigger decisions, then the results of the day.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pause } from './browser.mjs';
import { assertNoProblems, options, pressKey, reopen, SIZES, useBrowser, whenReady } from './realm-page.mjs';

const page = useBrowser();
const ONE_MOMENT = 450; // longer than a double click, see hall-input.js
const folder = process.env.REALM_PICTURES;
const LANGUAGE_IDS = ['en', 'es', 'hu', 'de'];
const SCREENS = Object.entries(SIZES).flatMap(([name, size]) => LANGUAGE_IDS.map((language) => [name, size, language]));
const BEN = 'Ben laid the first stone of a new home.';
const BENS_NUMBERS = /^Wood \u221212, Happiness \+\d$/; // his people come later
const THREE = [['ben-the-carpenter', true], ['mister-burrows', false], ['orlando-archwright', true]];
// The king gets the guests of a list, then only small wishes. The clock of the game only moves when a test wants it.
const HELP = `
  places.realUpdate = places.realUpdate ?? places.update;
  places.update = (delta) => { if (isTestTime) places.realUpdate(delta); };
  var isTestTime = false;
  var inTestTime = (action) => { isTestTime = true; try { return action(); } finally { isTestTime = false; } };
  var pass = (seconds) => inTestTime(() => step(seconds));
  var meet = (id, accepted) => {
    goTo('asking');
    const request = audience.introduce(audience.guestBook.requestOf(id));
    game.queue.first.request = request;
    game.queue.first.look = request.look;
    game.decide(accepted);
  };
  var playDay = (answers) => inTestTime(() => {
    goTo('asking');
    setStock({ gold: 900, bread: 90, wood: 90 });
    answers.forEach(([id, accepted]) => meet(id, accepted));
    while (!game.isDayOver) meet('marmalade', true);
    for (let i = 0; i < 400 && !['news', 'summary'].includes(game.state); i += 1) places.update(0.05);
    return game.state;
  });
  var card = () => ({
    state: game.state,
    words: document.querySelector('.news-words').textContent,
    numbers: [...document.querySelectorAll('.news-changes li')].map((item) => item.title + ' ' + item.textContent),
    arrivals: [...document.querySelectorAll('.news-arrivals:not([hidden]) li')].map((row) => [row.querySelector('.arrival-name').textContent, row.querySelector('.arrival-goods').textContent, row.querySelector('small').textContent].join('|')),
    dots: document.querySelectorAll('.news-dots .is-done').length,
  });
`;

async function openDay(answers, size, language = 'en') {
  const tab = await page.open(size);
  if (language !== 'en') {
    await tab.run(`localStorage.setItem('king-game-language', '${language}')`);
    await tab.reload();
    await whenReady(tab);
  }
  await tab.run(HELP);
  const state = await tab.run(`playDay(${JSON.stringify(answers)})`);
  return { tab, state };
}

test('the numbers at the top grow when the card says what came in, and a skipped card is added as well', options, async () => {
  const NUMBERS = "[...stockBar.entries.values()].map(({ shown }) => shown)";
  const REAL = 'Object.values(stockBar.amounts())';
  const { tab } = await openDay(THREE);
  await tab.run('goods.finish()');
  const before = await tab.run(NUMBERS);
  const real = await tab.run(REAL);
  assert.ok(real[0] - before[0] >= 20, 'the tax is there, but nobody has seen it');
  await tab.run('while (!newsCards.current.arrivals) game.nextNews();');
  assert.deepEqual(await tab.run(NUMBERS), real);
  const badges = await tab.run("[...document.querySelectorAll('.stock-change')].map(({ textContent }) => textContent)");
  assert.ok(badges.includes(`+${real[0] - before[0]}`), badges.join());
  await tab.run('game.skipNews(); game.goToSleep()');
  assert.equal(await tab.run('playDay([])'), 'news');
  await tab.run('game.skipNews()');
  assert.deepEqual(await tab.run(NUMBERS), await tab.run(REAL));
  assertNoProblems(tab);
});

test('after the last guest the cards come one after the other, then the results add everything up', options, async () => {
  const { tab, state } = await openDay(THREE);
  assert.equal(state, 'news');
  assert.equal(await tab.run("document.querySelector('#news-title').textContent"), 'Day 1 is over');
  await tab.run('pass(2)');
  const first = await tab.run('card()');
  assert.deepEqual([first.state, first.words, first.dots], ['news', BEN, 1]);
  assert.match(first.numbers.join(', '), BENS_NUMBERS);
  assert.match(await tab.run("document.querySelector('#announcer').textContent"), /^Day 1 is over\. Ben the Carpenter\. Ben laid .* Wood \u221212, Happiness \+/);
  await tab.clickAt({ x: 700, y: 740 }); // anywhere in the hall
  await tab.run('pass(2)');
  const second = await tab.run('card()');
  assert.match(second.words, /Mister Burrows turned right/);
  assert.deepEqual(second.numbers, ['Bread \u221210', 'Happiness \u22121']);
  await pause(ONE_MOMENT);
  await pressKey(tab, ' ', 'Space', ' ');
  assert.match((await tab.run('card()')).words, /A new tower/);
  await pressKey(tab, 'Enter', 'Enter', '\r');
  const last = await tab.run('card()');
  assert.equal(last.words, 'What came in this evening');
  assert.ok(last.arrivals.includes('Ben the Carpenter|+1|3 more days'), last.arrivals.join(', '));
  await pause(ONE_MOMENT);
  await pressKey(tab, 'Enter', 'Enter', '\r');
  assert.equal(await tab.run('game.state'), 'summary');
  const news = await tab.run("[...document.querySelectorAll('.news li')].map((line) => line.textContent)");
  assert.ok(!news.includes(BEN), 'a card has told it already');
  const isAddedUp = await tab.run("STOCK_ITEMS.every(({ key }, i) => { const change = document.querySelectorAll('.summary-list .change')[i].textContent; return change === changeText(stockBar.amountOf(key) - game.morningStock[key]); })");
  assert.ok(isAddedUp);
  assertNoProblems(tab);
});

test('the numbers of a card grow from nothing, and nobody has to wait for them', options, async () => {
  const { tab } = await openDay(THREE);
  assert.deepEqual((await tab.run('card()')).numbers, ['Wood 0', 'Happiness 0']);
  await tab.run('pass(0.65)');
  await tab.clickAt({ x: 700, y: 740 });
  assert.match((await tab.run('card()')).words, /Mister Burrows/);
});

test('Escape or the small button skips the rest, and the results still have its lines', options, async () => {
  for (const way of ['Escape', 'button']) {
    const { tab } = await openDay(THREE);
    await tab.run('pass(1)');
    if (way === 'Escape') await pressKey(tab, 'Escape', 'Escape');
    else await tab.run("document.querySelector('#skip-news').click()");
    assert.equal(await tab.run('game.state'), 'summary', way);
    assert.equal(await tab.run("document.querySelector('#news-cards').classList.contains('is-open')"), false);
    const news = await tab.run("[...document.querySelectorAll('.news li')].map((line) => line.textContent)");
    assert.ok(news.some((line) => line.startsWith('A new tower')), 'this card was not seen');
    assert.ok(!news.includes(BEN));
  }
});

test('a double click or a tap for the last guest does not turn a card', options, async () => {
  const { tab } = await openDay(THREE);
  await tab.clickAt({ x: 700, y: 740 }); // the card has just come
  assert.equal((await tab.run('card()')).words, BEN);
  await tab.run('pass(1)');
  await pause(ONE_MOMENT);
  await tab.run("document.querySelector('#next-news').click(); document.querySelector('#next-news').click();");
  assert.match((await tab.run('card()')).words, /Mister Burrows/);
});

test('a day without bigger decisions still tells the tax and who has come, and then come the results', options, async () => {
  const { tab, state } = await openDay([]);
  assert.equal(state, 'news');
  await tab.run('pass(2)');
  const { words, arrivals } = await tab.run('card()');
  assert.equal(words, 'What came in this evening');
  assert.equal(arrivals[0], 'Taxes|+30|every day');
  assert.match(arrivals[1], /^New people\|\+\d+\|$/);
  assert.equal(await tab.run('newsCards.isLast'), true);
  await tab.run('game.nextNews()');
  assert.equal(await tab.run('game.state'), 'summary');
  assertNoProblems(tab);
});

test('a page that is closed during the news shows the same cards again, and nothing is paid twice', options, async () => {
  const { tab } = await openDay(THREE);
  await tab.run('pass(1); saveKingdom()');
  const stock = await tab.run('stockBar.amounts()');
  await tab.run("document.querySelector('#next-news').click()");
  await reopen(tab);
  await tab.run(HELP);
  await tab.run("inTestTime(() => { for (let i = 0; i < 400 && game.state !== 'news'; i += 1) places.update(0.05); })");
  await tab.run('pass(2)');
  const first = await tab.run('card()');
  assert.deepEqual([first.state, first.words, first.dots], ['news', BEN, 1]);
  assert.match(first.numbers.join(', '), BENS_NUMBERS);
  const { gold, people } = await tab.run('stockBar.amounts()');
  assert.deepEqual([gold, people], [stock.gold, stock.people]);
  assertNoProblems(tab);
});

// ---- what comes later
const EVENING = "inTestTime(() => { for (let i = 0; i < 2000 && !['news', 'summary'].includes(game.state); i += 1) places.update(0.05); return game.state; })";
const AMOUNTS = 'stockBar.amounts()';
const difference = (after, before, key) => after[key] - before[key];

test('gold for a week: the king pays at once, a part comes every evening, and opening the evening again pays nothing', options, async () => {
  const { tab } = await openDay([]);
  await tab.run("inTestTime(() => { if (game.state === 'news') game.skipNews(); game.goToSleep(); goTo('asking'); meet('poppy-the-baker', true); audience.guestBook.morningGifts = { wood: 1 }; while (!game.isDayOver) { goTo('asking'); game.decide(!game.choice.canRefuse); } saveKingdom(); })");
  const before = await tab.run(AMOUNTS);
  assert.deepEqual(await tab.run("audience.effects.running.filter(({ id }) => id === 'poppy-the-baker')"), [{ id: 'poppy-the-baker', left: { gold: 60 }, evenings: 7 }]);
  await tab.run(EVENING);
  const paid = await tab.run(AMOUNTS);
  assert.deepEqual([difference(paid, before, 'gold'), difference(paid, before, 'wood')], [2 * before.people + 9, 1]);
  const rows = await tab.run("newsCards.cards.at(-1).arrivals.map(({ name, evenings }) => name + ' ' + evenings)");
  assert.ok(rows[0] === 'Taxes undefined' && rows.includes('Poppy the Baker 6') && rows.includes('Filbert Quicktail undefined'), rows.join(', '));
  for (const step of ['the cards', 'the results']) {
    if (step === 'the results') await tab.run('game.skipNews()');
    await tab.run('saveKingdom()');
    await reopen(tab);
    await tab.run(HELP);
    await tab.run(EVENING);
    assert.deepEqual(await tab.run(AMOUNTS), paid, step);
    assert.deepEqual(await tab.run("newsCards.cards.at(-1).arrivals.map(({ name, evenings }) => name + ' ' + evenings)"), rows, step);
  }
  await tab.run("inTestTime(() => { game.skipNews(); game.goToSleep(); })");
  await tab.run('saveKingdom()'); // in the night the next day is saved
  await reopen(tab);
  await tab.run(HELP);
  const morning = await tab.run(AMOUNTS);
  assert.equal(difference(morning, paid, 'gold'), 0, 'nothing comes in the morning');
  await tab.run("inTestTime(() => { while (!game.isDayOver) { goTo('asking'); setStock({ gold: 500 }); game.decide(false); } })");
  await tab.run(EVENING);
  const { people } = await tab.run(AMOUNTS);
  const taxes = await tab.run("audience.effects.arrived.find(({ id }) => id === 'taxes').change.gold");
  assert.ok(taxes >= 30 && taxes <= 50, `${taxes} gold of ${people} people`);
  assert.equal(difference(await tab.run(AMOUNTS), { gold: 500 }, 'gold'), taxes + 9);
  assertNoProblems(tab);
});

test('a small line in the bubble says that something comes later, without a number of goods', options, async () => {
  const tab = await page.open();
  await tab.run(HELP);
  const lineAfter = (id, accepted) => tab.run(`inTestTime(() => { goTo('asking'); setStock({ gold: 900, bread: 90, wood: 90 }); meet('${id}', ${accepted}); step(1); const line = document.querySelector('.comes-later'); return line.hidden ? null : { text: line.textContent, icons: line.querySelectorAll('img').length }; })`);
  assert.deepEqual(await lineAfter('poppy-the-baker', true), { text: 'for 7 days', icons: 1 });
  assert.deepEqual(await lineAfter('woody-the-woodcutter', true), { text: 'this evening', icons: 1 });
  assert.equal(await lineAfter('nell-turnipseed', false), null);
  assert.equal(await lineAfter('farmer-gus', true), null);
  assertNoProblems(tab);
});

test('starting over forgets what was still to come', options, async () => {
  const { tab } = await openDay(THREE);
  assert.ok(await tab.run('audience.effects.running.length') > 0);
  await tab.run('kingdomSave.startOver()');
  await reopen(tab);
  assert.deepEqual(await tab.run('audience.effects.pack()'), { running: [], paidOn: 0, arrived: [], heard: {} });
});

test('the taxes are a card as well, and the results do not say it again', options, async () => {
  const tab = await page.open();
  await tab.run(HELP);
  await tab.run("inTestTime(() => { goTo('asking'); setStock({ gold: -190 }); game.queue.first.request = realmRequest({ id: 'tax-collector' }); game.startAsking(); game.decide(true); while (!game.isDayOver) meet('marmalade', true); for (let i = 0; i < 400 && game.state !== 'news'; i += 1) places.update(0.05); step(2); })");
  const seen = await tab.run('card()');
  assert.ok(await tab.run(`REALM_WORDS.taxed.includes(${JSON.stringify(seen.words)})`), seen.words);
  assert.match(seen.numbers[0], /^Gold \+/);
  await tab.run("document.querySelector('#next-news').click()");
  const news = await tab.run("[...document.querySelectorAll('.news li')].map((line) => line.textContent)");
  assert.ok(!news.includes(seen.words));
});

test('without motion the numbers are there at once', options, async () => {
  const tab = await page.open();
  await tab.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await tab.run(HELP);
  await tab.run(`playDay(${JSON.stringify(THREE)})`);
  const { numbers } = await tab.run('card()');
  assert.match(numbers.join(', '), BENS_NUMBERS);
});

// ---- the look
const MEASURE = `(() => {
  const nodes = [...document.querySelectorAll('#news-title, .news-guest canvas, .news-words span, .news-changes li, .news-arrivals :is(canvas, .arrival-name, .arrival-goods, small), #next-news, .news-dots, #skip-news')];
  const boxOf = (node) => { const { left, right, top, bottom } = node.getBoundingClientRect(); return { name: node.id || node.className || node.textContent, left, right, top, bottom }; };
  return { frame: boxOf(document.querySelector('#news-cards')), parts: nodes.map(boxOf), screen: { width: innerWidth, height: innerHeight } };
})()`;
const isInside = (box, frame) => box.left >= frame.left && box.right <= frame.right && box.top >= frame.top && box.bottom <= frame.bottom;
const isApart = (one, other) => one.right <= other.left + 0.5 || other.right <= one.left + 0.5 || one.bottom <= other.top + 0.5 || other.bottom <= one.top + 0.5;

for (const [name, size, language] of SCREENS) {
  test(`${name}, ${language}: the longest sentences, the tallest and widest guests and four numbers fit, and the button never moves`, options, async () => {
    const { tab } = await openDay(THREE, size, language);
    const count = await tab.run(`(() => {
      const ofVisits = [...audience.guestBook.guests.values()].map(({ id, visits }) => [id, visits.map(({ news }) => news)]);
      const ofEnvoys = ENVOYS.map(({ news }) => [DIPLOMAT, [news]]);
      const all = [...Object.entries(NEWS_LINES), ...ofVisits, ...ofEnvoys];
      const own = all.flatMap(([id, visits]) => visits.filter(Boolean).flatMap(({ yes, no }) => [yes, no].filter(Boolean).map((words) => ({ id, words }))));
      const longest = own.sort((one, other) => translated(other.words).length - translated(one.words).length).slice(0, 5);
      const changes = [['gold', -500], ['wood', -20], ['people', -1234], ['happiness', -100]].map(([key, difference]) => ({ key, label: key, difference }));
      const ofLines = longest.map(({ id, words }) => ({ id, words }));
      const ofLooks = ['hattie-brimble', 'bram-and-little-bee', 'angry-villagers', 'dowager-augusta-billows', 'nibbles'].map((id) => ({ id, words: longest[0].words }));
      window.testCards = [...ofLines, ...ofLooks].map(({ id, words }) => { const { name, look } = audience.personOf(id); return { name, look, accepted: true, words, changes }; });
      newsCards.open(1, window.testCards, daySummary.sky);
      return window.testCards.length;
    })()`);
    const buttons = [];
    for (let i = 0; i < count; i += 1) {
      await tab.run('newsCards.update(3)');
      await pause(700);
      const { frame, parts, screen } = await tab.run(MEASURE);
      const shown = parts.filter(({ left, right }) => right > left);
      assert.ok(frame.left >= 0 && frame.right <= screen.width && frame.bottom <= screen.height, 'the window is on the screen');
      shown.forEach((box, at) => {
        assert.ok(isInside(box, frame), `${box.name} is in the window`);
        shown.slice(at + 1).forEach((other) => assert.ok(isApart(box, other), `card ${i}: ${box.name} and ${other.name}`));
      });
      buttons.push(Math.round(parts.find((part) => part.name === 'next-news').top));
      if (folder && i % 4 === 0) await tab.picture(`${folder}/card-${i}-${name}-${language}.png`);
      if (i < count - 1) await tab.run('newsCards.showNext()');
    }
    assert.equal(new Set(buttons).size, 1, `the button moved: ${buttons}`);
    assertNoProblems(tab);
  });
}

// ---- the pictures of the deals
const NEXT_EVENING = "inTestTime(() => { while (['news', 'summary'].includes(game.state)) { if (game.state === 'news') game.skipNews(); game.goToSleep(); goTo('asking'); } setStock({ gold: 900, happiness: 50 }); while (!game.isDayOver) { goTo('asking'); game.decide(false); } for (let i = 0; i < 2000 && !['news', 'summary'].includes(game.state); i += 1) places.update(0.05); })";
const DEAL_CARDS = 'newsCards.cards.filter(({ deal }) => deal).map(({ deal }) => deal.title)';
const LIST_OF_EVENING = 'newsCards.cards.flatMap(({ arrivals = [] }) => arrivals.map(({ name }) => name))';

test('a deal shows its picture right before the results, until the king switches it off, and again when it is signed again', options, async () => {
  const { tab } = await openDay([]);
  await tab.run("audience.begin(audience.guestBook.requestOf('telon-pusk'), game.day); audience.begin(audience.guestBook.requestOf('barnaby-bugg'), game.day)");
  await tab.run(NEXT_EVENING);
  assert.deepEqual(await tab.run(DEAL_CARDS), ['Data center', 'Beetle museum']);
  assert.ok(await tab.run('newsCards.cards.at(-1).deal !== undefined'), 'nothing comes between it and the results');
  await tab.run("inTestTime(() => { while (!newsCards.current.deal) game.nextNews(); step(2); })");
  assert.equal(await tab.run("document.querySelector('.deal-title b').textContent"), 'Data center');
  assert.match((await tab.run('card()')).numbers.join(), /^Gold \+20/);
  await pause(ONE_MOMENT);
  await tab.click('#hide-deal');
  assert.equal(await tab.run("document.querySelector('.deal-title b').textContent"), 'Beetle museum'); // and goes on at once
  assert.equal(await tab.run('document.activeElement.id'), 'next-news');
  await tab.run('step(1)');
  await tab.run(NEXT_EVENING);
  assert.deepEqual(await tab.run(DEAL_CARDS), ['Beetle museum']);
  assert.ok((await tab.run(LIST_OF_EVENING)).includes('Telon Pusk'), 'its gold is still in the list');
  await tab.run("audience.effects.askToStop('telon-pusk'); audience.effects.goOnWith('telon-pusk')");
  await tab.run(NEXT_EVENING);
  assert.deepEqual((await tab.run(DEAL_CARDS)).sort(), ['Beetle museum', 'Data center']);
  assertNoProblems(tab);
});

test('what happens only once has a picture, too, but nothing to switch off', options, async () => {
  const { tab } = await openDay(THREE);
  await tab.run("audience.begin(audience.guestBook.requestOf('glitchy-glenn'), game.day)");
  await tab.run(NEXT_EVENING);
  const isGlenn = "newsCards.current.deal?.title === 'A house for Glenn'";
  await tab.run(`while (!(${isGlenn}) && !newsCards.isLast) game.nextNews()`);
  assert.ok(await tab.run(isGlenn));
  assert.deepEqual(await tab.run("[Boolean(document.querySelector('.news-guest .deal-picture')), document.querySelector('#hide-deal').hidden, document.querySelector('.deal-title small').textContent]"), [true, true, '']);
  assertNoProblems(tab);
});

// What came of a yes, with a picture of its own.
const FIND_CARD_OF = (name) => `inTestTime(() => { while (newsCards.current.name !== '${name}' && !newsCards.isLast) game.nextNews(); step(2); })`;
const CARD_OF_OUTCOME = "({ name: newsCards.current.name, words: newsCards.current.words, hasPicture: Boolean(document.querySelector('.news-guest .deal-picture')), title: document.querySelector('.deal-title')?.textContent, canHide: !document.querySelector('#hide-deal').hidden })";
const ONLY_LUCK_TELLS = "var usualCards = game.cardsOfToday; game.cardsOfToday = () => []"; // nobody of today has a card

test('an outcome with a picture has a card like a one-time event, and without a picture the guest comes himself', options, async () => {
  const { tab } = await openDay([]);
  await tab.run(ONLY_LUCK_TELLS);
  const evening = async () => {
    await tab.run("audience.begin(audience.guestBook.requestOf('coughing-carl'), game.day)");
    await tab.run(NEXT_EVENING);
    await tab.run(FIND_CARD_OF('Coughing Carl'));
    return tab.run(CARD_OF_OUTCOME);
  };
  const withPicture = await evening();
  assert.match(withPicture.words, /died|dead/);
  assert.deepEqual([withPicture.name, withPicture.hasPicture, withPicture.title, withPicture.canHide], ['Coughing Carl', true, 'Coughing Carl', false]);
  await tab.run("delete OUTCOME_PICTURES['coughing-carl']");
  const without = await evening();
  assert.deepEqual([without.name, without.hasPicture, without.canHide], ['Coughing Carl', false, false]);
  assertNoProblems(tab);
});

test('what comes for certain has its picture on the card of the day, never a second card', options, async () => {
  const { tab } = await openDay([['bridget-again', true], ['sir-rave-of-the-crab', true], ['florian-holdstill', true]]);
  const cardsOf = (name) => tab.run(`newsCards.cards.filter((card) => card.name === '${name}').map(({ deal, words }) => [deal?.outcome ?? '', words])`);
  assert.deepEqual(await cardsOf('Bridget Again'), [['yes', 'Bridget got married! The cake had seven floors. He fell asleep on the third.']]);
  assert.equal((await cardsOf('Sir Rave of the Crab')).length, 1);
  assert.deepEqual((await cardsOf('Isabella Rose')).filter(([outcome]) => outcome), [], 'her hair is no wedding');
  const wedding = await tab.run("(() => { const { visits } = audience.guestBook.guests.get('florian-holdstill'); return [hasPictureOfYes({ id: 'florian-holdstill', ...visits[4] }), hasPictureOfYes({ id: 'florian-holdstill', ...visits[3] })]; })()");
  assert.deepEqual(wedding, [true, false]);
  await tab.run('pass(1); saveKingdom()');
  await reopen(tab);
  await tab.run(HELP);
  await tab.run("inTestTime(() => { for (let i = 0; i < 400 && game.state !== 'news'; i += 1) places.update(0.05); })");
  assert.equal(await tab.run("newsCards.cards.filter(({ deal }) => deal?.outcome === 'yes').length"), 2);
  assertNoProblems(tab);
});

test('every picture of an outcome belongs to one that can happen, can be drawn, and no two are the same', options, async () => {
  const { tab } = await openDay(THREE);
  const pictures = await tab.run(`Object.entries(OUTCOME_PICTURES).flatMap(([id, drawings]) => {
    const { look } = audience.personOf(id);
    const { outcomes = { good: 1, bad: 1 } } = LUCK[id] ?? {};
    const possible = LUCK[id] ? Object.keys(outcomes) : [ILLNESS[id] ? 'ill' : 'yes'];
    return Object.keys(drawings).map((outcome) => {
      const drawing = dealPicture({ id, look, title: id, outcome }).toDataURL();
      return { name: id + ' ' + outcome, isPossible: possible.includes(outcome), drawing };
    });
  })`);
  const impossible = pictures.filter(({ isPossible }) => !isPossible).map(({ name }) => name);
  const drawings = new Set(pictures.map(({ drawing }) => drawing));
  assert.ok(pictures.length > 0);
  assert.deepEqual(impossible, []);
  assert.equal(drawings.size, pictures.length);
  assertNoProblems(tab);
});

for (const [name, size, language] of SCREENS) {
  test(`${name}, ${language}: every picture of a deal fits with the longest sentence, and the button stays where it was`, options, async () => {
    const { tab } = await openDay(THREE, size, language);
    const count = await tab.run(`(() => {
      const linesOfLuck = Object.values(LUCK).flatMap(({ good, bad, outcomes = [good, bad] }) => outcomes.flatMap(({ lines }) => lines));
      const linesOfIllness = Object.values(ILLNESS).flatMap(({ lines }) => lines);
      const linesOfEvents = Object.values(EVENING_EVENTS).flatMap(({ lines }) => lines);
      const lines = [...linesOfLuck, ...linesOfIllness, ...linesOfEvents, ...Object.values(EVENING_LINES_OF_MISSIONS).flat(), ...[...INVENTIONS.good, ...INVENTIONS.bad].map(({ line }) => line), ...[...Object.values(DEAL_PICTURES), ...Object.values(INVENTION_PICTURES)].map(({ words }) => words), ...ENVOYS.map(({ announced }) => announced)];
      const longest = lines.sort((one, other) => translated(other).length - translated(one).length);
      const changes = [['gold', -500], ['happiness', -100]].map(([key, difference]) => ({ key, label: key, difference }));
      const deals = ['al-liance', 'zark-muckerberg', 'adam-wondra'].map((id) => ({ id, title: MISSIONS[id].title, evenings: 14 }));
      const cards = deals.map((deal, i) => { const { name, look } = audience.personOf(deal.id); return { name, look, accepted: true, words: longest[i], changes, deal: { ...deal, look } }; });
      const first = { ...audience.personOf('ben-the-carpenter'), accepted: true, words: 'Ben is here.', changes };
      newsCards.open(1, [first, ...cards], daySummary.sky);
      return cards.length + 1;
    })()`);
    const buttons = [];
    for (let i = 0; i < count; i += 1) {
      await tab.run('newsCards.update(3)');
      await pause(700);
      const { frame, parts } = await tab.run(MEASURE.replace('#skip-news', '#skip-news, #hide-deal'));
      const shown = parts.filter(({ left, right }) => right > left);
      assert.equal(shown.some((part) => part.name === 'hide-deal'), i > 0);
      shown.forEach((box, at) => {
        assert.ok(isInside(box, frame), `${box.name} is in the window`);
        shown.slice(at + 1).forEach((other) => assert.ok(isApart(box, other), `card ${i}: ${box.name} and ${other.name}`));
      });
      if (i > 0) assert.ok(await tab.run("document.querySelector('.deal-title').getBoundingClientRect().top >= document.querySelector('#news-title').getBoundingClientRect().bottom - 2"), 'the title is below the day');
      if (folder) await tab.picture(`${folder}/deal-${i}-${name}-${language}.png`);
      buttons.push(Math.round(parts.find((part) => part.name === 'next-news').top));
      if (i < count - 1) await tab.run('newsCards.showNext()');
    }
    assert.ok(Math.max(...buttons) - Math.min(...buttons) <= 1, `the button moved: ${buttons}`);
    assertNoProblems(tab);
  });
}

// More of them than there are rows, with long names and two kinds of goods.
const SHOW_ARRIVALS = `(() => {
  const ids = ['bram-and-little-bee', 'duchess-wilhelmina-of-highcone', 'dowager-augusta-billows', 'hollis-of-the-hollow-oak', 'ambassador-idris-sandrose', 'dame-tally-coffers', 'linus-hum'];
  const change = { gold: 120, people: 12 };
  const ofGuests = ids.map((id, i) => (i < 5 ? { id, change, evenings: 6 - i } : { id, change: { bread: 1 } }));
  const ofRealm = [{ id: 'taxes', change: { gold: 50 } }, { id: 'leavers', change: { people: -98765 }, evenings: 0 }];
  audience.effects.arrived = [...ofRealm, ...ofGuests];
  const [arrivals] = game.cardOfArrivals();
  const first = { ...audience.personOf('ben-the-carpenter'), accepted: true, words: 'Ben is here.', changes: [{ key: 'gold', label: 'Gold', difference: 5 }] };
  newsCards.open(1, [first, arrivals], daySummary.sky);
})()`;

for (const [name, size, language] of SCREENS) {
  test(`${name}, ${language}: everything that came in fits on one card, and the button stays where it was`, options, async () => {
    const { tab } = await openDay(THREE, size, language);
    await tab.run(SHOW_ARRIVALS);
    await pause(700);
    const before = await tab.run(MEASURE);
    await tab.run('newsCards.showNext()');
    await pause(1200);
    if (folder) await tab.picture(`${folder}/arrivals-${name}-${language}.png`);
    const { frame, parts } = await tab.run(MEASURE);
    const shown = parts.filter(({ left, right }) => right > left);
    shown.forEach((box, at) => {
      assert.ok(isInside(box, frame), `${box.name} is in the window`);
      shown.slice(at + 1).forEach((other) => assert.ok(isApart(box, other), `${box.name} and ${other.name}`));
    });
    const topOf = (measured) => Math.round(measured.parts.find((part) => part.name === 'next-news').top);
    const moved = Math.abs(topOf({ parts }) - topOf(before));
    assert.ok(moved <= 1, `the button moved from ${topOf(before)} to ${topOf({ parts })}`);
    const rows = await tab.run('card().arrivals');
    assert.equal(rows.length, 6);
    assert.match(rows[1], /98765/);
    const others = await tab.run("translated('4 others')");
    assert.equal(rows.at(-1), `${others}|+240+2+24|`);
    assertNoProblems(tab);
  });
}
