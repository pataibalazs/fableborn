// The roaches, the closed road, the fire, the two statues and the strike: what each of them asks, takes and brings.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TestKingdom, alwaysNo, alwaysYes, loadRules } from '../realm/kingdom.mjs';

const RICH = { gold: 2000, bread: 200, wood: 200, people: 200, happiness: 60 };
const plain = (value) => JSON.parse(JSON.stringify(value));
const DEALS = ['shady-sid', 'adam-wondra', 'sven-sweatson', 'baron-bubbles'];

// Only the story of the test runs, and none begins by itself.
function kingdomWith(id, { seed = 1, day = 30, amounts = {}, deals = [] } = {}) {
  const run = loadRules(seed);
  run('LATE_RULES.richFrom = Infinity');
  run('TRIBUTE_RULES.leastPurse = Infinity'); // his soldiers would take gold in between
  run('GUEST_STORY_RULES.firstDay = Infinity');
  const kingdom = new TestKingdom({ seed, day: 1, amounts: { ...RICH, ...amounts }, run });
  kingdom.day = day;
  kingdom.audience.guestBook.guestCounts.set(day, 7);
  kingdom.audience.guestBook.guestCounts.set(day + 1, 7);
  kingdom.audience.day = day;
  kingdom.audience.guestBook.plannedDay = day;
  deals.forEach((dealId) => {
    const [visit] = run('TODAYS_CAST').get(dealId).visits;
    kingdom.audience.begin({ ...visit, id: dealId }, day);
  });
  const story = run('LATE_STORIES').get(id);
  kingdom.audience.late.begin(story, day, kingdom.amounts);
  return kingdom;
}

// One day on which only the visitors of the stories get an answer that changes something. Returns their visits.
function playDay(kingdom, answer, isVisitor = ({ id }) => kingdom.run('LATE_VISITORS').has(id)) {
  const seen = kingdom.playDay((request) => isVisitor(request) && answer(request));
  return seen.filter(({ request }) => isVisitor(request));
}
const keep = (kingdom, amounts) => { kingdom.amounts = { ...kingdom.amounts, ...amounts }; };
const ownOf = (kingdom, id) => plain(kingdom.audience.late.running[id] ?? null);
const giftOf = (kingdom, id) => plain(kingdom.audience.effects.arrived.find((gift) => gift.id === `late-${id}`) ?? null);
const hasNewcomers = (kingdom) => kingdom.audience.effects.arrived.some(({ id }) => id === 'newcomers');
const nextDay = (kingdom, amounts) => {
  kingdom.sleep();
  keep(kingdom, amounts);
};

// ---- roaches
test('roaches: whoever pays at once is done after two visits, and the evening tells the beginning and the end', () => {
  const king = kingdomWith('roaches');
  assert.equal(playDay(king, () => true).length, 0, 'nobody comes before the king knows about them');
  assert.deepEqual(giftOf(king, 'roaches').change, { bread: -3, happiness: -2 });
  assert.equal(giftOf(king, 'roaches').picture, 'roaches-bad');
  const prices = [];
  let days = 0;
  while (ownOf(king, 'roaches') && days < 10) {
    nextDay(king, RICH);
    playDay(king, () => true).forEach(({ request }) => prices.push(-request.change.gold));
    days += 1;
  }
  assert.equal(prices.length, 2, String(prices));
  assert.deepEqual(prices, [180, 80]);
  assert.equal(giftOf(king, 'roaches').picture, 'roaches-good');
});

test('roaches: waiting makes more of them and a higher price, but never more than half of the gold', () => {
  const king = kingdomWith('roaches');
  playDay(king, () => false);
  const counts = [];
  const prices = [];
  for (let day = 0; day < 9; day += 1) {
    nextDay(king, RICH);
    counts.push(ownOf(king, 'roaches').count);
    playDay(king, () => false).forEach(({ request }) => {
      prices.push(-request.change.gold);
      assert.match(request.words, new RegExp(`${counts.at(-1)} roaches`));
      assert.match(request.words, new RegExp(`${-request.change.gold} gold`));
    });
  }
  assert.deepEqual([...counts].sort((one, other) => one - other), counts);
  assert.equal(counts.at(-1), 400, 'there is a most');
  assert.equal(prices.length, 5, 'every second day');
  assert.ok(prices[0] < prices[1] && prices.at(-1) === 800, String(prices));
  const priceOf = king.run('priceOfExterminator');
  assert.equal(priceOf(400, { gold: 900 }), 450);
  assert.equal(priceOf(400, { gold: -50 }), 20, 'also a poor king can get rid of them');
});

