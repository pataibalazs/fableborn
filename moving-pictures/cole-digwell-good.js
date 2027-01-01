// The gold mine is repaired: the last of the eight comes up in the basket. Five moving versions.
{
  const P = PALETTE;

  const WIDE = 96;

  const TALL = 52;

  // From -1 to 1 and back again in so many seconds.
  const wave = (time, seconds, shift = 0) => {
    const turns = time / seconds + shift;
    return Math.sin(turns * Math.PI * 2);
  };

  // How far something is that happens once in every round, from 0 to 1. Before and after it stands at 1.
  const againShare = (time, every, at, length) => {
    const since = (((time - at) % every) + every) % every;
    return clamp(since / length, 0, 1);
  };

  const isBlinking = (time, every, at) => {
    const share = againShare(time, every, at, 0.16);
    return share < 1;
  };

  const isBetween = (time, from, to) => time >= from && time < to;

  const mix = (from, to, share) => from + (to - from) * share;

  const drawnOnce = (draw, wide = WIDE, tall = TALL) => {
    const layer = new PixelLayer(wide, tall);
    draw(layer);
    return layer;
  };

  const outlinedOnce = (draw, wide = WIDE, tall = TALL, line = OUTLINE) => {
    const layer = new PixelLayer(wide, tall);
    layer.outlined(draw, line);
    return layer;
  };

  const stampFaded = (layer, sprite, strength, x = 0, y = 0) => {
    if (strength <= 0) return;
    layer.context.globalAlpha = Math.min(1, strength);
    layer.stamp(sprite, x, y);
    layer.context.globalAlpha = 1;
  };

  // Only what lies inside of this window is painted.
  const within = (layer, x, y, wide, tall, paint) => {
    const { context } = layer;
    context.save();
    context.beginPath();
    context.rect(x, y, wide, tall);
    context.clip();
    paint();
    context.restore();
  };

  // Somebody who can move: every pose is drawn once. drop: how much lower the head is, sink: the body, lift: the feet are higher.
  const actorOf = (look, drawParts = personSprite) => {
    const known = new Map();
    const partsOf = (pose, isFlipped) => {
      const key = JSON.stringify([pose, isFlipped]);
      if (!known.has(key)) {
        const parts = drawParts(look, pose, isFlipped, 1);
        known.set(key, parts);
        forgetDrawings(look);
      }
      return known.get(key);
    };
    return (layer, x, floor, options = {}) => {
      const { isFlipped = false, legs = 'stand', isSmiling = false, eyesClosed = false, mouthOpen = false, headTurned = false } = options;
      const { sink = 0, drop = 0, aside = 0, lift = 0 } = options;
      const pose = { ...STANDING, legs, eyesClosed, mouthOpen, headTurned, smiling: isSmiling };
      const parts = partsOf(pose, isFlipped);
      const left = Math.round(x) - SPRITE.footX;
      const top = Math.round(floor - lift) - SPRITE.footY;
      const bodyTop = top + Math.round(sink);
      layer.stamp(parts.legs, left, top);
      layer.stamp(parts.body, left, bodyTop);
      layer.stamp(parts.head, left + Math.round(aside), bodyTop + Math.round(drop));
    };
  };

  // For actorOf: both arms are left out, they are drawn with armOf. look.paint(brush) adds something on the clothes.
  const partsWithoutArms = (look, pose, isFlipped) => {
    const parts = drawPerson(look, { ...pose, armsHidden: true }, isFlipped, 1);
    const brush = gridBrush(parts.body, SPRITE.footX - 6, SPRITE.footY - 24, isFlipped);
    look.paint?.(brush);
    return parts;
  };

  // An arm from the shoulder (x, y) to a hand that is so far away.
  const armOf = (cloth, skin = PALETTE.skin) => {
    const known = new Map();
    const middle = 30;
    const drawArm = (wayX, wayY) => outlinedOnce((part) => {
      const steps = Math.max(Math.abs(wayX), Math.abs(wayY), 1);
      for (let step = 0; step <= steps; step += 1) {
        const x = middle + Math.round((wayX * step) / steps);
        const y = middle + Math.round((wayY * step) / steps);
        const isHand = step > steps - 2;
        const ramp = isHand ? skin : cloth;
        const tone = isHand ? 3 : 2;
        part.rect(x - 1, y - 1, 3, 3, ramp[tone]);
        part.rect(x - 1, y - 1, 3, 1, ramp[3]);
      }
    }, middle * 2, middle * 2);
    return (layer, x, y, wayX, wayY) => {
      const right = Math.round(wayX);
      const down = Math.round(wayY);
      const key = `${right},${down}`;
      if (!known.has(key)) known.set(key, drawArm(right, down));
      const left = Math.round(x) - middle;
      const top = Math.round(y) - middle;
      layer.stamp(known.get(key), left, top);
    };
  };

  // Bands of colour from the top, [first row, colour]. A row of single dots joins two of them.
  const drawSky = (layer, bands) => {
    bands.forEach(([top, color], index) => {
      layer.rect(0, top, WIDE, TALL - top, color);
      if (index === 0) return;
      for (let x = 0; x < WIDE; x += 2) layer.dot(x, top - 1, color);
    });
  };

  const ROUND = 6; // seconds, the same for all five
  const EVENING = [[0, '#2a2458'], [10, '#44387c'], [19, '#6e5498'], [27, '#a0749c']];
  const GROUND = ['#7a6c98', '#4a4474', '#403a68'];
  const ROPE = P.plaster[2];
  const STAR_COUNT = 24;
  const WHEEL = { x: 44, y: 6 }; // over the well, here the rope turns
  const COLE = { x: 82, floor: 49 };
  const WIFE = { x: 11, floor: 49 };
  const RIM = 41; // first row of the stones of the well

  const COLE_LOOK = {
    hair: 'black', beard: 'black', top: 'dirt', legs: 'black', hat: 'minerLamp',
    paint: (brush) => {
      brush(3, 10, 1, 8, P.wood[1]);
      brush(8, 10, 1, 8, P.wood[1]);
    },
  };
  const MINER_LOOK = { hair: 'brown', top: 'blue', legs: 'brown', hat: 'minerLamp' };
  const WIFE_LOOK = { hair: 'gold', top: 'red', skirt: true };

  const drawStars = (layer, time, count = STAR_COUNT, lowest = 18) => {
    for (let i = 0; i < count; i += 1) {
      const x = Math.floor(noiseAt(i, 61) * WIDE);
      const y = Math.floor(noiseAt(i, 67) * lowest);
      const isBig = i % 4 === 0;
      const seconds = i % 3 === 0 ? ROUND / 2 : ROUND;
      const shine = wave(time, seconds, noiseAt(i, 5));
      const isShining = shine > (isBig ? -0.5 : 0.75);
      layer.dot(x, y, isShining ? '#ffffff' : '#8f93c8');
    }
  };

  const drawGround = (layer) => {
    const [edge, usual, line] = GROUND;
    layer.rect(0, RIM, WIDE, TALL - RIM, usual);
    layer.rect(0, RIM, WIDE, 1, edge);
    const lines = [[8, 3, 20], [44, 3, 16], [74, 4, 18], [24, 7, 22], [62, 7, 14]];
    lines.forEach(([x, down, wide]) => layer.rect(x, RIM + down, wide, 1, line));
  };

  // Everything that is drawn once for a scene at the well.
  const makeWell = () => {
    const sky = drawnOnce((layer) => drawSky(layer, EVENING));
    const ground = drawnOnce(drawGround);
    const frame = outlinedOnce((part) => {
      part.rect(25, 5, 3, 42, P.wood[2]);
      part.rect(61, 5, 3, 42, P.wood[2]);
      part.rect(21, 3, 47, 3, P.wood[3]);
      part.rect(21, 3, 47, 1, P.wood[4]);
    });
    const stones = outlinedOnce((part) => {
      part.rect(29, RIM, 31, 8, P.stone[2]);
      part.rect(28, RIM, 33, 2, P.stone[4]);
    });
    const basket = outlinedOnce((part) => {
      part.rect(1, 1, 21, 9, P.wood[3]);
      part.rect(1, 1, 21, 2, P.wood[4]);
      [6, 11, 16].forEach((x) => part.rect(x, 3, 1, 7, P.wood[2]));
    }, 23, 11);
    const shine = drawnOnce((layer) => drawGlow(layer, 44, 34, 17, '255, 210, 110', 0.13));
    return {
      cole: actorOf(COLE_LOOK, partsWithoutArms),
      coleArm: armOf(P.dirt),
      miner: actorOf(MINER_LOOK),
      minerUp: actorOf(MINER_LOOK, partsWithoutArms),
      minerArm: armOf(P.blue),
      wife: actorOf(WIFE_LOOK),
      wifeUp: actorOf(WIFE_LOOK, partsWithoutArms),
      wifeArm: armOf(P.red),
      back(layer, time) {
        layer.stamp(sky);
        drawStars(layer, time);
        layer.stamp(ground);
        layer.stamp(frame);
      },
      shine(layer, strength, down = 0) {
        within(layer, 0, 0, WIDE, RIM, () => stampFaded(layer, shine, strength, 0, down));
      },
      // The rope, the basket and whoever sits in it. down: how deep the basket hangs, sway: how far it swings aside.
      hoist(layer, { down = 0, sway = 0, drawGuest = null }) {
        const knotX = WHEEL.x + Math.round(sway * 0.5);
        const knotY = 12 + Math.round(down);
        const middle = WHEEL.x + Math.round(sway);
        const top = 32 + Math.round(down);
        within(layer, 0, 0, WIDE, RIM, () => {
          layer.line(WHEEL.x, WHEEL.y, knotX, knotY, ROPE);
          layer.line(knotX, knotY, middle - 9, top, ROPE);
          layer.line(knotX, knotY, middle + 10, top, ROPE);
          drawGuest?.(middle, top + 11);
          layer.stamp(basket, middle - 11, top - 1);
        });
        layer.stamp(stones);
      },
      // Cole and the rope in his two hands. hands: [x, y] of the front one and of the back one.
      puller(layer, hands, options = {}) {
        const { x = COLE.x, floor = COLE.floor, lift = 0, sink = 0 } = options;
        const shoulderY = floor - lift - 13 + sink;
        const [[frontX, frontY], [backX, backY]] = hands;
        layer.line(WHEEL.x + 1, WHEEL.y, Math.round(frontX), Math.round(frontY), ROPE);
        layer.line(Math.round(frontX), Math.round(frontY), Math.round(backX), Math.round(backY), ROPE);
        this.coleArm(layer, x + 2, shoulderY, backX - x - 2, backY - shoulderY);
        this.cole(layer, x, floor, { isFlipped: true, ...options });
        this.coleArm(layer, x - 4, shoulderY, frontX - x + 4, frontY - shoulderY);
      },
    };
  };

  // ---- 2: pull by pull he comes up from the deep
  const PULLS = [0.5, 1.15, 1.8, 2.45]; // when they begin
  const DEEP = 31;
  const depthAt = (time) => {
    let down = DEEP;
    PULLS.forEach((begin) => {
      const pulled = slowDown(shareOf(time, begin, 0.42));
      const slipped = smooth(shareOf(time, begin + 0.42, 0.2));
      down += slipped * 1.25 - pulled * 9;
    });
    return down;
  };
  const story = {
    intro: 3.8,
    loop: ROUND,
    make() {
      const well = makeWell();
      return (layer, time) => {
        const settled = shareOf(time, 3, 0.5);
        const pullNow = PULLS.findLast((begin) => time >= begin) ?? -1;
        const pullShare = pullNow < 0 ? 0 : shareOf(time, pullNow, 0.42);
        const pulling = arch(pullShare);
        const down = Math.max(0, depthAt(time));
        const light = mix(0.3, 1, 1 - down / DEEP);
        const isHere = down < 12;
        const isWaving = isBetween(time, 3, 4) || againShare(time, ROUND, this.intro + 3.4, 1.2) < 1;
        well.back(layer, time);
        well.shine(layer, light, Math.round(down * 0.7));
        const drawGuest = (x, floor) => {
          const options = { isSmiling: time > 2.3, isFlipped: time > 2.9, eyesClosed: isBlinking(time, ROUND, 2.7) || isBlinking(time, ROUND, 5.5) };
          if (!isWaving) {
            well.miner(layer, x, floor, options);
            return;
          }
          const wag = wave(time, 0.5) * 2.5;
          well.minerUp(layer, x, floor, options);
          well.minerArm(layer, x - 4, floor - 12, -5 + wag, -10);
        };
        well.hoist(layer, { down, sway: 0, drawGuest });
        const reach = 1 - pulling;
        const front = [mix(77, 71, reach), mix(41, 32, reach)];
        const back = [mix(80, 76, reach), mix(43, 39, reach)];
        const rest = [[72, 34], [76, 39]];
        const isResting = time > 3.1;
        const hands = isResting ? rest : [front, back];
        const coleBreath = wave(time, ROUND / 2, 0.6) > 0.2 ? 1 : 0;
        well.puller(layer, hands, {
          isSmiling: isHere, x: COLE.x + Math.round(isResting ? 0 : pulling * 2), sink: pulling > 0.5 && !isResting ? 1 : 0, drop: isResting ? coleBreath : 0,
          eyesClosed: (pulling > 0.4 && !isResting) || isBlinking(time, ROUND, 4.9), mouthOpen: pulling > 0.6 && !isResting,
        });
        const hop = arch((shareOf(time, 2.1, 1.6) * 4) % 1) * (time > 2.1 && time < 3.7 ? 1 : 0);
        const wifeBreath = wave(time, ROUND / 2) > 0.2 ? 1 : 0;
        if (time < 2.1) { // she holds her breath, her hands before her mouth
          const shiver = time < 1.6 ? 0 : 1;
          well.wifeUp(layer, WIFE.x, WIFE.floor, { drop: 1 - shiver });
          well.wifeArm(layer, WIFE.x - 4, WIFE.floor - 11, 4, -1);
          well.wifeArm(layer, WIFE.x + 5, WIFE.floor - 11, -2, -1);
        } else if (time < 3.7) {
          well.wifeArm(layer, WIFE.x - 4, WIFE.floor - 12 - hop * 4, -3, -8 - hop * 2);
          well.wifeUp(layer, WIFE.x, WIFE.floor, { isSmiling: true, lift: hop * 4 });
          well.wifeArm(layer, WIFE.x + 4, WIFE.floor - 12 - hop * 4, 3, -8 - hop * 2);
        } else {
          well.wife(layer, WIFE.x, WIFE.floor, { isSmiling: true, drop: wifeBreath * settled, eyesClosed: isBlinking(time, ROUND, 4.5) });
        }
      };
    },
  };

  MOVING_PICTURES['cole-digwell-good'] = story;
}
