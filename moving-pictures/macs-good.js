// The moving evening of Max Iznop, when he brings back all the gold.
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

  const isIn = (time, from, to) => time >= from && time < to;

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

  // The drawing of the legs and the sinking of the body after so many squares of the way.
  const walkOf = (way) => {
    const steps = Math.abs(way) / STEP_LENGTH;
    const drawing = Math.floor(steps * STEP_DRAWINGS.length + 0.5) % STEP_DRAWINGS.length;
    const sink = WALK_SINK * (0.5 - 0.5 * Math.cos(steps * TURN));
    return { legs: STEP_DRAWINGS[drawing], sink };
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
  const coinFrames = [0, 1, 2].map((turn) => drawnOnce((layer) => layer.outlined((part) => {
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
  const COIN_TURNS = [0, 1, 2, 1];
  const putCoin = (layer, x, y, turns = 0) => {
    const step = Math.floor((turns - Math.floor(turns)) * COIN_TURNS.length);
    const frame = coinFrames[COIN_TURNS[step]];
    layer.stamp(frame, x - 1, y - 1);
  };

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

  const softShadow = (layer, middle, floor, half, strength = 0.3) => {
    layer.rect(middle - half, floor, half * 2, 1, `rgba(20, 10, 40, ${strength})`);
    layer.rect(middle - half + 2, floor + 1, half * 2 - 4, 1, `rgba(20, 10, 40, ${strength})`);
  };

  // ---- Max Iznop in parts
  const CREAM = [P.dirt[2], P.plaster[1], P.plaster[3], P.plaster[4], P.white[4]];
  const FAIR = SKIN_TONES.light;
  const armTo = ([handX, handY]) => (brush) => {
    const wayX = handX - 9;
    const wayY = handY - 11;
    const steps = Math.max(Math.abs(wayX), Math.abs(wayY), 1);
    for (let step = 0; step <= steps; step += 1) {
      const x = 9 + Math.round((wayX * step) / steps);
      const y = 11 + Math.round((wayY * step) / steps);
      brush(x, y, 3, 3, CREAM[2]);
      brush(x, y, 3, 1, CREAM[3]);
      brush(x, y + 2, 3, 1, CREAM[1]);
    }
    brush(handX, handY, 3, 3, FAIR[3]);
    brush(handX, handY + 2, 3, 1, FAIR[2]);
  };
  const paperOf = (flutter) => (brush) => {
    brush(13, 3, 11, 2, P.plaster[3]);
    brush(13, 4, 11, 1, P.plaster[1]);
    brush(14, 5, 9, 7, P.plaster[4]);
    brush(22, 5, 1, 7, P.plaster[2]);
    brush(14 + flutter, 12, 9, 7, P.plaster[4]);
    brush(22 + flutter, 12, 1, 7, P.plaster[2]);
    [7, 9, 11, 13].forEach((y) => brush(15 + (y > 11 ? flutter : 0), y, 6, 1, P.stone[2]));
    brush(13 + flutter, 19, 11, 2, P.plaster[3]);
    brush(13 + flutter, 20, 11, 1, P.plaster[1]);
    brush(18 + flutter, 15, 3, 3, P.red[2]);
  };
  const nothingHeld = (brush) => brush(3, 13, 1, 1, CREAM[2]);
  const fullSack = (brush) => { // in front of him, with both arms around it
    brush(12, 7, 12, 11, P.dirt[3]);
    brush(13, 6, 9, 1, P.dirt[4]);
    brush(12, 7, 2, 11, P.dirt[4]);
    brush(15, 3, 6, 3, P.dirt[2]);
    brush(14, 5, 8, 1, P.gold[3]);
    brush(17, 11, 4, 4, P.gold[3]);
  };
  const tippedSack = (brush) => {
    brush(12, 4, 9, 8, P.dirt[3]);
    brush(12, 4, 9, 2, P.dirt[4]);
    brush(21, 6, 2, 7, P.dirt[2]);
    brush(23, 7, 1, 7, P.gold[3]);
  };
  const flyingCape = (wave) => (brush) => {
    for (let i = 0; i < 16; i += 1) {
      const x = 2 - i;
      const top = 9 + Math.round(Math.sin(i / 2.6 - wave * TURN) * (0.5 + i * 0.1) - i * 0.12);
      const tall = 5 + Math.round(i * 0.4);
      brush(x, top, 1, tall, P.plaster[3]);
      brush(x, top, 1, 2, P.white[4]);
      brush(x, top + tall - 2, 1, 2, P.plaster[2]);
      if (i > 4) brush(x, top + Math.round(tall * 0.55), 1, 1, P.plaster[1]);
    }
  };
  const foxEar = (brush, x, isDown) => {
    if (isDown) {
      brush(x - 1, -3, 5, 2, P.orange[2]);
      brush(x - 1, -3, 1, 2, P.brown[0]);
      return;
    }
    brush(x, -4, 4, 3, P.orange[2]);
    brush(x + 1, -6, 2, 2, P.orange[2]);
    brush(x + 1, -7, 1, 1, P.brown[0]);
    brush(x + 1, -4, 2, 2, P.white[4]);
  };
  const earsHead = (areDown) => (brush, pose) => { // what is under the hat
    brush(2, -1, 8, 1, FAIR[4]);
    brush(1, 0, 10, 8, FAIR[3]);
    brush(1, 1, 1, 7, FAIR[2]);
    brush(10, 1, 1, 7, FAIR[2]);
    brush(2, 8, 8, 1, FAIR[2]);
    [5, 8].forEach((x) => brush(x, pose.eyesClosed ? 5 : 4, 1, pose.eyesClosed ? 1 : 2, pose.eyesClosed ? FAIR[1] : OUTLINE));
    [4, 8].forEach((x) => brush(x, pose.mouthOpen ? 1 : 2, 2, 1, P.gold[1]));
    brush(6, 7, 2, pose.mouthOpen ? 2 : 1, pose.mouthOpen ? '#7a1f2e' : FAIR[1]);
    [[3, 6], [4, 6], [10, 6]].forEach(([x, y]) => brush(x, y, 1, 1, '#f4a08c'));
    brush(2, -2, 8, 1, P.gold[3]);
    brush(1, -1, 10, 2, P.gold[3]);
    brush(1, 1, 2, 4, P.gold[2]);
    foxEar(brush, 0, areDown);
    foxEar(brush, 8, areDown);
  };
  // The layers of his look from back to front: 0 the cape, 1 the clothes, 2 the head, 3 the hanging arm, 4 what he holds, 5 the arm.
  const hatAtChest = (brush) => { // seen from the side: the brim at his chest, the crown forward
    brush(14, 8, 2, 14, CREAM[4]);
    brush(14, 20, 2, 2, CREAM[2]);
    brush(16, 11, 2, 8, P.red[2]);
    brush(18, 11, 4, 8, CREAM[3]);
    brush(18, 17, 4, 2, CREAM[1]);
    brush(17, 8, 2, 3, P.blue[3]); // the feather
    brush(18, 7, 3, 2, P.blue[3]);
  };
  const MACS_HOLDS = {
    paper: [null, null], paper1: [paperOf(1), null], empty: [nothingHeld, armTo([9, 16])], rider: [nothingHeld, null], out: [nothingHeld, armTo([15, 10])],
    finger: [nothingHeld, (brush) => {
      armTo([14, 5])(brush);
      brush(15, 2, 1, 3, FAIR[3]);
    }],
    bow: [hatAtChest, armTo([12, 14])], touch: [nothingHeld, armTo([12, 1])],
    sack: [fullSack, armTo([13, 15])], pour: [tippedSack, armTo([12, 12])],
  };
  const macsLook = (arms, face) => {
    const [hold, cape = ''] = arms.split(' ');
    const [thing, arm] = MACS_HOLDS[hold];
    const wave = Number(cape.replace('cape', '')) / 8;
    const replaced = { 4: thing, 5: arm, 0: cape ? flyingCape(wave) : null };
    if (face.startsWith('ears')) replaced[2] = earsHead(face === 'earsDown');
    const animal = (sprite, pose) => {
      let index = 0;
      const outlined = (draw) => {
        const other = replaced[index];
        index += 1;
        if (!other) {
          sprite.outlined(draw);
          return;
        }
        sprite.outlined((part) => {
          const brush = gridBrush(part, SPRITE.footX - 6, SPRITE.footY - 24, false);
          other(brush, pose);
        });
      };
      LATE_LOOKS.macs.animal({ outlined }, pose);
    };
    return { ...LATE_LOOKS.macs, id: `macs-moving-${arms}-${face}`, animal };
  };
  const kingLook = (arms, face) => ({
    id: `macs-king-${arms}-${face}`, hair: 'brown', beard: 'brown', top: 'red', legs: 'white', hat: 'lateGoldCrown', back: LATE_TOOLS.cloak(P.red),
    raised: RAISED_ARMS.includes(arms) ? 'right' : undefined,
    front: (brush) => {
      brush(3, 12, 6, 1, P.gold[2]);
      brush(5, 13, 2, 2, P.gold[4]);
      armFront(brush, arms, P.red);
    },
    face: (brush) => {
      if (face !== 'sad') return;
      [[4, 4], [5, 3], [8, 3], [9, 4]].forEach(([x, y]) => brush(x, y, 1, 1, P.brown[1]));
    },
  });

  // ---- the hall
  const WALL_FLOOR = 42;
  const drawHall = (layer) => {
    drawFlatWall(layer, { x: 0, y: 0, wide: WIDE, high: WALL_FLOOR, ramp: ['#8a4c30', '#b8713a', '#c98244', '#d89350'], long: 13, course: 6 });
    layer.rect(0, WALL_FLOOR - 1, WIDE, 1, '#8a4c30');
    layer.rect(0, WALL_FLOOR, WIDE, TALL - WALL_FLOOR, '#7a4838');
    let y = WALL_FLOOR;
    for (let row = 0; y < TALL; row += 1) {
      const tall = 3 + row;
      const shift = (row % 2) * 8;
      for (let x = shift - 16; x < WIDE; x += 16) {
        const tone = noiseAt(x, row) > 0.5 ? '#8c5640' : '#7a4838';
        layer.rect(x, y, 15, tall - 1, tone);
        layer.rect(x + 15, y, 1, tall, '#4a2830');
      }
      layer.rect(0, y + tall - 1, WIDE, 1, '#4a2830');
      y += tall;
    }
    for (let row = 0; row < TALL; row += 1) { // dark in the corners, warm in the middle
      for (let x = 0; x < WIDE; x += 1) {
        const near = 1 - Math.hypot(x - 50, row - 32) / 74;
        const share = clamp(near * 1.5, 0, 1);
        const step = clamp(Math.round(share * 6 + ditherAt(x, row) * 0.6), 0, 6);
        const light = step / 6;
        if (light < 1) layer.dot(x, row, `rgba(14, 9, 40, ${0.74 * (1 - light)})`);
        if (light > 0) layer.dot(x, row, `rgba(255, 176, 70, ${0.16 * light})`);
      }
    }
  };
  // The shadow on the wall. It has ears, a snout and its own will.
  const SHADOW = '#4a2434';
  const FOX_HEAD = [
    '........................kkkkkkkkkkkkkkk...', '.......................kkkkkkkkkkkkkkkkk..', '.....................kkkkkkkkkkkkkkkkkkk..', '...................kkkkk..kkkkkkkkkkkkkk..',
    '................kkkkkkkkkkkkkkkkkkkkkkkk..', '.............kkkkkkkkkkkkkkkkkkkkkkkkkkk..', '...........kkkkkkkkkkkkkkkkkkkkkkkkkkkkk..', '..........kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk..',
    '...........kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.', '....................kkkkkkkkkkkkkkkkkkkkk.', '......................kkkkkkkkkkkkkkkkkkkk',
  ];
  const EARS = {
    up: [[26, 2, 36, 2], [26, 3, 35, 3], [25, 5, 34, 5], [25, 6, 33, 6]],
    one: [[36, 0, 36, 2], [22, 3, 35, 3], [22, 7, 34, 5], [24, 7, 33, 6]],
    two: [[26, 2, 38, 0], [26, 3, 38, 3], [25, 5, 34, 7], [25, 6, 33, 7]],
    down: [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [21, 8, 35, 7]],
  };
  const FOX_X = 53;
  const FOX_WIDE = 70;
  const foxShadows = new Map();
  const foxShadow = (ears, isBiting, isMirrored) => {
    const key = `${ears} ${isBiting} ${isMirrored}`;
    if (!foxShadows.has(key)) {
      const drawing = new PixelLayer(FOX_WIDE, 41);
      EARS[ears].forEach(([left, leftWide, right, rightWide], row) => {
        if (leftWide > 0) drawing.rect(left, row + 1, leftWide, 1, SHADOW);
        if (rightWide > 0) drawing.rect(right, row + 1, rightWide, 1, SHADOW);
      });
      drawing.map(FOX_HEAD, { k: SHADOW }, 0, 5);
      if (isBiting) drawing.rect(14, 16, 12, 2, SHADOW);
      drawing.rect(21, 16, isMirrored ? 24 : FOX_WIDE - 21, 25, SHADOW);
      if (isMirrored) [[44, 27, 4, 5], [48, 24, 5, 9], [53, 21, 6, 11], [59, 19, 5, 10], [64, 18, 4, 6]].forEach(([x, y, wide, tall]) => drawing.rect(x, y, wide, tall, SHADOW));
      drawing.rect(19, 24, 3, 17, SHADOW);
      foxShadows.set(key, isMirrored ? mirrored(drawing) : drawing);
    }
    return foxShadows.get(key);
  };
  const drawFoxShadow = (layer, x, { ears = 'up', isBiting = false, isMirrored = false, down = 0 } = {}) => {
    const { context } = layer;
    const drawing = foxShadow(ears, isBiting, isMirrored);
    context.save();
    context.beginPath();
    context.rect(0, 0, WIDE, WALL_FLOOR - 1); // only on the wall
    context.clip();
    layer.stamp(drawing, Math.round(x), Math.round(down));
    context.restore();
  };
  const CHEST = { x: 31, floor: 50, wide: 26 };
  const chestBack = drawnOnce((layer) => {
    const top = CHEST.floor - 11;
    layer.outlined((part) => {
      part.rect(CHEST.x + 1, top - 9, CHEST.wide - 2, 9, P.wood[1]);
      part.rect(CHEST.x + 2, top - 10, CHEST.wide - 4, 1, P.wood[3]);
      part.rect(CHEST.x + 3, top - 8, CHEST.wide - 6, 8, P.wood[0]);
      [CHEST.x + 4, CHEST.x + CHEST.wide - 6].forEach((left) => part.rect(left, top - 10, 2, 10, P.stone[2]));
    });
  });
  const chestFront = drawnOnce((layer) => {
    const top = CHEST.floor - 11;
    layer.outlined((part) => {
      part.rect(CHEST.x, top, CHEST.wide, 11, P.wood[2]);
      part.rect(CHEST.x, top, CHEST.wide, 2, P.wood[4]);
      part.rect(CHEST.x, top + 6, CHEST.wide, 1, P.wood[1]);
      [CHEST.x + 3, CHEST.x + CHEST.wide - 6].forEach((left) => {
        part.rect(left, top, 3, 11, P.stone[2]);
        part.rect(left, top, 1, 11, P.stone[4]);
      });
      part.rect(CHEST.x + 11, top + 2, 4, 4, P.gold[3]);
      part.rect(CHEST.x + 12, top + 3, 2, 2, OUTLINE);
    });
  });
  const CHEST_HEAPS = [[], [10], [7, 10], [4, 7, 10]];
  const drawOpenChest = (layer, full) => {
    const halves = CHEST_HEAPS[Math.round(clamp(full, 0, 1) * 3)];
    if (full > 0.5) drawGlow(layer, 44, 34, 24, '255, 226, 120', 0.08);
    softShadow(layer, 44, CHEST.floor, 14, 0.3);
    layer.stamp(chestBack);
    if (halves.length > 0) drawLuckHeap(layer, 44, 40, halves);
    layer.stamp(chestFront);
  };

  // ---- what goes on for as long as somebody reads
  const drawMotes = (layer, rhythm, time) => { // dust in the warm light
    for (let i = 0; i < 9; i += 1) {
      const share = rhythm.phase(time, 1, noiseAt(i, 1));
      const x = 14 + noiseAt(i, 2) * 50 + rhythm.wave(time, 1, noiseAt(i, 3)) * 3;
      const y = 4 + noiseAt(i, 4) * 12 + share * 14;
      layer.dot(x, y, `rgba(255, 232, 170, ${(arch(share) * 0.4).toFixed(2)})`);
    }
  };
  const paidLife = (rhythm) => {
    const putMacs = actorOf(macsLook);
    const putKing = actorOf(kingLook);
    return (layer, time) => {
      const phase = rhythm.phase(time);
      drawMotes(layer, rhythm, time);
      drawFoxShadow(layer, FOX_X); // it stands completely still, and no dust shines on it
      drawOpenChest(layer, 1);
      [[38, 37, 0.06], [50, 38, 0.3], [44, 33, 0.52], [41, 39, 0.7], [47, 36, 0.88]].forEach(([x, y, at]) => {
        const share = rhythm.phase(time, 1, -at) * 10;
        if (share < 1) drawGlint(layer, x, y, share);
      });
      const hop = isIn(phase, 0.24, 0.32) ? arch((phase - 0.24) / 0.08) * 4 : 0;
      const breath = Number(rhythm.wave(time, 2) > 0.2);
      putKing(layer, 16, 50, { isSmiling: true, arms: hop > 0 ? 'bothUp' : 'down', lift: hop, sink: hop > 0 ? 0 : breath, isBlinking: rhythm.isNow(time, 2, 0.1, 0.14) });
      putMacs(layer, 81, 50, { isFlipped: true, arms: 'paper', isBlinking: rhythm.isNow(time, 3, 0.4, 0.14) });
    };
  };

  // ---- 2. first comes the shadow
  const story = {
    intro: 4,
    loop: 7,
    make() {
      const rhythm = { ...rhythmOf(story), loop: story.loop };
      const hall = drawnOnce((layer) => drawHall(layer));
      const drawLife = paidLife(rhythm) ;
      const putMacs = actorOf(macsLook);
      const putKing = actorOf(kingLook);
      const decides = 1.9;
      const drawKing = (layer, time) => {
        if (time < 0.9) { // he waits
          const isTapping = Math.sin(time * 16) > 0.3;
          putKing(layer, 20, 50, { arms: 'chin', face: 'sad', sink: Number(isTapping) });
          return;
        }
        const back = smooth(shareOf(time, 0.95, 0.35));
        const x = between(20, 16, back);
        const isGlad = time > 2.7;
        if (isGlad) {
          const hop = Math.abs(Math.sin((time - 2.7) * 7.2)) * (time < 3.85 ? 4 : 0);
          putKing(layer, 16, 50, { isSmiling: true, arms: time < 3.85 ? 'bothUp' : 'down', lift: hop });
          return;
        }
        putKing(layer, x, 50, { isOpen: time > 1, face: 'sad', arms: 'down', lift: arch(shareOf(time, 0.95, 0.35)) * 3, lean: 0 });
      };
      const drawShadowComing = (layer, time) => {
        const comes = shareOf(time, 0.3, 1.1);
        const bob = comes < 1 ? Math.abs(Math.sin(comes * Math.PI * 4)) * 2 : 0;
        const x = between(98, FOX_X, slowDown(comes));
        {
          const isTwitching = isIn(time, 1.55, 1.68) || isIn(time, 1.78, 1.9);
          drawFoxShadow(layer, x, { down: bob, ears: isTwitching ? 'one' : 'up' });
          return;
        }
      };
      const POURS = 2.65;
      const COINS = 14;
      const drawPouring = (layer, time) => {
        for (let i = 0; i < COINS; i += 1) {
          const share = shareOf(time, POURS + i * 0.06, 0.4);
          if (share <= 0 || share >= 1) continue;
          const x = between(63, 40 + noiseAt(i, 2) * 9, share);
          const y = between(33, 36, share) - arch(share) * (10 + noiseAt(i, 3) * 5);
          putCoin(layer, x, y, share * 3 + i * 0.4);
        }
      };
      const drawMacs = (layer, time) => {
        const way = Math.max(0, 2.5 - time) * 46;
        if (way > 0) {
          putMacs(layer, 81 + way, 50, { ...walkOf(way), isFlipped: true, arms: 'sack' });
          return;
        }
        const isPouring = isIn(time, POURS - 0.08, 3.75);
        const isDone = time >= 3.75;
        const shake = isPouring && Math.sin(time * 32) > 0 ? 1 : 0;
        putMacs(layer, 81, 50, { isFlipped: true, arms: isDone ? 'paper' : isPouring ? 'pour' : 'sack', sink: shake });
      };
      const drawHallScene = (layer, time) => {
        layer.stamp(hall);
        drawShadowComing(layer, time);
        drawMotes(layer, rhythm, time);
        const full = shareOf(time, POURS + 0.35, 0.8) ;
        drawOpenChest(layer, full);
        drawKing(layer, time);
        if (time > decides - 0.2) drawMacs(layer, time);
        drawPouring(layer, time);
      };
      return (layer, time) => {
        if (time >= story.intro) {
          layer.stamp(hall );
          drawLife(layer, time);
          return;
        }
        drawHallScene(layer, time);
      };
    },
  };
  // A coin that comes nearer to us. size: 0 far, 1, 2 near.
  const COIN_HALVES = [2, 4, 6];
  [0, 1, 2, 3, 4, 5].map((index) => drawnOnce((layer) => {
    const half = COIN_HALVES[index % 3];
    const isNarrow = index > 2;
    const [x, y] = [9, 9];
    layer.outlined((part) => {
      for (let row = -half; row <= half; row += 1) {
        const full = Math.round(Math.sqrt(half * half + 1 - row * row));
        const reach = isNarrow ? Math.max(1, Math.round(full * 0.5)) : full;
        part.rect(x - reach, y + row, reach * 2 + 1, 1, P.gold[3]);
        part.rect(x + reach - 1, y + row, 2, 1, P.gold[1]);
        part.rect(x - reach, y + row, 1, 1, P.gold[4]);
      }
      if (half > 2 && !isNarrow) {
        part.rect(x - 1, y - half + 2, 2, half * 2 - 3, P.gold[2]);
        part.rect(x - 1, y - half + 2, 1, half * 2 - 3, P.gold[4]);
      }
    });
  }, 19, 19));

  MOVING_PICTURES['macs-good'] = story;
}
