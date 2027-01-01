// Small scenes in the hall: a knight raises his sword after the yes, a dragon flies past the windows, and the picture trembles while
// Glitchy Glenn speaks. Each one is a file of its own in the folder hall-shows/, and it is loaded when its guest stands in the queue.
// When it does not come in time, or for whoever wants less motion, nothing happens and the day goes on as always.
//
//   HALL_SHOWS[name] = { seconds, sounds, make(hall) -> show, or null when it does not fit this guest }
//   show: everything is optional
//     update(time, delta)
//     outside(painter, time)        behind the windows, before the hall is drawn
//     front(painter, time)          in front of everybody
//     over(context, time, picture)  draws on the finished picture; "picture" is a small copy of it (SHOW_PICTURE)
//     end()                         gives back what it has changed, also when it is ended early
//
// "hall" is the HallShows of the game. A show may give a figure a style for a moment, in squares: see drawStyled().
const HALL_SHOWS = {};
const SHOW_PICTURE = { width: 676, height: 380 };
const SOMETIMES = 0.25; // so that it stays a surprise
const GEESE_ARE_HERE = 'I make a wish come true'; // the wish fish has other requests, too, and she often understands "geese"

// "names": one of them, chosen by chance.
const SHOWS_AFTER_YES = {
  'sir-evenfall': { names: ['dragon-passes', 'sword'], chance: SOMETIMES },
  'sir-cedric-clatterby': { names: ['visor'], chance: SOMETIMES },
  'sir-pip-of-the-pot': { names: ['pot'], chance: SOMETIMES },
  'sir-rave-of-the-crab': { names: ['claws'], chance: SOMETIMES },
  'brother-gabriel': { names: ['dove'], chance: SOMETIMES },
  'dozy-dave': { names: ['yawn'], chance: SOMETIMES },
  'goldie-the-wish-fish': { names: ['geese'], chance: SOMETIMES, words: GEESE_ARE_HERE },
};
// While he speaks the picture trembles a little, and now and then he comes apart.
const SHOWS_WHILE_ASKING = {
  'glitchy-glenn': { usual: 'glenn-trembles', rare: 'glenn-breaks', chance: SOMETIMES },
};

// ---- the files
const hallShowFiles = new Map(); // name -> the promise of its file

function loadHallShow(name) {
  if (hallShowFiles.has(name)) return hallShowFiles.get(name);
  const loaded = loadScript(`hall-shows/${name}.js`);
  const ready = loaded.then(() => sound.prepareAll(HALL_SHOWS[name].sounds));
  const file = ready.catch(() => hallShowFiles.delete(name)); // the next time it is asked for again
  hallShowFiles.set(name, file);
  return file;
}

function hallShowsOf({ id }) {
  const { usual, rare } = SHOWS_WHILE_ASKING[id] ?? {};
  const { names = [] } = SHOWS_AFTER_YES[id] ?? {};
  return [usual, rare, ...names].filter(Boolean);
}

// ---- a figure that is drawn in another way for a moment: { x, lift, turn (radians), wide, tall, middle, hidden, noShadow }
// "place" are the feet, and "middle" is how high above them it turns and grows.
function drawStyled(painter, style, place, draw) {
  if (!style) {
    draw();
    return;
  }
  const { x = 0, lift = 0, turn = 0, wide = 1, tall = 1, middle = 12, hidden = false, noShadow = false } = style;
  if (hidden) return;
  if (!noShadow) {
    const radius = Math.max(2, 7 - lift * 0.08);
    const strength = Math.max(0.1, 0.35 - lift * 0.005);
    drawShadow(painter, place.x + x, place.y, radius, strength);
  }
  const { context } = painter;
  const pivotX = place.x * ROOM_SCALE;
  const pivotY = (place.y - middle + CEILING_HEIGHT) * ROOM_SCALE;
  context.save();
  context.translate(Math.round(x * ROOM_SCALE), Math.round(-lift * ROOM_SCALE));
  context.translate(pivotX, pivotY);
  context.rotate(turn);
  context.scale(wide, tall);
  context.translate(-pivotX, -pivotY);
  SHADOWS.areDrawn = false; // it has one already, and that one stays on the floor
  draw();
  SHADOWS.areDrawn = true;
  context.restore();
}

class HallShows {
  constructor(game) {
    this.game = game;
    this.show = null; // the one that is playing
    this.seconds = 0; // how long it is
    this.showTime = 0;
    this.isAfterAnswer = false;
    this.chosen = null; // what comes after the last words of the guest
    this.guestWhoAsked = null; // he has had his show already
    this.styled = new Set();
    this.actors = []; // { y, draw(painter, levels, light), isGone() }, drawn between the people
    this.shake = 0; // squares
    this.small = null; // a copy of the finished picture
  }

  get isPlaying() {
    return this.show !== null;
  }

