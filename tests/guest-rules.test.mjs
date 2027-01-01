// The rules of the guests that the owner of the game has written down: what a no costs, what comes only once, how many come for free
// on one day, and when Sir Osbert, Zark and the attackers come.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TestKingdom } from './realm/kingdom.mjs';

const TOWN = { gold: 900, bread: 400, wood: 300, people: 300, happiness: 70 };
const DAYS = 160;
const NO_COSTS_NOTHING = ['tax-collector', 'late-blocker', 'the-dark-one', 'mighty-envoy'];
const ATTACKERS = ['attila-the-hungry', 'ragnar-lothbrok', 'grumbold', 'horrible-beast'];

// Plays with the same amounts every morning, so that everybody finds what he needs. Returns all visits: { day, id, visit, ... }.
function playLong(decide, { seed = 1, amounts = TOWN, days = DAYS } = {}) {
  const kingdom = new TestKingdom({ seed, amounts });
  const visits = [];
  for (let day = 1; day <= days; day += 1) {
    const seen = kingdom.playDay(decide);
    seen.forEach((visit) => visits.push({ ...visit, day, id: visit.request.id }));
    kingdom.sleep();
    kingdom.amounts = { ...amounts };
  }
  return { kingdom, visits };
}

const yes = playLong(() => true);
const no = playLong(() => false);

test('most noes are free, nobody is happier after one, and only those who are really angry cost happiness', () => {
  const refused = no.visits.filter(({ accepted, before }) => !accepted && before.happiness > 20);
  assert.ok(refused.length > 600);
  const costs = refused.map(({ id, request, before }) => {
    const { happiness = 0 } = no.kingdom.rules.changeOfAnswer(request, false, 'trade', before);
    return { id, happiness, said: request.changeIfRefused?.happiness ?? 0 };
  });
  costs.forEach(({ id, happiness, said }) => assert.equal(happiness, said, `${id}: only what stands with the visit`));
  const free = costs.filter(({ happiness }) => happiness >= 0);
  const share = free.length / costs.length;
  assert.ok(share >= 0.6, `${Math.round(share * 100)}% of the noes are free`);
  costs.filter(({ id }) => NO_COSTS_NOTHING.includes(id)).forEach(({ id, happiness }) => assert.equal(happiness, 0, id));
});

test('on one day at most one of the planned guests asks for nothing', () => {
  const { guests } = yes.kingdom.audience.guestBook;
  for (let day = 2; day <= DAYS; day += 1) {
    const today = no.visits.filter((visit) => visit.day === day && guests.has(visit.id));
    const free = today.filter(({ request }) => request.isForFree);
    assert.ok(free.length <= 1, `day ${day}: ${free.map(({ id }) => id)}`);
  }
});

test('the big tree, the feast of Osmund and the weddings of Bridget do not come again', () => {
  const linesOf = (id) => yes.visits.filter((visit) => visit.id === id).map(({ request }) => request.words);
  const countOf = (id, pattern) => linesOf(id).filter((words) => pattern.test(words)).length;
  assert.ok(linesOf('timber-tom').length > 15);
  assert.equal(countOf('timber-tom', /big old tree/), 1);
  const firstHusbands = [/married tonight, and the whole town may come/, /My first husband/, /The baker loved his bread/, /went to buy milk/];
  firstHusbands.forEach((husband) => assert.equal(countOf('bridget-again', husband), 1, `${husband}`));
  assert.ok(countOf('bridget-again', /divorced at breakfast/) > 2);
  const oneCountry = /Let us be one country/;
  assert.ok(countOf('osmund-threeroof', oneCountry) <= 1);
  assert.ok(no.visits.filter(({ id }) => id === 'osmund-threeroof').every(({ request }) => !/feast/.test(request.words)), 'no feast before they are one country');
});

test('Sir Osbert only talks about shouting people when they are unhappy', () => {
  const ofOsbert = ({ id }) => id === 'sir-osbert-rustwick';
  const calm = yes.visits.filter(ofOsbert);
  assert.ok(calm.length > 10);
  calm.filter(({ before }) => before.happiness >= 40).forEach(({ request }) => assert.doesNotMatch(request.words, /shouting|angry/));
  const sad = playLong(() => false, { amounts: { ...TOWN, happiness: 35 }, days: 60 });
  const heard = sad.visits.filter(ofOsbert).map(({ request }) => request.words);
  assert.ok(heard.some((words) => /shouting|angry/.test(words)), `${heard}`);
});

test('Zark only comes when there is enough gold and wood for him', () => {
  const ofZark = ({ id }) => id === 'zark-muckerberg';
  assert.ok(no.visits.some(ofZark));
  const withoutWood = playLong(() => false, { amounts: { ...TOWN, wood: 20 }, days: 60 });
  assert.ok(!withoutWood.visits.some(ofZark));
});

test('the attackers keep away from each other, and each of them comes about every 17 days', () => {
  const attacks = no.visits.filter(({ id }) => ATTACKERS.includes(id));
  attacks.slice(1).forEach(({ day, id }, index) => assert.ok(day - attacks[index].day >= 3, `${id} on day ${day}`));
  const daysBetween = DAYS / attacks.length;
  assert.ok(daysBetween > 3.5 && daysBetween < 6, `one every ${daysBetween} days`);
});

test('the magic of a guest is never the last thing of a day, because nobody would see it', () => {
  const MAGICIANS = ['fungilina', 'doc-tremor'];
  let seen = 0;
  for (let seed = 1; seed <= 6; seed += 1) {
    const { visits } = playLong(() => false, { seed });
    const ofMagic = visits.filter(({ id }) => MAGICIANS.includes(id));
    ofMagic.forEach((visit) => {
      const sameDay = visits.filter(({ day }) => day === visit.day);
      const isLast = sameDay.at(-1) === visit;
      assert.equal(isLast, false, `seed ${seed}, day ${visit.day}: ${visit.id}`);
      seen += 1;
    });
  }
  assert.ok(seen > 20, `${seen} visits`);
});

test('Grumbold says how many people he eats, and he eats exactly so many', () => {
  const { visits } = playLong(() => false);
  const ofGrumbold = visits.map(({ request }) => request).filter(({ id }) => id === 'grumbold');
  const saidExactly = ofGrumbold.filter(({ words }) => /I EAT \d+ OF/.test(words));
  assert.ok(saidExactly.length > 0);
  saidExactly.forEach(({ words, changeIfRefused }) => {
    const [, said] = words.match(/I EAT (\d+) OF/);
    assert.equal(Number(said), -changeIfRefused.people);
  });
});

test('six rare guests come for the first time only between day 10 and day 45', () => {
  for (let seed = 1; seed <= 4; seed += 1) {
    const { visits, kingdom } = playLong(() => false, { seed });
    const firstDays = Object.entries(kingdom.run('GUEST_SETTINGS').firstDays);
    assert.equal(firstDays.length, 6);
    firstDays.forEach(([id, firstDay]) => {
      const first = visits.find((visit) => visit.id === id);
      assert.ok(firstDay >= 10 && firstDay <= 45);
      if (first) assert.ok(first.day >= firstDay, `${id} on day ${first.day}`);
    });
  }
});
