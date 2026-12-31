// Every thing on the shelf knows one small joke. It plays in the picture on the card when the king looks closely, and again when
// he taps the picture. A joke is drawn in squares of that picture: tell(show, way) draws the thing itself, too. way: from 0 to 1.
const JOKE_FLOOR = 24; // the first row under the thing
const JOKE_MIDDLE = 20;
const JOKE_PAUSE = 0.35; // seconds: first the king sees what it is
const JOKE_INKS = {
  k: OUTLINE, W: PALETTE.white[4], C: PALETTE.skin[3], r: PALETTE.red[1], R: PALETTE.red[3], y: PALETTE.gold[4], o: PALETTE.orange[3], n: '#7a2fd0', p: PALETTE.rose[4],
};
const JOKE_ROWS = {
  head: ['kkkkkkk', 'kCCCCCk', 'kCkCkCk', 'kCCCCCk', 'kCCrCCk', 'kCCCCCk'],
  chick: ['..kkkk..', '.kyyyyk.', 'kykyykyk', 'kyyooyyk', 'kyyyyyyk', 'kyyyyyyk'],
  note: ['.nnn', '.n.n', '.n.n', 'nnnn', 'nn.n'],
  bee: ['...WW...', '..WWWW..', '.kykyk..', 'kWkykykk', 'kykykyk.', '.kkkkk..'],
  heart: ['.R.R.', 'RRRRR', 'RRRRR', '.RRR.', '..R..'],
  eyes: ['W.W'],
  paw: ['.kkkkkkkkkkkk', 'kkkWkkkkkkkkk', 'kpkkkkkkkkkkk', 'kkkWkkkkkkkkk', '.kkkkkkkkkkkk'],
  spark: ['..W..', '..W..', 'WWWWW', '..W..', '..W..'],
};

const swingOf = (way, times) => Math.sin(way * times * Math.PI * 2);

// The part of a joke between two moments, from 0 to 1.
function partOf(way, from, to) {
  const share = (way - from) / (to - from);
  return clamp(share, 0, 1);
}

class JokeStage {
  constructor(picture, thing) {
    this.picture = picture;
    this.thing = thing;
  }

  // turn: in degrees, around its middle, which is so many rows above its foot. wide and high: it grows from its foot.
  // rows: only this part of it, [from, to].
  drawThing({ x = 0, y = 0, turn = 0, middle = 6, wide = 1, high = 1, rows = [0, TROPHY_SIZE.height] } = {}) {
    const { context } = this.picture;
    const { width, floor } = TROPHY_SIZE;
    const [from, to] = rows;
    const pivot = turn === 0 ? 0 : middle;
    context.save();
    context.imageSmoothingEnabled = false;
    context.translate(JOKE_MIDDLE + Math.round(x), JOKE_FLOOR + Math.round(y) - pivot);
    context.rotate((turn * Math.PI) / 180);
    context.scale(wide, high);
    context.drawImage(this.thing.canvas, 0, from, width, to - from, -width / 2, from - floor + pivot, width, to - from);
    context.restore();
  }

  draw(name, x, y) {
    this.picture.map(JOKE_ROWS[name], JOKE_INKS, Math.round(x), Math.round(y));
  }
}

