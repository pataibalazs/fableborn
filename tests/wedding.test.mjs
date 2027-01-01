// The quest of Isabella Rose: five wishes, each twice as dear as the one before it, and then she is the queen.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gameFile } from './load-game.mjs';
import { openPage } from './open-page.mjs';
import { loadRules } from './realm/kingdom.mjs';

const ISABELLA = 'florian-holdstill';
const PRICES = [100, 200, 400, 800, 1600];
const DAY = 30;
const plain = (value) => JSON.parse(JSON.stringify(value));
const amountsWith = (amounts) => ({ gold: 5000, bread: 300, wood: 300, people: 120, happiness: 80, ...amounts });

// A court where she stands before the king and has heard "granted" times yes.
function courtWith(granted, { seed = 3, lastPlanned = DAY } = {}) {
  const run = loadRules(seed);
  const audience = run('new Audience()');
  const past = audience.guestBook.planner.history.get(ISABELLA);
  Object.assign(past, { visitsDone: granted, lastPlanned });
  const ask = (amounts = amountsWith(), day = DAY) => {
    const request = audience.introduce(audience.guestBook.requestOf(ISABELLA));
    return run('askedRequest')(audience, { request, next: null, day, amounts });
  };
  const answer = (accepted, amounts = amountsWith(), day = DAY) => {
    const request = ask(amounts, day);
    return run('settleAnswer')(audience, { request, accepted, day, decisions: 1, amounts });
  };
  return { run, audience, past, ask, answer };
}

test('every wish costs twice as much as the one before it, the same in every town, and she says the number', () => {
  PRICES.forEach((price, granted) => {
    const { ask } = courtWith(granted);
    [10, 50, 51, 400, 5000].forEach((people) => {
      const { words, bubbles, change } = ask(amountsWith({ people }), 200);
      assert.equal(change.gold, -price, `${people} people`);
      assert.match(words, new RegExp(`\\b${price} gold\\b`));
      assert.deepEqual(plain(bubbles), [words]);
    });
  });
});

test('the village has a row of its own in the one table of her prices', () => {
  const { run, ask, audience } = courtWith(2);
  run('WEDDING').prices.village = [25, 50, 100, 200, 400];
  const inVillage = ask(amountsWith({ people: 50 }));
  const inTown = ask(amountsWith({ people: 51 }));
  assert.deepEqual([inVillage.change.gold, inTown.change.gold], [-100, -400]);
  assert.match(inVillage.words, /100 gold/);
  const [paper] = audience.questPapers(DAY, amountsWith({ people: 50 }));
  assert.equal(paper.rows[1][1], 100, 'and the paper says the same');
});

test('each wish brings one happiness, the wedding ten, and a no takes one', () => {
  PRICES.forEach((price, granted) => {
    const isWedding = granted === PRICES.length - 1;
    assert.deepEqual(plain(courtWith(granted).answer(true).now), { happiness: isWedding ? 10 : 1, gold: -price });
    assert.deepEqual(plain(courtWith(granted).answer(false).now), { happiness: -1 });
  });
});

test('one no and everything begins again after 13 days, and inside the quest she comes every 7 days', () => {
  const { audience, past, answer, ask } = courtWith(0);
  answer(true);
  assert.deepEqual([past.visitsDone, past.nextDay], [1, DAY + 7]);
  assert.equal(audience.hasNextWish(ISABELLA), true);
  answer(true);
  answer(true);
  assert.equal(past.visitsDone, 3);
  answer(false);
  assert.deepEqual([past.visitsDone, past.nextDay], [0, DAY + 13]);
  assert.equal(audience.hasNextWish(ISABELLA), false);
  assert.equal(ask().change.gold, -100);
});

test('whoever has too little gold has not said no: she waits for a week and wants the same', () => {
  PRICES.forEach((price, granted) => {
    const poor = amountsWith({ gold: price - 301 }); // 300 can be borrowed
    const { run, past, ask, answer } = courtWith(granted);
    const asked = ask(poor);
    assert.equal(run('choiceOf')(asked, poor).canAccept, false);
    assert.equal(asked.sorry, run('WEDDING.waits'));
    assert.deepEqual(plain(answer(false, poor).now), {});
    assert.deepEqual([past.visitsDone, past.nextDay], [granted, DAY + 7]);
    assert.equal(ask().change.gold, -price);
  });
});

