// The tribute to the Great Kingdom: when its envoy comes, what a yes and a no cost, and that it is remembered.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TestKingdom, loadRules } from './realm/kingdom.mjs';

const ENVOY = 'mighty-envoy';
const run = loadRules();
const plain = (value) => JSON.parse(JSON.stringify(value));
const tribute = run('({ createTribute, noticeWealth, isEnvoyDue, tributeRequest, tributeAfterAnswer, warOfEvening, tributePapers })');
const amountsWith = (amounts) => ({ gold: 300, bread: 100, wood: 50, people: 100, happiness: 60, ...amounts });
const isNoticedWith = (amounts) => {
  const state = tribute.createTribute();
  tribute.noticeWealth(state, amountsWith(amounts));
  return state.isNoticed;
};

test('the Great Kingdom notices a king with 1000 gold or 500 people, and never forgets him', () => {
  const kings = [{ gold: 999, people: 499 }, { gold: 1000 }, { people: 500 }];
  assert.deepEqual(kings.map(isNoticedWith), [false, true, true]);
  const state = { ...tribute.createTribute(), isNoticed: true };
  tribute.noticeWealth(state, amountsWith({ gold: 0, people: 5 }));
  assert.equal(state.isNoticed, true);
});

test('the envoy comes back every 7 days, whatever the answer was, and not while there is nothing to take', () => {
  const noticed = { ...tribute.createTribute(), isNoticed: true };
  const isDue = (state, day = 20, amounts = {}) => tribute.isEnvoyDue({ ...noticed, ...state }, amountsWith(amounts), day);
  assert.equal(isDue({}), true);
  assert.equal(isDue({ isNoticed: false }), false);
  assert.equal(isDue({}, 20, { gold: 0 }), false);
  const firstDayAfter = (isPaying) => [21, 26, 27, 29].find((day) => isDue({ isPaying, askedDay: 20, size: 1 }, day));
  assert.deepEqual([true, false].map(firstDayAfter), [27, 27]);
  assert.equal(isDue({ isPaying: true, askedDay: 20, size: 1 }, 21, { people: 5000 }), false, 'a larger town does not bring him sooner');
});

const requestWith = (state, amounts) => {
  const now = amountsWith(amounts);
  return tribute.tributeRequest({ id: ENVOY }, { asked: now, amounts: now, tribute: { ...tribute.createTribute(), ...state } });
};

test('every time he says something else, with the number that he takes', () => {
  const asked = { askedDay: 5, size: 2 };
  const visits = [requestWith({}), requestWith({ ...asked, isPaying: true }, { people: 300 }), requestWith(asked, { people: 300 }), requestWith(asked, { people: 1000 }), requestWith(asked)];
  const words = visits.map((visit) => visit.words);
  assert.equal(new Set(words).size, 5);
  assert.match(words[0], /\*there is war tonight\*/);
  assert.match(words[3], /larger/);
  assert.match(words[4], /smaller/);
  visits.forEach((visit) => assert.ok(visit.words.includes(`${-visit.change.gold} gold`)));
});

test('he takes a quarter of the gold, and at least a lot for the town, also into debts, but a yes is always possible', () => {
  const priceWith = (gold, people) => -requestWith({}, { gold, people }).change.gold;
  assert.deepEqual([100, 300, 1000, 2000, 3000].map((people) => priceWith(5000, people)), [1250, 1250, 1250, 1250, 2000]);
  assert.deepEqual([100, 300, 1000, 2000, 3000].map((people) => priceWith(1000, people)), [250, 300, 500, 1200, 1300]);
  assert.deepEqual([50, 100].map((gold) => priceWith(gold, 1000)), [350, 400]);
});

test('what has been paid is counted, and a no means war', () => {
  const request = requestWith({}, { gold: 1000 });
  const paying = tribute.tributeAfterAnswer({ ...tribute.createTribute(), paid: 40 }, { request, accepted: true, day: 27, amounts: amountsWith({}) });
  assert.deepEqual([paying.askedDay, paying.paid, paying.isPaying, paying.isWar], [27, 290, true, false]);
  const rebel = tribute.tributeAfterAnswer(paying, { request, accepted: false, day: 34, amounts: amountsWith({}) });
  assert.deepEqual([rebel.paid, rebel.isPaying, rebel.isWar], [290, false, true]);
});

