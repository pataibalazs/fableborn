// Shows everybody who comes to the king today, what they may say, and what a yes and a no change. All of it is read and
// calculated with the game's own rules. Only one thing is ahead of the game: here every deal goes on until the king ends it.
// Nothing can be changed here, but the list can be narrowed to one kind. A card shows only who it is, the rest is folded away.
const CHARACTER_GROUPS = { special: 'Curious', village: 'Villagers', court: 'Court', animals: 'Animals' };
const NEWEST = ['sven-sweatson', 'baron-bubbles']; // they stand first, on both pages
const TROUBLE_TITLE = 'When things go wrong';
const SOON_TITLE = 'Coming soon';
const ANY_DAY = 1;
// Some prices and all of the happiness depend on the kingdom. These numbers are for one in the middle.
const EXAMPLE_KINGDOM = { gold: 200, bread: 40, wood: 20, people: 20, happiness: 50 };
const SAD_KINGDOM = { ...EXAMPLE_KINGDOM, happiness: CALM_TOWN.from - 1 };
const POOR_KINGDOM = { ...EXAMPLE_KINGDOM, gold: 0 };
const KINGDOM_IN_DEBT = { ...EXAMPLE_KINGDOM, gold: STOCK_LIMITS.gold };
const GOOD_NAMES = { gold: 'gold', bread: 'bread', wood: 'wood', people: 'people', happiness: 'happiness' };
const MAGIC_WORDS = { funky: 'the picture turns wavy and colourful until the evening', quake: 'the hall shakes until the evening' };

const KINDS = [
  { kind: 'now', text: 'At once' },
  { kind: 'evening', text: 'In the evening' },
  { kind: 'daily', text: 'Every evening' },
  { kind: 'magic', text: 'Magic' },
  { kind: 'random', text: 'With luck' },
];
const DEAL_TIME = 'every evening until the king ends it'; // the game still gives most deals a last evening
const FRIENDSHIP_TIME = 'now and then, until the king ends it, he brings a friend with a present';

// The newest ones first, all the others stay as they are.
function newestFirst(characters) {
  const isNew = ({ id }) => NEWEST.includes(id);
  const newOnes = characters.filter(isNew);
  const others = characters.filter((character) => !isNew(character));
  return [...newOnes, ...others];
}

const isSameAsBefore = (request, before) => before.some(({ words }) => words === request.words);

// ---- who comes, and all their requests
// The list below the requests has all the answers of those whose luck is seen at once, so none is chosen here.
function requestsOfGuest({ id, name, visits, brother, wordsAfterNo = [] }) {
  const asGuest = (visit, amounts) => {
    const request = { ...visit, id, name };
    return visit.isLuckyAtOnce ? requestWithNumbers(request, amounts) : readyRequest(request, ANY_DAY, amounts);
  };
  const ownVisits = brother ? [...visits, brother] : visits;
  const visitsAfterNo = wordsAfterNo.map((said, index) => visitAfterNo(visits[0], wordsAfterNo, index + 1));
  const allVisits = [...ownVisits, ...visitsAfterNo];
  const usual = allVisits.map((visit) => asGuest(visit, EXAMPLE_KINGDOM));
  if (id === DIPLOMAT) return [...usual, ...requestsOfEnvoys()];
  const withOtherWords = allVisits.filter(({ calm }) => calm); // in a sad town he says something else
  const inSadTown = withOtherWords.map((visit) => asGuest(visit, SAD_KINGDOM));
  const everything = [...inSadTown, ...usual];
  return everything.filter((request, index) => !isSameAsBefore(request, everything.slice(0, index)));
}

// What Al Liance says when he does not come alone.
function requestsOfEnvoys() {
  return ENVOYS.map((envoy) => readyRequest(realmRequest(envoy), ANY_DAY, EXAMPLE_KINGDOM));
}

// Everything that somebody can bring, each with a picture of its own. Most guests always look the same.
function looksOf(guestBook, { id }) {
  const envoys = ENVOYS.map(({ look }) => look);
  const usual = CARRIES[id] ?? [''];
  const withDress = id === WEDDING.guest ? [...usual, QUEEN_DRESS] : usual;
  const carried = id === DIPLOMAT ? ['', ...envoys] : withDress;
  const things = [...new Set(carried)];
  return things.map((thing) => ({ id: `${id} ${thing}`, look: guestBook.lookOf(id, thing) }));
}

function guestsOfToday() {
  const guestBook = new GuestBook();
  const { guests } = guestBook;
  const ofToday = [...guests.values()].filter(({ comesToCourt }) => comesToCourt);
  return ofToday.map((guest) => {
    const { id, name, group, role } = guest;
    return { id, name, looks: looksOf(guestBook, guest), group, role, requests: requestsOfGuest(guest) };
  });
}