test('a paper on the board shows how far the quest is, from the first yes to the wedding', () => {
  const paperAfter = (granted, nextDay) => {
    const { audience, past } = courtWith(granted);
    past.nextDay = nextDay;
    return audience.questPapers(DAY, amountsWith()).find(({ id }) => id === ISABELLA);
  };
  assert.equal(paperAfter(0, DAY), undefined);
  assert.equal(paperAfter(5, DAY), undefined);
  const { rows, bar, look } = plain(paperAfter(2, DAY + 7));
  assert.equal(look, ISABELLA);
  assert.deepEqual(rows, [['She wants', 'A rose garden'], ['It costs', 400], ['She asks again', 'in 7 days']]);
  assert.deepEqual(bar, { value: 2, of: 5, label: 'Wishes granted' });
  assert.equal(paperAfter(1, DAY + 1).rows[2][1], 'tomorrow');
  assert.equal(paperAfter(1, DAY - 2).rows[2][1], 'soon');
});

test('a king who always says yes marries her: the first wish comes after 13 days, and then one comes every week', async () => {
  const page = await openPage({ protocol: 'file:' });
  const { audience } = page;
  const visits = [];
  for (let day = 1; day <= 90 && !audience.isMarried; day += 1) {
    const isThere = page.playDay(true).some(({ id }) => id === ISABELLA);
    if (isThere) visits.push(day);
  }
  assert.equal(audience.isMarried, true);
  assert.equal(visits.length, 5);
  assert.ok(visits[0] >= 13, 'a new king is too poor for her');
  const waits = visits.slice(1).map((day, index) => day - visits[index]);
  waits.forEach((wait) => assert.ok(wait >= 7 && wait <= 9, `${waits} days`));
});

test('the queen wears her dress, and a little joy comes every evening', () => {
  const { run, audience, answer } = courtWith(4);
  assert.equal(audience.personOf(ISABELLA).look, run('TODAYS_LOOKS')[ISABELLA]);
  answer(true);
  assert.equal(audience.isMarried, true);
  assert.equal(audience.personOf(ISABELLA).look, run('TODAYS_LOOKS')[`${ISABELLA} queen`]);
  assert.deepEqual(plain(audience.presentsOfQueen()), [{ id: ISABELLA, change: { happiness: 1 } }]);
  assert.equal(audience.guestBook.planner.mayCome(ISABELLA), false);
});

test('she whispers about the secret group and about nobody else, from the morning after the wedding', () => {
  const whisperOf = (id, { granted = 5, lastPlanned = 20 } = {}) => {
    const { run, audience } = courtWith(granted, { lastPlanned });
    return run('withWhisper')({ id }, audience, DAY).whisper;
  };
  const { run } = courtWith(5);
  const secretOnes = Object.keys(run('CROWN_PEOPLE'));
  assert.ok(secretOnes.length >= 6);
  secretOnes.forEach((id) => assert.equal(whisperOf(id), 'I would not trust this one.', id));
  ['mawrice', 'tax-collector', 'villager'].forEach((id) => assert.equal(whisperOf(id), undefined, id));
  assert.equal(whisperOf('crown-duck', { granted: 4 }), undefined, 'not before the wedding');
  assert.equal(whisperOf('crown-duck', { lastPlanned: DAY }), undefined, 'not on the day of the wedding');
});

test('her rose stays on the shelf when her wishes begin again, and is brought only once', () => {
  const { run, audience, past, answer } = courtWith(2);
  const rose = { guest: ISABELLA, visit: run('WEDDING.rose'), orFact: run('ROSE_IS_KEPT') };
  answer(true);
  assert.equal(past.visitsDone, rose.visit);
  assert.equal(audience.storybook.facts.has(rose.orFact), false);
  answer(false);
  assert.equal(audience.storybook.facts.has(rose.orFact), true);
});

const savesOfReleases = readdirSync(gameFile('tests/saves')).filter((name) => name.endsWith('.json'));
const oldKingdoms = savesOfReleases.flatMap((name) => JSON.parse(readFileSync(gameFile(`tests/saves/${name}`), 'utf8')).kingdoms);

test('older kingdoms go on: the old wishes count, and whoever is married stays married', async () => {
  const seen = new Set();
  for (const saved of oldKingdoms) {
    const { visitsDone = 0 } = saved.guests.history[ISABELLA] ?? {};
    const wasMarried = saved.stories.facts.includes(`gone-${ISABELLA}`);
    const key = `${visitsDone} ${wasMarried}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const { audience, run } = await openPage({ protocol: 'file:', saved });
    const { facts } = run('withThirdGame')(saved).stories;
    assert.equal(audience.isMarried, wasMarried, key);
    assert.equal(audience.guestBook.wishesGranted, visitsDone, key);
    assert.equal(facts.includes('rose-is-kept'), visitsDone === 2, key);
    if (!wasMarried) assert.equal(audience.guestBook.requestOf(ISABELLA).change.gold, -PRICES[visitsDone], key);
  }
  ['0 false', '1 false', '4 false', '5 true'].forEach((key) => assert.ok(seen.has(key), key));
});
