// The roaches, the closed road, the fire, the statue and the strike: what each of them asks, takes and brings.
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
  run('CROWN_RULES.richFrom = Infinity');
  run('Object.assign(TRIBUTE_RULES, { gold: Infinity, people: Infinity })'); // his soldiers would take gold and people in between
  run('GUEST_STORY_RULES.firstDay = Infinity');
  const kingdom = new TestKingdom({ seed, day: 1, amounts: { ...RICH, ...amounts }, run });
  kingdom.day = day;
  kingdom.audience.guestBook.guestCounts.set(day, 7);
  kingdom.audience.guestBook.guestCounts.set(day + 1, 7);
  kingdom.audience.day = day;
  kingdom.audience.bakery.bought = { oven: 6, worker: 6, shelf: 6 }; // so that new people always find bread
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
const isExterminator = ({ request }) => request.id === 'exterminator';
const alwaysVisits = (king, chance) => king.run(`ROACH_RULES.chanceOfVisit = ${chance}`);

test('roaches: every evening one loaf in five is thrown away, and one payment ends it', () => {
  const king = kingdomWith('roaches');
  assert.match(king.audience.late.announcement, /roaches in your storeroom/);
  alwaysVisits(king, 1);
  playDay(king, () => false);
  const first = giftOf(king, 'roaches');
  const breadBefore = king.amounts.bread - first.change.bread;
  assert.equal(-first.change.bread, Math.ceil(breadBefore / 5));
  assert.equal(first.change.happiness, undefined);
  assert.equal(first.picture, 'roaches-bad');
  assert.equal(king.audience.late.announcement, undefined, 'the herald says it once');
  nextDay(king, RICH);
  const [visit] = playDay(king, () => true).filter(isExterminator);
  assert.equal(visit.request.change.gold, -500, 'a quarter of the gold');
  assert.match(visit.request.words, /500 gold/);
  const last = giftOf(king, 'roaches');
  assert.equal(last.picture, 'roaches-good');
  assert.equal(last.change.bread, undefined);
  assert.equal(ownOf(king, 'roaches'), null);
});

test('roaches: they stay after a no, and the exterminator comes on about every second day', () => {
  let days = 0;
  let visits = 0;
  for (let seed = 1; seed <= 12; seed += 1) {
    const king = kingdomWith('roaches', { seed });
    for (let day = 0; day < 10; day += 1) {
      visits += playDay(king, () => false).filter(isExterminator).length;
      days += 1;
      assert.ok(ownOf(king, 'roaches'));
      nextDay(king, RICH);
    }
  }
  const share = visits / days;
  assert.ok(share > 0.35 && share < 0.65, String(share));
});

test('roaches: they need a full storeroom, move on from an empty one, and a poor king pays little', () => {
  const king = kingdomWith('roaches', { amounts: { bread: 0 } });
  const { isReady } = king.run('LATE_STORIES').get('roaches');
  assert.equal(isReady({ amounts: { ...RICH, bread: 400 }, audience: king.audience }), true);
  assert.equal(isReady({ amounts: { ...RICH, bread: 60 }, audience: king.audience }), false);
  playDay(king, () => false);
  assert.equal(ownOf(king, 'roaches'), null);
  assert.equal(giftOf(king, 'roaches').picture, 'roaches-good');
  const priceOf = king.run('priceOfExterminator');
  assert.deepEqual([900, 100, -50].map((gold) => priceOf({ gold })), [220, 20, 20]);
});

test('roaches: the paper has the bread of until now and of tonight', () => {
  const king = kingdomWith('roaches');
  playDay(king, () => false);
  const thrown = -giftOf(king, 'roaches').change.bread;
  nextDay(king, RICH);
  const [paper] = plain(king.audience.late.papers(king.day, king.amounts));
  assert.deepEqual(paper.rows.map(([, value]) => value), [String(thrown), '40']);
  king.reopen();
  assert.deepEqual(plain(king.audience.late.papers(king.day, king.amounts))[0], paper, 'also after closing the page');
});

// ---- the closed road
const FIGHTERS = ['sir-osbert-rustwick', 'sir-cedric-clatterby', 'sir-evenfall', 'sir-oddbright', 'monky'];
const fightersIn = (visits) => visits.map(({ request }) => request.id.replace('fight-', ''));