test('roaches: without any bread they starve and take nothing', () => {
  const king = kingdomWith('roaches', { amounts: { bread: 0 } });
  let days = 0;
  while (ownOf(king, 'roaches') && days < 10) {
    playDay(king, () => false);
    assert.equal(giftOf(king, 'roaches').change.bread, undefined);
    nextDay(king, { ...RICH, bread: 0 });
    days += 1;
  }
  assert.ok(days <= 4, String(days));
  assert.equal(giftOf(king, 'roaches').picture, 'roaches-good');
});

test('roaches: the paper has the numbers of now and of tonight', () => {
  const king = kingdomWith('roaches');
  playDay(king, () => false);
  nextDay(king, RICH);
  const [paper] = plain(king.audience.late.papers(king.day, king.amounts));
  assert.deepEqual(paper.rows.map(([, value]) => value), ['90', '3', '5', 'today']);
  king.reopen();
  assert.deepEqual(plain(king.audience.late.papers(king.day, king.amounts))[0], paper, 'also after closing the page');
});

// ---- the closed road
test('road: nobody new comes while he stands there, every day one knight offers to fight, and they take turns', () => {
  const king = kingdomWith('blocker');
  king.run('Math.random = () => 0.9'); // every knight loses
  playDay(king, () => true);
  const visitors = [];
  for (let day = 0; day < 4; day += 1) {
    nextDay(king, RICH);
    const [fight, ...others] = playDay(king, () => true);
    assert.equal(others.length, 0);
    visitors.push(fight.request.id);
    assert.equal(fight.request.change.gold, -150);
    assert.equal(hasNewcomers(king), false);
    assert.equal(giftOf(king, 'blocker').picture, 'blocker-lost');
  }
  assert.deepEqual(visitors, ['fight-sir-evenfall', 'fight-sir-oddbright', 'fight-sir-evenfall', 'fight-sir-oddbright']);
  const own = ownOf(king, 'blocker');
  assert.equal(own.tried, 4);
  assert.equal(own.days, 5);
  assert.ok(own.missed > 5, String(own.missed));
});

test('road: after a victory it is free on the same evening, and new people come at once', () => {
  const king = kingdomWith('blocker');
  playDay(king, () => true);
  nextDay(king, RICH);
  king.run('Math.random = () => 0.1');
  playDay(king, () => true);
  assert.equal(ownOf(king, 'blocker'), null);
  assert.equal(giftOf(king, 'blocker').picture, 'blocker-good');
  assert.equal(hasNewcomers(king), true);
});

test('road: every second fight is won', () => {
  const run = loadRules(3);
  const story = run('LATE_STORIES').get('blocker');
  const own = plain(story.begin({}));
  const fights = Array.from({ length: 2000 }, () => story.answer({ visitorId: 'fight-sir-evenfall', accepted: true, own }).fight.isWon);
  const share = fights.filter(Boolean).length / fights.length;
  assert.ok(share > 0.46 && share < 0.54, String(share));
});

test('road: nobody comes to the king who brings people, no knight has time for a dragon, and a friend from far away says it', () => {
  const king = kingdomWith('blocker');
  const { audience } = king;
  assert.equal(audience.isBusy('sir-evenfall'), true);
  assert.equal(audience.isBusy('count-valentin-plumeworth'), true);
  assert.equal(audience.isBusy('timber-tom'), false);
  const singer = king.run("realmRequest({ id: 'envoy-singer' })");
  const asked = audience.readyRequest(singer, king.day, king.amounts);
  assert.equal(asked.change.people, undefined);
  assert.match(asked.words, /road is closed/);
});

test('road: while one family mourns the other knight comes every day, and the name counts the brothers', () => {
  const king = kingdomWith('blocker');
  king.run('Math.random = () => 0.9');
  king.audience.settleKnight('sir-evenfall', true);
  playDay(king, () => true);
  for (let day = 0; day < 3; day += 1) {
    nextDay(king, RICH);
    const [fight] = playDay(king, () => true);
    assert.equal(fight.request.id, 'fight-sir-oddbright');
  }
  const story = king.run('LATE_STORIES').get('blocker');
  const own = ownOf(king, 'blocker');
  const asked = story.requestOf({ visitorId: 'fight-sir-evenfall', amounts: RICH, own, audience: king.audience });
  assert.equal(asked.name, 'Sir Evenfall the Second');
});

