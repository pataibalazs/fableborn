// The tribute to the Great Kingdom: when its envoy comes, what a yes and a no cost, and that it is remembered.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TestKingdom, loadRules } from './realm/kingdom.mjs';

const ENVOY = 'mighty-envoy';
const run = loadRules();
const plain = (value) => JSON.parse(JSON.stringify(value));
const tribute = run('({ createTribute, noticeWealth, isEnvoyDue, tributeRequest, tributeOfEvening, tributeAfterAnswer, warOfEvening, tributePapers })');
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

test('the envoy comes back after 7 days to somebody who pays, after 10 days after a no, and at once when the size of the town has changed', () => {
  const noticed = { ...tribute.createTribute(), isNoticed: true };
  const isDue = (state, day = 20, people = 100) => tribute.isEnvoyDue({ ...noticed, ...state }, amountsWith({ people }), day);
  assert.equal(isDue({}), true);
  assert.equal(isDue({ isNoticed: false }), false);
  const firstDayAfter = (isPaying) => [21, 26, 27, 29, 30].find((day) => isDue({ isPaying, askedDay: 20, size: 1 }, day));
  assert.deepEqual([true, false].map(firstDayAfter), [27, 30]);
  const afterOneDay = (size, people) => isDue({ isPaying: true, askedDay: 20, size }, 21, people);
  assert.deepEqual([afterOneDay(1, 199), afterOneDay(1, 200), afterOneDay(2, 199), afterOneDay(3, 1000)], [false, true, true, false]);
  assert.equal(afterOneDay(0, 5000), false, 'an older kingdom has not heard of the sizes yet');
});

test('every time he says something else, and he never asks for gold at once', () => {
  const saidWith = (state, people = 100) => tribute.tributeRequest({ id: ENVOY }, amountsWith({ people }), { ...tribute.createTribute(), ...state });
  const asked = { askedDay: 5, size: 2 };
  const visits = [saidWith({}), saidWith({ ...asked, isPaying: true }, 300), saidWith(asked, 300), saidWith(asked, 1000), saidWith(asked, 100)];
  const words = visits.map((visit) => visit.words);
  assert.equal(new Set(words).size, 5);
  assert.match(words[0], /\*there is war tonight\*/);
  assert.match(words[3], /larger/);
  assert.match(words[4], /smaller/);
  visits.forEach(({ change, changeIfRefused }) => assert.deepEqual(plain([change, changeIfRefused]), [{}, {}]));
});

test('on the evening of the yes and every second one after it 5 of 100 gold are paid, and nothing without gold', () => {
  const paidWith = (gold, day = 20) => plain(tribute.tributeOfEvening({ isPaying: true, askedDay: 20, sinceDay: 20 }, { gold }, day)).map(({ change }) => change.gold);
  const paid = [3000, 1000, 200, 30, 0, -40].map((gold) => paidWith(gold));
  assert.deepEqual(paid, [[-150], [-50], [-10], [-2], [], []]);
  assert.deepEqual([20, 21, 22, 23, 24].map((day) => paidWith(1000, day).length), [1, 0, 1, 0, 1]);
  assert.equal(tribute.tributeOfEvening({ isPaying: false, askedDay: 20 }, { gold: 3000 }, 20).length, 0);
});

test('whoever agrees again after a week goes on in the same rhythm', () => {
  const paying = { ...tribute.createTribute(), isNoticed: true, isPaying: true, askedDay: 20, sinceDay: 20, size: 1 };
  const next = tribute.tributeAfterAnswer(paying, { accepted: true, day: 27, amounts: amountsWith({}) });
  assert.deepEqual([next.askedDay, next.sinceDay, next.isPaying, next.isWar], [27, 20, true, false]);
  const rebel = tribute.tributeAfterAnswer(paying, { accepted: false, day: 27, amounts: amountsWith({}) });
  assert.deepEqual([rebel.isPaying, rebel.isWar], [false, true]);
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

test('in the game a yes is paid on the same evening, with a line of its own', () => {
  const { kingdom } = meetEnvoy(true);
  const { arrived } = kingdom.audience.effects;
  const row = arrived.find(({ id }) => id === 'tribute');
  assert.ok(row.change.gold < 0);
  assert.ok(kingdom.amounts.gold >= 0);
  assert.equal(run('ROWS_OF_REALM').get('tribute').name, 'Tribute to the Great Kingdom');
});

test('in the game a no brings war on the same evening, and only once', () => {
  const { kingdom } = meetEnvoy(false);
  const warOf = () => kingdom.audience.effects.arrived.find(({ id }) => id === 'war');
  const war = warOf();
  assert.ok(war.change.gold < 0 && war.change.people < 0);
  assert.equal(run('ROWS_OF_REALM').get('war').name, 'War with the Great Kingdom');
  assert.equal(kingdom.audience.effects.arrived.some(({ id }) => id === 'tribute'), false);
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
  assert.deepEqual(plain(open(older).tribute), { isNoticed: false, isPaying: false, isWar: false, askedDay: 0, sinceDay: 0, size: 0, paid: 0 });
});

test('the board of the quests shows when the next payment is due and what has been paid', () => {
  const { kingdom } = meetEnvoy(true);
  const paperOf = () => plain(kingdom.audience.questPapers(kingdom.day, kingdom.amounts)).find(({ id }) => id === 'tribute');
  const { paid } = kingdom.audience.tribute;
  assert.ok(paid > 0);
  assert.equal(paperOf().rows[0][1], 'tonight');
  assert.equal(paperOf().rows[2][1], paid);
  kingdom.sleep();
  assert.equal(paperOf().rows[0][1], 'tomorrow');
  const { kingdom: other } = meetEnvoy(false);
  assert.deepEqual(plain(tribute.tributePapers(other.audience.tribute, other.amounts, other.day)), []);
});
