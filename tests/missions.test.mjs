// Long missions: what they bring and cost every evening, and how the king gets rid of them.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadRules } from './realm/kingdom.mjs';
import { MONDAY, openPage, TUESDAY } from './open-page.mjs';

const run = loadRules();
const plain = (value) => JSON.parse(JSON.stringify(value));
const { guests } = run('new GuestBook()');
const MISSIONS = plain(run('MISSIONS'));
const START = { gold: 1000, bread: 50, wood: 50, people: 100, happiness: 50 };
// The sculptor is in no guest book: her story asks for her, see src/late/statues.js.
const statueOf = (id) => run('[...LATE_STORIES.values()]').find(({ face }) => face === id);
const visitsOf = (id) => guests.get(id)?.visits ?? [statueOf(id).requestOf({ visitorId: id, amounts: START })];
const requestOf = (id, visit = 0) => ({ ...visitsOf(id)[visit], id });

// So many evenings, or until nothing comes any more.
const LONG = 40;
function playEvenings(audience, most = LONG) {
  const evenings = [];
  let amounts = START;
  for (let day = 1; day <= most && audience.effects.running.length > 0; day += 1) {
    const after = plain(audience.effects.endDay(day, amounts, []));
    evenings.push({ gold: after.gold - amounts.gold, happiness: after.happiness - amounts.happiness, people: after.people - amounts.people });
    amounts = { ...after, happiness: START.happiness }; // far from both ends
  }
  return evenings;
}

test('every deal goes on until the king ends it, and brings and costs the same on each evening', () => {
  const open = Object.entries(MISSIONS).filter(([, { isInvention }]) => !isInvention);
  assert.ok(open.every(([, { isOpen }]) => isOpen));
  const alwaysTheSame = open.filter(([id, { mostGold }]) => !mostGold && id !== 'cole-digwell'); // the mine can fall in
  assert.ok(alwaysTheSame.length >= 6);
  alwaysTheSame.forEach(([id, { everyEvening }]) => {
    const { gold = 0, happiness = 0 } = everyEvening;
    visitsOf(id).forEach((_, visit) => {
      const audience = run('new Audience()');
      audience.begin(requestOf(id, visit), 1);
      const played = playEvenings(audience);
      assert.deepEqual(played, Array.from({ length: LONG }, () => ({ gold, happiness, people: 0 })), id);
      audience.effects.stop(id);
      assert.deepEqual(playEvenings(audience), []);
    });
  });
});

test('the boulder bar brings 10 to 15 gold and a little happiness every evening, and the save knows how the next one will go', async () => {
  const page = await openPage();
  const { effects } = page.audience;
  page.audience.begin(requestOf('adam-wondra'), 1);
  const [{ ahead, left }] = plain(effects.running);
  assert.deepEqual([ahead.length, left], [1, {}]);
  const { audience } = await openPage({ saved: page.save() });
  assert.deepEqual(plain(audience.effects.running), plain(effects.running));
  const played = playEvenings(audience);
  assert.equal(played.length, LONG);
  assert.equal(played[0].gold, ahead[0].gold);
  assert.ok(played.every(({ gold, happiness }) => gold >= 10 && gold <= 15 && happiness === 1));
  assert.ok(new Set(played.map(({ gold }) => gold)).size > 1, 'not every evening is the same');
});

test('a deal of an older kingdom that would have ended goes on, with the numbers of today and the days that it has had', async () => {
  const page = await openPage();
  const saved = page.save();
  const old = { isMission: true, atOnce: { happiness: -8 }, soFar: { gold: 60 } };
  const running = [
    { ...old, id: 'shady-sid', left: { gold: 60 }, evenings: 2 },
    { ...old, id: 'telon-pusk', left: { gold: 125 }, evenings: 5, cost: { happiness: -3 }, isQuiet: true },
    { ...old, id: 'barnaby-bugg', left: { happiness: 6 }, evenings: 3, cost: { gold: -10 }, isStopping: true },
    { ...old, id: 'adam-wondra', left: { gold: 70 }, evenings: 3, nights: 'gbg', goodNight: { gold: 35 }, badNight: { gold: -15, happiness: -1 } },
  ];
  saved.effects.running.push(...running);
  saved.queue[1] = { id: 'stop-barnaby-bugg' }; // whose deal rests is on his way
  saved.effects.arrived.push({ id: 'shady-sid', isDeal: true, change: { gold: 30 }, evenings: 2 });
  const { audience } = await openPage({ saved });
  const deals = plain(audience.effects.running);
  assert.ok(deals.every(({ isOpen, left }) => isOpen && Object.keys(left).length === 0));
  assert.deepEqual(deals.map(({ lived }) => lived), [2, 9, 9, 9]);
  assert.deepEqual(deals.map(({ cost }) => cost), [{ gold: 20, happiness: -3 }, { gold: 25, happiness: -3 }, { gold: -3, happiness: 4 }, undefined]);
  assert.deepEqual([deals[1].isQuiet, deals[2].isStopping, deals[3].nights, deals[3].ahead.length], [true, true, undefined, 1]);
  assert.ok(deals.every(({ soFar, atOnce }) => soFar.gold === 60 && atOnce.happiness === -8));
  assert.equal('evenings' in plain(audience.effects.arrived).at(-1), false);
});