// ---- the fire
test('fire: a great sadness on the first evening, and with help some of it comes back', () => {
  const king = kingdomWith('fire');
  assert.equal(playDay(king, () => true).length, 0);
  assert.deepEqual(giftOf(king, 'fire').change, { happiness: -15 });
  nextDay(king, RICH);
  const seen = king.playDay((request) => request.id === 'fire-family');
  assert.equal(seen[0].request.id, 'fire-family', 'they are the first ones of the morning');
  assert.equal(seen[0].after.gold, RICH.gold - 200);
  assert.equal(seen[0].after.wood, RICH.wood - 60);
  const comfort = [giftOf(king, 'fire').change.happiness];
  while (ownOf(king, 'fire')) {
    nextDay(king, { happiness: 40 });
    playDay(king, () => true);
    comfort.push(giftOf(king, 'fire').change.happiness);
  }
  assert.deepEqual(comfort, [4, 4, 4]);
});

test('fire: without help people leave, and everybody is sad once more', () => {
  const king = kingdomWith('fire');
  playDay(king, () => true);
  nextDay(king, RICH);
  playDay(king, () => false);
  const { people, happiness } = giftOf(king, 'fire').change;
  assert.equal(happiness, -20);
  assert.ok(people <= -10 && people >= -14, String(people));
  assert.equal(ownOf(king, 'fire'), null);
});

test('fire: never in the first twenty days, never in an unhappy town, and at most every two weeks', () => {
  const story = loadRules().call(null, "LATE_STORIES.get('fire')");
  assert.equal(story.isReady({ day: 19, amounts: RICH }), false);
  assert.equal(story.isReady({ day: 20, amounts: RICH }), true);
  assert.equal(story.isReady({ day: 40, amounts: { ...RICH, happiness: 35 } }), false);
  assert.ok(story.restDays >= 14);
});

// ---- the statues
for (const [id, visitor, price, evening] of [['statue-ugly', 'sculptor-ugly', 200, { gold: 8, happiness: -1 }], ['statue-fine', 'sculptor-fine', 600, { gold: 20, happiness: 2 }]]) {
  test(`${id}: a deal like every other one, and unhappy people pull it down`, () => {
    const king = kingdomWith(id);
    playDay(king, () => true);
    nextDay(king, RICH);
    const [signing] = playDay(king, () => true);
    assert.equal(signing.after.gold, RICH.gold - price);
    const deal = king.audience.effects.missionOf(visitor);
    assert.deepEqual(plain(deal.cost), evening);
    const row = plain(king.audience.effects.arrived.find((gift) => gift.id === visitor));
    assert.deepEqual([row.isDeal, row.change], [true, evening]);
    assert.ok(row.line);
    king.reopen();
    assert.ok(king.audience.effects.missionOf(visitor), 'it is still there after closing the page');
    nextDay(king, { ...RICH, happiness: 20 });
    playDay(king, () => false);
    assert.equal(ownOf(king, id), null);
    assert.equal(king.audience.effects.missionOf(visitor), undefined);
    const lastRow = king.audience.effects.arrived.find((gift) => gift.id === visitor);
    assert.equal(lastRow.isQuiet, true, 'no card on which it still stands');
    assert.equal(giftOf(king, id).picture, `${id}-bad`);
  });

  test(`${id}: the king can end it, its owner comes once more, and then the story is over quietly`, () => {
    const king = kingdomWith(id);
    playDay(king, () => true);
    nextDay(king, RICH);
    playDay(king, () => true);
    king.audience.effects.askToStop(visitor);
    king.queue[1] = king.run('realmRequest')({ id: `stop-${visitor}` });
    nextDay(king, RICH);
    const seen = king.playDay(alwaysNo);
    const visit = seen.find(({ request }) => request.id === `stop-${visitor}`);
    assert.ok(visit.request.words.length > 20);
    assert.equal(king.audience.effects.missionOf(visitor), undefined);
    assert.equal(ownOf(king, id), null);
    assert.equal(giftOf(king, id), null);
  });
}

