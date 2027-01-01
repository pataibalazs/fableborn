// The traps and quests that wait for a rich king. Each of them is a story in a file of its own beside this one, and it only says
// what happens: who comes on which day, what is asked, and what the evening brings. When a story begins, how many of its visitors
// one day can have, and what is saved is decided here. Only calculates, so the simulators and the server use it as well.
const LATE_RULES = {
  richFrom: 700, // gold; a story only begins when the king has more
  daysBetween: 4, // from one beginning to the next one, at least ...
  chance: 0.5, // ... and after that on every morning with this chance, so nobody can count the days
  visitorsADay: 2, // more than these only come when one story sends them together
  takesPlaceOf: 'trade',
  mostOfPurse: 0.5, // no trap ever takes more than this share of the gold
};
// Stories with "isForEverybody" do not wait for a rich king. They have days of their own, so they never keep a trap away.
const GUEST_STORY_RULES = { firstDay: 8, daysBetween: 4, chance: 0.5 };
// These are finished, but they wait for a later version: none of them begins. Whoever leaves this list is in the game.
const WAITING_STORIES = new Set(['strike', 'deal-accident', 'captain', 'cellar', 'ants']);
const LATE_GIFT = 'late-'; // before the id of a story: its rows in the evening, and its name in the ranking
const COMES_FIRST = 'first:'; // before the id of a visitor who has to be the first one of the day
const NEVER_ENDED = 0; // a day
const MOST_FIGHTS_KEPT = 60;

const LATE_STORIES = new Map();
const LATE_VISITORS = new Set();
const isLateVisitor = ({ id }) => LATE_VISITORS.has(id);

function addLateStory(story) {
  LATE_STORIES.set(story.id, story);
}

// They stand beside the tax collector: nobody plans them, and what they say is decided when they stand before the king. Whoever
// has a "visit" with his words is not part of a story: he comes about a deal, see missions.js.
function addLateVisitor(id, { name, rank = 'common', voice, look, visit }) {
  const isAboutDeal = visit !== undefined;
  const visits = [visit ?? { words: '', bubbles: [], thanks: '', sorry: '' }];
  if (isAboutDeal) addMissionVisitor(id, { name, rank, voice, look, visit });
  else LATE_VISITORS.add(id);
  realmVisitorsById.set(id, { id, name, rank, voice, visits });
  REALM_LOOKS[id] = look;
  IDS_OF_THE_REALM.add(id);
}

// A look of cast/late-looks.js by its name. Without a drawing somebody else stands there, so nothing breaks.
function lateLook(name) {
  const looks = typeof LATE_LOOKS === 'undefined' ? {} : LATE_LOOKS;
  return looks[name] ?? REALM_LOOKS.newcomers;
}

function lateDrawing(name) {
  const pictures = typeof LATE_PICTURES === 'undefined' ? {} : LATE_PICTURES;
  return pictures[name];
}

// What a trap can take when it wants so much gold.
function takenFromPurse({ gold }, wanted) {
  const most = Math.floor(gold * LATE_RULES.mostOfPurse);
  const possible = Math.min(wanted, most);
  return Math.max(0, possible);
}

const visitorNamed = (name) => name.replace(COMES_FIRST, '');
const isDayKey = (key) => key === 'day' || key.endsWith('Day');

// Everything in "own" that is a day moves along when the admin panel moves the day.
function withMovedDays(own, difference) {
  const entries = Object.entries(own).map(([key, value]) => {
    const isDay = isDayKey(key) && typeof value === 'number';
    return [key, isDay ? value + difference : value];
  });
  return Object.fromEntries(entries);
}

class LateStories {
  constructor(audience) {
    this.audience = audience;
    this.running = {}; // story id -> what the story remembers itself
    this.ended = {}; // story id -> the day on which it was over
    this.begun = {}; // story id -> how often it has begun, for the ranking
    this.lastBegin = null; // a day
    this.lastGuestBegin = null; // the same for a story that is for everybody
    this.lastId = '';
    this.expected = {}; // visitor id -> story id, until he has got his answer
    this.waiting = []; // names of visitors who found no place yet
    this.first = []; // ids of those who want to be the first ones of the day
    this.fights = []; // how the king's fighters have done: { id, day, isWon, isDead }
  }

  // What every function of a story gets besides the day and the amounts.
  get world() {
    const { audience } = this;
    const { effects, storybook } = audience;
    return { audience, effects, facts: storybook.facts };
  }

  get stories() {
    const ids = Object.keys(this.running);
    return ids.map((id) => LATE_STORIES.get(id));
  }