test('while a deal runs, its owner does not come with a second one, also not when somebody has planned it', () => {
  const audience = run('new Audience()');
  const { planner } = audience.guestBook;
  assert.equal(planner.mayCome('shady-sid'), true);
  audience.begin(requestOf('shady-sid'), 1);
  assert.equal(planner.mayCome('shady-sid'), false);
  assert.ok(!planner.useDay(2, ['shady-sid']).includes('shady-sid'));
  audience.effects.stop('shady-sid');
  assert.equal(planner.mayCome('shady-sid'), true);
});

test('before the yes the bubble says that such a deal brings its goods every day', () => {
  const promiseOf = (id) => plain(run('promiseOf')(requestOf(id), null));
  assert.deepEqual(promiseOf('shady-sid'), { keys: ['gold'], evenings: null });
  assert.deepEqual(promiseOf('adam-wondra'), { keys: ['gold', 'happiness'], evenings: null });
  assert.deepEqual(promiseOf('barnaby-bugg'), { keys: ['happiness'], evenings: null });
  assert.equal(promiseOf('doctor-downside'), null);
});

test('nobody says the same on two evenings in a row', () => {
  run('MINE.chance = 0'); // a mine that has fallen in says something else
  const linesOfDeals = plain(run('EVENING_LINES_OF_MISSIONS'));
  const talkers = Object.keys(linesOfDeals).filter((id) => linesOfDeals[id].length > 1 && MISSIONS[id]?.isOpen);
  assert.ok(talkers.length >= 5, talkers.join());
  talkers.forEach((id) => {
    const audience = run('new Audience()');
    audience.begin(requestOf(id), 1);
    let last = null;
    for (let day = 1; day <= LONG; day += 1) {
      audience.effects.endDay(day, START, []);
      const { line } = audience.effects.arrived.find((gift) => gift.id === id);
      const wood = -(MISSIONS[id].everyEvening.wood ?? 0);
      const known = linesOfDeals[id].map((one) => one.replace('{wood}', wood));
      assert.ok(known.includes(line), `${id} on day ${day}: ${line}`);
      assert.notEqual(line, last, `${id} on day ${day}`);
      last = line;
    }
  });
});

test('the king can switch off the picture of a deal: it stays off, also in a save, until the deal is signed again', () => {
  const audience = run('new Audience()');
  audience.begin(requestOf('telon-pusk'), 1);
  const { effects } = audience;
  const tonight = () => plain(effects.arrived.find(({ id }) => id === 'telon-pusk'));
  audience.endDay(1, START);
  assert.deepEqual([tonight().isDeal, tonight().isQuiet], [true, undefined]);
  effects.hidePicture('telon-pusk');
  assert.equal(tonight().isQuiet, true); // also when the evening is opened again
  audience.endDay(2, START);
  assert.equal(tonight().isQuiet, true);
  effects.goOnWith('telon-pusk'); // nobody has ended it, so nothing was signed
  assert.equal(effects.missionOf('telon-pusk').isQuiet, true);
  effects.askToStop('telon-pusk');
  effects.goOnWith('telon-pusk');
  audience.endDay(3, START);
  assert.equal(tonight().isQuiet, undefined);
});

test('an older kingdom loses the deals that are none any more, and whoever came about one of them comes as a guest', async () => {
  const page = await openPage();
  page.audience.begin(requestOf('telon-pusk'), 1);
  const saved = page.save();
  const evening = { evenings: 9, isMission: true, left: {} };
  const old = [{ ...evening, id: 'doctor-pricey', cost: { gold: -25 } }, { ...evening, id: 'glitchy-glenn', isOpen: true, cost: { happiness: -3 } }, { ...evening, id: 'professor-oops', title: 'Bread organ', left: { bread: 45 } }];
  saved.effects.running.push(...old);
  saved.effects.arrived.push({ id: 'doctor-pricey', isDeal: true, change: { gold: -25 }, evenings: 9 });
  Object.assign(saved.queue, { 1: { id: 'revenge-doctor-pricey', isForced: true }, 2: { id: 'plea-glitchy-glenn', isForced: false } });
  const opened = await openPage({ saved });
  assert.deepEqual(plain(opened.audience.effects.running).map(({ id }) => id), ['telon-pusk']);
  assert.deepEqual(plain(opened.audience.effects.arrived), []);
  assert.equal(opened.queue.length, page.queue.length);
  assert.deepEqual([opened.queue[1].id, opened.queue[2].id], ['doctor-pricey', 'glitchy-glenn']);
});

