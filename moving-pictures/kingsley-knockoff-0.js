// Kingsley Knockoff has told the town, in the name of the king, that their hats are ugly: tomatoes and eggs, five times.
{
  const TAU = Math.PI * 2;
  // How far something is between two moments, from 0 to 1.
  const shareOf = (time, from, to) => clamp((time - from) / (to - from), 0, 1);
  const easeOut = (share) => 1 - (1 - share) ** 3;
  // Up and down again, 1 at the top.
  const hopOf = (share) => 4 * share * (1 - share);
  // A soft to and fro between -1 and 1, one round in so many seconds.
  const swing = (time, seconds, shift = 0) => Math.sin((time / seconds + shift) * TAU);
  const isBetween = (time, from, to) => time >= from && time < to;
  const BLINK_SECONDS = 0.14;
  const isBlinkAt = (time, moments) => moments.some((moment) => isBetween(time, moment, moment + BLINK_SECONDS));
  const drawnOnce = (draw) => {
    const layer = new PixelLayer(DEAL_PICTURE.width, DEAL_PICTURE.height);
    draw(layer);
    return layer;
  };
  // A small thing with an outline, on a layer of its own.
  const thingOf = (wide, tall, draw) => {
    const thing = new PixelLayer(wide, tall);
    thing.outlined(draw);
    return thing;
  };
  // Somebody whose legs, body and head move on their own. Every pose is drawn only once.
  const actorOf = (look, isFlipped = false) => {
    const known = new Map();
    const partsFor = (pose) => {
      const name = JSON.stringify(pose);
      if (!known.has(name)) {
        const wholePose = { ...STANDING, ...pose };
        const parts = personSprite(look, wholePose, isFlipped, 1);
        known.set(name, parts);
        forgetDrawings(look);
      }
      return known.get(name);
    };
    return (layer, x, floor, { lift = 0, sink = 0, nod = 0, lean = 0, ...pose } = {}) => {
      const { legs, body, head } = partsFor(pose);
      const left = Math.round(x) - SPRITE.footX;
      const top = Math.round(floor - lift) - SPRITE.footY;
      const bodyTop = top + Math.round(sink);
      const rise = Math.max(0, -Math.round(sink) - Math.min(0, Math.round(nod)));
      for (let row = rise; row >= 0; row -= 1) layer.stamp(legs, left, top - row); // no gap above the feet
      layer.stamp(body, left + Math.round(lean / 2), bodyTop);
      layer.stamp(head, left + Math.round(lean), bodyTop + Math.round(nod));
    };
  };
  // The sky of drawEveningOutside() without its stars, because they twinkle here.
  const drawDarkSky = (layer) => {
    const { width, height } = DEAL_PICTURE;
    const { blue } = PALETTE;
    layer.rect(0, 0, width, 18, blue[0]);
    layer.rect(0, 18, width, 14, '#24296b');
    layer.rect(0, 32, width, height, blue[1]);
  };
  const STAR_COUNT = 26;
  const drawStars = (layer, time, loop) => {
    const { white } = PALETTE;
    for (let i = 0; i < STAR_COUNT; i += 1) {
      const x = Math.floor(noiseAt(i, 3) * DEAL_PICTURE.width);
      const y = Math.floor(noiseAt(i, 4) * 26);
      const isBright = i % 4 === 0;
      const rounds = 1 + (i % 3);
      const light = swing(time, loop / rounds, noiseAt(i, 5));
      const tones = isBright ? [white[1], white[4], white[4]] : ['#4a4a86', white[0], white[1]];
      const tone = light < -0.7 ? 0 : light > 0.85 ? 2 : 1;
      layer.dot(x, y, tones[tone]);
    }
  };

  const { red, white, gold, green, skin, grass} = PALETTE;
  const { figure, paint } = LOOK_TOOLS;
  const GROUND = 48;
  const EGG = [white[4], gold[3]];
  const TOMATO = [red[3], red[4]];

  // ---- Kingsley, as in cast/today-looks.js, but he can talk and point with his arm
  const KING_ROWS_ABOVE = 19;
  const KING_LEGS_AND_ROBE = [
    '.QPpPPPCCCCCPpPp..', '.QPpbbbbbggbbpPp..', '.WWpPPPCCCCCPpWWw.', '.SSpPPPCCCCCPpSS..', '.SSPQPPCCCCCPPpS..', '...PQPPCCCCCPPp...',
    '...PQPPCCCCCPPp...', '...PQPPCCCCCPPp...', '...PQPPpCCCCPPp...', '..PPQPPpCCCCPPPp..', '..PPQPPpCCCCPPPp..', '..WWWWWWWWWWWWWw..',
    '..WkWWWkWWWkWWWw..', '....KKKK..KKKK....', '....KKKK..KKKK....', '....KKKKK.KKKKK...',
  ];
  const KINGSLEY_ROWS = [...KING_ROWS.slice(0, KING_ROWS_ABOVE), ...KING_LEGS_AND_ROBE];
  const KINGSLEY_TALL = KINGSLEY_ROWS.length;
  const HIS_ARM_ROWS = [18, 24];
  const SPLATS = [{ x: 0, y: 23, tones: EGG }, { x: 6, y: 20, tones: TOMATO }, { x: 10, y: 27, tones: EGG }];
  const drawOutstretchedArm = (brush, up) => {
    const y = 19 - up;
    brush(10, 18, 3, 4, red[2]);
    brush(12, y, 4, 3, red[2]);
    brush(12, y, 4, 1, red[3]);
    brush(16, y - 1, 2, 5, white[4]);
    brush(18, y, 3, 2, skin[3]);
  };
  const drawWavingArm = (brush, aside) => {
    brush(10, 17, 4, 4, red[2]);
    brush(12 + aside, 11, 3, 8, red[2]);
    brush(11 + aside, 9, 5, 2, white[4]);
    brush(12 + aside, 6, 3, 3, skin[3]);
  };
  const kingsleyLook = ({ splats = 0, arm = 'down' }) => {
    const look = figure((brush, pose) => {
      const rows = KINGSLEY_ROWS.map((row, y) => {
        const hasArm = y >= HIS_ARM_ROWS[0] && y < HIS_ARM_ROWS[1];
        const isCut = hasArm && arm !== 'down';
        const armless = isCut ? `${row.slice(0, 14)}....` : row;
        return pose.eyesClosed ? armless.replaceAll('E', 'S') : armless;
      });
      if (pose.mouthOpen) rows[12] = '....hHHHHrrHHh....';
      if (pose.smiling) rows[10] = '...HHHHHrHHrHh....';
      paint(brush, rows, kingColors(), -3, 0);
      if (arm === 'point') drawOutstretchedArm(brush, 0);
      if (arm === 'pointUp') drawOutstretchedArm(brush, 3);
      if (arm === 'wave') drawWavingArm(brush, 0);
      if (arm === 'waveBack') drawWavingArm(brush, 2);
      SPLATS.slice(0, splats).forEach(({ x, y, tones }) => splatOf({ rect: brush }, x, y, tones));
    }, KINGSLEY_TALL - 24);
    return { ...look, id: `kalap-kingsley-${splats}-${arm}` };
  };
  const makeKingsley = () => {
    const actors = new Map();
    return (layer, x, floor, { splats = 3, arm = 'down', ...pose } = {}) => {
      const name = `${splats} ${arm}`;
      if (!actors.has(name)) actors.set(name, actorOf(kingsleyLook({ splats, arm })));
      const actor = actors.get(name);
      actor(layer, x, floor, pose);
    };
  };

  // ---- the people with the hats. Everybody looks to the left.
  const { redhead, woman, strong } = CROSS_PEOPLE;
  const sleeveOf = (person) => PALETTE[person.top];
  const fingersOf = (person) => SKIN_TONES[person.skin ?? 'light'][3];
  const drawTomatoInHand = (brush, x, y) => {
    brush(x, y, 3, 3, red[3]);
    brush(x, y, 1, 1, red[4]);
    brush(x + 1, y - 1, 1, 1, green[3]);
  };
  const drawEggInHand = (brush, x, y) => {
    brush(x, y, 3, 3, white[4]);
    brush(x + 2, y + 1, 1, 2, white[1]);
  };
  // Poses of the arm: out with the thing, far back before the throw, and forward and empty after it, and a fist that is shaken.
  const armPoses = (person, drawThing) => {
    const cloth = sleeveOf(person);
    const hand = fingersOf(person);
    return {
      ready: (brush) => {
        drawThing(brush, 14, 9);
        brush(10, 12, 4, 2, cloth[2]);
        brush(10, 14, 4, 1, cloth[1]);
        brush(14, 12, 2, 2, hand);
      },
      back: (brush) => {
        drawThing(brush, -7, 5);
        brush(-3, 11, 4, 3, cloth[3]);
        brush(-5, 9, 3, 4, cloth[3]);
        brush(-5, 7, 2, 2, hand);
      },
      thrown: (brush) => {
        brush(10, 12, 4, 2, cloth[3]);
        brush(12, 13, 4, 2, cloth[2]);
        brush(16, 14, 2, 2, hand);
      },
      empty: (brush) => {
        brush(10, 12, 4, 2, cloth[2]);
        brush(10, 14, 4, 1, cloth[1]);
        brush(14, 12, 2, 2, hand);
      },
      fistLow: (brush) => {
        brush(10, 12, 3, 3, cloth[2]);
        brush(12, 9, 2, 4, cloth[2]);
        brush(12, 6, 3, 3, hand);
      },
      fistHigh: (brush) => {
        brush(10, 11, 3, 3, cloth[2]);
        brush(12, 7, 2, 5, cloth[2]);
        brush(12, 4, 3, 3, hand);
      },
    };
  };
  const makeTownsman = (person, drawThing, { isCalm = false, hasHat = true } = {}) => {
    const poses = armPoses(person, drawThing);
    const dressed = {
      ...person,
      face: isCalm ? undefined : person.face,
      hat: hasHat ? person.hat : null,
      id: `${person.id}-${isCalm ? 'calm' : 'cross'}-${hasHat ? 'hat' : 'bare'}`,
    };
    const actors = { down: actorOf(dressed, true) };
    Object.entries(poses).forEach(([name, front]) => {
      const raised = name === 'back' ? 'left' : 'right';
      const look = { ...dressed, id: `${dressed.id}-${name}`, raised, front };
      actors[name] = actorOf(look, true);
    });
    return (layer, x, { arm = 'down', floor = GROUND, ...pose } = {}) => actors[arm](layer, x, floor, pose);
  };
  const PLACES = { redhead: 53, woman: 70, strong: 87 };

  // ---- what flies
  const drawnTomato = () => thingOf(7, 7, (part) => {
    fillDisc(part, 3, 4, 1, red[3]);
    part.rect(2, 3, 1, 1, red[4]);
    part.rect(3, 2, 1, 1, green[3]);
  });
  const drawnEgg = () => thingOf(7, 7, (part) => {
    part.rect(2, 2, 3, 4, white[4]);
    part.rect(3, 1, 1, 1, white[4]);
    part.rect(4, 3, 1, 3, white[1]);
  });
  const placeInFlight = (from, to, high, share) => {
    const x = between(from[0], to[0], share);
    const y = between(from[1], to[1], share) - hopOf(share) * high;
    return [x, y];
  };
  const drawFlight = (layer, thing, from, to, high, share) => {
    if (share <= 0 || share >= 1) return;
    const [x, y] = placeInFlight(from, to, high, share);
    layer.stamp(thing, x - 3, y - 4);
  };
  const SPLASH = [[-5, 7], [-3, 9], [3, 8], [5, 6], [0, 10], [-6, 3], [6, 3]];
  const drawSplash = (layer, x, y, share, [dark, light], size = 1) => {
    if (share <= 0 || share >= 1) return;
    SPLASH.forEach(([right, up], i) => {
      const dropX = x + right * share * size * 1.3;
      const dropY = y - up * share * size + share * share * 16 * size;
      layer.dot(dropX, dropY, i % 3 === 0 ? light : dark);
    });
  };
  const drawBox = (layer) => layer.outlined((part) => drawWoodenBox(part, 8, 41, 20, 49));
  const drawNight = (layer, time, loop) => {
    drawDarkSky(layer);
    drawStars(layer, time, loop);
    layer.rect(0, DEAL_PICTURE.ground - 5, DEAL_PICTURE.width, 20, grass[0]);
    layer.rect(0, DEAL_PICTURE.ground - 5, DEAL_PICTURE.width, 1, grass[1]);
  };

  // ---- the quarrel goes on: one round of it lasts six seconds. His tomato jumps back from the box, and he picks it up again.
  const ROUND = 6;
  const KINGSLEY = { x: 18, floor: 41 };
  const makeQuarrel = () => {
    const kingsley = makeKingsley();
    const thrower = makeTownsman(redhead, drawTomatoInHand);
    const lady = makeTownsman(woman, drawEggInHand);
    const giant = makeTownsman(strong, drawEggInHand);
    const tomato = drawnTomato();
    const egg = drawnEgg();
    const box = drawnOnce(drawBox);
    const throwerPose = (time) => {
      const eyesClosed = isBlinkAt(time, [0.25, 2.9, 5.4]);
      if (time < 0.5) return { arm: 'ready', eyesClosed };
      if (time < 0.95) return { arm: 'back', lean: 1, eyesClosed };
      if (time < 1.25) return { arm: 'thrown', lean: -2, sink: 1 };
      if (time < 3.2) return { arm: 'empty', eyesClosed };
      if (time < 3.8) return { arm: 'empty', sink: 3, nod: 2, lean: -1 };
      return { arm: 'ready', eyesClosed };
    };
    const ladyPose = (time) => {
      const eyesClosed = isBlinkAt(time, [1.3, 2.2]);
      if (isBetween(time, 3.1, 3.7)) return { arm: 'ready' };
      if (isBetween(time, 3.7, 4.1)) return { arm: 'back', lean: 1 };
      if (isBetween(time, 4.1, 4.4)) return { arm: 'thrown', lean: -2, sink: 1 };
      return { eyesClosed };
    };
    const giantPose = (time) => {
      const isAngry = isBetween(time, 1.7, 2.9) || isBetween(time, 4.7, 5.7);
      const isUp = Math.floor(time * 5) % 2 === 0;
      if (isAngry) return { arm: isUp ? 'fistHigh' : 'fistLow', mouthOpen: isUp };
      return { eyesClosed: isBlinkAt(time, [0.8, 3.6]) };
    };
    const kingsleyPose = (time) => {
      const isTalking = isBetween(time, 2, 3.5) || isBetween(time, 5, 5.8);
      const isMouthOpen = isTalking && Math.floor(time * 6) % 2 === 0;
      if (isBetween(time, 1.5, 1.8)) return { sink: 0, lift: Math.round(hopOf(shareOf(time, 1.5, 1.8)) * 3), eyesClosed: true };
      if (isBetween(time, 4.25, 4.85)) return { sink: 4, eyesClosed: time > 4.4 };
      if (isTalking) return { arm: isMouthOpen ? 'pointUp' : 'point', mouthOpen: isMouthOpen };
      return { eyesClosed: isBlinkAt(time, [0.7, 3.9]) };
    };
    const rollingPlace = (time) => {
      const back = shareOf(time, 1.6, 2.1);
      if (back < 1) return placeInFlight([29, 42], [37, 47], 7, back);
      const roll = easeOut(shareOf(time, 2.1, 3.1));
      const hop = hopOf(shareOf(time, 2.1, 2.35)) * 2;
      return [between(37, 43, roll), 47 - hop];
    };
    return (layer, time) => {
      layer.stamp(box);
      kingsley(layer, KINGSLEY.x, KINGSLEY.floor, kingsleyPose(time));
      giant(layer, PLACES.strong, giantPose(time));
      lady(layer, PLACES.woman, ladyPose(time));
      thrower(layer, PLACES.redhead, throwerPose(time));
      drawFlight(layer, tomato, [46, 30], [29, 42], 13, shareOf(time, 0.95, 1.6));
      drawFlight(layer, egg, [62, 30], [-5, 12], 16, shareOf(time, 4.1, 5));
      drawSplash(layer, 29, 42, shareOf(time, 1.58, 2), TOMATO, 0.7);
      if (!isBetween(time, 1.6, 3.5)) return;
      const [x, y] = rollingPlace(time);
      layer.stamp(tomato, x - 3, y - 4);
    };
  };

  // 1 ---- everything lives
  const usual = {
    intro: 0,
    loop: ROUND,
    make() {
      const drawQuarrel = makeQuarrel();
      return (layer, time) => {
        drawNight(layer, time, ROUND);
        drawQuarrel(layer, time);
      };
    },
  };
  Array.from({ length: 18 }, (drop, i) => {
    const angle = (i / 18) * TAU;
    const force = 20 + noiseAt(i, 3) * 26;
    return { right: Math.cos(angle) * force, down: Math.sin(angle) * force * 0.8 - 12, size: 1 + Math.floor(noiseAt(i, 4) * 3) };
  });

  MOVING_PICTURES['kingsley-knockoff-0'] = usual;
}
