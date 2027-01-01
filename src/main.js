fillPixelDrawings(document);

const bubbleElement = document.getElementById('bubble');
const stockElement = document.getElementById('stock');
const summaryElement = document.getElementById('summary');
const dayElement = document.getElementById('day');
const roomCanvas = document.getElementById('room');

const speechBubble = new SpeechBubble(bubbleElement);
const stockBar = new StockBar(stockElement);
const dayView = new DayView(dayElement);
const newsCards = new NewsCards(document.getElementById('news-cards'));
const daySummary = new DaySummary(summaryElement);
const goods = new GoodsFlight(document.getElementById('goods'), stockBar);
const hallParts = { bubble: speechBubble, stock: stockBar, goods, newsCards, summary: daySummary, dayView };

// The kingdom of this browser, or a new one.
function openOwnKingdom() {
  const own = new Audience();
  const known = kingdomSave.read();
  if (known) {
    stockBar.set(known.stock);
    unpackAudience(own, known);
  }
  return { saved: known, audience: own, game: new Game(roomCanvas, { ...hallParts, audience: own, saved: known }) };
}

// The one that the server counts, see distant-court.js. This browser saves nothing of it.
function showDistantKingdom({ messenger, view, album: faces }) {
  kingdomSave.isOff = true;
  album.open({ album: faces });
  stockBar.set(view.stock);
  const told = new DistantAudience(view);
  return { saved: null, audience: told, game: new DistantGame(roomCanvas, { ...hallParts, audience: told, messenger }) };
}

const { saved, audience, game } = distantKingdom ? showDistantKingdom(distantKingdom) : openOwnKingdom();
sound.speakers = () => game.queue.visitors.map(({ request }) => request);

const settingsWindow = new SettingsWindow(document.getElementById('wardrobe'));
const gearButton = document.getElementById('gear');
gearButton.innerHTML = gearPicture();
gearButton.addEventListener('click', () => settingsWindow.open());
const moodWindow = new MoodWindow(document.getElementById('mood'), stockBar, audience);
const goodsWindow = new GoodsWindow(document.getElementById('goods-window'), stockBar, audience);
const conflictWindow = new ConflictWindow(document.getElementById('conflict'), audience);
game.onConflict = (conflict, goOn) => {
  const goOnIfNewest = () => {
    if (!lookForNewerKingdom()) goOn();
  };
  conflictWindow.ask(conflict, goOnIfNewest);
};
const nameTips = new NameTips(document.querySelector('.stage'));
const soundButton = new SoundButton(document.getElementById('sound'));

const oldPlaces = new OldPlaces(saved);
const restOfHarbour = oldPlaces.takeRest();
stockBar.apply(restOfHarbour);
const places = new Places(document.querySelector('.stage'), { game, stockBar, goods });
const dealsButton = createDealsButton(document.getElementById('deals-button'), places);
const questsButton = createQuestsButton(document.getElementById('quests-button'), places);
const foodButton = createFoodButton(document.getElementById('food-button'), places);
const yardButton = createYardButton(document.getElementById('yard-button'), places);
const startOver = new StartOver(document.getElementById('start-over'), document.getElementById('start-over-hint'), settingsWindow.dialog);
const hurryHint = new HurryHint(document.getElementById('hurry-hint'), game);
const hallInput = new HallInput(document.querySelector('.stage'), { game, places, newsCards, summary: daySummary, hurryHint });

// ---- The book of faces notes everybody who gets an answer. A new seal is only a line of news.
const albumWindow = new AlbumWindow(document.getElementById('album'), document.getElementById('album-button'), album);
albumWindow.onSeen = (pages) => distantKingdom?.messenger.send({ type: 'readAlbum', pages: pages.join(',') });
const giftFlight = new GiftFlight(goods, places.trophiesButton);
places.trophiesButton.addEventListener('click', () => giftFlight.seen());
function bringToShelf(gift) {
  const { hands } = game.queue.first;
  giftFlight.bring(gift, hands, () => places.announce(`On the shelf: ${gift.title}`));
}

// "told" is the visit as the server has noted it.
game.onAnswer = (request, accepted, told = null) => {
  const visit = told ?? { id: request.id, day: game.day, accepted, isStoryOver: isStoryOver(request, accepted, audience.guestBook) };
  const earnedSeals = album.meet(visit);
  earnedSeals.forEach(({ title }) => places.announce(`New royal seal in your book: ${title}`));
  const gift = accepted && trophyBroughtBy(request.id, audience.guestBook.planner.history, audience.storybook.facts);
  if (gift) bringToShelf(gift);
};

game.onMorningNews = (line) => places.announce(line);
if (game.state !== 'waiting') game.tellMorning(); // the page was loaded again before the first answer; otherwise the doors are still closed
goodsWindow.goldOfToday = () => game.sourcesOfGold;
goodsWindow.onBakery = () => places.go('food');
goodsWindow.canVisitBakery = () => game.canVisitBaker && places.now !== 'food';
[goodsWindow, moodWindow].forEach((dialogWindow) => { dialogWindow.isEveningTold = () => game.isDayOver; });
game.onBakeryChanged = () => { if (['food', 'yard'].includes(places.now)) places.room.showNumbers(); };
game.onDealsChanged = () => { if (places.now === 'deals') places.room.write(); };

// ---- Everything is saved now and then, at once after whatever the king has done, and when the page is hidden or closed.
let untilSave = 0;
let lastMoment = Date.now();
function packKingdom() {
  return {
    savedAt: lastMoment, ...game.pack(), ...packAudience(audience, game.openRequests), ...oldPlaces.pack(),
  };
}
function saveKingdom() {
  untilSave = SAVE_EVERY;
  if (kingdomSave.isOff) return;
  const kingdom = packKingdom();
  kingdomSave.write(kingdom);
}
game.onProgress = saveKingdom;

// When somebody has played on in another window, this one begins again with what was saved there, and until then nobody gets an
// answer here. Tells whether that is so.
let isBeginningAgain = false;
function lookForNewerKingdom() {
  if (isBeginningAgain) return true;
  if (!kingdomSave.isOutdated) return false;
  isBeginningAgain = true;
  kingdomSave.isOff = true;
  location.reload();
  return true;
}
hallInput.isLeftBehind = lookForNewerKingdom;

const magicView = new MagicView(document.getElementById('magic'), roomCanvas);
let previousTime = performance.now();
function nextFrame(time) {
  const delta = clamp((time - previousTime) / 1000, 0, 0.1); // no big jump after the tab was in the background
  previousTime = time;
  lastMoment = Date.now();
  places.update(delta);
  sound.update(delta);
  places.draw();
  magicView.update(delta, magicNow(places));
  dealsButton.showCount();
  questsButton.showCount();
  foodButton.showCount();
  yardButton.showCount();
  hurryHint.update();
  untilSave -= delta;
  if (untilSave <= 0) saveKingdom();
  requestAnimationFrame(nextFrame);
}

// A page in the background has no frames. With the first one it can be seen, and it is the one that saves from now on.
function start(time) {
  lookForNewerKingdom();
  window.addEventListener('focus', lookForNewerKingdom);
  window.addEventListener('pagehide', saveKingdom);
  document.addEventListener('visibilitychange', () => (document.hidden ? saveKingdom() : lookForNewerKingdom()));
  nextFrame(time);
}
requestAnimationFrame(start);