test('nobody takes anything when a deal stays ended, and whoever came for it in an older kingdom is a guest again', async () => {
  const visitor = run('realmRequest')({ id: 'stop-telon-pusk' });
  const { change, changeIfRefused } = plain(run('readyRequest')(visitor, 1, START));
  assert.deepEqual([change, changeIfRefused], [{ happiness: -1 }, { happiness: 2 }]);
  const saved = (await openPage()).save();
  saved.queue[1] = { id: 'revenge-telon-pusk', isForced: true };
  const { queue } = await openPage({ saved });
  assert.deepEqual([queue[1].id, queue[1].isForced], ['telon-pusk', undefined]);
});

test('an illness takes 20 to 25 percent of the people in the same evening, and the last five live', () => {
  for (let i = 0; i < 50; i += 1) {
    const audience = run('new Audience()');
    audience.begin(requestOf('coughing-carl'), 1);
    const [{ people }] = playEvenings(audience);
    assert.ok(people <= -20 && people >= -25, `${people}`);
    assert.match(audience.effects.arrived[0].line, /died|dead/);
  }
  const audience = run('new Audience()');
  audience.begin(requestOf('coughing-carl'), 1);
  assert.equal(audience.effects.endDay(1, { ...START, people: 5 }, []).people, 5);
});

test('a visitor about a mission takes the next place that is not taken by the realm', () => {
  const request = (id) => ({ id });
  const queue = ['bumbles', 'tax-collector', 'chestnut', 'granny-purl'].map(request);
  const next = run('withVisitorNext')(queue, 'stop-shady-sid', 1);
  assert.deepEqual(next.requests.map(({ id }) => id), ['bumbles', 'tax-collector', 'stop-shady-sid', 'granny-purl']);
  assert.deepEqual([next.place, next.leaving.id], [2, 'chestnut']);
});

test('nobody who comes about a deal takes the place of an attacker', () => {
  const [attacker] = Object.keys(run('EATERS'));
  const request = (id) => ({ id, name: id });
  const next = run('withVisitorNext')([request('bumbles'), request(attacker), request('chestnut')], 'stop-shady-sid', 1);
  assert.deepEqual([next.place, next.leaving.id], [2, 'chestnut']);
  assert.equal(run('withVisitorNext')([request('bumbles'), request(attacker)], 'stop-shady-sid', 1), null);
});

test('a deal that the king cannot pay in full rests on that evening: it takes nothing, brings nothing, and says so', () => {
  const audience = run('new Audience()');
  audience.begin(requestOf('barnaby-bugg'), 1);
  audience.begin(requestOf('doctor-downside'), 1);
  const { effects } = audience;
  const poor = { ...START, gold: -295 };
  const after = plain(effects.endDay(1, poor, []));
  assert.deepEqual([after.gold, after.happiness], [-298, 54], 'the museum is paid, and then there is not enough for the machine');
  const [museum, machine] = plain(effects.arrived);
  assert.deepEqual([museum.change, museum.isUnpaid], [{ gold: -3, happiness: 4 }, undefined]);
  assert.deepEqual([machine.change, machine.isUnpaid, machine.line], [{}, true, run('UNPAID_WORDS').card]);
  assert.deepEqual(plain(effects.endDay(2, after, [])), after, 'now nobody is paid, and nobody makes anybody happy');
  assert.deepEqual(plain(effects.missionOf('barnaby-bugg').soFar), { gold: -3, happiness: 4 });
  const rich = plain(effects.endDay(3, START, []));
  assert.deepEqual([rich.gold, rich.happiness], [START.gold - 18, START.happiness + 4], 'with money everything runs again');
  assert.ok(effects.arrived.every(({ isUnpaid }) => !isUnpaid));
});

test('what other deals bring this evening can pay for those that cost something', () => {
  const audience = run('new Audience()');
  audience.begin(requestOf('barnaby-bugg'), 1);
  audience.begin(requestOf('sven-sweatson'), 1);
  const after = plain(audience.effects.endDay(1, { ...START, gold: -300 }, []));
  assert.deepEqual([after.gold, after.happiness], [-293, 56]);
});

test('an invention that is not paid keeps its evenings', () => {
  const effects = run('new RunningEffects()');
  effects.begin('professor-oops', { left: {}, cost: { gold: -8 }, evenings: 3, isMission: true, title: 'Coin eater' });
  effects.endDay(1, { ...START, gold: -300 }, []);
  assert.equal(effects.missionOf('professor-oops').evenings, 3);
  assert.equal(effects.arrived[0].isUnpaid, true);
});