  get quest() {
    return this.stories.find(({ isQuest }) => isQuest);
  }

  isRunning(id) {
    return id in this.running;
  }

  // The story goes on with this, or it is over.
  keep(id, own, day) {
    if (own !== null) {
      this.running[id] = own;
      return;
    }
    delete this.running[id];
    this.ended[id] = day;
  }

  // ---- the evening before a day: who comes. Returns the ids of the visitors.
  prepare(day, amounts) {
    this.beginThoseByThemselves(day, amounts);
    const stillWaiting = this.waiting.filter((name) => this.isStillWanted(name));
    const [firstGroups, otherGroups] = this.groupsOf(day, amounts);
    const waitingGroups = stillWaiting.map((name) => [name]);
    const [coming, later] = this.shareOut([...firstGroups, ...waitingGroups, ...otherGroups]);
    const hasRoom = coming.length < LATE_RULES.visitorsADay;
    const begun = hasRoom ? this.beginOne(day, amounts) : undefined;
    const fromNewStory = begun ? this.askWhoComes(begun, day, amounts) : [];
    const everybody = [...new Set([...coming, ...fromNewStory])];
    this.waiting = later;
    const firstOnes = everybody.filter((name) => name.startsWith(COMES_FIRST));
    this.first = firstOnes.map(visitorNamed);
    return everybody.map(visitorNamed);
  }

  // A story with "isAloneOnItsDay" has days of its own, but no new trap begins beside its visitor.
  get isDayTaken() {
    const comingIds = Object.keys(this.expected);
    return comingIds.some((id) => this.storyOfVisitor(id)?.isAloneOnItsDay === true);
  }

  hasTrapRested(day) {
    return this.lastBegin === null || day - this.lastBegin >= LATE_RULES.daysBetween;
  }

  // Who wants to come, as one group for each story: [those of a story that comes before everything else, all the others]
  groupsOf(day, amounts) {
    const asked = this.stories.map((story) => ({ story, names: this.askWhoComes(story, day, amounts) }));
    const wanted = asked.filter(({ names }) => names.length > 0);
    const isPromised = ({ story }) => story.isPromised?.({ own: this.running[story.id] }) === true; // the seer has said that he comes
    const isFirst = ({ story }) => Boolean(story.comesFirst);
    const promised = wanted.filter(isPromised);
    const first = wanted.filter((group) => isFirst(group) && !isPromised(group));
    const others = wanted.filter((group) => !isFirst(group) && !isPromised(group));
    return [[...promised, ...first], others].map((groups) => groups.map(({ names }) => names));
  }

  // Those of one story come together. Returns [who comes tomorrow, who comes later].
  shareOut(groups) {
    const coming = [];
    const later = [];
    groups.forEach((names) => {
      const fresh = names.filter((name) => !coming.includes(name) && !later.includes(name));
      const hasRoom = coming.length === 0 || coming.length + fresh.length <= LATE_RULES.visitorsADay;
      const list = hasRoom ? coming : later;
      list.push(...fresh);
    });
    return [coming, later];
  }

  isStillWanted(name) {
    const id = visitorNamed(name);
    return !isLateVisitor({ id }) || this.storyOfVisitor(id) !== undefined;
  }

  askWhoComes(story, day, amounts) {
    const own = this.running[story.id];
    const names = story.visitorsOf({ ...this.world, day, amounts, own });
    const ids = names.map(visitorNamed);
    const ofStory = ids.filter((id) => isLateVisitor({ id }));
    ofStory.forEach((id) => { this.expected[id] = story.id; });
    return names;
  }

  // Whoever did not get a place on this day comes on the next one.
  comeLater(ids) {
    this.waiting = [...ids, ...this.waiting];
  }

  // One for a rich king comes first. When there is none, one for everybody can begin. Returns the story, or undefined.
  beginOne(day, amounts) {
    const forRichKing = this.mayBegin(day, amounts) ? this.beginOneOf(false, day, amounts) : undefined;
    if (forRichKing) return forRichKing;
    return this.mayBeginForEverybody(day) ? this.beginOneOf(true, day, amounts) : undefined;
  }

