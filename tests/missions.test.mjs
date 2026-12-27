// Long missions: what they bring and cost every evening, and how the king gets rid of them.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadRules } from './realm/kingdom.mjs';
import { openPage } from './open-page.mjs';

const run = loadRules();
const plain = (value) => JSON.parse(JSON.stringify(value));
const { guests } = run('new GuestBook()');
const MISSIONS = plain(run('MISSIONS'));
const START = { gold: 1000, bread: 50, wood: 50, people: 100, happiness: 50 };
const requestOf = (id, visit = 0) => ({ ...guests.get(id).visits[visit], id });

// Every evening until nothing comes any more.
function playEvenings(audience) {
  const evenings = [];
  let amounts = START;
  for (let day = 1; audience.effects.running.length > 0; day += 1) {
    const after = plain(audience.effects.endDay(day, amounts, []));
    evenings.push({ gold: after.gold - amounts.gold, happiness: after.happiness - amounts.happiness, people: after.people - amounts.people });
    amounts = { ...after, happiness: START.happiness }; // far from both ends
  }
  return evenings;
}

test('every visit of a mission brings and costs the same on each of its evenings', () => {
  const withEnd = Object.entries(MISSIONS).filter(([, { isOpen, isInvention, isJourney, mostGold }]) => !isOpen && !isInvention && !isJourney && !mostGold);
  assert.ok(withEnd.length >= 3);
  withEnd.forEach(([id, { evenings, everyEvening }]) => {
    assert.equal(guests.get(id).visits.length, everyEvening.length);
    everyEvening.forEach(({ gold, happiness = 0 }, visit) => {
      const audience = run('new Audience()');
      audience.begin(requestOf(id, visit), 1);
      const played = playEvenings(audience);
      assert.deepEqual(played, Array.from({ length: evenings }, () => ({ gold, happiness, people: 0 })));
    });
  });
});

test('the boulder bar brings 20 to 30 gold and a little happiness every evening, and the save knows how the next ones will go', async () => {
  const page = await openPage();
  const { effects } = page.audience;
  const { evenings } = MISSIONS['adam-wondra'];
  page.audience.begin(requestOf('adam-wondra'), 1);
  const { ahead, left } = plain(effects.running[0]);
  const golds = ahead.map(({ gold }) => gold);
  assert.equal(ahead.length, evenings);
  assert.ok(golds.every((gold) => gold >= 20 && gold <= 30), golds.join());
  assert.ok(new Set(golds).size > 1, 'not every evening is the same');
  assert.deepEqual(left, { gold: golds.reduce((sum, gold) => sum + gold, 0), happiness: evenings });
  const { audience } = await openPage({ saved: page.save() });
  assert.deepEqual(plain(audience.effects.running), plain(effects.running));
  const played = playEvenings(audience);
  assert.deepEqual(played, golds.map((gold) => ({ gold, happiness: 1, people: 0 })));
});

test('a boulder bar of an older kingdom, with good and bad evenings, goes on like a new one', async () => {
  const page = await openPage();
  const saved = page.save();
  saved.effects.running.push({ id: 'adam-wondra', left: { gold: 70 }, evenings: 3, isMission: true, nights: 'gbg', goodNight: { gold: 35 }, badNight: { gold: -15, happiness: -1 }, soFar: { gold: 20 } });
  const { audience } = await openPage({ saved });
  const [{ nights, goodNight, badNight, evenings, ahead, soFar }] = plain(audience.effects.running);
  assert.deepEqual([nights, goodNight, badNight, evenings, ahead.length, soFar], [undefined, undefined, undefined, 3, 3, { gold: 20 }]);
  playEvenings(audience).forEach(({ gold, happiness }) => assert.ok(gold >= 20 && gold <= 30 && happiness === 1));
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
  words.forEach(({ words: asked, poor = '', thanks, sorry = '' }) => {
    [asked, poor].forEach((line) => assert.ok(line.length <= 106, line));
    [thanks, sorry].forEach((line) => assert.ok(line.length <= 66, line));
  });
});
