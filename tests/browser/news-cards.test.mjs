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
const CAKE = 'Bridget got married! The cake had seven floors. He fell asleep on the third.';
const NUMBERS_OF_CAKE = /^Happiness \+\d$/; // what the evening brings, not what the king has paid already
const PARTY = /^The whole town danced until morning/;
// Two of them have something in the evening. The no and the home that Ben builds have no card of their own.
const FOUR = [['ben-the-carpenter', true], ['bridget-again', true], ['mister-burrows', false], ['sir-rave-of-the-crab', true]];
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
  await tab.run('LATE_STORIES.clear()'); // their cards have tests of their own
  const state = await tab.run(`playDay(${JSON.stringify(answers)})`);
  return { tab, state };
}

test('the numbers at the top grow when the card says what came in, and a skipped card is added as well', options, async () => {
  const NUMBERS = "[...stockBar.entries.values()].map(({ shown }) => shown)";
  const REAL = 'Object.values(stockBar.amounts())';
  const { tab } = await openDay(FOUR);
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
  const { tab, state } = await openDay(FOUR);
  assert.equal(state, 'news');
  assert.equal(await tab.run("document.querySelector('#news-title').textContent"), 'Day 1 is over');
  await tab.run('pass(2)');
  const first = await tab.run('card()');
  assert.deepEqual([first.state, first.words, first.dots], ['news', CAKE, 1]);
  assert.match(first.numbers.join(', '), NUMBERS_OF_CAKE);
  assert.match(await tab.run("document.querySelector('#announcer').textContent"), /^Day 1 is over\. Bridget Again\. Bridget got married.* Happiness \+/);
  await tab.clickAt({ x: 700, y: 740 }); // anywhere in the hall
  await tab.run('pass(2)');
  const second = await tab.run('card()');
  assert.match(second.words, PARTY);
  assert.deepEqual(second.numbers, ['Happiness +12']);
  await pause(ONE_MOMENT);
  await pressKey(tab, ' ', 'Space', ' ');
  const last = await tab.run('card()');
  assert.equal(last.words, 'What came in this evening');
  assert.ok(last.arrivals.includes('Ben the Carpenter|+1|3 more days'), last.arrivals.join(', '));
  assert.ok(!last.arrivals.some((row) => /Bridget|Rave/.test(row)), 'who has a card is not told twice');
  await pause(ONE_MOMENT);
  await pressKey(tab, 'Enter', 'Enter', '\r');
  assert.equal(await tab.run('game.state'), 'summary');
  const news = await tab.run("[...document.querySelectorAll('.news li')].map((line) => line.textContent)");
  assert.ok(!news.includes(CAKE), 'a card has told it already');
  const isAddedUp = await tab.run("STOCK_ITEMS.every(({ key }, i) => { const change = document.querySelectorAll('.summary-list .change')[i].textContent; return change === changeText(stockBar.amountOf(key) - game.morningStock[key]); })");
  assert.ok(isAddedUp);
  assertNoProblems(tab);
});

test('the numbers of a card grow from nothing, and nobody has to wait for them', options, async () => {
  const { tab } = await openDay(FOUR);
  assert.deepEqual((await tab.run('card()')).numbers, ['Happiness 0']);
  await tab.run('pass(0.65)');
  await tab.clickAt({ x: 700, y: 740 });
  assert.match((await tab.run('card()')).words, PARTY);
});

test('Escape or the small button skips the rest', options, async () => {
  for (const way of ['Escape', 'button']) {
    const { tab } = await openDay(FOUR);
    await tab.run('pass(1)');
    if (way === 'Escape') await pressKey(tab, 'Escape', 'Escape');
    else await tab.run("document.querySelector('#skip-news').click()");
    assert.equal(await tab.run('game.state'), 'summary', way);
    assert.equal(await tab.run("document.querySelector('#news-cards').classList.contains('is-open')"), false);
  }
});

test('a double click or a tap for the last guest does not turn a card', options, async () => {
  const { tab } = await openDay(FOUR);
  await tab.clickAt({ x: 700, y: 740 }); // the card has just come
  assert.equal((await tab.run('card()')).words, CAKE);
  await tab.run('pass(1)');
  await pause(ONE_MOMENT);
  await tab.run("document.querySelector('#next-news').click(); document.querySelector('#next-news').click();");
  assert.match((await tab.run('card()')).words, PARTY);
});

test('a day on which nothing waits for the evening still tells the tax and who has come, and then come the results', options, async () => {
  const { tab, state } = await openDay([]);
  assert.equal(state, 'news');
  await tab.run('pass(2)');
  const { words, arrivals } = await tab.run('card()');
  assert.equal(words, 'What came in this evening');
  assert.equal(arrivals[0], 'Taxes|+30|every day');
  assert.match(arrivals[1], /^Food for the people\|−\d+\|$/);
  assert.match(arrivals[2], /^New people\|\+\d+\|$/);
  assert.equal(await tab.run('newsCards.isLast'), true);
  await tab.run('game.nextNews()');
  assert.equal(await tab.run('game.state'), 'summary');
  assertNoProblems(tab);
});

const NUMBERS_AT_THE_TOP = "[...document.querySelectorAll('.stock-label b')].map((number) => number.textContent)";

