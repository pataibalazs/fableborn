// Evening picture: the king marries Isabella under an arch of flowers, and rice flies.
{
  // ==== small tools for everything that moves ====
  const P = PALETTE;
  const { width: WIDE, height: HIGH } = DEAL_PICTURE;
  const FULL_TURN = Math.PI * 2;

  // A wave between -1 and 1. One round takes "seconds".
  const wave = (time, seconds, shift = 0) => Math.sin(FULL_TURN * (time / seconds + shift));
  const isIn = (time, from, to) => time >= from && time < to;
  const shareIn = (time, from, to) => clamp((time - from) / (to - from), 0, 1);

  const drawn = (draw, wide = WIDE, high = HIGH) => {
    const layer = new PixelLayer(wide, high);
    draw(layer);
    return layer;
  };
  const drawnWithLine = (draw, wide = WIDE, high = HIGH) => drawn((layer) => layer.outlined(draw), wide, high);

  // Eyes are closed for a short time at each of these moments.
  const blinksAt = (time, moments) => moments.some((moment) => isIn(time, moment, moment + 0.14));

  // ==== people ====
  // Somebody who can walk, blink, breathe and hop. Every pose is drawn only once.
  const actorOf = (look) => {
    const known = new Map();
    const partsOf = (pose, isFlipped) => {
      const key = `${JSON.stringify(pose)}${isFlipped}`;
      if (!known.has(key)) {
        const parts = personSprite(look, { ...STANDING, ...pose }, isFlipped, 1);
        known.set(key, parts);
      }
      return known.get(key);
    };
    return (layer, x, floor, { legs = 'stand', isFlipped = false, isBlinking = false, isSmiling = false, isTalking = false, isLookingBack = false, lift = 0, sink = 0, nod = 0 } = {}) => {
      const pose = { legs, eyesClosed: isBlinking, smiling: isSmiling, mouthOpen: isTalking, headTurned: isLookingBack };
      const parts = partsOf(pose, isFlipped);
      const left = x - SPRITE.footX;
      const top = floor - SPRITE.footY - lift;
      layer.stamp(parts.legs, left, top);
      layer.stamp(parts.body, left, top + sink);
      layer.stamp(parts.head, left, top + sink + nod);
    };
  };
  // The chest goes down for a while in every breath. 1 or 0 squares.
  const breathOf = (time, seconds, shift = 0) => (wave(time, seconds, shift) > 0.25 ? 1 : 0);

  // The hen Pip. "peck": 0 to 1, how deep her head is. "lift": how high she hops.
  const HENS = { right: drawHen(1), left: drawHen(-1) };
  const putMovingHen = (layer, x, floor, { isFlipped = false, peck = 0, lift = 0, sink = 0 } = {}) => {
    const { body, head } = isFlipped ? HENS.left : HENS.right;
    const side = isFlipped ? -1 : 1;
    const left = x - HEN_SPRITE.width / 2;
    const top = floor - HEN_SPRITE.floor - lift;
    layer.stamp(body, left, top + sink);
    layer.stamp(head, left + Math.round(peck * 2) * side, top + sink + Math.round(peck * 5));
  };
  // Three pecks, then a rest. "share": how far she is in that, 0 to 1.
  const peckOf = (share) => {
    if (share <= 0 || share >= 1) return 0;
    return Math.abs(Math.sin(share * Math.PI * 3));
  };

  const FLOOR = 47;
  const ARCH = { x: 47, y: 23, wide: 23, high: 19 };
  const KING_X = 39;
  const BRIDE_X = 58;
  const KING = TODAYS_LOOKS['kingsley-knockoff'];
  const BRIDE = TODAYS_LOOKS['florian-holdstill'];

  // ==== the guests: today's two dancers, with arms that can also be down, half up, or clapping ====
  const GUEST_ARMS = {
    down: (brush, cloth, skin) => {
      brush(0, 11, 2, 5, cloth[3]);
      brush(0, 16, 2, 2, skin[3]);
      brush(10, 11, 2, 5, cloth[2]);
      brush(10, 16, 2, 2, skin[2]);
    },
    high: (brush, cloth, skin) => {
      brush(-1, 10, 3, 3, cloth[3]);
      brush(-2, 6, 2, 5, cloth[3]);
      brush(-2, 4, 2, 2, skin[3]);
      brush(10, 10, 3, 3, cloth[2]);
      brush(12, 6, 2, 5, cloth[2]);
      brush(12, 4, 2, 2, skin[3]);
    },
    wide: (brush, cloth, skin) => {
      brush(-2, 10, 4, 3, cloth[3]);
      brush(-4, 8, 3, 4, cloth[3]);
      brush(-5, 6, 2, 2, skin[3]);
      brush(10, 10, 4, 3, cloth[2]);
      brush(13, 8, 3, 4, cloth[2]);
      brush(15, 6, 2, 2, skin[3]);
    },
    clap: (brush, cloth, skin) => {
      brush(0, 11, 3, 4, cloth[3]);
      brush(2, 13, 4, 2, cloth[1]);
      brush(8, 13, 4, 2, cloth[1]);
      brush(5, 12, 4, 3, skin[3]);
    },
  };
  const guestLook = ({ id, skin = 'light', hair, top, legs }, arms) => {
    const { figure, chest, headOf, shortHair } = LOOK_TOOLS;
    const tone = SKIN_TONES[skin];
    const cloth = P[top];
    const look = figure((brush, pose, drawLegsOf) => {
      drawLegsOf(P[legs]);
      chest(brush, cloth, tone, { left: 'none', right: 'none', long: 8 });
      GUEST_ARMS[arms](brush, cloth, tone);
      headOf(brush, pose, { skin: tone });
      shortHair(brush, P[hair]);
    });
    return { ...look, id: `moving-${id}-${arms}` };
  };
  const guestActor = (dancer) => {
    const actors = Object.fromEntries(Object.keys(GUEST_ARMS).map((arms) => [arms, actorOf(guestLook(dancer, arms))]));
    return (layer, x, floor, { arms = 'high', ...pose } = {}) => actors[arms](layer, x, floor, pose);
  };
  const makePeople = () => ({ king: actorOf(KING), bride: actorOf(BRIDE), one: guestActor(DANCERS[0]), two: guestActor(DANCERS[1]) });

  // ==== the place ====
  const makePlace = () => drawn((layer) => {
    drawBandedSky(layer, SUNSET);
    drawMeadow(layer, 40);
  });
  const FLOWER_COLORS = [P.red[3], P.pink[3], P.white[4]];
  [
    ...Array.from({ length: 13 }, (_, i) => {
      const turn = (i * 15 * Math.PI) / 180;
      return { x: ARCH.x - Math.cos(turn) * ARCH.wide, y: ARCH.y - Math.sin(turn) * ARCH.high + 1, color: FLOWER_COLORS[i % 3] };
    }),
    ...[28, 34, 40].flatMap((y, i) => [ARCH.x - 23, ARCH.x + 23].map((x) => ({ x, y, color: FLOWER_COLORS[i % 3] }))),
  ].map(({ x, y, color }) => ({ x: Math.round(x), y: Math.round(y), color }));
  const makeArch = () => drawn((layer) => drawFlowerArch(layer, ARCH.x, FLOOR));

  // ==== rice and petals ====
  const GRAINS = Array.from({ length: 30 }, (_, i) => ({
    side: i % 2 ? 1 : -1, hand: i % 4 < 2 ? 0 : 13, far: 8 + noiseAt(i, 51) * 32, high: 18 + noiseAt(i, 52) * 16, shift: Math.floor(i / 6) / 5 + noiseAt(i, 53) * 0.07,
  }));
  // They throw it by the handful: it flies up, falls, and lies on the grass for a moment. "from": nothing is thrown before this moment.
  const drawRice = (layer, time, seconds, { from = -Infinity, until = Infinity } = {}) => GRAINS.forEach(({ side, hand, far, high, shift }) => {
    const share = (time / seconds + shift) % 1;
    const thrownAt = time - share * seconds;
    if (thrownAt < from || thrownAt > until) return;
    const flight = share / 0.55;
    const start = side > 0 ? 4 + hand : 91 - hand;
    if (flight < 1) {
      const x = start + side * far * flight;
      const y = 26 - Math.sin(flight * Math.PI) * high * 0.8 + flight * flight * 18;
      const isTurned = Math.floor(share * 24 + shift * 10) % 3 === 0;
      layer.rect(x, y, isTurned ? 2 : 1, isTurned ? 1 : 2, P.white[4]);
    } else if (share < 0.85) layer.rect(start + side * far, 44 + (Math.floor(far) % 6), 2, 1, P.white[3]);
  });
  const throwsAt = (time, seconds) => { // the arms of a guest while he throws
    const own = ((time / seconds) * 5) % 1;
    return own < 0.3 ? 'wide' : 'high';
  };
  Array.from({ length: 34 }, (_, i) => {
    const turn = noiseAt(i, 61) * Math.PI;
    return { x: ARCH.x - Math.cos(turn) * 23, y: 23 - Math.sin(turn) * 19, out: -Math.cos(turn), up: 6 + noiseAt(i, 62) * 10, shift: noiseAt(i, 63), sway: noiseAt(i, 64), color: FLOWER_COLORS[i % 3] };
  });

  // 1 ==== the picture of today is alive ====
  const alive = {
    intro: 0,
    loop: 6,
    make() {
      const place = makePlace();
      const arch = makeArch();
      const { king, bride, one, two } = makePeople();
      return (layer, time) => {
        const own = time % 6;
        layer.stamp(place);
        layer.stamp(arch);
        one(layer, 10, FLOOR, { arms: throwsAt(time, 6), isSmiling: true, isBlinking: blinksAt(own, [1.1, 4.4]), lift: isIn(own, 2.4, 2.6) ? 1 : 0 });
        two(layer, 86, FLOOR, { arms: throwsAt(time + 0.6, 6), isFlipped: true, isSmiling: true, isBlinking: blinksAt(own, [2.2, 5.3]), lift: isIn(own, 4.8, 5) ? 1 : 0 });
        king(layer, KING_X, FLOOR, { isSmiling: isIn(own, 1.5, 4.8), isBlinking: blinksAt(own, [0.8, 3.4]), sink: breathOf(time, 3), isLookingBack: isIn(own, 5, 5.8) });
        bride(layer, BRIDE_X, FLOOR, { isFlipped: true, isSmiling: true, isBlinking: blinksAt(own, [1.8, 2.1, 4.6]), sink: breathOf(time, 3, 0.4) });
        drawRice(layer, time, 6);
        const peck = peckOf(shareIn(own, 0.3, 1.5)) + peckOf(shareIn(own, 3, 4));
        putMovingHen(layer, 24, 51, { peck, isFlipped: isIn(own, 2.5, 4.6) });
      };
    },
  };

  // 4 ==== who catches the flowers? ====
  drawnWithLine((part) => {
    part.map(['.r.p.w.', 'rprwprp', 'prwprpr', '.rprpr.', '..ggg..', '..ggg..', '...g...'], { r: P.red[3], p: P.pink[3], w: P.white[4], g: P.leaf[2] }, 1, 1);
  }, 9, 9);

  MOVING_PICTURES['florian-holdstill-yes'] = alive;
}