test('road: the herald tells it on the first morning and on no other one', () => {
  const king = kingdomWith('blocker');
  assert.match(king.audience.late.announcement, /huge man stands on the road/);
  playDay(king, () => false);
  assert.equal(king.audience.late.announcement, undefined);
});

test('road: nobody new comes while he stands there, one or two fighters offer themselves every day, and everybody gets his turn', () => {
  const counts = [];
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const king = kingdomWith('blocker', { seed });
    king.run('FIGHTER_IDS.forEach((id) => { Object.assign(FIGHTERS_OF_ROAD[id], { winShare: 0, winsOn: undefined }); })'); // everybody loses
    playDay(king, () => true); // here the day was planned before the story began
    nextDay(king, RICH);
    const seen = [];
    for (let day = 0; day < 9; day += 1) {
      const fights = fightersIn(playDay(king, () => true));
      seen.push(...fights);
      counts.push(fights.length);
      assert.equal(hasNewcomers(king), false);
      assert.equal(giftOf(king, 'blocker').picture, 'blocker-lost');
      nextDay(king, RICH);
    }
    assert.deepEqual([...new Set(seen)].sort(), [...FIGHTERS].sort());
    const own = ownOf(king, 'blocker');
    assert.equal(own.tried, seen.length);
    assert.equal(own.days, 10);
    assert.ok(own.missed > 9, String(own.missed));
  }
  assert.ok(counts.every((count) => count === 1 || count === 2), String(counts));
  const daysWithTwo = counts.filter((count) => count === 2).length;
  assert.ok(daysWithTwo > 5 && daysWithTwo < 28, `${daysWithTwo} of ${counts.length}`);
});

test('road: whoever is refused lets the others try first, and nobody has to pay', () => {
  const king = kingdomWith('blocker');
  playDay(king, () => true); // here the day was planned before the story began
  nextDay(king, RICH);
  const first = fightersIn(playDay(king, () => false));
  nextDay(king, RICH);
  const second = fightersIn(playDay(king, () => false));
  assert.equal(new Set([...first, ...second]).size, first.length + second.length);
  assert.equal(ownOf(king, 'blocker').tried, 0);
});

test('road: his fighters come before the visitors of every other story', () => {
  const king = kingdomWith('blocker');
  playDay(king, () => false);
  const { late } = king.audience;
  late.running.dice = { round: 0, offer: { from: 8, times: 2.5 }, faces: [5, 4], comesDay: king.day + 1 };
  late.running.blocker.coming = 2;
  const [first, others] = late.groupsOf(king.day + 1, RICH);
  assert.equal(first.length, 1);
  const [coming] = late.shareOut([...first, ['late-dice'], ...others]);
  assert.deepEqual(plain(coming), plain(first[0]));
});

test('road: after a victory it is free on the same evening, and new people come at once', () => {
  const king = kingdomWith('blocker');
  king.run('FIGHTER_IDS.forEach((id) => { Object.assign(FIGHTERS_OF_ROAD[id], { winShare: 1, winsOn: undefined }); })');
  playDay(king, () => true); // here the day was planned before the story began
  nextDay(king, RICH);
  playDay(king, () => true);
  assert.equal(ownOf(king, 'blocker'), null);
  assert.equal(giftOf(king, 'blocker').picture, 'blocker-good');
  assert.equal(hasNewcomers(king), true);
});