test('a page that is closed during the news shows the same cards again, and nothing is paid twice', options, async () => {
  const { tab } = await openDay(FOUR);
  await tab.run('pass(1); saveKingdom()');
  const stock = await tab.run('stockBar.amounts()');
  const shownWithFirstCard = await tab.run(NUMBERS_AT_THE_TOP);
  await tab.run("document.querySelector('#next-news').click()");
  await reopen(tab);
  await tab.run(HELP);
  await tab.run("inTestTime(() => { for (let i = 0; i < 400 && game.state !== 'news'; i += 1) places.update(0.05); })");
  await tab.run('pass(2)');
  const first = await tab.run('card()');
  assert.deepEqual([first.state, first.words, first.dots], ['news', CAKE, 1]);
  assert.match(first.numbers.join(', '), NUMBERS_OF_CAKE);
  assert.deepEqual(await tab.run(NUMBERS_AT_THE_TOP), shownWithFirstCard, 'what the next cards tell is not in them yet');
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
  const firstTaxes = await tab.run("audience.effects.arrived.find(({ id }) => id === 'taxes').change.gold");
  assert.deepEqual([difference(paid, before, 'gold'), difference(paid, before, 'wood')], [firstTaxes + 9, 1]);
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
  assert.ok(taxes >= 20 && taxes <= 50, `${taxes} gold of ${people} people`);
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
  const { tab } = await openDay(FOUR);
  assert.ok(await tab.run('audience.effects.running.length') > 0);
  await tab.run('kingdomSave.startOver()');
  await reopen(tab);
  assert.deepEqual(await tab.run('audience.effects.pack()'), { running: [], paidOn: 0, arrived: [], heard: {}, metOn: {} });
});

test('without motion the numbers are there at once', options, async () => {
  const tab = await page.open();
  await tab.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await tab.run(HELP);
  await tab.run(`playDay(${JSON.stringify(FOUR)})`);
  const { numbers } = await tab.run('card()');
  assert.match(numbers.join(', '), NUMBERS_OF_CAKE);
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
    const { tab } = await openDay(FOUR, size, language);
    const count = await tab.run(`(() => {
      const ofVisits = [...audience.guestBook.guests.values()].flatMap(({ id, visits }) => visits.map(({ news }) => ({ id, words: news?.yes })));
      const ofLuck = Object.entries(LUCK).flatMap(([id, { good, bad, outcomes = [] }]) => [good, bad, ...outcomes].flatMap((side) => (side?.lines ?? []).map((words) => ({ id, words }))));
      const ofEvents = Object.entries(EVENING_EVENTS).flatMap(([id, { lines }]) => lines.map((words) => ({ id, words })));
      const own = [...ofVisits, ...ofLuck, ...ofEvents].filter(({ id, words }) => words && audience.personOf(id));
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
  assert.match((await tab.run('card()')).numbers.join(), /^Gold \+25/);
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
  const { tab } = await openDay(FOUR);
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
const IS_TITLE_LOW = `(() => {
  const boxOf = (selector) => document.querySelector(selector).getBoundingClientRect();
  const [title, picture, words] = ['.deal-title', '.news-guest canvas', '.news-words span'].map(boxOf);
  const isOnEdge = title.top < picture.bottom && title.bottom > picture.bottom;
  const coversLittle = picture.bottom - title.top < picture.height * 0.14;
  return isOnEdge && coversLittle && title.bottom <= words.top + 1;
})()`;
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
  const { tab } = await openDay(FOUR);
  const pictures = await tab.run(`Object.entries(OUTCOME_PICTURES).flatMap(([id, drawings]) => {
    const { look } = audience.personOf(id);
    const { outcomes = { good: 1, bad: 1 } } = LUCK[id] ?? {};
    const looks = ENVOYS.map((envoy) => envoy.look);
    const onlyOne = [ILLNESS[id] ? 'ill' : 'yes'];
    const withoutLuck = id === DIPLOMAT ? looks : onlyOne;
    const hasLuck = LUCK[id] !== undefined || id === MINE.guest; // the mine can fall in, and it can open again
    const ofTheMine = id === MINE.guest ? ['lost'] : []; // nobody helped
    const possible = hasLuck ? [...Object.keys(outcomes), ...ofTheMine] : withoutLuck;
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
    const { tab } = await openDay(FOUR, size, language);
    const count = await tab.run(`(() => {
      const linesOfLuck = Object.values(LUCK).flat().filter((luck) => luck && !luck.isAtOnce).flatMap(({ good, bad, outcomes = [good, bad] }) => outcomes.flatMap(({ lines }) => lines)); // some have one luck for each visit, and what happens at once is told in the hall
      const linesOfIllness = Object.values(ILLNESS).flatMap(({ lines }) => lines);
      const linesOfEvents = Object.values(EVENING_EVENTS).flatMap(({ lines }) => lines);
      const lines = [...linesOfLuck, ...linesOfIllness, ...linesOfEvents, ...Object.values(EVENING_LINES_OF_MISSIONS).flat(), ...[...INVENTIONS.good, ...INVENTIONS.bad].map(({ line }) => line), ...[...Object.values(DEAL_PICTURES), ...Object.values(INVENTION_PICTURES)].map(({ words }) => words), ...ENVOYS.map(({ announced }) => announced)];
      const longest = lines.filter(Boolean).sort((one, other) => translated(other).length - translated(one).length);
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
      if (i > 0) assert.ok(await tab.run(IS_TITLE_LOW), 'the title lies on the lower edge of the picture, above the words');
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
    const { tab } = await openDay(FOUR, size, language);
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