const TROPHY_JOKES = {
  pumpkin: { // it is behind you
    seconds: 1.8, sound: 'whoosh',
    tell(show, way) {
      const leaving = partOf(way, 0, 0.35);
      const comingBack = partOf(way, 0.6, 1);
      const x = way < 0.5 ? -34 * leaving : 34 * (1 - comingBack);
      show.drawThing({ x });
    },
  },
  painting: { // the face looks out over its frame
    seconds: 2.2, sound: 'hop',
    tell(show, way) {
      const height = 7 * partOf(way, 0.05, 0.2) * (1 - partOf(way, 0.85, 0.97));
      const isLooking = way > 0.3 && way < 0.8;
      const sideways = isLooking ? Math.sign(swingOf(way, 2)) * 2 : 0;
      const isOut = height > 1;
      if (isOut) show.draw('head', JOKE_MIDDLE - 4 + sideways, JOKE_FLOOR - 12 - height);
      show.drawThing();
      if (isOut) show.picture.rect(17, 15, 6, 4, PALETTE.blue[2]); // nobody is at home
    },
  },
  mug: { // thrown away, and it comes back
    seconds: 1.7, sound: 'whoosh',
    tell(show, way) {
      const y = -34 * arch(partOf(way, 0, 0.8));
      const turn = 720 * partOf(way, 0, 0.8);
      show.drawThing({ y, turn: turn % 360 });
    },
  },
  chest: { // all three robbers are still in it
    seconds: 2.2, sound: 'chest',
    tell(show, way) {
      const opening = Math.round(4 * partOf(way, 0, 0.15) * (1 - partOf(way, 0.85, 1)));
      const lid = [0, TROPHY_SIZE.floor - 6];
      const box = [TROPHY_SIZE.floor - 6, TROPHY_SIZE.height];
      const isBlinking = way > 0.5 && way < 0.58;
      show.drawThing({ rows: box });
      show.picture.rect(JOKE_MIDDLE - 6, JOKE_FLOOR - 6 - opening, 12, opening, OUTLINE);
      const areEyesSeen = opening >= 3 && !isBlinking;
      if (areEyesSeen) [-5, -1, 3].forEach((x) => show.draw('eyes', JOKE_MIDDLE + x, JOKE_FLOOR - 8));
      show.drawThing({ rows: lid, y: -opening });
    },
  },
  map: { // which side is up?
    seconds: 1.8, sound: 'mapopen',
    tell(show, way) {
      const quarters = Math.min(4, Math.floor(way * 5));
      show.drawThing({ turn: quarters * 90, middle: 5 });
    },
  },
  mushrooms: { // they sing their song
    seconds: 2.4, sound: 'lute',
    tell(show, way) {
      const swing = swingOf(way, 4);
      show.drawThing({ wide: 1 + swing * 0.1, high: 1 - swing * 0.14 });
      [0, 1, 2, 3].forEach((index) => {
        const flight = partOf(way, index * 0.18, index * 0.18 + 0.45);
        const isInAir = flight > 0 && flight < 1;
        const side = index % 2 === 0 ? -1 : 1;
        if (isInAir) show.draw('note', JOKE_MIDDLE - 2 + side * (8 + flight * 6), 12 - flight * 14);
      });
    },
  },
  pot: { // still shaking
    seconds: 1.6, sound: 'sneeze',
    tell(show, way) {
      const strength = 1 - way;
      show.drawThing({ x: swingOf(way, 12) * 3 * strength, turn: swingOf(way, 9) * 12 * strength });
    },
  },
  daisy: { // somebody is still hungry
    seconds: 2, sound: 'bite',
    tell(show, way) {
      const bites = Math.min(3, Math.floor(way * 5));
      const isBack = way > 0.85;
      const from = isBack ? 0 : 5 + bites * 3;
      show.drawThing({ rows: [from, TROPHY_SIZE.height] });
    },
  },
  honey: { // he flies into the jar, twice
    seconds: 2.4, sound: 'hop',
    tell(show, way) {
      const round = (way * 2) % 1;
      const coming = partOf(round, 0, 0.45);
      const falling = partOf(round, 0.45, 0.85);
      const push = round > 0.45 && round < 0.6 ? -2 : 0;
      show.drawThing({ x: push });
      const x = 42 - coming * 16 + falling * 5;
      const y = 12 + swingOf(coming, 1.5) * (1 - coming) * 3 + falling * falling * 24;
      show.draw('bee', x, y);
    },
  },
  flower: { // her admirer has not forgotten her
    seconds: 2, sound: 'heart',
    tell(show, way) {
      show.drawThing({ turn: swingOf(way, 2) * 8 });
      const rising = partOf(way, 0.15, 0.95);
      const isInAir = rising > 0 && rising < 1;
      if (isInAir) show.draw('heart', JOKE_MIDDLE + 7 + swingOf(rising, 1.5) * 2, 14 - rising * 18);
    },
  },
  blanket: { // still not long enough for a record
    seconds: 1.8, sound: 'whoosh',
    tell(show, way) {
      const longer = arch(partOf(way, 0, 0.9));
      show.drawThing({ wide: 1 + longer * 1.1, high: 1 - longer * 0.25 });
    },
  },
  egg: { // somebody lives in it, and the shell is a good hat
    seconds: 2.4, sound: 'cluck',
    tell(show, way) {
      const crack = TROPHY_SIZE.floor - 4;
      const isShaking = way < 0.25;
      const out = 5 * partOf(way, 0.25, 0.35) * (1 - partOf(way, 0.9, 1));
      const hop = out > 4 ? Math.abs(swingOf(way, 3)) * 2 : 0;
      const turn = isShaking ? swingOf(way * 4, 2) * 10 : 0;
      if (isShaking) {
        show.drawThing({ turn });
        return;
      }
      show.drawThing({ rows: [0, crack], y: -out - hop });
      if (out > 1) show.draw('chick', JOKE_MIDDLE - 4, JOKE_FLOOR - 5 - out - hop);
      show.drawThing({ rows: [crack, TROPHY_SIZE.height] });
    },
  },
  key: { // it looks for its lock
    seconds: 1.6, sound: 'pair',
    tell(show, way) {
      const turning = arch(partOf(way, 0.1, 0.9));
      show.drawThing({ turn: turning * 90, middle: 4 });
    },
  },
  spoon: { // a cat finds it again
    seconds: 2.2, sound: 'hush',
    tell(show, way) {
      const reaching = partOf(way, 0, 0.25);
      const pulling = partOf(way, 0.35, 0.55);
      const bringingBack = partOf(way, 0.7, 0.88);
      const leaving = partOf(way, 0.9, 1);
      const away = 28 * (pulling - bringingBack);
      show.drawThing({ x: away });
      show.draw('paw', 42 - reaching * 18 + away + leaving * 18, 13);
    },
  },
  star: { // the wish is still good
    seconds: 1.8, sound: 'shimmer',
    tell(show, way) {
      const size = 1 + arch(way) * 0.2;
      show.drawThing({ wide: size, high: size });
      [[4, 5], [31, 8], [6, 17], [30, 19]].forEach(([x, y], index) => {
        const moment = partOf(way, index * 0.2, index * 0.2 + 0.3);
        const isShining = moment > 0 && moment < 1;
        if (isShining) show.draw('spark', x, y);
      });
    },
  },
};
