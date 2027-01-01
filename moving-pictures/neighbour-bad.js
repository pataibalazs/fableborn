// The moving evening of the bet with the neighbour, when the people of the other king are happier.
{
  const P = PALETTE;
  const WIDE = DEAL_PICTURE.width;
  const TALL = DEAL_PICTURE.height;
  const TURN = Math.PI * 2;

  // Something that does not change is drawn once and then only stamped.
  const drawnOnce = (draw, wide = WIDE, tall = TALL) => {
    const layer = new PixelLayer(wide, tall);
    draw(layer);
    return layer;
  };

  // Everything that goes round keeps a whole number of turns in the loop, so the end meets the beginning.
  const rhythmOf = ({ intro, loop }) => {
    const phase = (time, times = 1, shift = 0) => {
      const turns = ((time - intro) / loop) * times + shift;
      return turns - Math.floor(turns);
    };
    const wave = (time, times = 1, shift = 0) => Math.sin(phase(time, times, shift) * TURN);
    // true for a short while in every turn, for example while somebody blinks
    const isNow = (time, times, shift, seconds) => phase(time, times, shift) * (loop / times) < seconds;
    return { phase, wave, isNow };
  };

  // Somebody who moves. lookWith(arms, face) gives the look for a pose of the arms; every drawing is made once.
  const actorOf = (lookWith) => {
    const drawings = new Map();
    const partsOfPose = ({ arms = 'down', face = '', isFlipped = false, legs = 'stand', isBlinking = false, isSmiling = false, isTurned = false, isOpen = false }) => {
      const key = `${arms} ${face} ${isFlipped} ${legs} ${isBlinking} ${isSmiling} ${isTurned} ${isOpen}`;
      if (!drawings.has(key)) {
        const look = lookWith(arms, face);
        const pose = { ...STANDING, legs, eyesClosed: isBlinking, smiling: isSmiling, headTurned: isTurned, mouthOpen: isOpen };
        drawings.set(key, personSprite(look, pose, isFlipped, 1));
        forgetDrawings(look);
      }
      return drawings.get(key);
    };
    return (layer, x, floor, pose = {}) => {
      const { lift = 0, sink = 0, headDrop = 0, lean = 0 } = pose;
      const parts = partsOfPose(pose);
      const left = Math.round(x) - SPRITE.footX;
      const top = Math.round(floor - lift) - SPRITE.footY;
      const bodyTop = top + Math.round(sink);
      const headTop = bodyTop + Math.round(headDrop);
      layer.stamp(parts.legs, left, top);
      layer.stamp(parts.body, left, bodyTop);
      layer.stamp(parts.head, left + Math.round(lean), headTop);
    };
  };

  // Arms in front of the body; the grid is the one of the people: x 0-11 the body, y 0 the top of the head, everybody looks to the right.
  const armFront = (brush, arms, cloth) => {
    const hand = (x, y) => brush(x, y, 2, 2, P.skin[3]);
    const isUp = arms === 'up' || arms === 'bothUp';
    if (isUp) {
      brush(10, 10, 3, 3, cloth[2]);
      brush(12, 6, 2, 5, cloth[2]);
      hand(12, 4);
    }
    if (arms === 'bothUp') {
      brush(0, 13, 2, 5, cloth[2]); // where the arm was
      brush(-1, 10, 3, 3, cloth[3]);
      brush(-2, 6, 2, 5, cloth[3]);
      hand(-2, 4);
    }
    if (arms === 'out') {
      brush(10, 11, 3, 3, cloth[2]);
      brush(10, 11, 3, 1, cloth[3]);
      brush(12, 12, 2, 2, cloth[2]);
      hand(14, 12);
    }
    if (arms === 'chin') {
      brush(9, 13, 3, 4, cloth[1]);
      brush(9, 12, 2, 3, cloth[2]);
      hand(8, 10);
    }
  };

  const RAISED_ARMS = ['up', 'bothUp', 'out', 'chin']; // with these the right arm does not hang down

  // A coin that turns: seen from the front, a little from the side, and only its edge.
  [0, 1, 2].map((turn) => drawnOnce((layer) => layer.outlined((part) => {
    if (turn === 0) drawPictureCoin(part, 1, 1);
    if (turn === 1) {
      part.rect(2, 1, 3, 5, P.gold[3]);
      part.rect(2, 2, 1, 2, P.gold[4]);
      part.rect(4, 2, 1, 3, P.gold[1]);
    }
    if (turn === 2) {
      part.rect(3, 1, 1, 5, P.gold[2]);
      part.rect(3, 2, 1, 2, P.gold[4]);
    }
  }), 7, 7));

  // A little star on something shiny. share goes from 0 to 1 while it lights up and goes out.
  const drawGlint = (layer, x, y, share, color = P.white[4]) => {
    const size = Math.round(arch(share) * 2);
    if (size < 1) return;
    layer.dot(x, y, color);
    if (size < 2) return;
    layer.dot(x - 1, y, color);
    layer.dot(x + 1, y, color);
    layer.dot(x, y - 1, color);
    layer.dot(x, y + 1, color);
  };

  // A rocket goes up, opens and falls apart. share goes from 0 to 1.
  const drawRocket = (layer, x, y, share, ramp, { size = 7, from = 42, rising = 0.28 } = {}) => {
    if (share <= 0 || share >= 1) return;
    if (share < rising) {
      const nowY = between(from, y, slowDown(share / rising));
      layer.rect(x, nowY, 1, 2, ramp[4]);
      layer.dot(x + (Math.round(nowY) % 2), nowY + 3, ramp[2]);
      layer.dot(x, nowY + 5, ramp[1]);
      return;
    }
    const age = (share - rising) / (1 - rising);
    const open = slowDown(clamp(age * 1.6, 0, 1));
    const outer = open * size;
    const inner = Math.max(0, outer - 4 + age * 3);
    const fall = age * age * 5;
    const isOld = age > 0.6;
    if (age < 0.5) drawGlow(layer, x, y, Math.round(size * open) + 3, '255, 220, 150', 0.05);
    for (let i = 0; i < 8; i += 1) {
      const isOut = isOld && (i + Math.floor(age * 14)) % 3 === 0; // the sparks go out one after the other
      if (isOut) continue;
      const angle = (i / 8) * TURN;
      const right = Math.cos(angle);
      const down = Math.sin(angle);
      if (!isOld) layer.line(x + right * inner, y + down * inner + fall, x + right * outer, y + down * outer + fall, ramp[3]);
      layer.dot(x + right * outer, y + down * outer + fall, isOld ? ramp[2] : ramp[4]);
    }
    if (age < 0.25) layer.dot(x, y, P.white[4]);
  };

  // ---- the two kings
  const gladFace = (mouthColor, cornerColor) => (brush) => {
    brush(5, 8, 2, 1, mouthColor);
    brush(4, 7, 1, 1, cornerColor);
    brush(7, 7, 1, 1, cornerColor);
  };
  const sadFace = (mouthColor, browColor) => (brush) => {
    brush(4, 4, 2, 1, browColor);
    brush(8, 4, 2, 1, browColor);
    brush(5, 8, 2, 1, mouthColor);
    brush(4, 9, 1, 1, mouthColor);
    brush(7, 9, 1, 1, mouthColor);
  };
  const KINGS = {
    red: {
      base: { hair: 'brown', beard: 'brown', top: 'red', legs: 'white', hat: 'lateGoldCrown' },
      dress: (brush) => {
        brush(3, 12, 6, 1, P.gold[2]);
        brush(5, 13, 2, 2, P.gold[4]);
      },
      glad: gladFace(P.red[0], P.red[0]), sad: sadFace(P.red[0], P.brown[2]),
    },
    blue: {
      base: { hair: 'black', beard: 'black', top: 'blue', legs: 'black', hat: 'lateSilverCrown' },
      dress: (brush) => {
        brush(0, 10, 12, 2, P.white[4]);
        [[1, 11], [4, 10], [8, 11], [11, 10]].forEach(([x, y]) => brush(x, y, 1, 1, OUTLINE));
      },
      glad: gladFace(P.skin[1], P.skin[0]), sad: sadFace(P.skin[2], P.black[2]),
    },
  };
  const HELD_AT = { out: [14, 12], up: [12, 4], bothUp: [12, 4] };
  const HELD = {
    empty: (brush, x, y) => { // the bag hangs upside down
      brush(x - 1, y + 1, 4, 5, P.plaster[1]);
      brush(x - 1, y + 1, 1, 5, P.plaster[2]);
      brush(x - 2, y + 6, 6, 2, P.plaster[2]);
      brush(x - 1, y + 7, 4, 1, P.dirt[1]);
    },
    full: (brush, x, y) => {
      brush(x, y + 1, 2, 2, P.plaster[1]);
      brush(x - 2, y + 3, 7, 6, P.plaster[2]);
      brush(x - 1, y + 9, 5, 1, P.plaster[1]);
      brush(x - 2, y + 3, 2, 5, P.plaster[3]);
      brush(x + 1, y + 5, 2, 2, P.gold[3]);
    },
    beer: (brush, x, y) => {
      const left = x + 1;
      const top = y - 6;
      brush(left + 6, top + 3, 2, 1, P.gold[1]);
      brush(left + 7, top + 3, 1, 4, P.gold[1]);
      brush(left + 6, top + 6, 2, 1, P.gold[1]);
      brush(left, top + 2, 6, 7, P.gold[3]);
      brush(left, top + 2, 1, 7, P.gold[4]);
      brush(left + 5, top + 2, 1, 7, P.gold[2]);
      brush(left - 1, top, 8, 3, P.white[4]);
      brush(left + 1, top - 1, 4, 1, P.white[4]);
      brush(left + 3, top + 3, 1, 2, P.white[4]);
    },
    crown: (brush, x, y) => {
      brush(x - 4, y - 2, 10, 2, P.stone[4]);
      [-4, 0, 4].forEach((right) => brush(x + right, y - 5, 2, 3, P.stone[4]));
      brush(x + 3, y - 2, 3, 2, P.stone[3]);
    },
  };
  const kingCloak = (ramp) => (brush) => {
    brush(-3, 10, 5, 13, ramp[2]);
    brush(-3, 10, 2, 13, ramp[3]);
    brush(-1, 13, 1, 9, ramp[1]);
    brush(10, 11, 3, 12, ramp[1]);
    brush(-4, 22, 6, 2, P.white[4]);
    brush(10, 22, 4, 2, P.white[2]);
  };
  // arms: an arm and what it holds, for example 'out empty'. face: glad | sad | '', and 'bald' for a head without a crown.
  const kingOf = (who) => actorOf((arms, face) => {
    const { base, dress, glad, sad } = KINGS[who];
    const [arm, held] = arms.split(' ');
    const isBald = face.includes('bald');
    return {
      ...base, id: `bet-king-${who}-${arms}-${face}`, back: kingCloak(P[base.top]), raised: RAISED_ARMS.includes(arm) ? 'right' : undefined,
      hat: isBald ? undefined : base.hat, style: isBald ? 'bald' : undefined,
      front: (brush) => {
        dress(brush);
        if (held) HELD[held](brush, ...HELD_AT[arm]);
        armFront(brush, arm, P[base.top]);
      },
      face: (brush) => {
        if (face.includes('glad')) glad(brush);
        if (face.includes('sad')) sad(brush);
      },
    };
  });

  // ---- the people of both villages
  const FOLK = [
    { hair: 'brown', top: 'green', legs: 'brown', hat: 'green' }, { hair: 'gold', top: 'orange', legs: 'brown', scarf: 'white' },
    { hair: 'black', top: 'purple', legs: 'black', skin: 'tan' }, { hair: 'orange', top: 'teal', legs: 'brown', hat: 'brown' },
    { hair: 'black', top: 'gold', legs: 'brown', skin: 'brown', scarf: 'purple' }, { hair: 'grey', top: 'brown', legs: 'black' },
  ];
  const folkHat = ({ hat, scarf }) => (brush) => {
    if (hat) {
      brush(1, -1, 10, 3, P[hat][2]);
      brush(2, -2, 7, 1, P[hat][3]);
      brush(0, 2, 12, 1, P[hat][1]);
    }
    if (scarf) {
      brush(1, 0, 10, 3, P[scarf][3]);
      brush(2, -1, 8, 1, P[scarf][4]);
      brush(0, 3, 2, 6, P[scarf][2]);
    }
  };
  // arms: bothUp | out | down
  const folkOf = (index) => {
    const person = FOLK[index];
    const { hair, top, legs, skin = 'light' } = person;
    return actorOf((arms) => {
      const id = `bet-folk-${index}-${arms}`;
      const onHead = folkHat(person);
      if (arms === 'bothUp') return withArmsUp({ ...person, id, onHead });
      return { id, hair, top, legs, skin, raised: arms === 'out' ? 'right' : undefined, face: onHead, front: (brush) => armFront(brush, arms, P[top]) };
    });
  };

  // ---- the places
  const nightSky = (layer) => {
    drawBandedSky(layer, [P.blue[0], '#232363', '#2c2f74', '#37408a']);
    for (let i = 0; i < 24; i += 1) {
      const x = Math.floor(noiseAt(i, 31) * WIDE);
      const y = Math.floor(noiseAt(i, 47) * 22);
      layer.dot(x, y, i % 4 === 0 ? P.white[4] : P.white[0]);
    }
  };
  // The brighter stars go out for a moment, one after the other.
  const twinkle = (layer, rhythm, time, isHidden = () => false) => {
    for (let i = 0; i < 6; i += 1) {
      const x = Math.floor(noiseAt(i * 4, 31) * WIDE);
      const y = Math.floor(noiseAt(i * 4, 47) * 22);
      const isDim = rhythm.phase(time, 1 + (i % 2), i * 0.17) < 0.1;
      if (isDim && !isHidden(x, y)) layer.dot(x, y, P.white[0]);
    }
  };
  const heapHalves = (rows, step = 2) => Array.from({ length: rows }, (_, row) => 3 + row * step);
  const drawDarkHouse = (layer, x, floor, isLit) => {
    const wide = 12;
    const tall = 9;
    const top = floor - tall;
    layer.outlined((part) => {
      part.rect(x + wide - 6, top - 5, 3, 5, '#3d3454');
      part.rect(x, top, wide, tall, '#5a4d72');
      part.rect(x + wide - 3, top, 3, tall, '#483d62');
      [x, x + wide - 2].forEach((left) => part.rect(left, top, 2, tall, '#2c2148'));
      part.rect(x, top + 7, wide, 1, '#2c2148');
      for (let row = 0; row < 5; row += 1) part.rect(x - 2 + row, top - 1 - row, wide + 4 - row * 2, 1, row % 3 === 0 ? P.roof[0] : P.roof[1]);
      part.rect(x + 3, top + 1, 6, 5, '#2c2148');
      part.rect(x + 4, top + 2, 4, 3, isLit ? P.gold[4] : '#1f1a3c');
      part.rect(x + 6, top + 2, 1, 3, '#2c2148');
    });
  };
  const drawBarrel = (layer, x, floor) => layer.outlined((part) => {
    part.rect(x, floor - 14, 13, 14, P.wood[3]);
    part.rect(x - 1, floor - 11, 15, 8, P.wood[3]);
    part.rect(x + 1, floor - 14, 2, 14, P.wood[4]);
    part.rect(x + 10, floor - 14, 3, 14, P.wood[2]);
    [x + 4, x + 8].forEach((left) => part.rect(left, floor - 14, 1, 14, P.wood[2]));
    [floor - 12, floor - 4].forEach((y) => part.rect(x - 1, y, 15, 2, P.stone[2]));
  });
  const drawHills = (layer) => {
    for (let x = 0; x < WIDE; x += 1) {
      const wave = Math.sin((x + 60) / 15) + Math.sin((x + 60) / (15 * 0.43)) * 0.3;
      const top = 38 - Math.round((wave + 1) * 9 * 0.5);
      layer.rect(x, top, 1, TALL - top, '#232a5c');
      layer.rect(x, top, 1, 1, '#33407c');
    }
  };
  const LIT_HOUSES = [[21, 29], [29, 34], [51, 25], [77, 24]];
  const OTHER_HOUSES = [[64, 19], [79, 16]];

  // What does not move. The houses are drawn later: their windows light up and go out.
  const drawLand = (layer) => {
    nightSky(layer);
    drawHills(layer);
    drawGlow(layer, 70, 30, 26);
  };
  const drawGround = (layer) => {
    const [top, dark, light] = [43, '#1d4a44', '#2f7a5a'];
    layer.rect(0, top, WIDE, TALL - top, dark);
    layer.rect(0, top, WIDE, 1, light);
  };
  // Behind the houses is the sky: what flies there is cut off by the hill.
  const isSkyAt = (() => {
    const hill = new PixelLayer(WIDE, TALL);
    drawHills(hill);
    const { data } = hill.context.getImageData(0, 0, WIDE, TALL);
    return (x, y) => data[(y * WIDE + x) * 4 + 3] === 0;
  })();
  const landParts = () => {
    const land = drawnOnce(drawLand);
    const front = drawnOnce((layer) => { // the same hills without the sky, in front of the rockets
      const { context } = layer;
      layer.stamp(land);
      for (let y = 0; y < TALL; y += 1) {
        for (let x = 0; x < WIDE; x += 1) if (isSkyAt(x, y)) context.clearRect(x, y, 1, 1);
      }
    });
    const ground = drawnOnce((layer) => drawGround(layer));
    const houses = [P.gold[4], P.gold[3], '#4a3a52'].map((light) => LIT_HOUSES.map(([x, y]) => drawnOnce((layer) => drawSmallHouse(layer, x, y, light))));
    const others = [false, true].map((isLit) => OTHER_HOUSES.map(([x, y]) => drawnOnce((layer) => drawDarkHouse(layer, x, y + 9, isLit))));
    return { land, front, ground, houses, others };
  };
  const drawHouses = (layer, { houses, others }, rhythm, time, { lit = LIT_HOUSES.length, othersLit = 0 } = {}) => {
    LIT_HOUSES.forEach((place, i) => {
      const isFlickering = rhythm.phase(time, 2 + i, i * 0.3) < 0.12;
      const tone = i < lit ? Number(isFlickering) : 2;
      layer.stamp(houses[tone][i]);
    });
  };

  // ---- the quiet life of today's picture
  const ROCKETS = [[28, 9, 'red', 7, 0], [47, 6, 'gold', 6, 0.3], [87, 8, 'green', 7, 0.6], [34, 6, 'orange', 6, 0.8]];
  const GLINTS = [[62, 49, 0.1], [70, 50, 0.4], [66, 45, 0.7]];
  const lifeOf = (rhythm, parts) => {
    const putRed = kingOf('red');
    const putBlue = kingOf('blue');
    const putFolk = [folkOf(0), folkOf(4)];
    const heap = drawnOnce((layer) => (drawLuckHeap(layer, 66, 51, heapHalves(4))));
    const drawRockets = (layer, time) => ROCKETS.forEach(([x, y, color, size, at]) => {
      const share = rhythm.phase(time, 1, 1 - at) * 2.3;
      drawRocket(layer, x, y, share, P[color], { size });
    });
    const drawGlints = (layer, time) => GLINTS.forEach(([x, y, at]) => {
      const share = rhythm.phase(time, 1, -at) * 9;
      if (share < 1) drawGlint(layer, x, y, share);
    });
    const shaking = (time) => { // now and then somebody shakes the bag: is there really nothing in it?
      const phase = rhythm.phase(time, 1, 0.25);
      return phase < 0.14 ? Math.round(Math.sin((phase / 0.14) * TURN * 3)) : 0;
    };
    const drawLost = (layer, time) => {
      const dance = Math.abs(rhythm.wave(time, 3));
      const lift = dance * 2.4;
      putBlue(layer, 66, 35, { arms: 'bothUp beer', face: 'glad', lift, isBlinking: rhythm.isNow(time, 2, 0.6, 0.14) });
      [[45, false], [88, true]].forEach(([x, isFlipped], i) => {
        const jump = Math.abs(rhythm.wave(time, 3, 0.25 + i * 0.1)) * 3;
        putFolk[i](layer, x, 49, { arms: 'bothUp', isSmiling: true, legs: jump > 1.4 ? 'stride' : 'stand', isFlipped, lift: jump });
      });
      layer.stamp(heap);
      drawGlints(layer, time);
      const sigh = rhythm.phase(time, 2, 0.1) < 0.35 ? 1 : 0;
      const shake = shaking(time);
      const isLooking = rhythm.phase(time, 1, 0.3) < 0.24;
      putRed(layer, 12, 50, { arms: 'out empty', face: 'sad', isBlinking: !isLooking, headDrop: 1, sink: shake ? Math.max(0, shake) : sigh });
    };
    return (layer, time) => {
      layer.stamp(parts.land);
      twinkle(layer, rhythm, time, (x, y) => !isSkyAt(x, y));
      drawRockets(layer, time);
      layer.stamp(parts.front);
      drawHouses(layer, parts, rhythm, time);
      layer.stamp(parts.ground);
      drawBarrel(layer, 60, 49);
      drawLost(layer, time);
    };
  };

  // ---- 1. the picture of today, alive
  const usual = {
    intro: 0,
    loop: 7,
    make: () => lifeOf(rhythmOf(usual), landParts()),
  };

  // ---- 4. where is the rest of the gold? And: how much can a barrel carry?
  const MOTH = {
    open: ['ww...ww', 'wpwdwpw', '.wwdww.', '.p.d.p.'],
    closed: ['w...w', 'wwdww', '.pdp.', '..d..'],
  };
  const mothColors = { w: P.plaster[4], p: P.plaster[2], d: P.brown[1] };
  const mothFrame = (rows) => drawnOnce((layer) => layer.outlined((part) => part.map(rows, mothColors, 1, 1)), rows[0].length + 2, rows.length + 2);
  mothFrame(MOTH.open);
  mothFrame(MOTH.closed);

  MOVING_PICTURES['neighbour-bad'] = usual;
}
