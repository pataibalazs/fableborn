// The tribute to the Great Kingdom: when its envoy comes, what a yes and a no cost, and that it is remembered.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TestKingdom, loadRules } from './realm/kingdom.mjs';

const ENVOY = 'mighty-envoy';
const run = loadRules();
const plain = (value) => JSON.parse(JSON.stringify(value));
const tribute = run('({ createTribute, noticeWealth, isEnvoyDue, tributeRequest, tributeOfEvening, tributePapers })');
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

test('the envoy comes once after a yes, seven days later after a no, and never to an empty purse', () => {
  const noticed = { isNoticed: true, isPaying: false, askedDay: 0 };
  const isDue = (state, day = 20, gold = 300) => tribute.isEnvoyDue({ ...noticed, ...state }, { gold }, day);
  assert.equal(isDue({}), true);
  assert.equal(isDue({ isNoticed: false }), false);
  assert.equal(isDue({ isPaying: true, askedDay: 3 }), false);
  assert.deepEqual([19, 20, 27].map((day) => isDue({ askedDay: 20 }, day)), [false, false, true]);
  assert.equal(isDue({}, 20, 199), false);
});

test('on the evening of the yes and every second one after it 5 of 100 gold are paid, at least 50, and never more than there is', () => {
  const paidWith = (gold, day = 20) => plain(tribute.tributeOfEvening({ isPaying: true, askedDay: 20 }, { gold }, day)).map(({ change }) => change.gold);
  assert.deepEqual([3000, 1000, 200, 30, 0, -40].map(paidWith), [[-150], [-50], [-50], [-30], [], []]);
  assert.deepEqual([20, 21, 22, 23, 24].map((day) => paidWith(1000, day).length), [1, 0, 1, 0, 1]);
  assert.equal(tribute.tributeOfEvening({ isPaying: false, askedDay: 20 }, { gold: 3000 }, 20).length, 0);
});

test('a no costs a quarter of the gold and happiness, but nobody dies and no debt begins', () => {
  const visitWith = (gold, askedDay = 0) => plain(tribute.tributeRequest({ id: ENVOY }, { gold }, { askedDay }));
  assert.deepEqual([4000, 300, 60].map((gold) => visitWith(gold).changeIfRefused.gold), [-1000, -100, -60]);
  assert.deepEqual(Object.keys(visitWith(4000).changeIfRefused), ['gold', 'happiness']);
  assert.deepEqual(visitWith(4000).change, {});
  assert.notEqual(visitWith(4000).words, visitWith(4000, 5).words);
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
  assert.ok(row.change.gold <= -50);
  assert.ok(kingdom.amounts.gold >= 0);
  assert.equal(run('ROWS_OF_REALM').get('tribute').name, 'Tribute to the Great Kingdom');
});

test('in the game a no is paid at once, and no tribute follows', () => {
  const { kingdom, visit } = meetEnvoy(false);
  const lost = visit.before.gold - visit.after.gold;
  assert.ok(lost >= 100, `${lost} gold`);
  assert.equal(kingdom.audience.effects.arrived.some(({ id }) => id === 'tribute'), false);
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
  assert.deepEqual(plain(open(older).tribute), { isNoticed: false, isPaying: false, askedDay: 0, paid: 0 });
});

test('the board of the quests shows when the next payment is due and what has been paid', () => {
  const { kingdom } = meetEnvoy(true);
  const paperOf = () => plain(kingdom.audience.questPapers(kingdom.day, kingdom.amounts)).find(({ id }) => id === 'tribute');
  const { paid } = kingdom.audience.tribute;
  assert.ok(paid >= 50);
  assert.equal(paperOf().rows[0][1], 'tonight');
  assert.equal(paperOf().rows[2][1], paid);
  kingdom.sleep();
  assert.equal(paperOf().rows[0][1], 'tomorrow');
  const { kingdom: other } = meetEnvoy(false);
  assert.deepEqual(plain(tribute.tributePapers(other.audience.tribute, other.amounts, other.day)), []);
});