// Who is not ready yet: only the picture and what kind of person it is.
function guestsOfSoon() {
  const guestBook = new GuestBook();
  const guests = [...COMING_SOON].map((id) => guestBook.guests.get(id));
  return guests.map((guest) => ({ id: guest.id, name: guest.name, looks: looksOf(guestBook, guest), isSoon: true }));
}

// They choose their words by the day and by what the king has.
function requestsOfTheRealm(id) {
  const { visits, forcedVisits = [] } = realmVisitorsById.get(id);
  const days = [...visits.keys()];
  const forcedDays = [...forcedVisits.keys()];
  const usual = days.map((day) => readyRequest(realmRequest({ id }), day, EXAMPLE_KINGDOM));
  const toThePoor = days.map((day) => readyRequest(realmRequest({ id }), day, POOR_KINGDOM));
  const forced = forcedDays.map((day) => readyRequest(realmRequest({ id }), day, KINGDOM_IN_DEBT));
  const ofAngryOnes = id === ANGRY_VILLAGERS ? toThePoor : [];
  const everything = [...usual, ...ofAngryOnes, ...forced];
  return everything.filter((request, index) => !isSameAsBefore(request, everything.slice(0, index)));
}

function troubleMakers() {
  return [TAX_COLLECTOR, ANGRY_VILLAGERS].map((id) => {
    const { name } = realmVisitorsById.get(id);
    return { id, name, looks: [{ id, look: REALM_LOOKS[id] }], role: '', requests: requestsOfTheRealm(id) };
  });
}

// ---- what an answer changes
function goodChip(key, text) {
  const chip = document.createElement('span');
  const name = document.createElement('span');
  chip.className = 'chip';
  chip.innerHTML = iconPicture(key);
  name.className = 'only-for-readers';
  name.textContent = ` ${translated(GOOD_NAMES[key])}`;
  chip.append(translated(text), name);
  return chip;
}

const signed = (amount) => (amount > 0 ? `+${amount}` : `−${Math.abs(amount)}`);

function chipsOf(change) {
  const changed = Object.entries(change).filter(([, amount]) => amount);
  return changed.map(([key, amount]) => goodChip(key, signed(amount)));
}

function whenText({ evenings }) {
  return evenings === 1 ? 'this evening' : `over ${evenings} evenings`;
}

// How many pieces somebody sells. For wood there is no limit but the gold of the king.
function howManyOf({ most }) {
  const hasLimit = most < MOST_LOGS;
  return hasLimit ? `for one piece, and the king says how many: ${most} at most` : 'for one piece, and the king says how many';
}

// "mostGold" when the gold is not the same every evening.
function eveningChips({ everyEvening, mostGold }) {
  if (!mostGold) return chipsOf(everyEvening);
  const { gold, ...others } = everyEvening;
  return [goodChip('gold', `${signed(gold)} to ${signed(mostGold)}`), ...chipsOf(others)];
}

// Everything an answer does, as small pictures with numbers and a few words.
function effectLine(request, accepted, role) {
  const line = document.createElement('p');
  const change = changeOfAnswer(request, accepted, role, EXAMPLE_KINGDOM);
  const { now, later } = partsOfAnswer(request, accepted, change);
  const parts = chipsOf(now);
  if (later) parts.push(whenText(later), ...chipsOf(later.left));
  if (accepted && request.event) parts.push('this evening', ...chipsOf(request.event.change));
  if (!accepted && request.afterNo) parts.push('this evening', ...chipsOf(request.afterNo.change));
  if (accepted && request.prizes) parts.push(...chipsOf({ gold: request.prizes.small }), 'or', ...chipsOf({ gold: request.prizes.large }));
  if (accepted && request.isLucky) parts.push('the evening decides the rest');
  if (accepted && request.isLuckyAtOnce) parts.push('the rest is pure luck, at once');
  if (accepted && request.magic) parts.push(MAGIC_WORDS[request.magic]);
  const isAboutFriends = request.id === DIPLOMAT;
  if (accepted && request.mission && isAboutFriends) parts.push(FRIENDSHIP_TIME);
  if (accepted && request.mission && !isAboutFriends) parts.push(DEAL_TIME, ...eveningChips(request.mission));
  if (accepted && request.isInvention) parts.push('the evening shows what it is');
  if (accepted && request.keepsCalm) parts.push(`no angry villagers for ${PEACEMAKER.calmEvenings} days`);
  if (accepted && request.sells) parts.push(howManyOf(request.sells));
  if (accepted && request.isIll) parts.push('in the evening one in ten of the people dies');
  if (accepted && request.isWedding) parts.push('every evening', ...chipsOf(WEDDING.everyEvening));
  if (parts.length === 0) parts.push('nothing changes');
  line.className = 'effect';
  line.append(...translatedParts(parts));
  return line;
}

