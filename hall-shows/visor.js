// Sir Bastian swings his cape, and his visor snaps shut: clack. He pushes it up again.
// Drawn for his look (sir-cedric-clatterby): cape, helmet and the free arm are drawn anew, everything else stays as it is.
{
  const CAPE_KEYS = [[0, 0], [0.12, -0.3], [0.34, 1], [0.5, 0.6], [0.64, 0.78], [1.0, 0]]; // [second, how far it flies]
  const VISOR = { up: -8, shuts: 0.5, shutsFor: 0.13, opens: 1.06, opensFor: 0.16 };
  const HAND_KEYS = [ // [second, column, row] of the grid
    [0.84, 0, 15], [1.0, 3, 8], [1.06, 3, 8], [1.22, 3, 0], [1.28, 3, 0], [1.46, 0, 15],
  ];
  const SHOULDER = { x: 1, y: 11 };
  const STEEL = PALETTE.stone;
  const CLOTH = PALETTE.red;
  const GLOVE = PALETTE.wood; // leather, so that the hand is seen on the steel
  const CAPE_STEPS = 6;
  const DRAWINGS_A_SECOND = 24; // every drawing is new, so not in every frame

  // The numbers of the two keys around a moment, mixed softly.
  const mixedAt = (keys, time) => {
    const next = keys.findIndex(([second]) => second >= time);
    if (next < 0) return keys[keys.length - 1].slice(1);
    if (next === 0) return keys[0].slice(1);
    const [from, ...fromNumbers] = keys[next - 1];
    const [to, ...toNumbers] = keys[next];
    const share = smooth(shareOf(time, from, to - from));
    return fromNumbers.map((number, i) => number + (toNumbers[i] - number) * share);
  };

  const drawCape = (brush, flies) => {
    for (let row = 0; row < 13; row += 1) {
      const along = row / 12;
      const belly = Math.sin(along * 0.62 * Math.PI); // full in the lower half, like a sail
      const hem = row % 4 === 1 ? 1 : 0; // the edge is not quite even
      const back = 2 + Math.round(along * 2 + flies * (11 * belly + hem));
      const up = Math.round(Math.max(0, flies) * 3 * along * along);
      const y = 10 + row - up;
      const right = 7 - Math.round(along * 2);
      const wide = right + back;
      brush(-back, y, wide, 1, CLOTH[2]);
      brush(-back, y, 1 + Math.round(Math.max(0, flies) * 2 * along), 1, CLOTH[3]);
      const fold = -Math.round(back * 0.45);
      if (row > 4) brush(fold, y, 1, 1, CLOTH[1]);
    }
  };
  // The visor slides over the helmet; shift 0 is shut, and far up it cannot be told from the helmet.
  const drawVisor = (brush, shift) => {
    const plate = (x, y, width, height, color) => {
      const top = Math.max(-2, y + shift);
      const bottom = y + height + shift;
      if (bottom > top) brush(x, top, width, bottom - top, color);
    };
    plate(4, 3, 8, 7, STEEL[3]);
    plate(4, 3, 3, 3, STEEL[4]);
    plate(10, 3, 2, 7, STEEL[2]);
    plate(4, 9, 7, 1, STEEL[1]);
    if (shift < -5) return;
    plate(5, 5, 7, 1, OUTLINE); // the slit for the eyes
    [6, 8, 10].forEach((x) => plate(x, 7, 1, 1, STEEL[1]));
  };
  // The elbow points backwards, so that the arm is seen beside the body and the face stays free.
  const drawArm = (brush, [x, y]) => {
    const raised = clamp((15 - y) / 7, 0, 1);
    const elbow = { x: SHOULDER.x - 1 - 4 * raised, y: SHOULDER.y + 3 - 4 * raised };
    const drawPart = (from, to) => {
      const steps = Math.max(Math.round(Math.abs(to.x - from.x)), Math.round(Math.abs(to.y - from.y)), 1);
      for (let step = 0; step <= steps; step += 1) {
        const share = step / steps;
        const armX = Math.round(from.x + (to.x - from.x) * share);
        const armY = Math.round(from.y + (to.y - from.y) * share);
        brush(armX, armY, 2, 2, STEEL[3]);
        brush(armX, armY + 2, 2, 1, STEEL[1]);
      }
    };
    drawPart(SHOULDER, elbow);
    drawPart(elbow, { x: x - 1, y });
    brush(x, y, 3, 3, GLOVE[3]);
    brush(x, y + 2, 3, 1, GLOVE[1]);
    brush(x, y, 1, 2, GLOVE[2]);
  };
  // drawHat() of the game gives the look to the hat, so the hat can read from it how the visor and the hand are.
  HATS.helmWithVisor = (brush, { baseHat, visorShift, hand }) => {
    HATS[baseHat](brush);
    if (visorShift > VISOR.up) drawVisor(brush, visorShift);
    if (visorShift < 0) brush(1, 2, 10, 1, PALETTE.gold[3]);
    if (hand) drawArm(brush, hand);
  };

  HALL_SHOWS.visor = {
    seconds: 1.6,
    sounds: ['armour'],
    make(hall) {
      const knight = hall.first;
      const { look } = knight;
      if (!look.front || !HATS[look.hat]) return null;
      const known = new Map();
      const plainMotion = Visitor.prototype.motion;
      let now = 0;
      let isHeard = false;
      let lastDrawing = -1;
      const shutAt = VISOR.shuts + VISOR.shutsFor;
      const visorNow = () => {
        const falls = shareOf(now, VISOR.shuts, VISOR.shutsFor) ** 2;
        const opens = smooth(shareOf(now, VISOR.opens, VISOR.opensFor));
        return Math.round(VISOR.up * (1 - falls + opens));
      };
      const lookNow = () => {
        const [flies] = mixedAt(CAPE_KEYS, now);
        const cape = Math.round(flies * CAPE_STEPS) / CAPE_STEPS;
        const visorShift = visorNow();
        const isHandUp = now > HAND_KEYS[0][0] && now < HAND_KEYS[HAND_KEYS.length - 1][0];
        const hand = isHandUp ? mixedAt(HAND_KEYS, now).map(Math.round) : null;
        const isResting = cape === 0 && visorShift === VISOR.up && !hand;
        if (isResting) return look;
        const id = `${look.id} visor ${cape} ${visorShift} ${hand ?? ''}`;
        if (!known.has(id)) {
          known.set(id, {
            ...look,
            id,
            hat: 'helmWithVisor',
            baseHat: look.hat,
            visorShift,
            hand,
            raised: hand ? 'left' : look.raised,
            back: cape === 0 ? look.back : (brush) => drawCape(brush, cape),
            front: (brush, pose) => look.front((x, y, width, height, color) => {
              const isFreeArm = x === 0 && y >= 12;
              if (!hand || !isFreeArm) brush(x, y, width, height, color);
            }, pose),
          });
        }
        return known.get(id);
      };
      knight.motion = () => {
        const motion = plainMotion.call(knight);
        const proud = smooth(shareOf(now, 0.14, 0.18)) * (1 - smooth(shareOf(now, 0.42, 0.14)));
        const knock = 1.6 * arch(shareOf(now, shutAt - 0.02, 0.18));
        const pushed = 0.8 * arch(shareOf(now, VISOR.opens, 0.24));
        return { ...motion, headDrop: motion.headDrop - proud + knock - pushed };
      };
      return {
        update(time) {
          now = time;
          const drawing = Math.floor(time * DRAWINGS_A_SECOND);
          if (drawing !== lastDrawing) knight.look = lookNow();
          lastDrawing = drawing;
          if (isHeard || time < shutAt) return;
          isHeard = true;
          sound.play('armour', { volume: 0.4, tone: 4 });
        },
        end() {
          knight.look = look;
          delete knight.motion;
          [...known.values()].forEach(forgetDrawings);
        },
      };
    },
  };
}