test('the beautiful statue only comes after the ugly one has been offered', () => {
  const king = kingdomWith('statue-ugly');
  const fine = king.run('LATE_STORIES').get('statue-fine');
  const world = () => ({ ...king.audience.late.world, amounts: RICH });
  assert.equal(fine.isReady(world()), false);
  playDay(king, () => false);
  nextDay(king, RICH);
  playDay(king, () => false);
  assert.equal(fine.isReady(world()), true);
  assert.equal(fine.isReady({ ...world(), amounts: { ...RICH, gold: 1100 } }), false, 'never more than half of the gold');
});

// ---- the strike
test('strike: only with more than three deals', () => {
  const king = kingdomWith('fire', { deals: DEALS.slice(0, 3) });
  const strike = king.run('LATE_STORIES').get('strike');
  assert.equal(strike.isReady(king.audience.late.world), false);
  const more = kingdomWith('fire', { deals: DEALS });
  assert.equal(strike.isReady(more.audience.late.world), true);
});

test('strike: with a yes the owner keeps more of the gold from then on', () => {
  const king = kingdomWith('strike', { deals: DEALS });
  const { dealId } = ownOf(king, 'strike');
  const goldOf = () => king.run('partOfEvening')(king.audience.effects.missionOf(dealId)).gold ?? 0;
  const goldBefore = king.run('partBeforeWage')(king.audience.effects.missionOf(dealId)).gold;
  playDay(king, () => true);
  nextDay(king, RICH);
  const [visit] = playDay(king, () => true);
  assert.equal(visit.request.id, `strike-${dealId}`);
  assert.equal(ownOf(king, 'strike'), null);
  const { wage } = king.audience.effects.missionOf(dealId);
  assert.ok(wage === 5 || wage === 10);
  if (dealId !== 'adam-wondra') assert.equal(goldOf(), goldBefore - wage);
  king.reopen();
  assert.equal(king.audience.effects.missionOf(dealId).wage, wage);
});

test('strike: with a no all deals stand still for three evenings, and then they go on', () => {
  const king = kingdomWith('strike', { deals: DEALS });
  playDay(king, () => true);
  nextDay(king, RICH);
  playDay(king, () => false);
  const dealsTonight = () => king.audience.effects.arrived.filter(({ isDeal }) => isDeal).length;
  const evenings = [dealsTonight()];
  assert.equal(giftOf(king, 'strike').picture, 'strike-bad');
  king.reopen();
  assert.equal(king.audience.effects.missionOf(DEALS[0]).strike, 2);
  for (let day = 0; day < 3; day += 1) {
    nextDay(king, RICH);
    playDay(king, () => false);
    evenings.push(dealsTonight());
    if (day === 1) assert.equal(giftOf(king, 'strike').picture, 'strike-good');
  }
  assert.deepEqual(evenings, [0, 0, 0, 4]);
  assert.equal(ownOf(king, 'strike'), null);
});

test('strike: every owner of a deal has his own words, voice and look', () => {
  const run = loadRules();
  const strikers = plain(run('STRIKERS'));
  const owners = Object.keys(plain(run('MISSIONS')));
  assert.deepEqual(owners.filter((id) => !(id in strikers)), []);
  assert.equal(new Set(Object.values(strikers).map(({ words }) => words)).size, Object.keys(strikers).length);
  owners.forEach((id) => {
    const person = run('realmVisitorsById').get(`strike-${id}`);
    assert.ok(person.name && person.voice.voice, id);
    assert.ok(run('REALM_LOOKS')[`strike-${id}`], id);
  });
});

test('strike: Al Liance brings nobody while his friends rest', () => {
  const king = kingdomWith('strike', { deals: [...DEALS, 'al-liance'] });
  const { effects } = king.audience;
  effects.missionOf('al-liance').lived = 4;
  effects.beginStrike(1);
  effects.endDay(30, RICH, []);
  assert.deepEqual(plain(effects.envoysOfTomorrow()), []);
});

test('everything still runs after closing the page', () => {
  ['roaches', 'blocker', 'fire', 'statue-ugly', 'statue-fine', 'strike'].forEach((id) => {
    const king = kingdomWith(id, { deals: DEALS });
    for (let day = 0; day < 5; day += 1) {
      const before = plain(king.audience.late.pack());
      king.reopen();
      assert.deepEqual(plain(king.audience.late.pack()), before, id);
      assert.equal(king.playDay(alwaysYes).length, 7);
      nextDay(king, RICH);
    }
  });
});