// ---- the page
// Several speech bubbles stand after each other, and each has its own translation.
function everyBubble(request) {
  const bubbles = bubblesOf(request);
  return bubbles.map(translated).join(' ');
}

function sayingLine(label, text) {
  const line = document.createElement('p');
  const name = document.createElement('b');
  name.textContent = translated(label);
  line.append(name, ` ${translated(text)}`);
  return line;
}

// One example of what the Dark One asks in each round, with its answers. Which one is right is drawn anew every time.
function riddleLines({ prizes }) {
  const lineOf = (label, { ask, answers }) => {
    const names = answers.map(translated).join(' / ');
    return sayingLine(label, `${translated(ask)} (${names})`);
  };
  const first = lineOf('First:', RIDDLES.first[0]);
  const offered = { ...RIDDLES.offer, ask: filled(RIDDLES.offer.ask, prizes) };
  const offer = lineOf('Then:', offered);
  const second = lineOf('And then:', RIDDLES.second[0]);
  const right = sayingLine('Right answers:', 'chance decides, every time anew');
  return [first, offer, second, right];
}

// The third button with its key, and what the guest says to it.
function thirdLines(request, role) {
  const { label, thanks } = request.third;
  const button = `${translated(label)} (${THIRD_KEY.toUpperCase()}):`;
  const pressed = withThird(request);
  return [sayingLine(button, thanks), effectLine(pressed, false, role)];
}

function requestItem(request, role) {
  const { id, thanks, sorry, wisdom, sells, third } = request;
  const isRiddle = id === RIDDLES.guest;
  const item = document.createElement('li');
  const asked = document.createElement('p');
  asked.className = 'asked';
  asked.textContent = isRiddle ? translated('Two questions, and three answers each') : everyBubble(request);
  item.append(asked);
  if (isRiddle) item.append(...riddleLines(request));
  if (sells) item.append(sayingLine('After the yes:', sells.ask));
  if (thanks) item.append(sayingLine(isRiddle ? 'All right:' : 'Yes:', thanks));
  if (wisdom) item.append(sayingLine('And then:', wisdom));
  item.append(effectLine(request, true, role));
  if (sorry) item.append(sayingLine(isRiddle ? 'One wrong:' : 'No:', sorry), effectLine(request, false, role));
  if (third) item.append(...thirdLines(request, role));
  return item;
}

function luckItem(title, side) {
  const item = document.createElement('li');
  const heading = document.createElement('p');
  const line = document.createElement('p');
  const lines = side.lines.map((text) => sayingLine('', text));
  const chips = chipsOf(side.change);
  heading.className = 'asked';
  heading.textContent = translated(title);
  line.className = 'effect';
  line.append(...(chips.length > 0 ? chips : [translated('nothing comes back')]));
  item.append(heading, ...lines, line);
  return item;
}

// What an inventor can bring, one entry for each invention.
function inventionItems() {
  const { share, good, bad } = INVENTIONS;
  const percent = Math.round(share * 100);
  const { evenings } = MISSIONS['professor-oops'];
  const when = translated(`on each of ${evenings} evenings`);
  const itemFor = (kind, part) => ({ title, everyEvening, line }) => {
    const item = luckItem(`${title}, a ${kind} one (${part}% of them are)`, { change: everyEvening, lines: [line] });
    item.lastChild.prepend(`${when} `);
    return item;
  };
  return [...good.map(itemFor('good', percent)), ...bad.map(itemFor('bad', 100 - percent))];
}

const linesOfLuck = ({ outcomes, good, bad }) => (outcomes ?? [good, bad]).flatMap(({ lines }) => lines).join();

// How it can end, with the numbers of this kingdom. Most guests have one kind of luck, some another one on each visit.
function luckItems({ id, requests }) {
  if (MISSIONS[id]?.isInvention) return inventionItems();
  const lucks = requests.map(({ luck }) => luck).filter(Boolean);
  const allLines = lucks.map(linesOfLuck);
  const different = lucks.filter((luck, index) => allLines.indexOf(allLines[index]) === index);
  return different.flatMap(itemsOfLuck);
}

