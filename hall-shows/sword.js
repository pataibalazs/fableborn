// The knight raises his sword high, a gleam runs up the blade, and he lowers it again.
// It works for every knight of the people kit whose look.front draws a sword at the right of the grid (from column 12 on):
// his own sword is taken out of his drawing, turned around the hand, and the arm is drawn anew.
{
  // The hand compared with its usual place, and how far the blade leans forward (degrees).
  const KEYS = [
    { time: 0, right: 0, down: 0, lean: 0 },
    { time: 0.2, right: 1, down: 2, lean: 20 }, // he takes a swing
    { time: 0.33, right: 3, down: -5, lean: 8, ease: (share) => share ** 1.7 },
    { time: 0.46, right: 1, down: -12, lean: -8, ease: (share) => 1 - (1 - share) ** 1.7 }, // a bit too far
    { time: 0.58, right: 1, down: -11, lean: 0 },
    { time: 1.06, right: 1, down: -11, lean: 0 },
    { time: 1.34, right: 0, down: 1, lean: 8 },
    { time: 1.48, right: 0, down: 0, lean: 0 },
  ];
  const GLEAM = { from: 0.56, length: 0.28, star: 0.8, starLength: 0.3 };
  const SWORD_FROM = 12; // columns of the grid
  const GRIP = { x: 13, y: 12 };
  const SHOULDER = { x: 9, y: 11 };
  const LEAN_STEP = 4; // degrees
  const LIGHT = { blade: '#ffffff', glow: PALETTE.gold[4] };

  const keyAt = (time) => {
    const next = KEYS.findIndex((key) => key.time >= time);
    if (next < 0) return KEYS[KEYS.length - 1];
    if (next === 0) return KEYS[0];
    const from = KEYS[next - 1];
    const to = KEYS[next];
    const ease = to.ease ?? smooth;
    const share = ease(shareOf(time, from.time, to.time - from.time));
    const between = (name) => from[name] + (to[name] - from[name]) * share;
    return { right: between('right'), down: between('down'), lean: between('lean') };
  };

  // Every square of a drawing that is made with a brush: number of its place -> color
  const placeOf = (x, y) => (y + 50) * 200 + x + 50;
  const rowOf = (place) => Math.floor(place / 200) - 50;
  const squaresOf = (draw) => {
    const squares = new Map();
    draw((x, y, width, height, color) => {
      for (let row = 0; row < height; row += 1) {
        for (let column = 0; column < width; column += 1) squares.set(placeOf(x + column, y + row), color);
      }
    });
    return squares;
  };
  // Turned around the hand, still in whole squares.
  const drawTurned = (brush, squares, { right, down, lean }) => {
    const angle = (lean * Math.PI) / 180;
    const reach = 26;
    for (let y = -reach; y <= reach; y += 1) {
      for (let x = -reach; x <= reach; x += 1) {
        const fromX = Math.round(x * Math.cos(angle) + y * Math.sin(angle));
        const fromY = Math.round(y * Math.cos(angle) - x * Math.sin(angle));
        const color = squares.get(placeOf(GRIP.x + fromX, GRIP.y + fromY));
        if (color) brush(GRIP.x + right + x, GRIP.y + down + y, 1, 1, color);
      }
    }
  };
  const drawArm = (brush, { right, down }, [light, dark]) => {
    const hand = { x: GRIP.x + right - 1, y: GRIP.y + down };
    const steps = Math.max(Math.abs(hand.x - SHOULDER.x), Math.abs(hand.y - SHOULDER.y), 1);
    for (let step = 0; step <= steps; step += 1) {
      const share = step / steps;
      const bend = 1.4 * arch(share) * (down < -4 ? 1 : 0); // the elbow
      const x = Math.round(SHOULDER.x + (hand.x - SHOULDER.x) * share + bend);
      const y = Math.round(SHOULDER.y + (hand.y - SHOULDER.y) * share);
      brush(x, y, 2, 2, light);
      brush(x + 1, y + 1, 1, 1, dark);
    }
  };

  // The look of the same knight with the arm somewhere else.
  const buildLooks = (look) => {
    const sword = squaresOf((brush) => look.front((x, y, width, height, color) => {
      if (x >= SWORD_FROM) brush(x, y, width, height, color);
    }, STANDING));
    const body = squaresOf((brush) => look.front((x, y, width, height, color) => {
      if (x < SWORD_FROM) brush(x, y, width, height, color);
    }, STANDING));
    const armColors = [body.get(placeOf(0, 14)) ?? PALETTE.stone[2], body.get(placeOf(10, 14)) ?? PALETTE.stone[1]];
    const known = new Map();
    const makeLook = (id, place, sway) => ({
      ...look,
      id,
      raised: 'right',
      front: (brush, pose) => {
        look.front((x, y, width, height, color) => {
          const isArm = x >= 10 && y >= 12;
          if (x < SWORD_FROM && !isArm) brush(x, y, width, height, color);
        }, pose);
        drawArm(brush, place, armColors);
        drawTurned(brush, sword, place);
      },
      back: look.back && ((brush, pose) => look.back((x, y, width, height, color) => { // the cape follows a little
        const swings = y >= 18 ? sway : Math.round(sway / 2);
        brush(x - (y >= 14 ? swings : 0), y, width, height, color);
      }, pose)),
    });
    const lookFor = (key, sway) => {
      const place = { right: Math.round(key.right), down: Math.round(key.down), lean: Math.round(key.lean / LEAN_STEP) * LEAN_STEP };
      const isResting = place.right === 0 && place.down === 0 && place.lean === 0 && sway === 0;
      if (isResting) return look;
      const id = `${look.id} sword ${place.right} ${place.down} ${place.lean} ${sway}`;
      if (!known.has(id)) known.set(id, makeLook(id, place, sway));
      return known.get(id);
    };
    const forget = () => [...known.values()].forEach(forgetDrawings);
    const rows = [...sword.keys()].map(rowOf);
    return { lookFor, forget, hasSword: sword.size > 0, tip: Math.min(...rows) };
  };

  HALL_SHOWS.sword = {
    seconds: 1.5,
    sounds: ['shimmer'],
    make(hall) {
      const knight = hall.first;
      const look = knight.look;
      const looks = look.front ? buildLooks(look) : { hasSword: false };
      if (!looks.hasSword) return null;
      const plainMotion = Visitor.prototype.motion;
      let now = 0;
      let isHeard = false;
      knight.motion = () => {
        const motion = plainMotion.call(knight);
        const crouches = arch(shareOf(now, 0.02, 0.28)) + 0.8 * arch(shareOf(now, 0.5, 0.16));
        const springs = arch(shareOf(now, 0.28, 0.24));
        return { ...motion, sink: motion.sink + 1.2 * crouches, lift: motion.lift + 2.4 * springs };
      };
      const swayNow = () => {
        const opens = smooth(shareOf(now, 0.3, 0.16)) * (1 - smooth(shareOf(now, 0.56, 0.3)));
        const settles = 1.2 * arch(shareOf(now, 1.2, 0.26));
        return Math.round(3 * opens + settles);
      };

      const drawStar = (painter, x, y, share) => {
        const arm = Math.round(3.4 * arch(share));
        if (arm < 1) return;
        painter.rect(x - arm, y, arm * 2 + 1, 1, LIGHT.glow);
        painter.rect(x, y - arm, 1, arm * 2 + 1, LIGHT.glow);
        if (arm > 1) painter.rect(x - 1, y - 1, 3, 3, LIGHT.glow);
        painter.rect(x, y, 1, 1, LIGHT.blade);
      };
      const drawGleam = (painter) => {
        const key = keyAt(now);
        const side = knight.flipped ? -1 : 1;
        const columns = [14, 15].map((column) => knight.x + side * (column + Math.round(key.right) - 6) + (side < 0 ? -1 : 0));
        const left = Math.min(...columns);
        const gridTop = knight.y - 24 + Math.round(key.down);
        const tip = gridTop + looks.tip;
        const guard = gridTop + 9;
        const runs = shareOf(now, GLEAM.from, GLEAM.length);
        if (runs > 0 && runs < 1) {
          const middle = Math.round(guard + (tip - guard) * smooth(runs));
          for (let column = 0; column < 4; column += 1) { // a slanting band
            const top = Math.max(tip, middle - column);
            const high = Math.min(3, guard - top);
            if (high > 0) painter.rect(left - 1 + column, top, 1, high, LIGHT.glow);
          }
        }
        drawStar(painter, left, tip, shareOf(now, GLEAM.star, GLEAM.starLength));
      };
      const gleam = { y: knight.y + 0.1, draw: drawGleam };
      hall.addActor(gleam);

      return {
        update(time) {
          now = time;
          knight.look = looks.lookFor(keyAt(time), swayNow());
          if (isHeard || time < GLEAM.from) return;
          isHeard = true;
          sound.play('shimmer', { volume: 0.25, tone: 3 });
        },
        end() {
          knight.look = look;
          delete knight.motion;
          hall.removeActor(gleam);
          looks.forget();
        },
      };
    },
  };
}