test('a war takes half of the gold and a quarter of the people, and makes no debt', () => {
  const lossesWith = (amounts, isWar = true) => plain(tribute.warOfEvening({ isWar }, amounts)).map(({ change }) => change);
  assert.deepEqual(lossesWith({ gold: 4000, people: 400 }), [{ gold: -2000, people: -100 }]);
  const [{ gold }] = lossesWith({ gold: -40, people: 400 });
  assert.equal(Math.abs(gold), 0);
  assert.deepEqual(lossesWith({ gold: 4000, people: 400 }, false), []);
});

// Plays until the envoy has been there, and gives him this answer.
function meetEnvoy(accepted) {
  const kingdom = new TestKingdom({ seed: 4, amounts: { gold: 1500, people: 60, bread: 200 } });
  const answer = ({ id }) => (id === ENVOY ? accepted : false);
  for (let evening = 0; evening < 4; evening += 1) {
    const seen = kingdom.playDay(answer);
    const visit = seen.find(({ request }) => request.id === ENVOY);
    if (visit) return { kingdom, visit };
    kingdom.sleep();
  }
  throw new Error('The envoy has not come');
}

test('in the game a yes is paid at once, and the evening takes nothing more', () => {
  const { kingdom, visit } = meetEnvoy(true);
  const { arrived } = kingdom.audience.effects;
  assert.equal(visit.now?.gold ?? visit.request.change.gold, -kingdom.audience.tribute.paid);
  assert.equal(arrived.some(({ id }) => id === 'tribute' || id === 'war'), false);
});

test('in the game a no brings war on the same evening, and only once', () => {
  const { kingdom } = meetEnvoy(false);
  const warOf = () => kingdom.audience.effects.arrived.find(({ id }) => id === 'war');
  const war = warOf();
  assert.ok(war.change.gold < 0 && war.change.people < 0);
  assert.equal(run('ROWS_OF_REALM').get('war').name, 'War with the Great Kingdom');
  kingdom.sleep();
  kingdom.playDay(() => false);
  assert.equal(warOf(), undefined);
});

test('the answer is saved, moves with the day, and an older kingdom without it opens', () => {
  const { kingdom } = meetEnvoy(false);
  const packed = plain(run('packAudience')(kingdom.audience, []));
  const open = (saved) => {
    const audience = run('new Audience()');
    run('unpackAudience')(audience, { ...saved, day: 20, decisions: 0 });
    return audience;
  };
  const reopened = open(packed);
  assert.deepEqual(plain(reopened.tribute), plain(kingdom.audience.tribute));
  const { askedDay } = reopened.tribute;
  reopened.moveDay(5);
  assert.equal(reopened.tribute.askedDay, askedDay + 5);
  const { tribute: removed, ...older } = packed;
  assert.ok(removed.isNoticed);
  assert.deepEqual(plain(open(older).tribute), { isNoticed: false, isPaying: false, isWar: false, askedDay: 0, size: 0, paid: 0 });
});

test('the board of the quests shows when the next payment is due and what has been paid', () => {
  const { kingdom } = meetEnvoy(true);
  const paperOf = () => plain(kingdom.audience.questPapers(kingdom.day, kingdom.amounts)).find(({ id }) => id === 'tribute');
  const { paid } = kingdom.audience.tribute;
  assert.ok(paid > 0);
  assert.equal(paperOf().rows[0][1], 'in 7 days');
  assert.equal(paperOf().rows[2][1], paid);
  kingdom.sleep();
  assert.equal(paperOf().rows[0][1], 'in 6 days');
  const { kingdom: other } = meetEnvoy(false);
  assert.deepEqual(plain(tribute.tributePapers(other.audience.tribute, other.amounts, other.day)), []);
});
