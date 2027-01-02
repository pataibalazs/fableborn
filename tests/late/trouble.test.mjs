// How a running deal ends without the king: by an accident, or because he gives away what it needs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gameFile } from '../load-game.mjs';
import { TestKingdom, loadRules } from '../realm/kingdom.mjs';

const RICH = { gold: 2000, bread: 200, wood: 200, people: 200, happiness: 60 };
const plain = (value) => JSON.parse(JSON.stringify(value));
const ALL_WITH_ACCIDENT = plain(Object.keys(loadRules(1)('DEAL_ACCIDENTS')));
const ALL_WITH_GUEST = plain(Object.keys(loadRules(1)('TROUBLE_GUESTS')));

function kingdomWithDeals(deals, { seed = 1, chance = 0, guestChance = 0, amounts = {} } = {}) {
  const run = loadRules(seed);
  run('WAITING_STORIES').clear(); // the test is about parts that wait for a later version
  run('LATE_RULES.richFrom = Infinity; CROWN_RULES.richFrom = Infinity; GUEST_STORY_RULES.firstDay = Infinity');
  run(`TROUBLE_RULES.chance = ${chance}; Object.assign(TROUBLE_RULES.guests, { chance: ${guestChance} })`);
  const kingdom = new TestKingdom({ seed, day: 1, amounts: { ...RICH, ...amounts }, run });
  deals.forEach((dealId) => {
    const [visit] = run('TODAYS_CAST').get(dealId).visits;
    kingdom.audience.begin({ ...visit, id: dealId }, 1);
  });
  return kingdom;
}
const SECOND_DEAL = 'adam-wondra'; // nobody comes to a king with one deal, and nobody wants anything of this one
const isTrouble = ({ id }) => id.startsWith('trouble-');
const isRunning = (kingdom, id) => kingdom.audience.effects.missionOf(id) !== undefined;
const giftOf = (kingdom, id) => plain(kingdom.audience.effects.arrived.find((gift) => gift.id === `late-${id}`) ?? null);
const playDay = (kingdom, answer = () => false) => kingdom.playDay((request) => isTrouble(request) && answer(request));
function nextDay(kingdom) {
  kingdom.sleep();
  kingdom.amounts = { ...kingdom.amounts, ...RICH };
}
// Plays until the check is true, and gives back the day.
function playUntil(kingdom, isDone, answer, most = 60) {
  for (let played = 1; played <= most; played += 1) {
    const seen = playDay(kingdom, answer);
    if (isDone(seen)) return { day: kingdom.day, seen };
    nextDay(kingdom);
  }
  return null;
}

test('every deal that runs until the king ends it can have an accident, but not the floating machine, with a drawing for each end', () => {
  const run = loadRules(1);
  run('WAITING_STORIES').clear(); // the test is about parts that wait for a later version
  const files = ['trouble-pictures', 'quarrel-dinner'].map((name) => readFileSync(gameFile(`src/deals/${name}.js`), 'utf8'));
  const drawings = files.join('\n'); // they need a canvas, so only their names count here
  const isDrawn = (name) => drawings.includes(`LATE_PICTURES['${name}'] =`);
  const missions = Object.entries(run('MISSIONS'));
  const OWN_WAY = ['cole-digwell', 'doctor-downside']; // the mine falls in, and the floating machine only stops when the king wants it
  const endsInItsOwnWay = (id) => id.startsWith('sculptor-') || OWN_WAY.includes(id); // the statues are toppled
  const open = missions.filter(([id, { isOpen }]) => isOpen && !endsInItsOwnWay(id)).map(([id]) => id);
  assert.deepEqual([...ALL_WITH_ACCIDENT].sort(), plain(open).sort());
  ALL_WITH_ACCIDENT.forEach((id) => assert.ok(isDrawn(`accident-${id}`), id));
  ALL_WITH_GUEST.forEach((id) => assert.ok(isDrawn(`trouble-${id}`), id));
});

test('an accident never happens in the first five evenings, and then the deal is gone without an angry visit', () => {
  ALL_WITH_ACCIDENT.forEach((id) => {
    const king = kingdomWithDeals([id], { chance: 1 });
    const { day } = playUntil(king, () => !isRunning(king, id));
    assert.equal(day, 6, id);
    const gift = giftOf(king, 'deal-accident');
    assert.equal(gift.picture, `accident-${id}`);
    assert.equal(gift.line, king.run('DEAL_ACCIDENTS')[id]);
    nextDay(king);
    const seen = playDay(king);
    const angry = seen.filter(({ request }) => request.id === `stop-${id}`);
    assert.equal(angry.length, 0, id);
  });
});

test('there is one accident in ten days at most, over all deals', () => {
  const king = kingdomWithDeals(['sven-sweatson', 'baron-bubbles', 'adam-wondra'], { chance: 1 });
  const days = [];
  for (let played = 0; played < 30; played += 1) {
    playDay(king);
    if (giftOf(king, 'deal-accident')) days.push(king.day);
    nextDay(king);
  }
  assert.deepEqual(days, [6, 16, 26]);
});

test('the chance is one percent an evening for each deal', () => {
  assert.equal(loadRules(1)('TROUBLE_RULES.chance'), 0.01);
});

const isTroubleHere = (seen) => seen.some(({ request }) => isTrouble(request));

