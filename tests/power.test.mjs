// The sauna and the town bath need the same power as the data center and the network: whoever signs one of them cuts off the others.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadRules } from './realm/kingdom.mjs';
import { openPage } from './open-page.mjs';

const run = loadRules();
const plain = (value) => JSON.parse(JSON.stringify(value));
const { guests } = run('new GuestBook()');
const START = { gold: 1000, bread: 100, wood: 50, people: 100, happiness: 50 };
const BOXES = ['telon-pusk', 'zark-muckerberg'];
const WARM = ['sven-sweatson', 'baron-bubbles'];
const requestOf = (id) => ({ ...guests.get(id).visits[0], id });
const sign = (audience, request, day = 1) => {
  if (request.mission) audience.begin(request, day);
  audience.record(request, day, true, 1);
};
const idsOf = (deals) => plain(deals.map(({ id }) => id));
const isResting = (audience, id) => audience.effects.missionOf(id)?.isStopping === true;

test('each of the four cuts off both of the other side at once, and never its own neighbour', () => {
  [[BOXES, WARM], [WARM, BOXES]].forEach(([first, second]) => {
    second.forEach((id) => {
      const audience = run('new Audience()');
      first.forEach((other) => sign(audience, requestOf(other)));
      assert.deepEqual(idsOf(audience.effects.missions), first);
      assert.deepEqual(first.map((other) => isResting(audience, other)), [false, false]);
      assert.deepEqual(idsOf(audience.rivalsOf(requestOf(id))), first);
      sign(audience, requestOf(id));
      assert.deepEqual(first.map((other) => isResting(audience, other)), [true, true]);
      assert.equal(isResting(audience, id), false);
      const evening = plain(audience.effects.angryOwnersOfTomorrow());
      assert.deepEqual(evening, first.map((other) => ({ id: `power-${other}` })));
      const amounts = audience.endDay(1, START);
      const paid = plain(audience.effects.arrived).filter(({ isDeal }) => isDeal);
      assert.deepEqual(paid.map((gift) => gift.id), [id], 'without power nobody pays');
      assert.ok(amounts);
    });
  });
});

test('a no, and other deals, cut off nobody', () => {
  const audience = run('new Audience()');
  sign(audience, requestOf('telon-pusk'));
  audience.record(requestOf('sven-sweatson'), 1, false, 2);
  assert.equal(isResting(audience, 'telon-pusk'), false);
  ['adam-wondra', 'shady-sid', 'barnaby-bugg'].forEach((id) => assert.deepEqual(idsOf(audience.rivalsOf(requestOf(id))), []));
  assert.deepEqual(plain(audience.effects.angryOwnersOfTomorrow()), []);
});

test('the angry owner signs again and cuts off the other one, or loses his deal for good', async () => {
  const page = await openPage();
  const { audience } = page;
  sign(audience, requestOf('telon-pusk'));
  sign(audience, requestOf('sven-sweatson'));
  const saved = page.save();
  const again = await openPage({ saved });
  assert.deepEqual(plain(again.audience.effects.angryOwnersOfTomorrow()), [{ id: 'power-telon-pusk' }], 'also after closing the page');

  const planned = audience.guestBook.requests.slice(0, 7);
  const count = planned.length;
  const coming = audience.makeRoomFor(audience.effects.angryOwnersOfTomorrow(), planned, 2);
  assert.equal(coming.length, count, 'never one decision more');
  const angry = audience.readyRequest(coming.find(({ id }) => id === 'power-telon-pusk'), 2, START);
  assert.equal(angry.name, 'Telon Pusk');
  assert.equal(angry.bubbles.length, 2);
  assert.deepEqual(idsOf(audience.rivalsOf(angry)), ['sven-sweatson']);
  sign(audience, angry, 2);
  assert.deepEqual([isResting(audience, 'telon-pusk'), isResting(audience, 'sven-sweatson')], [false, true]);
  assert.deepEqual(plain(audience.effects.angryOwnersOfTomorrow()), [{ id: 'power-sven-sweatson' }]);

  const cold = audience.readyRequest({ ...angry, id: 'power-sven-sweatson' }, 3, START);
  audience.record(cold, 3, false, 1);
  assert.deepEqual(idsOf(audience.effects.missions), ['telon-pusk']);
  assert.deepEqual(plain(audience.effects.angryOwnersOfTomorrow()), []);
});
