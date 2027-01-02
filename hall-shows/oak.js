// Mawrice the hungry mountain eats the oak: a whole log goes into his mouth like a carrot, bite after bite. He swallows, something
// rumbles in him, and a little oak comes out of the top of his head. It goes home with him.
{
  const P = PALETTE;
  const STONE = P.stone;
  const GLOW = P.orange;
  const SECONDS = 3;
  const BITES = [0.5, 0.68, 0.84, 0.98, 1.1, 1.21, 1.31]; // faster and faster
  const TIMES = { lifts: 0.06, liftsFor: 0.28, chews: 1.4, gulps: 1.72, rumbles: 1.92, pops: 2.2, looksUp: 2.28, happy: 2.58 };
  const LOG = { long: 31, high: 7, mouth: 8, row: -9 }; // "mouth" is the column where it disappears
  const WIDE_OPEN = 7; // squares
  const FEET_ROW = 44; // from here on his drawing stays on the floor
  const EMPTY = new PixelLayer(1, 1);

  // ---- the mountain, as in cast/visitor-looks.js, but his mouth opens, and the arm towards the king can hold something
  const drawEyes = (brush, eyes, up) => {
    const y = -7 - up;
    if (eyes === 'happy') {
      [2, 7].forEach((x) => { brush(x, y + 1, 1, 1, GLOW[4]); brush(x + 1, y, 1, 1, GLOW[4]); brush(x + 2, y + 1, 1, 1, GLOW[4]); });
      return;
    }
    if (eyes === 'closed') {
      [2, 7].forEach((x) => brush(x, y + 1, 3, 1, STONE[1]));
      return;
    }
    const isWide = eyes === 'wide' || eyes === 'up';
    const top = isWide ? y - 1 : y;
    [2, 7].forEach((x) => brush(x, top, 3, isWide ? 3 : 2, GLOW[4]));
    if (isWide) [2, 7].forEach((x) => brush(x + 1, eyes === 'up' ? top : top + 1, 1, 1, GLOW[1]));
  };

  const drawMountain = ({ open, eyes, isArmUp, isSmiling, belly }) => blankSprite((layer) => layer.outlined((part) => {
    const brush = gridBrush(part, SPRITE.footX - 6, SPRITE.footY - 24, true);
    [-3, 7].forEach((x) => { brush(x, 17, 7, 7, STONE[2]); brush(x, 17, 5, 5, STONE[3]); });
    brush(-5 - belly, 2, 20 + belly * 2, 16, STONE[3]);
    brush(-3, 0, 16, 2, STONE[4]);
    brush(10, 2, 5 + belly, 16, STONE[2]);
    brush(-10, 1, 6, 8, STONE[3]);
    brush(-11, 9, 6, 10, STONE[2]);
    brush(15, 1, 5, isArmUp ? 6 : 8, STONE[2]);
    if (!isArmUp) brush(15, 9, 6, 10, STONE[1]);
    // the lower jaw stays, and everything above the mouth goes up
    brush(-1, -3, 13, 3, STONE[3]);
    brush(9, -3, 3, 3, STONE[2]);
    brush(-1, -11 - open, 13, 9, STONE[3]);
    brush(0, -12 - open, 10, 1, STONE[4]);
    brush(9, -11 - open, 3, 9, STONE[2]);
    brush(1, -8 - open, 9, 1, STONE[1]);
    if (open === 0) {
      brush(2, -3, 8, 2, GLOW[2]);
      [3, 6, 8].forEach((x) => brush(x, -3, 1, 1, STONE[4]));
      if (isSmiling) { brush(1, -4, 1, 1, GLOW[2]); brush(10, -4, 1, 1, GLOW[2]); }
    } else {
      brush(-1, -2 - open, 2, open, STONE[3]); // the corner of the mouth
      brush(1, -3 - open, 11, open + 2, GLOW[1]);
      brush(2, -2 - open, 8, open, GLOW[0]);
      brush(2, -2, 8, 1, GLOW[2]);
      [3, 6, 9].forEach((x) => brush(x, -3 - open, 2, 2, STONE[4]));
      [2, 5, 8].forEach((x) => brush(x, -2, 1, 1, STONE[4]));
    }
    drawEyes(brush, eyes, open);
    const moss = [[-1, -13 - open, 5], [6, -12 - open, 4], [-9, 0, 4], [-3, 2, 6], [15, 1, 4]];
    moss.forEach(([x, y, wide]) => brush(x, y, wide, 2, P.grass[2]));
    const cracks = [[0, 6, 1, 6], [1, 11, 4, 1], [7, 5, 4, 1], [10, 6, 1, 4]];
    cracks.forEach(([x, y, wide, high]) => brush(x, y, wide, high, STONE[1]));
  }));

  // The lower arm with the fist, which holds the log from below.
  const drawFist = () => {
    const layer = new PixelLayer(14, 14);
    layer.outlined((part) => {
      part.rect(6, 5, 6, 6, STONE[1]);
      part.rect(1, 1, 8, 7, STONE[2]);
      part.rect(1, 1, 8, 1, STONE[3]);
      [3, 6].forEach((x) => part.rect(x, 2, 1, 4, STONE[1]));
    });
    return layer;
  };

  // The log lies, and its front end with the rings is on the left, towards the king.
  const drawLog = () => {
    const layer = new PixelLayer(LOG.long + 2, LOG.high + 2);
    layer.outlined((part) => {
      part.rect(1, 1, LOG.long, LOG.high, P.wood[2]);
      part.rect(1, 1, LOG.long, 2, P.wood[3]);
      part.rect(1, LOG.high, LOG.long, 1, P.wood[1]);
      [[7, 4, 6], [16, 3, 5], [14, 6, 7], [24, 5, 5]].forEach(([x, y, wide]) => part.rect(x, y, wide, 1, P.wood[1]));
      part.rect(1, 1, 4, LOG.high, P.wood[4]);
      part.rect(2, 3, 2, 3, P.wood[3]);
    });
    return layer;
  };

  // ---- the little oak: a shoot, two leaves, a small tree with an acorn
  const LEAF_COLORS = { L: P.leaf[4], l: P.leaf[3], k: P.leaf[2], t: P.wood[3], T: P.wood[2], a: P.gold[3], A: P.wood[1] };
  const OAK_ROWS = [
    ['.....', '..L..', '..l..'],
    ['LL.ll', 'Lll.k', '..l..', '..t..', '..t..'],
    ['....LLLL.....', '..LLLLlllL...', '.LLLlllLLlll.', 'LLLlllLLllllk', 'LLllkllllkllk', 'LlllaklllllLk', '.kllAlllkkakk', '..kkkkklllAk.', '....kttkkk...', '.....tT......', '.....tT......', '....ttTT.....'],
  ];
  const drawOak = (rows) => {
    const wide = rows[0].length;
    const layer = new PixelLayer(wide + 2, rows.length + 2);
    layer.outlined((part) => part.map(rows, LEAF_COLORS, 1, 1));
    return { layer, wide, tall: rows.length };
  };

  // ---- what he does when
  const bitesBy = (time) => BITES.filter((bite) => time >= bite).length;
  const openAt = (time) => {
    const isEating = time > TIMES.lifts + TIMES.liftsFor * 0.5 && time < BITES[BITES.length - 1];
    if (isEating) {
      const done = bitesBy(time);
      const last = done > 0 ? BITES[done - 1] : 0;
      const next = BITES[done];
      const length = next - last;
      const isShut = done > 0 && time - last < Math.min(0.07, length * 0.5);
      if (isShut) return 2;
      const isOpening = done === 0 && time < TIMES.lifts + TIMES.liftsFor * 0.8;
      return isOpening ? 3 : WIDE_OPEN;
    }
    const isChewing = time >= TIMES.chews && time < TIMES.gulps;
    if (isChewing) return Math.floor((time - TIMES.chews) / 0.08) % 2;
    const isAmazed = time >= TIMES.pops && time < TIMES.happy;
    return isAmazed ? 2 : 0;
  };
  const eyesAt = (time) => {
    if (time >= TIMES.happy) return 'happy';
    if (time >= TIMES.looksUp) return 'up';
    if (time >= TIMES.rumbles) return 'wide';
    if (time >= TIMES.gulps) return 'closed';
    return time >= TIMES.chews ? 'happy' : 'usual';
  };
  const stateAt = (time) => {
    const isArmUp = time >= TIMES.lifts && time < BITES[BITES.length - 1] + 0.05;
    const isRumbling = time >= TIMES.rumbles && time < TIMES.pops;
    const belly = isRumbling ? Math.floor((time - TIMES.rumbles) / 0.05) % 2 : 0;
    return { open: openAt(time), eyes: eyesAt(time), isArmUp, isSmiling: time >= TIMES.happy, belly };
  };
  // How much of the log is still outside of his mouth, and how low it is while he lifts it.
  const logAt = (time) => {
    const done = bitesBy(time);
    const sinceBite = done > 0 ? time - BITES[done - 1] : 0;
    const piece = LOG.long / BITES.length;
    const pushed = done === 0 ? 0 : done - 1 + smooth(shareOf(sinceBite, 0.02, 0.07));
    const lifted = slowDown(shareOf(time, TIMES.lifts, TIMES.liftsFor));
    return { outside: Math.round(LOG.long - pushed * piece), low: Math.round(24 * (1 - lifted)) };
  };

  // Crumbs of wood jump out of his mouth at every bite.
  const CRUMBS = [{ goes: -42, up: 34 }, { goes: -24, up: 58 }, { goes: 12, up: 50 }];
  const CRUMB_PULL = 190;
  const CRUMB_SECONDS = 0.42;
  const drawCrumbs = (painter, mountain, time) => {
    BITES.forEach((bite, i) => {
      const age = time - bite;
      if (age < 0 || age > CRUMB_SECONDS) return;
      CRUMBS.forEach(({ goes, up }, j) => {
        const faster = 0.8 + noiseAt(i, j) * 0.6;
        const x = -5 + goes * faster * age;
        const y = -30 - up * faster * age + (CRUMB_PULL * age * age) / 2;
        const wide = (i + j) % 3 === 0 ? 3 : 2;
        painter.rect(mountain.x + x, mountain.y + y + 1, wide, 1, P.wood[1]);
        painter.rect(mountain.x + x, mountain.y + y, wide, 1, P.wood[4]);
      });
    });
  };

  const asPerson = (layer) => {
    const feet = rowsOf(layer, FEET_ROW);
    const rest = rowsOf(layer, 0, FEET_ROW);
    return { legs: feet, body: EMPTY, head: rest };
  };

  HALL_SHOWS.oak = {
    seconds: SECONDS,
    sounds: ['bite', 'chopbad', 'housepop'],
    make(hall) {
      const mountain = hall.first;
      const log = drawLog();
      const fist = drawFist();
      const oaks = OAK_ROWS.map(drawOak);
      const drawn = new Map();
      let now = 0;
      const toHear = [
        ...BITES.map((at, i) => ({ at, play: () => sound.play(i % 2 ? 'chopbad' : 'bite', { volume: 0.3, tone: -4 + i }) })),
        { at: TIMES.chews, play: () => sound.play('bite', { volume: 0.2, tone: -7 }) },
        { at: TIMES.gulps, play: () => sound.slide({ from: 320, to: 90, seconds: 0.16, volume: 0.22 }) },
        { at: TIMES.rumbles, play: () => sound.slide({ from: 62, to: 110, seconds: 0.28, shape: 'triangle', volume: 0.2 }) },
        { at: TIMES.pops, play: () => sound.play('housepop', { volume: 0.4, tone: 4 }) },
      ];

      const pictureAt = (time) => {
        const state = stateAt(time);
        const key = Object.values(state).join(' ');
        if (!drawn.has(key)) {
          const layer = drawMountain(state);
          drawn.set(key, asPerson(layer));
        }
        return drawn.get(key);
      };

      const drawMeal = (painter) => {
        const { outside, low } = logAt(now);
        const isEaten = now >= BITES[BITES.length - 1];
        if (now < TIMES.lifts || isEaten) return;
        const mouth = mountain.x - (LOG.mouth - 6);
        const top = mountain.y - 24 + LOG.row + low;
        const left = mouth - outside;
        painter.within(left - 1, top - 1, outside + 1, LOG.high + 2, () => painter.stamp(log, left - 1, top - 1));
        const handX = Math.min(mouth - 12, left + Math.round(outside * 0.45));
        painter.stamp(fist, handX - 4, top + LOG.high - 3);
      };

      mountain.draw = (painter, levels, light) => {
        const picture = pictureAt(now);
        const { shadow } = figureOf(mountain.look);
        const done = bitesBy(now);
        const sinceBite = done > 0 ? now - BITES[done - 1] : 1;
        const biteDrop = sinceBite < 0.06 ? 1 : 0;
        const gulp = 2 * arch(shareOf(now, TIMES.gulps, 0.2));
        drawShadow(painter, mountain.x - shadow.x, mountain.y, shadow.radius);
        stampPerson(painter, picture, mountain.x, mountain.y, { headDrop: biteDrop + gulp }, light);
        drawMeal(painter);
      };

      // The oak stands on his head, in front of him, also on the way out.
      const oak = {
        isGone: () => !hall.isInHall(mountain),
        get y() { return mountain.y + 0.1; },
        draw(painter) {
          const age = now - TIMES.pops;
          if (age < 0) return;
          const step = Math.min(2, Math.floor(age / 0.07));
          const { layer, wide, tall } = oaks[step];
          const grown = overshoot(shareOf(age, 0, 0.3));
          const { sink, headDrop } = mountain.motion();
          const isOver = now >= SECONDS;
          const { open } = stateAt(now);
          const mouthOpen = isOver ? 0 : open;
          const side = mountain.flipped ? 1 : -1;
          const middle = mountain.x + side;
          const floor = mountain.y - 36 - mouthOpen + (isOver ? sink + headDrop : 0);
          const jump = 3 * (grown - 1);
          painter.stamp(layer, middle - Math.floor(wide / 2) - 1, floor - tall - 1 - Math.max(0, jump));
        },
      };
      hall.addActor(oak);

      return {
        update(time) {
          now = time;
          const isRumbling = time >= TIMES.rumbles && time < TIMES.pops;
          hall.shake = isRumbling ? 0.35 : 0;
          while (toHear.length > 0 && time >= toHear[0].at) {
            const { play } = toHear.shift();
            play();
          }
        },
        front(painter, time) {
          drawCrumbs(painter, mountain, time);
        },
        end() {
          delete mountain.draw;
          const hasGrown = now >= TIMES.pops;
          if (hasGrown) now = SECONDS;
          else hall.removeActor(oak);
        },
      };
    },
  };
}