  // The one that was over longest ago, and never the same as the last time.
  beginOneOf(isForEverybody, day, amounts) {
    const waiting = [...LATE_STORIES.values()].filter(({ beginsByItself }) => !beginsByItself);
    const possible = waiting.filter((story) => Boolean(story.isForEverybody) === isForEverybody);
    const ready = possible.filter((story) => this.isReady(story, day, amounts));
    if (ready.length === 0) return undefined;
    const endOf = ({ id }) => this.ended[id] ?? NEVER_ENDED;
    const ends = ready.map(endOf);
    const longestAgo = Math.min(...ends);
    const equals = ready.filter((story) => endOf(story) === longestAgo);
    const index = Math.floor(Math.random() * equals.length);
    const story = equals[index];
    this.begin(story, day, amounts);
    return story;
  }

  begin(story, day, amounts) {
    this.start(story, day, amounts);
    if (story.isForEverybody) this.lastGuestBegin = day;
    else this.lastBegin = day;
    this.lastId = story.id;
  }

  start(story, day, amounts) {
    const { id } = story;
    this.running[id] = story.begin({ ...this.world, day, amounts });
    this.begun[id] = (this.begun[id] ?? 0) + 1;
  }

  // Some stories do not wait for a rich king, and they do not keep the others waiting either, see deal-trouble.js.
  beginThoseByThemselves(day, amounts) {
    const stories = [...LATE_STORIES.values()].filter(({ beginsByItself }) => beginsByItself);
    const ready = stories.filter((story) => this.isReady(story, day, amounts));
    ready.forEach((story) => this.start(story, day, amounts));
  }

  mayBeginForEverybody(day) {
    const { firstDay, daysBetween, chance } = GUEST_STORY_RULES;
    const isRested = this.lastGuestBegin === null || day - this.lastGuestBegin >= daysBetween;
    return day >= firstDay && isRested && Math.random() < chance;
  }

  mayBegin(day, { gold }) {
    const { richFrom, chance } = LATE_RULES;
    const isDayFree = this.hasTrapRested(day) && !this.isDayTaken;
    return gold > richFrom && isDayFree && Math.random() < chance;
  }

  isReady(story, day, amounts) {
    const { id, isQuest = false, comesBesideQuest = false, restDays = 0 } = story;
    if (WAITING_STORIES.has(id) || this.isRunning(id) || id === this.lastId) return false;
    const needsSilence = isQuest && !comesBesideQuest;
    if (needsSilence && this.quest) return false; // one quest is enough to think about
    const wasHere = id in this.ended;
    const isRested = !wasHere || day - this.ended[id] >= restDays;
    return isRested && story.isReady({ ...this.world, day, amounts });
  }

  // What the herald has to say on this morning, or undefined. When two things have happened he says one after the other.
  get announcement() {
    const { stories } = this;
    const said = stories.map((story) => story.announces?.({ ...this.world, own: this.running[story.id] }));
    const news = said.filter((words) => words !== undefined);
    return news.length > 0 ? news.join(NEXT_BUBBLE) : undefined;
  }

  // ---- before the king
  storyOfVisitor(visitorId) {
    const id = this.expected[visitorId];
    return this.isRunning(id) ? LATE_STORIES.get(id) : undefined;
  }

  // Somebody whose story has ended while he was on his way.
  isForgotten(request) {
    return isLateVisitor(request) && !this.storyOfVisitor(request.id);
  }

  // What the story of this visitor has saved, or undefined for everybody else.
  ownOfVisitor(visitorId) {
    const story = this.storyOfVisitor(visitorId);
    return story && this.running[story.id];
  }

  readyRequest(request, day, amounts) {
    const story = this.storyOfVisitor(request.id);
    const own = this.running[story.id];
    const asked = story.requestOf({ ...this.world, visitorId: request.id, day, amounts, own });
    const said = asked.bubbles ? {} : spokenWords(asked.words);
    return { ...request, ...asked, ...said };
  }

  // "amounts" is what the king had before the answer.
  record(request, { day, accepted, amounts }) {
    const { id: visitorId } = request;
    const story = this.storyOfVisitor(visitorId);
    if (story) {
      const own = this.running[story.id];
      const next = story.answer({ ...this.world, visitorId, request, accepted, day, amounts, own });
      this.keep(story.id, next, day);
      delete this.expected[visitorId];
    }
    const listeners = this.stories.filter((other) => other !== story && other.hears);
    listeners.forEach((other) => {
      const own = this.running[other.id];
      const next = other.hears({ ...this.world, request, accepted, day, amounts, own });
      this.keep(other.id, next, day);
    });
  }

  // ---- the king's fighters
  noteFight(fight) {
    this.fights = [...this.fights, fight].slice(-MOST_FIGHTS_KEPT);
  }

