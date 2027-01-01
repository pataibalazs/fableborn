// Evening picture: Ulrik stands on the road, and nobody can pass.
{
  // ==== small tools for everything that moves ====
  const P = PALETTE;
  const { width: WIDE, height: HIGH } = DEAL_PICTURE;
  const FULL_TURN = Math.PI * 2;

  // A wave between -1 and 1. One round takes "seconds".
  const wave = (time, seconds, shift = 0) => Math.sin(FULL_TURN * (time / seconds + shift));
  const isIn = (time, from, to) => time >= from && time < to;
  const shareIn = (time, from, to) => clamp((time - from) / (to - from), 0, 1);
  const thrown = (share) => 1 - (1 - share) * (1 - share);

  const drawn = (draw, wide = WIDE, high = HIGH) => {
    const layer = new PixelLayer(wide, high);
    draw(layer);
    return layer;
  };

  const faded = (layer, strength, draw) => {
    layer.context.globalAlpha = clamp(strength, 0, 1);
    draw();
    layer.context.globalAlpha = 1;
  };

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

  // Puffs that rise, grow and get thin. Each is [x, y, radius, strength].
  const drawPuffs = (layer, puffs, color = P.white[3]) => {
    puffs.forEach(([x, y, radius, strength]) => {
      faded(layer, strength, () => fillDisc(layer, Math.round(x), Math.round(y), Math.round(radius), color));
    });
  };

  // The hen Pip. "peck": 0 to 1, how deep her head is. "lift": how high she hops.
  ({ right: drawHen(1), left: drawHen(-1) });

  // ---- simple shapes, lit from the left
  const slab = (brush, x, y, wide, tall, ramp, light = 2, dark = 2) => {
    brush(x, y, wide, tall, ramp[2]);
    brush(x, y, light, tall, ramp[3]);
    brush(x + wide - dark, y, dark, tall, ramp[1]);
  };

  const roundedSlab = (brush, x, y, wide, tall, ramp, light = 3, dark = 3) => {
    brush(x + 2, y, wide - 4, 1, ramp[3]);
    slab(brush, x, y + 1, wide, tall - 1, ramp, light, dark);
  };

  const beam = (brush, [startX, startY], [endX, endY], thick, color) => {
    const steps = Math.max(Math.abs(endX - startX), Math.abs(endY - startY));
    for (let step = 0; step <= steps; step += 1) {
      const share = step / steps;
      const x = Math.round(startX + (endX - startX) * share);
      const y = Math.round(startY + (endY - startY) * share);
      brush(x, y, thick, thick, color);
    }
  };

  const fist = (brush, x, y, skin, wide = 5, tall = 4) => {
    brush(x, y, wide, tall, skin[3]);
    brush(x, y + tall - 1, wide, 1, skin[2]);
    for (let finger = x + 1; finger < x + wide; finger += 2) brush(finger, y + 1, 1, tall - 2, skin[2]);
  };

  // ==== Ulrik, as in cast/blocker-look.js, but with arms, a head and a club that move ====
  // x 0-11 is the body, y 0 the top of the head of a usual man, y 24 the floor. He looks to the right.
  const ULRIK = { width: 84, height: 74, footX: 42, footY: 68 };
  const ULRIK_SKIN = SKIN_TONES.tan;
  const ULRIK_BEARD = [[1, 10], [1, 10], [1, 10], [2, 9], [2, 8], [3, 6], [4, 4]];
  const ulrikLimb = (x, y, wide, tall, isNear = true) => (brush) => roundedSlab(brush, x, y, wide, tall, ULRIK_SKIN, isNear ? 2 : 1, 1);
  const ulrikFist = (x, y) => (brush) => fist(brush, x, y, ULRIK_SKIN, 4, 4);
  // Every list goes from back to front, and every part has a line of its own.
  const ULRIK_ARMS = {
    crossed: [
      (brush) => {
        roundedSlab(brush, 12, 5, 5, 8, ULRIK_SKIN, 1, 1);
        slab(brush, 2, 10, 13, 4, ULRIK_SKIN, 0, 0);
        brush(2, 13, 13, 1, ULRIK_SKIN[1]);
        fist(brush, 0, 10, ULRIK_SKIN, 4, 4);
      },
      (brush) => {
        roundedSlab(brush, -5, 5, 5, 8, ULRIK_SKIN, 2, 1);
        slab(brush, -4, 8, 13, 4, ULRIK_SKIN, 0, 0);
        brush(-4, 11, 13, 1, ULRIK_SKIN[1]);
        fist(brush, 9, 7, ULRIK_SKIN, 4, 4);
      },
    ],
    hanging: [
      (brush) => { ulrikLimb(13, 5, 5, 11, false)(brush); ulrikFist(13, 15)(brush); },
      (brush) => { ulrikLimb(-6, 5, 5, 11)(brush); ulrikFist(-6, 15)(brush); },
    ],
    stop: [ // the flat hand to the front
      (brush) => { ulrikLimb(-6, 5, 5, 11)(brush); ulrikFist(-6, 15)(brush); },
      (brush) => {
        roundedSlab(brush, 11, 5, 10, 4, ULRIK_SKIN, 2, 1);
        brush(20, 1, 3, 9, ULRIK_SKIN[3]);
        brush(19, 5, 2, 3, ULRIK_SKIN[3]);
        brush(20, 9, 3, 1, ULRIK_SKIN[2]);
      },
    ],
    point: [
      (brush) => { ulrikLimb(-6, 5, 5, 11)(brush); ulrikFist(-6, 15)(brush); },
      (brush) => {
        roundedSlab(brush, 11, 5, 9, 4, ULRIK_SKIN, 2, 1);
        fist(brush, 19, 5, ULRIK_SKIN, 4, 4);
        brush(23, 6, 3, 1, ULRIK_SKIN[3]);
      },
    ],
    high: [ // one fist up
      (brush) => { ulrikLimb(-6, 5, 5, 11)(brush); ulrikFist(-6, 15)(brush); },
      (brush) => { ulrikLimb(12, -6, 5, 13, false)(brush); ulrikFist(12, -10)(brush); },
    ],
    bothHigh: [
      (brush) => { ulrikLimb(-6, -6, 5, 13)(brush); ulrikFist(-6, -10)(brush); },
      (brush) => { ulrikLimb(13, -6, 5, 13, false)(brush); ulrikFist(13, -10)(brush); },
    ],
    low: [ // both hands hold something in front
      (brush) => { roundedSlab(brush, 11, 6, 8, 4, ULRIK_SKIN, 1, 1); ulrikFist(18, 7)(brush); },
      (brush) => { ulrikLimb(-5, 5, 5, 8)(brush); slab(brush, -3, 10, 20, 4, ULRIK_SKIN, 0, 0); brush(-3, 13, 20, 1, ULRIK_SKIN[1]); ulrikFist(16, 10)(brush); },
    ],
    holding: [ // both hands round his own foot
      (brush) => { roundedSlab(brush, 11, 6, 7, 4, ULRIK_SKIN, 1, 1); ulrikFist(17, 11)(brush); },
      (brush) => { ulrikLimb(-5, 5, 5, 8)(brush); slab(brush, -3, 11, 17, 4, ULRIK_SKIN, 0, 0); brush(-3, 14, 17, 1, ULRIK_SKIN[1]); ulrikFist(12, 13)(brush); },
    ],
    scratch: [ // a hand on the bald head
      (brush) => { ulrikLimb(13, 5, 5, 11, false)(brush); ulrikFist(13, 15)(brush); },
      (brush) => { ulrikLimb(-7, -2, 5, 11)(brush); slab(brush, -6, -6, 8, 4, ULRIK_SKIN, 0, 0); ulrikFist(0, -8)(brush); },
    ],
  };
  // The club from the hand to its thick end.
  const ULRIK_CLUBS = {
    back: { from: [2, 4], to: [-7, -11], spikes: [[-8, -8], [0, -8], [-6, -4], [-3, -12]] },
    lifted: { from: [13, -11], to: [0, -18], spikes: [[1, -19], [5, -12], [-1, -15], [8, -16]] },
    raised: { from: [14, -9], to: [25, -18], spikes: [[21, -17], [31, -15], [26, -19], [25, -9]] },
    flat: { from: [20, 5], to: [33, -1], spikes: [[28, 0], [33, 5], [36, -2], [39, 2]] },
    ground: { from: [20, 8], to: [32, 18], spikes: [[28, 11], [33, 16], [38, 19], [30, 22]] },
    leaning: { from: [19, 8], to: [21, 18], spikes: [[19, 14], [27, 17], [23, 12], [21, 22]] },
  };
  const ulrikClub = ({ from, to, spikes }) => (brush) => {
    beam(brush, from, to, 6, P.wood[2]);
    beam(brush, from, to, 2, P.wood[3]);
    spikes.forEach(([x, y]) => brush(x, y, 1, 1, P.stone[4]));
  };
  const ulrikLegs = (isTapping, isWide) => (brush) => {
    const left = isWide ? -3 : -1;
    const second = isWide ? 9 : 7;
    brush(left, 13, second + 5 - left, 2, P.black[1]);
    [left, second].forEach((x, index) => {
      const isUp = isTapping && index === 1;
      slab(brush, x, 13, 5, isUp ? 9 : 11, P.black, 1, 2);
      slab(brush, x, isUp ? 19 : 21, 6, 3, P.brown, 1, 2);
      if (isUp) brush(x, 22, 2, 2, P.brown[2]); // the heel stays on the ground
    });
  };
  const ulrikOneLeg = (brush) => { // the other leg is up in front, with the sole to us
    brush(-1, 13, 13, 2, P.black[1]);
    slab(brush, -1, 13, 5, 11, P.black, 1, 2);
    slab(brush, -1, 21, 6, 3, P.brown, 1, 2);
    slab(brush, 6, 13, 9, 5, P.black, 1, 2);
    brush(6, 17, 9, 1, P.black[1]);
    slab(brush, 14, 3, 5, 15, P.brown, 1, 1);
    brush(14, 0, 5, 3, ULRIK_SKIN[3]); // the toes look out of the boot
    brush(16, 1, 1, 2, ULRIK_SKIN[1]);
    brush(14, -2, 3, 4, P.red[3]); // and the large one is red
  };
  const ulrikBody = (brush) => {
    roundedSlab(brush, -3, 4, 18, 14, P.dirt);
    brush(-2, 16, 16, 2, P.brown[1]);
    brush(6, 16, 3, 2, P.gold[3]);
  };
  const ulrikHead = ({ look, isBlinking, mouth, brow, beard }) => (brush) => {
    const skin = ULRIK_SKIN;
    const hair = P.orange;
    const side = look === 'left' ? -2 : 0;
    const down = look === 'down' ? 1 : 0;
    brush(2, -1, 8, 1, skin[4]);
    brush(1, 0, 10, 8, skin[3]);
    brush(1, 0, 1, 8, skin[2]);
    brush(10, 1, 1, 7, skin[2]);
    const eyes = [5 + side, 9 + side];
    eyes.forEach((x) => {
      if (isBlinking) brush(x, 5, 1, 1, skin[1]);
      else if (look === 'wide') {
        brush(x - 1, 3, 2, 3, P.white[4]);
        brush(x, 4, 1, 1, OUTLINE);
      } else brush(x, 4 + down, 1, 2 - down, OUTLINE);
    });
    const browY = brow === 'up' ? 1 : 2;
    brush(3 + side, browY, 3, 1, hair[1]);
    brush(8 + side, browY, 3, 1, hair[1]);
    if (brow !== 'up') eyes.forEach((x) => brush(x - (x > 6 ? 1 : 0), 3, 1, 1, hair[1]));
    brush(1, 4, 2, 3, hair[2]);
    ULRIK_BEARD.forEach(([left, wide], index) => {
      const sway = index > 3 ? beard : 0;
      brush(left + sway, 6 + index, wide, 1, hair[3]);
      brush(left + sway, 6 + index, 1, 1, hair[2]);
      brush(left + sway + wide - 2, 6 + index, 2, 1, hair[2]);
    });
    const lips = { closed: 1, open: 3, talking: 2 }[mouth] ?? 1;
    brush(6 + side, 7, 3, lips, hair[0]);
    if (mouth === 'grin') {
      brush(4 + side, 7, 6, 2, hair[0]);
      brush(5 + side, 7, 4, 1, P.white[3]);
    }
  };
  // arms: a name of ULRIK_ARMS. club: a name of ULRIK_CLUBS or ''. breath, nod: squares down.
  const ulriksKnown = new Map();
  const ulrikPicture = (pose) => {
    const key = JSON.stringify(pose);
    if (ulriksKnown.has(key)) return ulriksKnown.get(key);
    const { arms, club, breath, nod, isTapping, isWide, crouch, isOnOneLeg } = pose;
    const clubParts = club ? [ulrikClub(ULRIK_CLUBS[club])] : [];
    const isBehind = club === 'back';
    const upper = -4 + breath + crouch;
    const headDown = upper - 5 + nod;
    const headX = pose.headX;
    const parts = [
      ...(isBehind ? clubParts.map((draw) => [draw, 0, upper - breath]) : []), // the club does not breathe
      [isOnOneLeg ? ulrikOneLeg : ulrikLegs(isTapping, isWide), 0, 0],
      [ulrikBody, 0, upper],
      [ulrikHead(pose), headX, headDown],
      ...(isBehind ? [] : clubParts.map((draw) => [draw, 0, upper])),
      ...ULRIK_ARMS[arms].map((draw) => [draw, 0, upper]),
    ];
    const picture = drawn((sprite) => parts.forEach(([draw, right, down]) => {
      sprite.outlined((layer) => {
        const left = ULRIK.footX - 6;
        const top = ULRIK.footY - 24;
        const brush = (x, y, wide, tall, color) => layer.rect(left + x + right, top + y + down, wide, tall, color);
        draw(brush);
      });
    }), ULRIK.width, ULRIK.height);
    ulriksKnown.set(key, picture);
    return picture;
  };
  const putUlrik = (layer, x, floor, { lift = 0, ...pose } = {}) => {
    const usual = { arms: 'crossed', club: 'back', look: 'right', isBlinking: false, mouth: 'closed', brow: 'angry', beard: 0, breath: 0, nod: 0, headX: 0, isTapping: false, isWide: false, crouch: 0 };
    const picture = ulrikPicture({ ...usual, ...pose });
    layer.stamp(picture, x - ULRIK.footX, floor - ULRIK.footY - lift);
  };

  const FLOOR = 47;
  const CLOUDS = { sky: P.stone[2], low: P.stone[3] };
  const sackMan = { ...TOWNSPEOPLE[0], id: 'moving-road-man', item: 'sack' };
  const redWoman = { ...TOWNSPEOPLE[1], id: 'moving-road-woman' };

  // ==== the road under a grey sky ====
  const drawGreyDay = (layer) => {
    layer.rect(0, 0, WIDE, 22, CLOUDS.sky);
    layer.rect(0, 22, WIDE, 25, CLOUDS.low);
    layer.rect(0, FLOOR - 6, WIDE, 11, P.grass[2]);
    layer.rect(0, FLOOR - 6, WIDE, 1, P.grass[3]);
    layer.rect(0, FLOOR - 3, WIDE, 6, P.dirt[4]);
    layer.rect(0, FLOOR - 3, WIDE, 1, P.dirt[3]);
    [[8, 0], [30, 2], [51, 0], [77, 1]].forEach(([x, y]) => layer.rect(x, FLOOR + y, 3, 1, P.dirt[3]));
  };
  // Flat grey clouds that go by slowly. All clouds of a row look the same, so after every round each is where the next one was.
  const CLOUD_ROWS = [[4, 7], [2, 13], [0, 20], [1, 17]];
  const SMALL_CLOUD_ROWS = [[3, 5], [0, 12], [1, 9]];
  const CLOUDS_APART = 42;
  const drawClouds = (layer, time, seconds) => {
    const moved = ((time / seconds) % 1) * CLOUDS_APART;
    const drawRow = (rows, first, y) => {
      for (let start = first - CLOUDS_APART; start < WIDE; start += CLOUDS_APART) {
        rows.forEach(([left, wide], row) => layer.rect(Math.floor(start + moved) + left, y + row, wide, 1, row < rows.length - 1 ? '#82788f' : '#6c6282'));
      }
    };
    drawRow(CLOUD_ROWS, 6, 4);
    drawRow(SMALL_CLOUD_ROWS, 29, 13);
  };
  const GRASS = [2, 13, 40, 55, 74, 92];
  const drawGrass = (layer, time, seconds) => GRASS.forEach((x, index) => {
    const lean = Math.round(wave(time, seconds, index * 0.15) * 0.8);
    layer.rect(x, 40, 1, 1, P.grass[2]);
    layer.dot(x + lean, 39, P.grass[3]);
    layer.dot(x + 2, 40, P.grass[3]);
  });

  // ==== the three as they are today ====
  const drawWaitingPeople = (layer, man, woman, time, loop) => {
    const own = time % loop;
    const isManTurned = isIn(own, 2.3, 3.5);
    const isSigh = isIn(own, 4.3, 5.1);
    const breathesIn = isIn(own, 0.9, 1.7);
    const breathesOut = isIn(own, 1.7, 2.25);
    const manSinks = breathesOut ? 2 : 0; // his load moves only when he sighs
    if (breathesIn) man(layer, 66, FLOOR, { isFlipped: true }); // so that there is no gap at his belt
    man(layer, 66, FLOOR, {
      isFlipped: true, isLookingBack: isManTurned, isTalking: breathesOut || isIn(own, 2.6, 2.8) || isIn(own, 3, 3.2),
      isBlinking: breathesOut || isIn(own, 1.2, 1.7) || blinksAt(own, [0.5, 3.45, 5.2]), sink: breathesIn ? -1 : manSinks, nod: 0,
    });
    // Now and then he takes a deep breath, his shoulders go up, and all of it comes out again.
    const womanSinks = isIn(own, 4.7, 5.25) ? 2 : breathOf(time, loop / 2, 0.45);
    const sheBreathesIn = isIn(own, 3.95, 4.7);
    if (sheBreathesIn) woman(layer, 84, FLOOR, { isFlipped: true });
    woman(layer, 84, FLOOR, {
      isFlipped: true, isBlinking: blinksAt(own, [1.6, 3.9]) || isSigh, isTalking: isIn(own, 3.4, 3.6), nod: 0, sink: sheBreathesIn ? -1 : womanSinks,
    });
  };
  const drawSighs = (layer, time, loop) => { // the breath that comes out of their mouths
    const own = time % loop;
    [[57, 31, 1.72], [75, 31, 4.72]].forEach(([x, y, moment]) => {
      const share = shareIn(own, moment, moment + 0.95);
      if (share <= 0 || share >= 1) return;
      const strength = (1 - share) * 0.95;
      drawPuffs(layer, [[x - thrown(share) * 6, y - share * 2, 1 + share * 1.6, strength], [x + 2 - thrown(share) * 3, y + 1 - share, 1 + share, strength]], P.white[3]);
    });
  };
  const calmUlrik = (time, loop) => {
    const own = time % loop;
    const isTapping = isIn(own, 3.2, 5.2) && (own * 2) % 1 < 0.5;
    return {
      breath: breathOf(time, loop / 2, 0.2), isBlinking: blinksAt(own, [0.4, 2.1, 5.5]), look: isIn(own, 1, 2.1) ? 'left' : 'right', beard: 0, isTapping,
    };
  };

  // 1 ==== the picture of today is alive ====
  const alive = {
    intro: 0,
    loop: 6,
    make() {
      const day = drawn(drawGreyDay);
      const man = actorOf(sackMan);
      const woman = actorOf(redWoman);
      return (layer, time) => {
        layer.stamp(day);
        drawClouds(layer, time, 6);
        drawGrass(layer, time, 3);
        putUlrik(layer, 24, FLOOR, calmUlrik(time, 6));
        drawWaitingPeople(layer, man, woman, time, 6);
        drawSighs(layer, time, 6);
      };
    },
  };
  Array.from({ length: 22 }, (_, i) => ({
    right: (noiseAt(i, 71) - 0.5) * 74, up: 12 + noiseAt(i, 72) * 26, x: (noiseAt(i, 73) - 0.5) * 18, y: noiseAt(i, 74) * 18, seconds: 0.9 + noiseAt(i, 75) * 0.7, tone: 1 + (i % 3),
  }));

  MOVING_PICTURES['blocker-bad'] = alive;
}
