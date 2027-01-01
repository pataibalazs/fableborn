// A quest: somebody stands on the road to the town and lets nobody in. As long as he is there nobody new comes: not in the evening,
// and no guest who brings people, and every evening he keeps a part of the tax. He never stands before the king, the herald announces
// him. Everybody who can fight now has only this in mind: every day one or two of them offer to beat him. The better one of them
// fights, the more gold he wants. Whoever loses comes home hurt and lets all the others try first. On the first morning the herald
// tells the king about it. When Kenji lives in the town and is at home, he offers it from the second day on, instead of all the
// others. He always wins, see kenji.js.
const BLOCKER_RULES = { chanceOfSecond: 0.3, joy: 6, cardEvery: 3, shareOfTax: 0.1 };
const FIGHT_VISIT = 'fight-';

const BLOCKER_WORDS = {
  name: 'Ulric Standstill',
  title: 'The road is closed',
  goal: 'A fighter beats him, and the road is free again.',
  begins: 'Trouble, Your Majesty! A huge man stands on the road and lets nobody into your town. He takes a part of your tax, too. Somebody has to beat him!',
  stays: 'He is still standing on the road. Nobody new came, and he kept a part of your tax.',
  lost: 'The man on the road won. Your fighter came home hurt, but not everybody was so lucky.',
  free: 'The road is free',
  won: 'Your fighter won! The road is free, and new people can come again.',
  note: '(The road is closed: today nobody can come into your town.)',
  rows: { days: 'Days without new people', missed: 'People who had to turn back', taken: 'Gold that he kept', tried: 'Fighters who tried it' },
};

// The king's own fighters, how often they win, and what they want for it. Each of them thinks he is the best one. Two of them win
// always or never: that depends on the number of the day. The second sentence of each is for a king who has hardly
// anything.
const FIGHTERS_OF_ROAD = {
  'sir-osbert-rustwick': {
    winShare: 0.2, price: { share: 0.05, least: [10, 20, 30, 30, 50] },
    words: [
      'A huge man blocks your road, Your Majesty! For {price} gold I fight him. Out of ten fights I win two. I am old, but still much better than that young Steele! Shall I go?',
      'A huge man blocks your road, Your Majesty! For a small purse I fight him. Out of ten fights I win two. I am old, but still much better than that young Steele! Shall I go?',
    ],
    thanks: 'Then I go. My knees squeak, so he will hear me coming.', sorry: 'Maybe you are right. Then the road stays closed.',
  },
  'sir-cedric-clatterby': {
    winShare: 0.3, price: { share: 0.08, least: [20, 30, 50, 50, 80] },
    words: [
      'A huge man blocks your road, Your Majesty! For {price} gold I fight him. Out of ten fights I win three. I am much better than rusty old Osbert! Shall I go?',
      'A huge man blocks your road, Your Majesty! For a small purse I fight him. Out of ten fights I win three. I am much better than rusty old Osbert! Shall I go?',
    ],
    thanks: 'Good. My sword is sharp, and I am ready.', sorry: 'Then he stays there, and nobody comes in.',
  },
  'sir-evenfall': {
    winShare: 0.5, winsOn: 'even', price: { share: 0.25, least: [60, 100, 150, 150, 250] },
    words: [
      'A huge man blocks your road, Your Majesty! For {price} gold I fight him today. On even days I always win, on odd days never. I am much better than Sir Oddbright! Shall I go?',
      'A huge man blocks your road, Your Majesty! For a small purse I fight him today. On even days I always win, on odd days never. I am much better than Sir Oddbright! Shall I go?',
    ],
    thanks: 'Then I ride. In the evening you will know how it went.', sorry: 'Then your road belongs to him for one more day.',
  },
  'sir-oddbright': {
    winShare: 0.5, winsOn: 'odd', price: { share: 0.25, least: [60, 100, 150, 150, 250] },
    words: [
      'A huge man blocks your road, Your Majesty! For {price} gold I fight him today. On odd days I always win, on even days never. I am much better than Sir Evenfall! Shall I go?',
      'A huge man blocks your road, Your Majesty! For a small purse I fight him today. On odd days I always win, on even days never. I am much better than Sir Evenfall! Shall I go?',
    ],
    thanks: 'Hurrah! I ride at once. Look out for me in the evening!', sorry: 'Then the road stays closed. What a pity!',
  },
  monky: {
    winShare: 0.6, price: { share: 0.2, least: [50, 80, 120, 120, 200] },
    words: [
      'A huge man blocks your road, Your Majesty! For {price} gold I fight him with my stick. Out of ten fights I win six. I am better than all your knights! Shall I go?',
      'A huge man blocks your road, Your Majesty! For a small purse I fight him with my stick. Out of ten fights I win six. I am better than all your knights! Shall I go?',
    ],
    thanks: 'My stick and I will be quick.', sorry: 'Then people keep turning back. That is sad.',
  },
};
const FIGHTER_IDS = Object.keys(FIGHTERS_OF_ROAD);