function itemsOfLuck({ outcomes, good, bad, ...rule }) {
  if (outcomes) return outcomes.map((outcome, index) => luckItem(`In the evening, one of ${outcomes.length} by chance: number ${index + 1}`, outcome));
  const titles = titlesOfLuck(rule);
  const sides = [[titles.good, good], [titles.bad, bad]];
  const possible = sides.filter(([, { lines }]) => lines.length > 0);
  return possible.map(([title, side]) => luckItem(title, side));
}

// 'now', 'evening', 'daily' or 'magic'. Somebody can have two of them.
function timingsOf({ id }) {
  if (id in MAGIC_OF_GUESTS) return ['magic'];
  const { timing } = timingOf(id);
  if (id in MISSIONS) return ['daily'];
  if (id in ILLNESS) return [timing, 'evening'];
  return id === WEDDING.guest ? [timing, 'daily'] : [timing];
}

// Whether chance decides what a yes brings. A rule that somebody could know is no chance: the date, or the right answers.
function outcomeOf({ id }) {
  const isLuckyGuest = allLuckOf(id).some(({ onDays }) => !onDays);
  const deal = MISSIONS[id];
  const isLuckyDeal = Boolean(deal?.mostGold || deal?.isInvention);
  return isLuckyGuest || isLuckyDeal ? 'random' : 'sure';
}

// Everything that a card is marked with. Most outcomes are sure, so only luck is worth a word.
function kindsOf(character) {
  const timings = timingsOf(character);
  const isRandom = outcomeOf(character) === 'random';
  return isRandom ? [...timings, 'random'] : timings;
}

function badgeOf(kind, text) {
  const badge = document.createElement('p');
  badge.className = `badge is-${kind}`;
  badge.textContent = translated(text);
  return badge;
}

function badgesOf(character) {
  const kinds = kindsOf(character);
  const shown = KINDS.filter(({ kind }) => kinds.includes(kind));
  return shown.map(({ kind, text }) => badgeOf(kind, text));
}

// ---- only one kind
// A heading without anybody below it is hidden, too.
function showOnly(page, wanted) {
  page.querySelectorAll('.character').forEach((card) => {
    const kinds = card.dataset.kinds.split(' ');
    card.hidden = wanted !== 'all' && !kinds.includes(wanted);
  });
  page.querySelectorAll('section').forEach((section) => {
    const isAnybodyThere = section.querySelector('.character:not([hidden])') !== null;
    section.hidden = !isAnybodyThere;
  });
}

function filterButton(page, { kind, text, count }) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `is-${kind}`;
  button.setAttribute('aria-pressed', String(kind === 'all'));
  button.append(translated(text));
  if (count !== undefined) {
    const number = document.createElement('b');
    number.textContent = count;
    button.append(' ', number);
  }
  button.addEventListener('click', () => {
    const buttons = [...button.parentElement.children];
    buttons.forEach((other) => other.setAttribute('aria-pressed', String(other === button)));
    closeCards();
    showOnly(page, kind);
  });
  return button;
}

// The buttons are the statistics as well: how many there are of each kind.
function kindFilter(page, characters) {
  const filter = document.createElement('div');
  const allKinds = characters.flatMap(kindsOf);
  const everybody = { kind: 'all', text: 'Everybody' };
  const others = KINDS.map(({ kind, text }) => {
    const count = allKinds.filter((other) => other === kind).length;
    return { kind, text, count };
  });
  const buttons = [everybody, ...others].map((choice) => filterButton(page, choice));
  filter.className = 'filter';
  filter.setAttribute('role', 'group');
  filter.append(...buttons);
  return filter;
}

// How many there are stands beside the name of the page.
function showCount(hash, count) {
  const link = document.querySelector(`.pages a[href='${hash}']`);
  const number = document.createElement('b');
  number.textContent = count;
  link.append(' ', number);
}

// Everything else about somebody, folded away.
function foldedAway(...content) {
  const details = document.createElement('details');
  const summary = document.createElement('summary');
  summary.textContent = translated('More');
  details.append(summary, ...content);
  return details;
}

function aboutLine(id) {
  const about = document.createElement('p');
  about.className = 'about';
  about.textContent = translated(ABOUT_CHARACTERS[id]);
  return about;
}

function listOfWords(items) {
  const list = document.createElement('ol');
  list.append(...items);
  return list;
}

// One picture stands beside the words, two stand below them. More than that would push everything else away.
const MOST_PICTURES = 2;

