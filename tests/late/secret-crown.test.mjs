// The secret group: its people come one by one, a yes always does damage in the evening, and then the herald warns the king.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TestKingdom, loadRules } from '../realm/kingdom.mjs';

const plain = (value) => JSON.parse(JSON.stringify(value));
const RICH = { gold: 2000, bread: 200, wood: 100, people: 100, happiness: 60 };

function groupWith(luck) {
  const run = loadRules(1);
  const story = run('LATE_STORIES').get('crown');
  run('Math').random = () => luck;
  const people = Object.keys(plain(run('CROWN_PEOPLE')));
  return { run, story, people, facts: new Set() };
}

test('the herald announces them before the first one comes, and he does not say what the signs are', () => {
  const { story, people, facts } = groupWith(0);
  const begun = story.begin({ facts });
  const arrival = story.announces({ own: begun });
  assert.match(arrival, /secret group[^]*secret sign[^]*talk strangely/);
  assert.doesNotMatch(arrival, /crown|scarf|fts|neck/i);
  assert.deepEqual(plain(story.visitorsOf({ day: 9, own: begun, amounts: RICH })), [], 'on this day nobody of them comes');
  const { own: nextMorning } = story.evening({ facts, own: begun, amounts: RICH });
  assert.equal(story.announces({ own: nextMorning }), undefined, 'he says it once');
  assert.deepEqual(plain(story.visitorsOf({ day: 10, own: nextMorning, amounts: RICH })), [people[0]]);
});

test('after the first damage he says nothing, because the king has heard of them', () => {
  const { story, people, facts } = groupWith(0);
  const [visitorId] = people;
  const { own: heard } = story.evening({ facts, own: story.begin({ facts }), amounts: RICH });
  const tricked = story.answer({ visitorId, accepted: true, day: 10, own: heard });
  const { own: morning } = story.evening({ facts, own: tricked, amounts: RICH });
  assert.equal(story.announces({ own: morning }), undefined);
  assert.deepEqual(plain(story.visitorsOf({ day: 11, own: morning, amounts: RICH })), []);
});

test('an older kingdom in which they have done nothing yet hears of them as well, and nobody comes before', () => {
  const { story, people, facts } = groupWith(0);
  const old = { left: people, strikes: 0, lastDay: 8, delay: 0 };
  const { own: morning } = story.evening({ facts, own: old, amounts: RICH });
  assert.match(story.announces({ own: morning }), /secret group/);
  assert.deepEqual(plain(story.visitorsOf({ day: 20, own: morning, amounts: RICH })), []);
});

test('after more damage he only says what is gone, also when it was the last of them', () => {
  const { story, facts } = groupWith(0);
  const visitorId = 'crown-truth';
  const tricked = story.answer({ visitorId, accepted: true, own: { left: [visitorId], strikes: 1 } });
  const { own: morning, line } = story.evening({ facts, own: tricked, amounts: RICH });
  assert.match(line, /^The secret group was at work again\. Everybody told the truth today\./);
  assert.equal(story.announces({ own: morning }), 'They have struck again, Your Majesty! 30 happiness is gone.');
  assert.deepEqual(plain(story.visitorsOf({ day: 9, own: morning, amounts: RICH })), []);
  assert.equal(story.evening({ facts, own: morning, amounts: RICH }).own, null, 'and then it is over');
});

test('when they come back in the same kingdom nobody explains them again as something new', () => {
  const { story, people, facts } = groupWith(0);
  const [visitorId] = people;
  const first = story.begin({ facts });
  assert.equal(first.strikes, 0);
  const tricked = story.answer({ visitorId, accepted: true, own: first });
  story.evening({ facts, own: tricked, amounts: RICH });
  const second = story.begin({ facts });
  const trickedAgain = story.answer({ visitorId, accepted: true, own: second });
  const { own: morning, line } = story.evening({ facts, own: trickedAgain, amounts: RICH });
  assert.match(line, /^The secret group was at work again\./);
  const lost = Object.entries(plain(morning.loss)).find(([good]) => good !== 'happiness');
  const [, change] = lost;
  const news = story.announces({ own: morning });
  assert.match(news, new RegExp(`struck again, Your Majesty! ${-change} [a-z]+ (is|are) gone\\.$`));
  assert.doesNotMatch(news, /sign|strange|mysterious/, 'and no help');
});

test('they come one by one, each of them once', () => {
  const { story, people } = groupWith(0);
  let own = { left: people, strikes: 0 };
  let day = 9;
  const seen = [];
  while (own) {
    const [visitorId] = story.visitorsOf({ day, own, amounts: RICH });
    seen.push(visitorId);
    own = story.answer({ visitorId, accepted: false, day, own });
    day += 6;
  }
  assert.deepEqual(seen, people);
  assert.equal(people.length, 9);
});