test('a save keeps the mission, and that its owner is on the way', async () => {
  const page = await openPage();
  page.audience.begin(requestOf('telon-pusk'), 1);
  page.audience.effects.askToStop('telon-pusk');
  page.queue[1] = page.run('realmRequest')({ id: 'stop-telon-pusk' });
  const opened = await openPage({ saved: page.save() });
  assert.deepEqual(plain(opened.audience.effects.missions), plain(page.audience.effects.missions));
  assert.equal(opened.queue[1].id, 'stop-telon-pusk');
  assert.equal(opened.queue[1].name, 'Telon Pusk');
});

test('all their words fit into the bubble', () => {
  const words = Object.values(run('MISSION_WORDS')).map(({ stop }) => stop);
  words.forEach(({ bubbles, thanks, sorry = '' }) => {
    bubbles.forEach((line) => assert.ok(line.length <= 168, line));
    [thanks, sorry].forEach((line) => assert.ok(line.length <= 66, line));
  });
});

test('nobody comes angrily directly behind himself', () => {
  const nameOfOwner = run('realmRequest')({ id: 'stop-shady-sid' }).name;
  const queue = [{ id: 'shady-sid', name: nameOfOwner }, { id: 'bumbles', name: 'Bumbles' }, { id: 'chestnut', name: 'Chestnut' }];
  const next = run('withVisitorNext')(queue, 'stop-shady-sid', 1);
  assert.deepEqual(plain(next.requests.map(({ id }) => id)), ['shady-sid', 'bumbles', 'stop-shady-sid']);
  assert.equal(next.leaving.id, 'chestnut');
});

test('when the friendship with Al Liance ends he comes instead of his envoy, and never twice', async () => {
  const guest = (id) => ({ id, name: id });
  const queue = [guest('bumbles'), guest('chestnut'), run('realmRequest')({ id: 'envoy-hussar' }), guest('granny-purl')];
  const next = run('withVisitorNext')(queue, 'stop-al-liance', 1);
  assert.deepEqual(plain(next.requests.map(({ id }) => id)), ['bumbles', 'chestnut', 'stop-al-liance', 'granny-purl']);
  const other = run('withVisitorNext')(queue, 'stop-shady-sid', 1);
  assert.deepEqual(plain(other.requests.map(({ id }) => id)), ['bumbles', 'stop-shady-sid', 'envoy-hussar', 'granny-purl'], 'the end of another deal does not touch the envoy');

  const { audience, run: runPage } = await openPage();
  const { guestBook } = audience;
  const count = guestBook.requests.length;
  guestBook.requests[0] = runPage('realmRequest')({ id: 'envoy-hussar' });
  audience.sendEnvoysHome();
  assert.equal(guestBook.requests.length, count);
  assert.ok(guestBook.requests.every(({ id }) => guestBook.guests.has(id)), 'also when the envoy is still outside');
});

// ---- a deal that the king has ended, and a page that is opened again
const QUEUE_LENGTH = 6;

async function pageWithEndedDeal(placeOfOwner) {
  const page = await openPage();
  page.audience.begin(requestOf('shady-sid'), 1);
  page.audience.effects.askToStop('shady-sid');
  const visitor = page.run('realmRequest')({ id: 'stop-shady-sid' });
  if (placeOfOwner === 'queue') page.queue[QUEUE_LENGTH - 1] = visitor;
  if (placeOfOwner === 'outside') page.audience.guestBook.requests[0] = visitor;
  return page;
}

const whereIsSid = ({ audience, queue }) => {
  const everybody = [...queue, ...audience.guestBook.requests];
  return everybody.filter(({ id }) => id === 'stop-shady-sid').length;
};

test('the angry owner is still on the way after closing the page, also when he waits outside or the date brings other guests', async () => {
  for (const place of ['queue', 'outside']) {
    const page = await pageWithEndedDeal(place);
    let saved = page.save();
    for (const date of [MONDAY, TUESDAY, TUESDAY]) {
      const opened = await openPage({ date, saved });
      assert.equal(whereIsSid(opened), 1, `${place}, ${date}`);
      assert.equal(opened.audience.effects.missionOf('shady-sid').isStopping, true);
      saved = opened.save();
    }
  }
});

test('an ended deal whose owner is nowhere is over when the page opens, so he can offer a new one', async () => {
  const page = await pageWithEndedDeal('nowhere');
  page.audience.begin(requestOf('telon-pusk'), 1);
  page.audience.begin(requestOf('zark-muckerberg'), 1);
  page.audience.effects.cutOff('zark-muckerberg'); // he is invited again every evening
  assert.equal(page.audience.isBusy('shady-sid'), true);
  const { audience } = await openPage({ saved: page.save() });
  assert.deepEqual(plain(audience.effects.missions.map(({ id }) => id)), ['telon-pusk', 'zark-muckerberg']);
  assert.equal(audience.isBusy('shady-sid'), false);
});