// An open card says who it is and shows one visit. All the other visits are folded away once more.
function openedCard(character) {
  const { id, role, requests } = character;
  const panel = document.createElement('div');
  const words = document.createElement('div');
  const requestItems = requests.map((request) => requestItem(request, role));
  const [firstVisit, ...otherVisits] = requestItems;
  const otherItems = [...otherVisits, ...luckItems(character)];
  const pictures = eveningPicturesOnCard(character);
  const pictureCount = pictures.flatMap((row) => [...row.children]).length;
  const areFew = pictureCount <= MOST_PICTURES;
  const shownPictures = areFew ? pictures : [];
  const foldedPictures = areFew ? [] : pictures;
  panel.className = 'opened';
  words.append(aboutLine(id), listOfWords([firstVisit]));
  panel.append(words, ...shownPictures);
  if (otherItems.length > 0) panel.append(foldedAway(...foldedPictures, listOfWords(otherItems)));
  return panel;
}

// ---- an open card: it stays in its place, and its words take the whole width below its row
const OPEN_CARDS = '.character > details[open]';

function placeUnderRow(details) {
  const panel = details.querySelector('.opened');
  const cardBox = details.getBoundingClientRect();
  const listBox = details.closest('ul').getBoundingClientRect();
  const fromLeft = cardBox.left - listBox.left;
  panel.style.setProperty('--from-left', `${fromLeft}px`);
}

function placeOpenCards() {
  document.querySelectorAll(OPEN_CARDS).forEach(placeUnderRow);
}

function closeCards() {
  document.querySelectorAll(OPEN_CARDS).forEach((details) => { details.open = false; });
}

// Only one card is open. What was pressed stays where it is, also when a card above it closes.
function openOrClose(details) {
  const summary = details.querySelector('summary');
  const willOpen = !details.open;
  const topBefore = summary.getBoundingClientRect().top;
  closeCards();
  details.open = willOpen;
  if (willOpen) placeUnderRow(details);
  const topAfter = summary.getBoundingClientRect().top;
  window.scrollBy(0, topAfter - topBefore);
  if (!willOpen) return;
  const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const behavior = isCalm ? 'instant' : 'smooth';
  details.scrollIntoView({ block: 'nearest', behavior });
}

// The picture opens the card as well.
function listenToCard(picture, details) {
  const summary = details.querySelector('summary');
  picture.addEventListener('click', () => openOrClose(details));
  summary.addEventListener('click', (event) => {
    event.preventDefault();
    openOrClose(details);
  });
  details.addEventListener('toggle', placeOpenCards); // the search of the browser opens it, too
}

function characterItem(character) {
  const { id, name, looks, isSoon } = character;
  const item = document.createElement('li');
  const picture = document.createElement('div');
  const title = document.createElement('h3');
  const badges = document.createElement('div');
  const canvases = looks.map((look) => faceCanvas(look, true));
  item.className = 'character';
  if (looks.length > 1) item.classList.add('has-several');
  if (looks.length > 4) item.classList.add('has-many'); // a row of its own
  picture.className = 'picture';
  canvases.forEach((canvas) => canvas.setAttribute('aria-hidden', 'true'));
  picture.append(...canvases);
  title.textContent = translated(name);
  badges.className = 'badges';
  if (isSoon) {
    item.dataset.kinds = 'soon';
    const panel = document.createElement('div');
    panel.className = 'opened';
    panel.append(aboutLine(id));
    const announcement = foldedAway(panel);
    listenToCard(picture, announcement);
    item.append(picture, title, announcement);
    return item;
  }
  const details = foldedAway(openedCard(character));
  listenToCard(picture, details);
  item.dataset.kinds = kindsOf(character).join(' ');
  badges.append(...badgesOf(character));
  item.append(picture, title, badges, details);
  return item;
}

function characterGroup(title, characters) {
  const section = document.createElement('section');
  const heading = document.createElement('h2');
  const list = document.createElement('ul');
  const items = characters.map(characterItem);
  heading.textContent = translated(title);
  list.className = 'cards';
  list.append(...items);
  section.append(heading, list);
  return section;
}

function showCharacters() {
  const guests = guestsOfToday();
  const groups = Object.entries(CHARACTER_GROUPS).map(([group, title]) => {
    const members = newestFirst(guests.filter((guest) => guest.group === group));
    return characterGroup(title, members);
  });
  const troubles = troubleMakers();
  const trouble = characterGroup(TROUBLE_TITLE, troubles);
  const soon = characterGroup(SOON_TITLE, guestsOfSoon());
  const everybody = [...guests, ...troubles]; // without those who only come soon
  const page = document.getElementById('characters');
  const filter = kindFilter(page, everybody);
  showCount('#characters', everybody.length);
  page.append(filter, ...groups, trouble, soon);
}

showCharacters();
window.addEventListener('resize', placeOpenCards);