  // ---- when something is played
  // Whoever can be seen in the queue now.
  prepare() {
    if (wantsLessMotion.matches) return;
    const seen = this.game.queue.visitors.slice(0, SEEN_IN_QUEUE);
    const names = seen.flatMap(({ request }) => hallShowsOf(request));
    names.forEach(loadHallShow);
  }

  beginWhileAsking() {
    const { first } = this;
    const wanted = SHOWS_WHILE_ASKING[first.request.id];
    const hasHadIt = this.guestWhoAsked === first;
    if (!wanted || hasHadIt || wantsLessMotion.matches) return;
    this.guestWhoAsked = first;
    const isRare = Math.random() < wanted.chance;
    this.begin(isRare ? wanted.rare : wanted.usual);
  }

  // The king has answered: what was playing ends, and now it is known what comes after the last words.
  chooseAfter(request, accepted) {
    this.end();
    this.chosen = null;
    const wanted = accepted ? SHOWS_AFTER_YES[request.id] : undefined;
    if (!wanted || wantsLessMotion.matches) return;
    const { names, chance, words } = wanted;
    const isMeant = words === undefined || bubblesOf(request).join(' ').includes(words);
    if (!isMeant || Math.random() >= chance) return;
    const index = Math.floor(Math.random() * names.length);
    this.chosen = names[index];
  }

  // Returns whether something begins.
  beginAfterAnswer() {
    const name = this.chosen;
    this.chosen = null;
    if (name === null) return false;
    this.begin(name);
    this.isAfterAnswer = this.isPlaying;
    return this.isPlaying;
  }

  begin(name) {
    this.end();
    const known = HALL_SHOWS[name];
    if (!known) return; // its file is not there yet
    this.showTime = 0;
    this.show = known.make(this);
    this.seconds = known.seconds;
  }

  end() {
    const { show } = this;
    if (!show) return;
    this.show = null;
    this.isAfterAnswer = false;
    show.end?.();
    this.styled.forEach((figure) => { figure.style = null; });
    this.styled.clear();
    this.shake = 0;
  }

  update(delta) {
    this.actors = this.actors.filter((actor) => !actor.isGone?.());
    if (!this.show) return;
    this.showTime += delta;
    this.show.update?.(this.showTime, delta);
    const isOver = this.showTime >= this.seconds;
    if (isOver && !this.isAfterAnswer) this.end(); // after an answer the game goes on by itself, see goOnAfterAnswer() in game.js
  }

  // ---- what a show may use
  get first() { return this.game.queue.first; }
  // Those who can be seen behind him.
  get others() { return this.game.queue.visitors.slice(1).filter(({ x }) => x < VIEW.width); }
  get king() { return this.game.king; }
  get guard() { return this.game.guard; }
  get hasGuard() { return this.game.hasGuard; }
  get crowd() { return this.hasGuard ? [this.guard, this.first, ...this.others] : [this.first, ...this.others]; }
  get levels() { return this.game.room.levels; }
  kingCorner() { return this.game.kingCorner(); }
  isInHall(visitor) { return this.game.queue.everyone().includes(visitor); }

  styleOf(figure) {
    if (!this.styled.has(figure)) figure.style = {};
    this.styled.add(figure);
    return figure.style;
  }

  addActor(actor) { this.actors.push(actor); }
  removeActor(actor) { this.actors = this.actors.filter((other) => other !== actor); }

  // ---- the picture, see draw() in game.js
  shakePicture(output) {
    if (this.shake <= 0) return;
    const { width, height } = output.canvas;
    const time = this.showTime * 60;
    const x = Math.round(Math.sin(time * 1.9) * this.shake * ROOM_SCALE);
    const y = Math.round(Math.cos(time * 2.7) * this.shake * ROOM_SCALE);
    const zoom = 1 + (this.shake * 2) / VIEW.height; // so that no edge is seen
    const left = x - (width * (zoom - 1)) / 2;
    const top = y - (height * (zoom - 1)) / 2;
    output.setTransform(zoom, 0, 0, zoom, left, top);
  }

  drawOutside(painter) { this.show?.outside?.(painter, this.showTime); }

  drawInFront(painter) { this.show?.front?.(painter, this.showTime); }

  changePicture(output) {
    output.setTransform(1, 0, 0, 1, 0, 0);
    if (!this.show?.over) return;
    const { canvas } = output;
    const { width, height } = SHOW_PICTURE;
    this.small ??= Object.assign(document.createElement('canvas'), SHOW_PICTURE);
    const context = this.small.getContext('2d');
    context.imageSmoothingEnabled = false;
    context.drawImage(canvas, 0, 0, width, height);
    output.save();
    output.scale(canvas.width / width, canvas.height / height);
    this.show.over(output, this.showTime, this.small);
    output.restore();
  }
}