  // [{ id, tried, won }] of everybody who has fought before this day. How it went today is a secret until the evening. When somebody
  // has died, only the fights of his brother count.
  recordOfFighters(day) {
    const over = this.fights.filter((fight) => fight.day < day);
    const ids = [...new Set(over.map(({ id }) => id))];
    const records = ids.map((id) => {
      const own = over.filter((fight) => fight.id === id);
      const lastDeath = own.findLastIndex(({ isDead }) => isDead);
      const ofNow = own.slice(lastDeath + 1);
      const won = ofNow.filter(({ isWon }) => isWon);
      return { id, tried: ofNow.length, won: won.length };
    });
    return records.filter(({ tried }) => tried > 0);
  }

  // ---- the evening
  // Nobody new comes to the town while somebody stands in the way.
  get isRoadBlocked() {
    return this.stories.some((story) => story.blocksRoad?.({ ...this.world, own: this.running[story.id] }) === true);
  }

  // The same for the hall. Who has won a fight is a secret until the evening, so nobody in the hall may behave as if the road were free.
  get isRoadClosedToday() {
    return this.stories.some((story) => story.blocksRoadUntilEvening?.({ own: this.running[story.id] }) === true);
  }

  // What the stories bring this evening, one after the other. receive(amounts, gift) gives the amounts after it. Returns the last ones.
  endDay({ day, amounts, receive }) {
    return this.stories.reduce((before, story) => {
      const own = this.running[story.id];
      const evening = story.evening?.({ ...this.world, day, amounts: before, own });
      if (!evening) return before;
      const { own: next, ...told } = evening;
      this.keep(story.id, next, day);
      const gift = this.giftOf(story, told);
      return receive(before, gift);
    }, amounts);
  }

  // A row of the evening. With a line it is a card of its own, otherwise it stands in the list of what came in. "look" is the name
  // of a look or the id of a visitor, and without a title the row has his name.
  giftOf({ id, face = id }, { change = {}, line, name, title, visitorId = face, look = visitorId, picture, isQuiet, isLasting }) {
    const nameOfVisitor = realmVisitorsById.get(look)?.name;
    const gift = { id: `${LATE_GIFT}${id}`, isLate: true, change, title: title ?? name ?? nameOfVisitor ?? '', look };
    if (line) gift.line = line;
    if (picture) gift.picture = picture;
    if (isQuiet) gift.isQuiet = true;
    if (!isLasting) gift.evenings = 0; // so nobody promises it for every day
    return gift;
  }

  // ---- the papers in the room of the quests: [{ id, look, title, goal, rows, bar, bars }]
  papers(day, amounts) {
    const quests = this.stories.filter(({ isQuest }) => isQuest);
    const papers = quests.map((story) => {
      const { id, face = id } = story;
      const paper = story.quest({ ...this.world, day, amounts, own: this.running[id] });
      return paper && { id, look: face, ...paper };
    });
    return papers.filter(Boolean);
  }

  // ---- the admin panel and the save
  moveDay(difference) {
    const endedDays = Object.entries(this.ended).map(([id, day]) => [id, day + difference]);
    const running = Object.entries(this.running).map(([id, own]) => [id, withMovedDays(own, difference)]);
    this.ended = Object.fromEntries(endedDays);
    this.running = Object.fromEntries(running);
    if (this.lastBegin !== null) this.lastBegin += difference;
    if (this.lastGuestBegin !== null) this.lastGuestBegin += difference;
    this.fights = this.fights.map((fight) => ({ ...fight, day: fight.day + difference }));
  }

  pack() {
    const { running, ended, begun, lastBegin, lastGuestBegin, lastId, expected, waiting, first, fights } = this;
    const known = { running, ended, begun, lastId, expected, waiting, first };
    if (lastBegin !== null) known.lastBegin = lastBegin;
    if (lastGuestBegin !== null) known.lastGuestBegin = lastGuestBegin;
    if (fights.length > 0) known.fights = fights;
    return known;
  }

  // Older kingdoms have none. A story that is not in the game any more is quietly over.
  unpack({ running = {}, ended = {}, begun = {}, lastBegin = null, lastGuestBegin = null, lastId = '', expected = {}, waiting = [], first = [], fights = [] } = {}) {
    const known = Object.entries(running).filter(([id]) => LATE_STORIES.has(id));
    Object.assign(this, {
      running: Object.fromEntries(known), ended: { ...ended }, begun: { ...begun }, lastBegin, lastGuestBegin, lastId,
      expected: { ...expected }, waiting: [...waiting], first: [...first], fights: [...fights],
    });
  }
}
