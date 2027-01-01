// The moving evening of Max Iznop, when he rides away with the gold.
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
  const CHEST = { x: 31, floor: 50, wide: 26 };
  drawnOnce((layer) => {
    const top = CHEST.floor - 11;
    layer.outlined((part) => {
      part.rect(CHEST.x + 1, top - 9, CHEST.wide - 2, 9, P.wood[1]);
      part.rect(CHEST.x + 2, top - 10, CHEST.wide - 4, 1, P.wood[3]);
      part.rect(CHEST.x + 3, top - 8, CHEST.wide - 6, 8, P.wood[0]);
      [CHEST.x + 4, CHEST.x + CHEST.wide - 6].forEach((left) => part.rect(left, top - 10, 2, 10, P.stone[2]));
    });
  });
  drawnOnce((layer) => {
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

  // ---- the horse
  const HORSE = { middle: 44, floor: 58, wide: 88, tall: 64 };
  const GALLOP = 8;
  const drawLegs = (part, back, phase, [hipX, shift, color, isFront]) => {
    const angle = (phase + shift) * TURN;
    const lift = Math.max(0, -Math.sin(angle)) * 7;
    const footX = hipX + Math.cos(angle) * 10;
    const footY = 17 - lift;
    const middleX = (hipX + footX) / 2;
    const kneeX = isFront ? middleX + 1 + lift * 0.5 : middleX - 2 - lift * 0.3;
    const kneeY = 11.5 - lift * 0.35;
    const points = [[hipX, 7], [kneeX, kneeY], [footX, footY]].map((point) => point.map(Math.round));
    points.slice(1).forEach(([toX, toY], index) => {
      const [fromX, fromY] = points[index];
      [0, 1, 2].forEach((right) => part.line(HORSE.middle + fromX + right, back + fromY, HORSE.middle + toX + right, back + toY, color));
    });
    const [, , [hoofX, hoofY]] = points;
    part.rect(HORSE.middle + hoofX, back + hoofY, 4, 2, P.black[1]);
  };
  const drawPurse = (layer, x, floor) => layer.outlined((part) => {
    for (let row = 0; row < 11; row += 1) {
      const share = row / 10;
      const reach = Math.round(6 * Math.sqrt(1 - (0.72 - share) ** 2 * 1.4));
      part.rect(x - reach, floor - 11 + row, reach * 2 + 1, 1, P.plaster[3]);
      part.rect(x + reach - 1, floor - 11 + row, 2, 1, P.plaster[2]);
    }
    part.rect(x - 5, floor - 6, 1, 2, P.plaster[4]);
    part.rect(x - 1, floor - 12, 3, 1, P.gold[3]);
    part.rect(x - 2, floor - 14, 5, 2, P.plaster[3]);
  });
  // kind: 'run' or 'stand'. has: words of 'purse', 'ears', 'earsDown', 'scared', 'open', 'tail', 'shut'
  const drawHorseman = (layer, step, kind, has, parts = 'both') => {
    const phase = step / GALLOP;
    const isRunning = kind === 'run';
    const bob = isRunning ? Math.round(Math.sin(phase * TURN) * 1.4) : 0;
    const nod = isRunning ? Math.round(Math.cos(phase * TURN)) : 0;
    const x = HORSE.middle;
    const back = HORSE.floor - 18 + bob;
    const legsBack = HORSE.floor - 18;
    const legs = isRunning
      ? { far: [[-11, 0.12, P.brown[1], false], [9, 0.62, P.brown[1], true]], near: [[-10, 0, P.brown[2], false], [10, 0.5, P.brown[2], true]] }
      : { far: [[-11, 0.3, P.brown[1], false], [9, 0.2, P.brown[1], true]], near: [[-9, 0.22, P.brown[2], false], [11, 0.28, P.brown[2], true]] };
    layer.outlined((part) => legs.far.forEach((leg) => drawLegs(part, legsBack, isRunning ? phase : 0, leg)));
    const tailDown = isRunning ? Math.round(Math.sin(phase * TURN + 1) * 2) : 5;
    const tailLong = isRunning ? 11 : 6;
    layer.outlined((part) => {
      [[2, -1, 2], [3, 1, 2], [4, 3, 3]].forEach(([fromY, toY, tone]) => part.line(x - 14, back + fromY, x - 14 - tailLong, back + toY + tailDown, P.black[tone]));
      legs.near.forEach((leg) => drawLegs(part, legsBack, isRunning ? phase : 0, leg));
      part.rect(x - 13, back + 1, 28, 8, P.brown[3]);
      part.rect(x - 12, back, 26, 1, P.brown[4]);
      part.rect(x - 12, back + 8, 25, 2, P.brown[2]);
      [[13, -3, 7], [15, -6, 7], [17, -9, 7]].forEach(([right, down, wide]) => part.rect(x + right, back + nod + down, wide, 7, P.brown[3]));
      part.rect(x + 19, back + nod - 12, 7, 6, P.brown[3]);
      part.rect(x + 25, back + nod - 10, 6, 5, P.brown[3]);
      part.rect(x + 29, back + nod - 9, 2, 4, P.brown[2]);
      part.rect(x + 19, back + nod - 12, 7, 1, P.brown[4]);
      part.rect(x + 20, back + nod - 15, 2, 3, P.brown[3]);
      [[12, -4], [14, -7], [16, -10], [17, -13]].forEach(([right, down], i) => part.rect(x + right - (isRunning && i % 2 === step % 2 ? 1 : 0), back + nod + down, 3, 4, P.black[2]));
    });
    if (has.includes('scared')) {
      layer.rect(x + 22, back + nod - 11, 3, 3, P.white[4]);
      layer.dot(x + 22, back + nod - 10, OUTLINE); // it looks back
      layer.rect(x + 27, back + nod - 6, 4, 2, '#7a1f2e');
    } else layer.dot(x + 24, back + nod - 10, OUTLINE);
    layer.dot(x + 30, back + nod - 8, OUTLINE);
    layer.outlined((part) => {
      part.rect(x - 6, back, 13, 8, P.red[2]);
      part.rect(x - 6, back, 13, 1, P.red[4]);
      part.rect(x - 6, back + 7, 13, 1, P.gold[3]);
    });
    if (has.includes('tail')) layer.outlined((part) => { // a brush as red as a fox
      for (let i = 0; i < 14; i += 1) {
        const swing = Math.sin(i / 3 - phase * TURN) * (i * 0.2);
        const size = [3, 4, 5, 6, 7, 8, 9, 10, 10, 10, 9, 8, 6, 3][i];
        const top = Math.round(back - 2 - i * 0.55 - size / 2 + swing);
        part.rect(x - 7 - i * 2, top, 3, size, i > 9 ? P.white[4] : P.orange[2]);
        if (i <= 9) part.rect(x - 7 - i * 2, top, 3, 2, P.orange[3]);
      }
    });
    const drawRider = () => {
      const figure = new PixelLayer(SPRITE.width, SPRITE.height);
      const face = ['earsDown', 'ears'].find((word) => has.split(' ').includes(word)) ?? '';
      const putMacs = actorOf(macsLook);
      const cape = isRunning ? `cape${step}` : '';
      putMacs(figure, SPRITE.footX, SPRITE.footY, { arms: `rider ${cape}`.trim(), face, isOpen: has.includes('open'), isBlinking: has.includes('shut') });
      const hips = SPRITE.footY - 5;
      const upper = new PixelLayer(SPRITE.width, hips);
      upper.stamp(figure);
      layer.stamp(upper, x + 1 - SPRITE.footX, back + 1 - hips);
    };
    if (parts === 'both') drawRider();
    layer.outlined((part) => {
      part.rect(x + 1, back, 5, 8, P.dirt[2]);
      part.rect(x + 1, back, 2, 8, P.dirt[3]);
      part.rect(x + 1, back + 8, 7, 3, P.brown[1]);
    });
    layer.line(x + 11, back - 11, x + 26, back + nod - 6, P.wood[1]);
    if (has.includes('purse')) drawPurse(layer, x - 9, back + 10 - (bob > 0 ? 1 : 0));
  };
  // The same drawing turned by some degrees, again in whole squares.
  const tilted = (drawing, degrees, [pivotX, pivotY]) => {
    const { width, height } = drawing;
    const from = drawing.context.getImageData(0, 0, width, height);
    const copy = new PixelLayer(width, height);
    const to = copy.context.createImageData(width, height);
    const angle = (degrees / 360) * TURN;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const right = x - pivotX;
        const down = y - pivotY;
        const sourceX = Math.round(pivotX + right * cos + down * sin);
        const sourceY = Math.round(pivotY - right * sin + down * cos);
        const isInside = sourceX >= 0 && sourceY >= 0 && sourceX < width && sourceY < height;
        if (!isInside) continue;
        const source = (sourceY * width + sourceX) * 4;
        const target = (y * width + x) * 4;
        for (let channel = 0; channel < 4; channel += 1) to.data[target + channel] = from.data[source + channel];
      }
    }
    copy.context.putImageData(to, 0, 0);
    return copy;
  };
  // The horse stands on its hind legs, and he keeps himself upright.
  const rearing = (step, kind, has, degrees) => {
    const horse = new PixelLayer(HORSE.wide, HORSE.tall);
    drawHorseman(horse, step, kind, has, 'horse');
    const pivot = [HORSE.middle - 12, HORSE.floor];
    const turned = tilted(horse, degrees, pivot);
    const angle = (degrees / 360) * TURN;
    const [right, down] = [13, -17];
    const saddleX = pivot[0] + right * Math.cos(angle) - down * Math.sin(angle);
    const saddleY = pivot[1] + right * Math.sin(angle) + down * Math.cos(angle);
    const figure = new PixelLayer(SPRITE.width, SPRITE.height);
    const putMacs = actorOf(macsLook);
    putMacs(figure, SPRITE.footX, SPRITE.footY, { arms: 'rider cape3', isOpen: has.includes('open') });
    const hips = SPRITE.footY - 5;
    const upper = new PixelLayer(SPRITE.width, hips);
    upper.stamp(figure);
    const copy = new PixelLayer(HORSE.wide, HORSE.tall);
    copy.stamp(upper, Math.round(saddleX) + 2 - SPRITE.footX, Math.round(saddleY) + 1 - hips);
    copy.stamp(turned);
    const inFront = new PixelLayer(SPRITE.width, hips);
    inFront.stamp(figure);
    copy.stamp(inFront, Math.round(saddleX) + 2 - SPRITE.footX, Math.round(saddleY) + 1 - hips);
    return copy;
  };
  const horsemen = new Map();
  const horsemanOf = (step, kind, has, isFlipped, degrees) => {
    const key = `${step} ${kind} ${has} ${isFlipped} ${degrees}`;
    if (!horsemen.has(key)) {
      const straight = new PixelLayer(HORSE.wide, HORSE.tall);
      if (degrees === 0) drawHorseman(straight, step, kind, has);
      const turned = degrees === 0 ? straight : rearing(step, kind, has, degrees);
      horsemen.set(key, isFlipped ? mirrored(turned) : turned);
    }
    return horsemen.get(key);
  };
  // x: the middle of the horse. phase: of the gallop, any number.
  const putHorseman = (layer, x, floor, { phase = 0, kind = 'run', has = 'purse', isFlipped = false, degrees = 0, lift = 0, hasShadow = true } = {}) => {
    const step = kind === 'run' ? Math.floor((((phase % 1) + 1) % 1) * GALLOP) : 0;
    const drawing = horsemanOf(step, kind, has, isFlipped, degrees);
    const middle = isFlipped ? HORSE.wide - HORSE.middle : HORSE.middle;
    if (hasShadow) softShadow(layer, Math.round(x), floor, 23, 0.3);
    layer.stamp(drawing, Math.round(x) - middle, Math.round(floor - lift) - HORSE.floor);
  };

  // ---- outside, in the evening
  const EVENING = [[0, '#4c2a6c'], [8, '#8a3a72'], [16, '#cc5460'], [24, '#f28a50'], [32, '#ffc060']];
  const drawEvening = (layer) => EVENING.forEach(([top, color], index) => {
    layer.rect(0, top, WIDE, TALL - top, color);
    if (index === 0) return;
    for (let x = 0; x < WIDE; x += 2) layer.dot(x, top - 1, color);
  });
  const drawHills = (layer, color, edge, hills, floor) => hills.forEach(([middle, top, half]) => {
    const from = Math.max(0, middle - half);
    const to = Math.min(WIDE - 1, middle + half);
    for (let x = from; x <= to; x += 1) {
      const share = (x - middle) / half;
      const rise = (floor - top) * Math.cos((share * Math.PI) / 2);
      const y = Math.round(floor - rise);
      layer.rect(x, y, 1, floor - y, color);
      layer.dot(x, y, edge);
    }
  });
  const drawCastleBehind = (layer) => {
    layer.outlined((part) => {
      part.rect(3, 24, 6, 20, '#5c2c54');
      part.rect(9, 28, 9, 16, '#5c2c54');
      part.rect(18, 22, 5, 22, '#5c2c54');
      [3, 6, 8].forEach((x) => part.rect(x, 23, 1, 1, '#5c2c54'));
      [18, 20, 22].forEach((x) => part.rect(x, 21, 1, 1, '#5c2c54'));
    }, '#42204a');
    [[5, 28], [20, 26], [13, 31]].forEach(([x, y]) => layer.rect(x, y, 1, 2, '#ffd45c'));
  };
  const drawOutside = (layer) => {
    drawEvening(layer);
    drawGlow(layer, 66, 25, 26, '255, 230, 140', 0.08);
    fillDisc(layer, 66, 25, 15, '#ffeaa0');
    drawHills(layer, '#8a3c5c', '#c0605c', [[14, 29, 34], [88, 32, 26]], 46);
    layer.rect(0, 44, WIDE, 8, '#4a2a48');
    layer.rect(0, 44, WIDE, 1, '#a0584c');
    drawCastleBehind(layer);
  };
  const drawLyingCoin = (layer, x, y) => layer.outlined((part) => {
    part.rect(x + 1, y - 1, 3, 1, P.gold[4]);
    part.rect(x, y, 5, 1, P.gold[3]);
    part.rect(x + 1, y + 1, 3, 1, P.gold[1]);
  });
  const drawBird = (layer, x, y, isUp) => {
    const wing = isUp ? -1 : 1;
    layer.rect(x, y, 2, 1, '#5c2c54');
    layer.rect(x - 2, y + wing, 2, 1, '#5c2c54');
    layer.rect(x + 2, y + wing, 2, 1, '#5c2c54');
  };
  // What flies past while he rides: grass, stones, dust and now and then a coin out of his bag. turns: how often in one round.
  const drawRoad = (layer, rhythm, time, { turns = 5, isBehind, floor = 49, coins = 4 }) => {
    const WAY = 130;
    for (let i = 0; i < 9; i += 1) {
      const isBack = i % 3 !== 0;
      if (isBack !== isBehind) continue;
      const share = rhythm.phase(time, turns, i / 9 + noiseAt(i, 5) * 0.05);
      const x = WIDE + 16 - share * WAY;
      const y = isBack ? 45 + (i % 2) : 51;
      const long = 3 + Math.floor(noiseAt(i, 6) * 6);
      layer.rect(x, y, long, 1, i % 2 === 0 ? '#6e3e58' : '#35203c');
      if (isBack && i % 2 === 0) [0, 2, 4].forEach((right) => layer.rect(x + right, y - 2, 1, 2, '#7a4a50'));
    }
    if (!isBehind) return;
    for (let i = 0; i < coins; i += 1) { // it jumps out of the bag, and the road takes it away
      const age = rhythm.phase(time, 1, i / coins) * rhythm.loop;
      const falls = clamp(age / 0.4, 0, 1);
      const speed = (WAY * turns) / rhythm.loop;
      const x = 40 - falls * 8 - Math.max(0, age - 0.4) * speed;
      if (x < -8) continue;
      if (falls < 1) putCoin(layer, x, between(35, floor - 3, falls * falls) - arch(falls) * 3, age * 5);
      else drawLyingCoin(layer, Math.round(x), floor);
    }
  };
  const drawHoofDust = (layer, x, floor, phase) => {
    for (let i = 0; i < 5; i += 1) {
      const share = (((phase + i / 5) % 1) + 1) % 1;
      const size = share < 0.4 ? 3 : 2;
      if (share > 0.85) continue;
      layer.rect(x - 14 - share * 20 - i, floor - 1 - share * (2 + i), size, size - 1, '#c88a70');
    }
  };
  const GALLOPS = 14;
  const ridingLife = (rhythm, { has = 'purse', coins = 4, hasDust = true } = {}) => (layer, time) => {
    const phase = rhythm.phase(time, GALLOPS);
    const shine = rhythm.wave(time, 2) > 0 ? 17 : 16;
    const birds = rhythm.phase(time);
    for (let i = 0; i < 2; i += 1) drawBird(layer, Math.round(104 - birds * 116 + i * 7), 9 + i * 3 + Math.round(rhythm.wave(time, 2)), rhythm.wave(time, 12, i * 0.3) > 0);
    drawRoad(layer, rhythm, time, { isBehind: true, coins });
    if (hasDust) drawHoofDust(layer, 54, 49, rhythm.phase(time, GALLOPS / 2));
    const sway = Math.round(rhythm.wave(time, 2) * 1.5);
    putHorseman(layer, 54 + sway, 49, { phase, has: rhythm.isNow(time, 2, 0.3, 0.16) ? `${has} shut` : has });
    drawRoad(layer, rhythm, time, { isBehind: false });
    return shine;
  };

  // ---- 1. the picture of today, alive
  const usual = {
    intro: 0,
    loop: 7,
    make() {
      const rhythm = { ...rhythmOf(usual), loop: usual.loop };
      const place = drawnOnce((layer) => (drawOutside(layer)));
      const drawLife = ridingLife(rhythm);
      return (layer, time) => {
        layer.stamp(place);
        drawLife(layer, time);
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

  MOVING_PICTURES['macs-bad'] = usual;
}