test('a yes to the guest ends a deal of the first level, a no leaves it alone and costs nothing', () => {
  ALL_WITH_GUEST.forEach((id) => {
    const giver = kingdomWithDeals([id, SECOND_DEAL], { guestChance: 1 });
    const visit = playUntil(giver, isTroubleHere, () => true);
    assert.ok(visit, id);
    assert.ok(visit.day > 5, `${id} on day ${visit.day}`);
    assert.equal(isRunning(giver, id), false, id);
    const gift = giftOf(giver, 'deal-guest');
    assert.deepEqual([gift.picture, gift.line], [`trouble-${id}`, giver.run('TROUBLE_GUESTS')[id].over]);

    const keeper = kingdomWithDeals([id, SECOND_DEAL], { guestChance: 1 });
    const { seen } = playUntil(keeper, isTroubleHere, () => false);
    assert.equal(isRunning(keeper, id), true, id);
    assert.equal(giftOf(keeper, 'deal-guest'), null);
    const { request } = seen.find((one) => isTrouble(one.request));
    assert.deepEqual(plain(request.changeIfRefused), {});
  });
});

test('a larger deal only falls back one level, and the evening says so', () => {
  const withLevels = loadRules(1)('DEALS_WITH_LEVELS');
  const larger = ALL_WITH_GUEST.filter((id) => withLevels.includes(id));
  larger.forEach((id) => {
    const king = kingdomWithDeals([id, SECOND_DEAL], { guestChance: 1 });
    king.audience.effects.missionOf(id).level = 3;
    playUntil(king, isTroubleHere, () => true);
    assert.equal(king.audience.effects.missionOf(id).level, 2, id);
    const gift = giftOf(king, 'deal-guest');
    assert.deepEqual([gift.picture, gift.line], [`trouble-${id}`, king.run('TROUBLE_GUESTS')[id].smaller]);
  });
});

test('what they bring grows with the town, and the birds bring their bread in the evening', () => {
  const run = loadRules(1);
  const broughtIn = (id, people) => plain(run('troubleChange')(run('TROUBLE_GUESTS')[id].change, { ...RICH, people }));
  assert.deepEqual([199, 200, 1000, 2000, 3000].map((people) => broughtIn('baron-bubbles', people).bread), [100, 150, 300, 450, 700]);
  assert.deepEqual([199, 200, 1000, 2000, 3000].map((people) => broughtIn('sven-sweatson', people).gold), [150, 200, 350, 500, 800]);
  assert.deepEqual(broughtIn('telon-pusk', 250), { bread: 120, happiness: 2 });
  const king = kingdomWithDeals(['barnaby-bugg', SECOND_DEAL], { guestChance: 1 });
  playUntil(king, isTroubleHere, () => true);
  const { bread } = giftOf(king, 'deal-guest').change;
  assert.ok([80, 120].includes(bread), `${bread} bread in a village or in a small town`);
});

test('whoever had a deal before asks for it again', () => {
  const run = loadRules(1);
  run('WAITING_STORIES').clear(); // the test is about parts that wait for a later version
  const cast = run('TODAYS_CAST');
  ALL_WITH_ACCIDENT.forEach((id) => {
    const later = cast.get(id).visits.slice(1);
    assert.ok(later.length > 0, id);
    later.forEach(({ words }) => assert.match(words, /again|once more|New poles/, id));
  });
});

test('the guests keep 10 days between them, and nobody comes to a king with less than two deals', () => {
  const king = kingdomWithDeals(ALL_WITH_GUEST, { guestChance: 1 });
  const days = [];
  for (let played = 0; played < 110; played += 1) {
    const seen = playDay(king);
    if (isTroubleHere(seen)) days.push(king.day);
    nextDay(king);
  }
  assert.ok(days.length >= 2, String(days));
  days.slice(1).forEach((day, index) => assert.ok(day - days[index] >= 10, String(days)));

  [[], ['baron-bubbles']].forEach((deals) => {
    const calm = kingdomWithDeals(deals, { guestChance: 1 });
    assert.equal(playUntil(calm, isTroubleHere, undefined, 20), null, String(deals));
  });
});

test('whoever asks for gold says how much, and those who bring something only hint at it', () => {
  Object.values(plain(loadRules(1)('TROUBLE_GUESTS'))).forEach(({ words, change }) => {
    const { gold = 0 } = change;
    if (gold < 0) assert.match(words, new RegExp(`${-gold} gold`));
    else assert.doesNotMatch(words.replace('three hundred', ''), /\d/);
  });
});

test('the last accident is still known after the game was closed, and moves with the day', () => {
  const king = kingdomWithDeals(['sven-sweatson', 'baron-bubbles'], { chance: 1 });
  playUntil(king, () => giftOf(king, 'deal-accident') !== null);
  nextDay(king);
  king.reopen();
  const { late } = king.audience;
  assert.equal(late.running['deal-accident'].lastDay, 6);
  late.moveDay(3);
  assert.equal(late.running['deal-accident'].lastDay, 9);
});

test('an angry visitor on his way is replaced when his deal has burned down in the meantime', () => {
  const king = kingdomWithDeals(['sven-sweatson']);
  const { audience } = king;
  const [angry] = king.run("[{ id: 'stop-sven-sweatson', name: 'Sven' }]");
  assert.equal(audience.isAboutLostDeal(angry), false);
  audience.effects.stop('sven-sweatson');
  assert.equal(audience.isAboutLostDeal(angry), true);
});

test('workers who wait with their demand go home when their deal has burned down', () => {
  const king = kingdomWithDeals(['sven-sweatson']);
  const { late, effects } = king.audience;
  late.running.strike = { state: 'asks', dealId: 'sven-sweatson' };
  effects.stop('sven-sweatson');
  playDay(king);
  assert.equal(late.running.strike, undefined);
});