// 0 is never, 1 is always.
function winShareOn(day, fighterId) {
  const { winShare, winsOn } = FIGHTERS_OF_ROAD[fighterId];
  if (!winsOn) return winShare;
  const kindOfDay = day % 2 === 0 ? 'even' : 'odd';
  return kindOfDay === winsOn ? 1 : 0;
}

const fighterOfVisit = (visitorId) => visitorId.replace(FIGHT_VISIT, '');

// They have no time for a dragon, a tribute or anything else.
const isFighterOfRoad = (id) => FIGHTER_IDS.includes(id);

// Al Liance's friends come all the same. Whoever would bring people says that they cannot come in.
function withoutNewPeople(request) {
  const { people = 0, ...others } = request.change;
  if (people <= 0) return request;
  const usual = bubblesOf(request);
  const last = usual.length - 1;
  const lastWithNote = withNote(usual[last], BLOCKER_WORDS.note);
  const bubbles = usual.with(last, lastWithNote);
  const words = bubbles.join(' ');
  return { ...request, change: others, bubbles, words };
}

function shuffledFighters() {
  const drawn = FIGHTER_IDS.map((id) => ({ id, place: Math.random() }));
  drawn.sort((one, other) => one.place - other.place);
  return drawn.map(({ id }) => id);
}

const fightersOfNextDay = () => (Math.random() < BLOCKER_RULES.chanceOfSecond ? 2 : 1);

// The next ones in the row, but nobody whose family mourns.
function fightersOfToday({ order, coming }, effects) {
  const ready = order.filter((id) => !effects.isMourning(id));
  return ready.slice(0, coming);
}

const priceOfFight = (amounts, fighterId) => rarePrice(FIGHTERS_OF_ROAD[fighterId].price, amounts);

// What he keeps of the tax of this evening.
function takenOnRoad(amounts) {
  const part = Math.round(taxOf(amounts) * BLOCKER_RULES.shareOfTax);
  const inPurse = Math.max(0, amounts.gold);
  return Math.min(part, inPurse);
}

// How the evening looks: after a fight always, otherwise only now and then.
function cardOfRoad({ days, fights }) {
  const { stays, lost } = BLOCKER_WORDS;
  if (fights.length > 0) return { line: lost, picture: 'blocker-lost' };
  const isTime = days > 0 && days % BLOCKER_RULES.cardEvery === 0;
  return isTime ? { line: stays, picture: 'blocker-bad' } : {};
}

const isRoadWon = ({ fights }) => fights.includes(true);

FIGHTER_IDS.forEach((id) => {
  const { name, rank } = TODAYS_CAST.get(id);
  addLateVisitor(`${FIGHT_VISIT}${id}`, { name, rank, voice: CAST_VOICES[id], look: TODAYS_LOOKS[id] });
});