test('road: every fighter wins as often as he says, and they want a part of the gold, but at least what the town can pay', () => {
  const run = loadRules(3);
  const story = run('LATE_STORIES').get('blocker');
  const fighters = plain(run('FIGHTERS_OF_ROAD'));
  const own = plain(story.begin({}));
  const audience = { guestBook: { nameOf: (id) => id }, late: { noteFight() {} } };
  const priceFor = (id, gold, people = 100) => -story.requestOf({ visitorId: `fight-${id}`, amounts: { gold, people }, own, audience }).change.gold;
  const shareOn = (id, day) => {
    const fights = Array.from({ length: 2000 }, () => story.answer({ visitorId: `fight-${id}`, accepted: true, own, day, audience }).fights[0]);
    return fights.filter(Boolean).length / fights.length;
  };
  const words = { 2: 'two', 3: 'three', 6: 'six' };
  assert.deepEqual(Object.keys(fighters), FIGHTERS);
  Object.entries(fighters).forEach(([id, { winShare, winsOn, words: [exact, cheap] }]) => {
    if (winsOn) {
      const [goodDay, badDay] = winsOn === 'even' ? [8, 9] : [9, 8];
      const otherKind = winsOn === 'even' ? 'odd' : 'even';
      assert.deepEqual([shareOn(id, goodDay), shareOn(id, badDay)], [1, 0], id);
      assert.match(exact, new RegExp(`On ${winsOn} days I always win, on ${otherKind} days never\\.`));
    } else {
      assert.ok(Math.abs(shareOn(id, 8) - winShare) < 0.05, id);
      assert.match(exact, new RegExp(`I win ${words[Math.round(winShare * 10)]}\\.`));
    }
    assert.match(cheap, /better than/);
    const { changeIfRefused } = story.requestOf({ visitorId: `fight-${id}`, amounts: RICH, own, audience });
    assert.deepEqual(plain(changeIfRefused), { happiness: -1 });
  });
  assert.deepEqual(FIGHTERS.map((id) => priceFor(id, 2000)), [100, 160, 500, 500, 400], 'a part of the gold');
  assert.deepEqual(FIGHTERS.map((id) => priceFor(id, 50)), [10, 20, 60, 60, 50], 'in a village');
  assert.deepEqual(FIGHTERS.map((id) => priceFor(id, 50, 4000)), [50, 80, 250, 250, 200], 'in a city');
});

