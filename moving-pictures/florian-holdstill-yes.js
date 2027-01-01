// Evening picture: the king marries Isabella in her rose garden. It is a calm evening: everybody breathes and blinks, petals fall from
// the arch, a guest throws a little rice, the hen eats it, and the stone of the ring glitters.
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

  const LOOP = 12; // seconds
  const { king: KING_X, bride: BRIDE_X, guest: GUEST_X, hen: HEN_X, ring: RING, floor: FLOOR } = WEDDING_PLACES;

  // ==== the guest: one arm is up when the rice flies, otherwise both are down ====
  const GUEST_ARMS = {
    down: (brush, cloth, skin) => {
      brush(0, 11, 2, 5, cloth[3]);
      brush(0, 16, 2, 2, skin[3]);
      brush(10, 11, 2, 5, cloth[2]);
      brush(10, 16, 2, 2, skin[2]);
    },
    throws: (brush, cloth, skin) => {
      brush(0, 11, 2, 5, cloth[3]);
      brush(0, 16, 2, 2, skin[3]);
      brush(10, 10, 3, 3, cloth[2]);
      brush(12, 6, 2, 5, cloth[2]);
      brush(12, 4, 2, 2, skin[3]);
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
  const makePeople = () => {
    const [dancer] = DANCERS;
    return {
      king: actorOf(TODAYS_LOOKS['kingsley-knockoff']), bride: actorOf(TODAYS_LOOKS['florian-holdstill bride']),
      quiet: actorOf(guestLook(dancer, 'down')), throwing: actorOf(guestLook(dancer, 'throws')),
    };
  };

  // ==== petals: each one leaves the arch, sways and lies down. They go round with the loop ====
  const PETALS = Array.from({ length: 11 }, (_, i) => ({
    x: 32 + i * 4 + noiseAt(i, 71) * 3, top: 8 + Math.abs(i - 5) * 2.4, shift: noiseAt(i, 72), sway: 1 + noiseAt(i, 73) * 2, color: [P.red[3], P.pink[3], P.white[4]][i % 3],
  }));
  const drawPetals = (layer, time) => PETALS.forEach(({ x, top, shift, sway, color }) => {
    const share = (time / LOOP + shift) % 1;
    if (share > 0.9) return;
    const fall = Math.min(1, share / 0.7);
    const isLying = fall === 1;
    const y = top + fall * (48 - top);
    const left = x + Math.sin(fall * Math.PI * 4) * sway * (isLying ? 0 : 1);
    layer.rect(left, y, isLying ? 2 : 1, 1, color);
  });

  // ==== two handfuls of rice in every round ====
  const THROWS = [2, 8];
  const GRAINS = Array.from({ length: 9 }, (_, i) => ({ far: 14 + noiseAt(i, 51) * 30, high: 8 + noiseAt(i, 52) * 9, late: noiseAt(i, 53) * 0.25 }));
  const drawRice = (layer, own) => THROWS.forEach((thrownAt) => GRAINS.forEach(({ far, high, late }) => {
    const flight = (own - thrownAt - 0.3 - late) / 1.3;
    if (flight < 0 || flight > 2.4) return;
    const share = Math.min(1, flight);
    const x = GUEST_X - 7 - far * share;
    const y = 27 - Math.sin(share * Math.PI) * high + share * share * 20;
    layer.rect(x, y, 1, share === 1 ? 1 : 2, P.white[4]);
  }));

  // ==== the stone of the ring ====
  const GLITTERS = [1, 5, 9.4];
  const drawGlitter = (layer, own) => GLITTERS.forEach((moment) => {
    const age = own - moment;
    if (age < 0 || age > 0.9) return;
    const long = age > 0.25 && age < 0.65 ? 2 : 1;
    layer.rect(RING.x - long, RING.y, long * 2 + 1, 1, P.white[4]);
    layer.rect(RING.x, RING.y - long, 1, long * 2 + 1, P.white[4]);
  });

  MOVING_PICTURES['florian-holdstill-yes'] = {
    intro: 0,
    loop: LOOP,
    make() {
      const garden = drawn(drawWeddingGarden);
      const roses = drawn(drawRoseGarden);
      const { king, bride, quiet, throwing } = makePeople();
      return (layer, time) => {
        const own = time % LOOP;
        const isThrowing = THROWS.some((moment) => isIn(own, moment, moment + 0.9));
        const guest = isThrowing ? throwing : quiet;
        const peck = peckOf(shareIn(own, 4, 5.6)) + peckOf(shareIn(own, 10, 11.4));
        layer.stamp(garden);
        drawPetals(layer, time);
        guest(layer, GUEST_X, FLOOR, { isFlipped: true, isSmiling: true, isBlinking: blinksAt(own, [1.2, 6.3, 10.5]) });
        king(layer, KING_X, FLOOR, { isSmiling: isIn(own, 1.5, 10.5), isBlinking: blinksAt(own, [0.8, 4.4, 8.9]), sink: breathOf(time, 4) });
        bride(layer, BRIDE_X, FLOOR, { isFlipped: true, isSmiling: true, isBlinking: blinksAt(own, [2.9, 3.2, 7.6, 11]), sink: breathOf(time, 4, 0.4) });
        drawGlitter(layer, own);
        drawRice(layer, own);
        putMovingHen(layer, HEN_X, 51, { peck });
        layer.stamp(roses);
      };
    },
  };
}