addLateStory({
  id: 'blocker',
  isQuest: true,
  beginsByItself: true, // what the fighters want follows the purse of the king, so he does not have to be rich
  comesBesideQuest: true, // or a king who never ends another quest would hardly ever see him
  comesFirst: true, // his visitors before those of all the other stories
  restDays: RARE_DAYS.blocker.restDays,
  words: { ...BLOCKER_WORDS, offers: FIGHTERS_OF_ROAD },

  // Somebody must want to come in, or nobody would notice him.
  isReady({ day, amounts }) {
    const isTime = day >= GUEST_STORY_RULES.firstDay && arrivalsFor(amounts) >= 3;
    return isTime && isLuckyEvening(RARE_DAYS.blocker);
  },

  begin() {
    return { days: 0, missed: 0, taken: 0, tried: 0, order: shuffledFighters(), coming: fightersOfNextDay(), fights: [] };
  },

  // Whether nobody can come into the town now. After a victory the road is free on the same evening.
  blocksRoad({ own }) {
    return !isRoadWon(own);
  },

  // As far as the king can know: only Kenji wins at once.
  blocksRoadUntilEvening({ own }) {
    return own !== undefined && !own.isWonByKenji;
  },

  // What the herald says on the first morning.
  announces({ own }) {
    return own.days === 0 ? BLOCKER_WORDS.begins : undefined;
  },

  visitorsOf({ own, effects, audience }) {
    const isKenjiReady = own.days > 0 && isKenjiHome(audience.late);
    if (isKenjiReady) return [KENJI_ON_ROAD];
    const ids = fightersOfToday(own, effects);
    return ids.map((id) => `${FIGHT_VISIT}${id}`);
  },

  requestOf({ visitorId, amounts, audience }) {
    if (visitorId === KENJI_ON_ROAD) return { ...KENJI_WORDS.road, change: {}, changeIfRefused: { ...SAD_ABOUT_NO } };
    const id = fighterOfVisit(visitorId);
    const { words: [exact, cheap], thanks, sorry } = FIGHTERS_OF_ROAD[id];
    const price = priceOfFight(amounts, id);
    const words = price < EXACT_PRICE_FROM ? cheap : filled(exact, { price });
    const name = audience.guestBook.nameOf(id);
    return { name, words, thanks, sorry, change: { gold: -price }, changeIfRefused: { ...SAD_ABOUT_NO } };
  },

  // How the fight goes is decided with the yes, so nobody can try it again by closing the page.
  answer({ visitorId, accepted, own, day, audience }) {
    if (visitorId === KENJI_ON_ROAD) return accepted ? { ...own, tried: own.tried + 1, fights: [...own.fights, true], isWonByKenji: true } : own;
    const id = fighterOfVisit(visitorId);
    const others = own.order.filter((other) => other !== id);
    const known = { ...own, order: [...others, id] }; // after a no as well, so everybody gets his turn
    if (!accepted) return known;
    const isWon = Math.random() < winShareOn(day, id);
    audience.late.noteFight({ id, day, isWon });
    return { ...known, tried: own.tried + 1, fights: [...own.fights, isWon] };
  },

  evening({ own, effects, amounts }) {
    const { title, free, won } = BLOCKER_WORDS;
    const look = 'blocker';
    const line = own.isWonByKenji ? KENJI_WORDS.won : won;
    if (isRoadWon(own)) return { own: null, change: { happiness: BLOCKER_RULES.joy }, title: free, look, line, picture: 'blocker-good' };
    const card = cardOfRoad(own);
    const missed = own.missed + effects.turnedAway;
    const gold = takenOnRoad(amounts);
    const taken = (own.taken ?? 0) + gold; // he has not always taken something
    const next = { ...own, days: own.days + 1, missed, taken, coming: fightersOfNextDay(), fights: [] };
    const change = gold > 0 ? { gold: -gold } : {};
    return { own: next, change, title, look, ...card };
  },

  quest({ own }) {
    const { days, missed, taken = 0, tried } = own;
    const labels = BLOCKER_WORDS.rows;
    const rows = [
      [labels.days, String(days)],
      [labels.missed, String(missed)],
      [labels.taken, String(taken)],
      [labels.tried, String(tried)],
    ];
    return { title: BLOCKER_WORDS.title, goal: BLOCKER_WORDS.goal, rows };
  },
});