test('what all of them offer is so good that everybody says yes, and the evening always takes much more', () => {
  const { run, story, people, facts } = groupWith(0);
  const lost = people.map((visitorId) => {
    const atOnce = Object.values(plain(story.requestOf({ visitorId }).change));
    const gains = atOnce.filter((amount) => amount > 0);
    const costs = atOnce.filter((amount) => amount < 0);
    assert.ok(gains.length === 1 && gains[0] >= 10 && gains[0] <= 50, `${visitorId} brings something nice, but never more than 50`);
    assert.ok(costs.every((amount) => amount >= -10), `${visitorId} costs next to nothing`);
    const own = story.answer({ visitorId, accepted: true, own: { left: people, strikes: 0 } });
    const { change, line, picture, title, look } = story.evening({ facts, own, amounts: RICH });
    const { name } = run('realmVisitorsById').get(visitorId);
    assert.equal(picture, 'crown-meeting', 'the same for all of them');
    assert.match(line, /^A secret group is at work in your town\. [A-Z]/);
    [title, line].forEach((text) => assert.doesNotMatch(text, new RegExp(`${name}|\\b(he|she|his|her)\\b`, 'i')));
    assert.notEqual(look, visitorId, 'nobody is told who it was');
    assert.doesNotMatch(line, /\{|somebody/i, 'he has to find out himself');
    return plain(change);
  });
  assert.deepEqual(lost, [{ people: -25, happiness: -15 }, { people: -25 }, { people: -25, happiness: -25 }, { wood: -100, happiness: -15 }, { gold: -665 }, { bread: -65 },
    { gold: -665 }, { bread: -200 }, { happiness: -30 }]);
});

test('one of them comes every four to six days, and only to a king with more than 600 gold', () => {
  const daysUntilNext = (gold, luck) => {
    const { story, people } = groupWith(luck);
    const amounts = { ...RICH, gold };
    const own = story.answer({ visitorId: people[0], accepted: false, day: 30, own: { left: people, strikes: 0 } });
    const comes = (day) => plain(story.visitorsOf({ day, own, amounts })).length === 1;
    return [31, 32, 33, 34, 35, 36, 37, 90].find(comes) - 30;
  };
  const lucks = [0, 0.5, 0.99];
  assert.deepEqual(lucks.map((luck) => daysUntilNext(601, luck)), [4, 5, 6]);
  assert.deepEqual(lucks.map((luck) => daysUntilNext(600, luck)), [NaN, NaN, NaN]);
  const { story } = groupWith(0);
  assert.deepEqual([600, 601].map((gold) => story.isReady({ day: 90, amounts: { ...RICH, gold } })), [false, true]);
});

test('whoever was promised by the seer comes on his day also when the gold is gone', () => {
  const { story, people } = groupWith(0);
  const own = { left: people, strikes: 1, lastDay: 10, delay: 1, promisedDay: 16 };
  const comes = (day) => plain(story.visitorsOf({ day, own, amounts: { ...RICH, gold: 5 } })).length === 1;
  assert.deepEqual([15, 16, 17].map(comes), [false, true, true]);
  assert.equal(story.isPromised({ own }), true);
  assert.equal(story.answer({ visitorId: people[0], accepted: false, day: 16, own }).promisedDay, undefined);
});

test('the joy that they promise is given whole, also to happy people', () => {
  const { run, story } = groupWith(0);
  const joyOf = (request) => plain(run('changeOfAnswer')(request, true, 'trade', { ...RICH, happiness: 70 })).happiness;
  const request = story.requestOf({ visitorId: 'crown-duck' });
  assert.equal(joyOf(request), 10);
  assert.equal(joyOf({ ...request, isWholeJoy: false }), 2, 'any other guest gives less to them');
});

test('a poor king never loses more than he has, and the goat leaves no bread at all', () => {
  const { run } = groupWith(0);
  const lostOf = (id, amounts) => plain(run('damageOfCrown')(id, { ...RICH, ...amounts }).change);
  assert.deepEqual(lostOf('crown-apples', { gold: 120 }), { gold: -40 });
  assert.deepEqual(lostOf('crown-goat', { bread: 7 }), { bread: -7 });
  assert.deepEqual(lostOf('crown-hiding', { people: 45 }), { people: -10 });
});

test('whoever wears no scarf says a strange word in italics, and nobody else of them does', () => {
  const { run, people } = groupWith(0);
  const hasScarf = (id) => run('LATE_LOOKS')[id].front !== undefined;
  const saysSecretWord = (id) => / _fts_$/.test(run('CROWN_PEOPLE')[id].words);
  assert.equal(people.filter(hasScarf).length, 6);
  const tops = people.filter(hasScarf).map((id) => run('LATE_LOOKS')[id].top);
  tops.forEach((top) => assert.ok(!['purple', 'brown', 'red'].includes(top), `the scarf cannot be seen on ${top}`));
  people.forEach((id) => assert.notEqual(hasScarf(id), saysSecretWord(id), id));
});

test('a no costs one happiness, whoever it was', () => {
  const { story, people } = groupWith(0);
  people.forEach((visitorId) => assert.deepEqual(plain(story.requestOf({ visitorId }).changeIfRefused), { happiness: -1 }, visitorId));
});

test('nobody of them shouts a word in capital letters', () => {
  const { run, people } = groupWith(0);
  const SHOUTED = /(?<!\p{L})\p{Lu}{2,}(?!\p{L})/u;
  people.forEach((id) => {
    const { words, thanks, sorry } = run('CROWN_PEOPLE')[id];
    [words, thanks, sorry].forEach((text) => assert.doesNotMatch(text, SHOUTED));
  });
});

test('everybody of the group has a look, a picture of the evening and a voice of his own', () => {
  const { run, people } = groupWith(0);
  people.forEach((id) => {
    assert.ok(run('LATE_LOOKS')[id], id);
    assert.ok(run('realmVisitorsById').get(id).voice, id);
  });
});

test('what belongs to a later version never begins, however long somebody plays', () => {
  const run = loadRules(1);
  const waiting = plain([...run('WAITING_STORIES')]);
  waiting.forEach((id) => assert.ok(run('LATE_STORIES').has(id), id));
  const kingdom = new TestKingdom({ seed: 4, amounts: { ...RICH, gold: 5000 }, run });
  for (let day = 1; day <= 120; day += 1) {
    kingdom.playDay(() => false);
    kingdom.amounts = { ...RICH, gold: 5000 };
    kingdom.sleep();
  }
  const { begun } = kingdom.audience.late;
  assert.deepEqual(waiting.filter((id) => id in begun), []);
  assert.ok(begun.crown >= 1, 'the secret group was there');
});