test('road: he keeps a tenth of the tax every evening, also when somebody has lost against him, and the paper counts it', () => {
  const king = kingdomWith('blocker');
  king.run('FIGHTER_IDS.forEach((id) => { Object.assign(FIGHTERS_OF_ROAD[id], { winShare: 0, winsOn: undefined }); })'); // everybody loses
  let taken = 0;
  for (let day = 0; day < 3; day += 1) {
    playDay(king, () => true);
    const { change } = giftOf(king, 'blocker');
    const before = { ...king.amounts };
    assert.ok(change.gold < 0, String(change.gold));
    assert.ok(Math.abs(-change.gold - king.run('taxOf')(before) / 10) <= 1, `${change.gold} of ${king.run('taxOf')(before)}`);
    taken -= change.gold;
    nextDay(king, RICH);
  }
  const [paper] = plain(king.audience.late.papers(king.day, king.amounts));
  assert.deepEqual(paper.rows.find(([label]) => label === 'Gold that he kept'), ['Gold that he kept', String(taken)]);
  assert.equal(king.run('takenOnRoad')({ ...RICH, gold: 3, people: 2000 }), 3, 'never more than there is');
  assert.equal(king.run('takenOnRoad')({ ...RICH, gold: -50 }), 0);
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

test('road: nobody comes whose family mourns, and the name counts the brothers', () => {
  const king = kingdomWith('blocker');
  king.run('Math.random = () => 0.95');
  king.audience.settleKnight('sir-evenfall', true);
  playDay(king, () => true);
  for (let day = 0; day < 3; day += 1) {
    nextDay(king, RICH);
    assert.ok(!fightersIn(playDay(king, () => true)).includes('sir-evenfall'));
  }
  const story = king.run('LATE_STORIES').get('blocker');
  const own = ownOf(king, 'blocker');
  const asked = story.requestOf({ visitorId: 'fight-sir-evenfall', amounts: RICH, own, audience: king.audience });
  assert.equal(asked.name, 'Sir Evenfall the Second');
});

// ---- the fire
const LARGE_TOWN = { people: 300 };

test('fire: on the morning on which the herald tells it, they are the first ones who come', () => {
  const run = loadRules();
  run("[...LATE_STORIES.keys()].filter((id) => id !== 'fire').forEach((id) => LATE_STORIES.delete(id)); GUEST_STORY_RULES.chance = 1");
  const { late } = run('new Audience()');
  assert.deepEqual(plain(late.prepare(30, { ...RICH, ...LARGE_TOWN })), ['fire-family']);
  assert.deepEqual(plain(late.first), ['fire-family']);
  assert.match(late.announcement, /street burned down/);
});

test('fire: with help the whole town is happy, and whoever finds no place today comes tomorrow', () => {
  const king = kingdomWith('fire', { amounts: LARGE_TOWN });
  playDay(king, () => true);
  assert.equal(giftOf(king, 'fire'), null, 'nobody was here, so nothing happens');
  nextDay(king, { ...RICH, ...LARGE_TOWN });
  const before = plain(king.amounts);
  const seen = king.playDay((request) => request.id === 'fire-family');
  const [first] = seen;
  assert.equal(first.request.id, 'fire-family');
  assert.equal(first.request.change.gold, -Math.floor(before.gold / 50) * 10, 'a fifth of the gold');
  assert.equal(first.request.change.wood, -60, 'or 15% of the wood, when that is more');
  assert.deepEqual(giftOf(king, 'fire').change, { happiness: 15 });
  assert.equal(giftOf(king, 'fire').picture, 'fire-good');
  assert.equal(ownOf(king, 'fire'), null);
});

test('fire: without help the people are unhappy, and a fifth of them leaves', () => {
  const king = kingdomWith('fire', { amounts: LARGE_TOWN });
  playDay(king, () => false);
  nextDay(king, { ...RICH, ...LARGE_TOWN });
  playDay(king, () => false);
  const { people, happiness } = giftOf(king, 'fire').change;
  assert.equal(happiness, -15);
  assert.ok(people <= -56 && people >= -66, String(people));
  assert.equal(giftOf(king, 'fire').picture, 'fire-bad');
  assert.equal(ownOf(king, 'fire'), null);
});

test('fire: its price, and only in a large town with a king who can pay it', () => {
  const run = loadRules();
  const priceOf = run('priceAfterFire');
  assert.deepEqual(plain(priceOf({ gold: 200, wood: 70 })), { gold: 150, wood: 60 });
  assert.deepEqual(plain(priceOf({ gold: 1234, wood: 1000 })), { gold: 240, wood: 150 });
  const { isReady } = run("LATE_STORIES.get('fire')");
  const town = { gold: 150, wood: 60, bread: 0, people: 201, happiness: 50 };
  assert.equal(isReady({ amounts: town }), true);
  [{ people: 200 }, { gold: 149 }, { wood: 59 }].forEach((less) => assert.equal(isReady({ amounts: { ...town, ...less } }), false));
});

// ---- the statues
for (const [id, visitor, evening] of [['statue-fine', 'sculptor-fine', { happiness: 3 }]]) {
  test(`${id}: a deal like every other one, and unhappy people pull it down`, () => {
    const king = kingdomWith(id);
    playDay(king, () => true);
    nextDay(king, RICH);
    const [signing] = playDay(king, () => true);
    assert.equal(signing.after.gold, RICH.gold / 2);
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

test('the sculptor only comes to a rich king with calm people', () => {
  const king = kingdomWith('fire');
  const statue = king.run('LATE_STORIES').get('statue-fine');
  const world = () => ({ ...king.audience.late.world, amounts: RICH });
  assert.equal(statue.isReady(world()), true);
  assert.equal(statue.isReady({ ...world(), amounts: { ...RICH, gold: 990 } }), false, 'never more than half of the gold');
});

// ---- the strike
test('strike: only with more than three deals', () => {
  const king = kingdomWith('fire', { deals: DEALS.slice(0, 3) });
  const strike = king.run('LATE_STORIES').get('strike');
  assert.equal(strike.isReady(king.audience.late.world), false);
  const more = kingdomWith('fire', { deals: DEALS });
  assert.equal(strike.isReady(more.audience.late.world), true);
});

test('strike: it rests for now, so no kingdom gets one', () => {
  const { audience, run } = kingdomWith('fire', { deals: [...DEALS, 'al-liance'] });
  const strike = run('LATE_STORIES').get('strike');
  assert.equal(audience.late.isReady(strike, 50, { gold: 2000 }), false);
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

test('strike: every owner of a deal that brings gold has his own words, voice and look', () => {
  const run = loadRules();
  const strikers = plain(run('STRIKERS'));
  const deals = Object.entries(plain(run('MISSIONS')));
  const owners = deals.map(([id]) => id).filter((id) => id !== 'sculptor-fine'); // a statue brings no gold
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
  ['roaches', 'blocker', 'fire', 'statue-fine', 'strike'].forEach((id) => {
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
