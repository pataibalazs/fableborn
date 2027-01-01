// Bridget Again has married once more: the cake with seven floors, five times.
{
  const TAU = Math.PI * 2;
  // How far something is between two moments, from 0 to 1.
  const shareOf = (time, from, to) => clamp((time - from) / (to - from), 0, 1);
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

  const { purple, wood, gold, white, red, pink, green, roof, black, skin, stone} = PALETTE;
  const { figure, headOf, dots, paint } = LOOK_TOOLS;
  const FLOOR = 47;

  // ---- the bride, as in cast/today-looks.js, but her veil and her arm move
  const BOUQUET = ['.r.p.', 'rprpr', 'prprp', '.ggg.', '..g..'];
  const BOUQUET_COLORS = { r: red[3], p: pink[4], g: green[3] };
  const drawVeil = (brush, blown) => {
    brush(-3, -1, 7, 19, white[2]);
    brush(-3, -1, 1, 19, white[3]);
    brush(-4 - Math.ceil(blown / 2), 10, 5, 8, white[2]);
    brush(-5 - blown, 16, 6 + blown, 7 - blown, white[2]);
    brush(-5 - blown, 16, 1, 6 - blown, white[3]);
  };
  const drawGown = (brush) => {
    brush(5, 9, 2, 2, skin[2]);
    brush(3, 10, 6, 2, skin[3]);
    brush(8, 10, 1, 2, skin[2]);
    brush(3, 12, 6, 3, white[3]);
    brush(8, 12, 1, 3, white[2]);
    dots(brush, [[5, 11], [3, 11], [8, 11]], white[3]);
    brush(4, 15, 4, 1, gold[3]);
    brush(2, 11, 1, 5, skin[3]);
    for (let y = 16; y < 24; y += 1) {
      const spread = Math.round(((y - 15) / 8) * 4 + (y > 16 ? 1 : 0));
      const from = 4 - spread;
      const width = 4 + spread * 2;
      const shade = 2 + Math.floor(spread / 2);
      brush(from, y, width, 1, white[3]);
      brush(from + width - shade, y, shade, 1, white[2]);
      brush(from + 1, y, 1, 1, white[4]);
      brush(6, y, 1, 1, white[2]);
    }
  };
  const drawRedHair = (brush) => {
    brush(2, -1, 7, 2, roof[3]);
    brush(1, 0, 9, 2, roof[3]);
    brush(3, -1, 4, 1, roof[4]);
    brush(1, 2, 2, 7, roof[3]);
    brush(9, 1, 2, 4, roof[2]);
    brush(3, 2, 2, 1, roof[3]);
  };
  const drawSmallCrown = (brush) => {
    brush(3, -2, 7, 1, gold[3]);
    dots(brush, [[3, -3], [5, -3], [8, -3], [6, -4]], gold[3]);
    dots(brush, [[6, -3]], red[3]);
  };
  const BRIDE_ARMS = {
    flowers: (brush) => {
      brush(9, 11, 1, 3, skin[2]);
      brush(10, 13, 2, 1, skin[3]);
      paint(brush, BOUQUET, BOUQUET_COLORS, 9, 9);
    },
    nose: (brush) => { // she smells them
      brush(9, 11, 1, 3, skin[2]);
      brush(10, 11, 2, 2, skin[3]);
      paint(brush, BOUQUET, BOUQUET_COLORS, 9, 6);
    },
    hammerUp: (brush) => {
      brush(9, 10, 3, 2, skin[2]);
      brush(11, 6, 2, 5, skin[3]);
      brush(12, 1, 1, 6, wood[3]);
      brush(10, 0, 5, 2, stone[3]);
    },
    hammerDown: (brush) => {
      brush(9, 10, 5, 2, skin[3]);
      brush(13, 9, 1, 1, skin[3]);
      brush(13, 8, 6, 1, wood[3]);
      brush(18, 6, 2, 5, stone[3]);
    },
  };
  const brideLook = (arm, blown) => {
    const look = figure((brush, pose) => {
      drawVeil(brush, blown);
      drawGown(brush);
      headOf(brush, pose, { skin: SKIN_TONES.light, lips: red[2], lashes: true, chin: 4 });
      dots(brush, [[4, 6], [9, 6]], pink[3]);
      if (pose.winking) brush(8, 4, 1, 1, skin[3]);
      drawRedHair(brush);
      drawSmallCrown(brush);
      BRIDE_ARMS[arm](brush);
    });
    return { ...look, id: `brigi-bride-${arm}-${blown}` };
  };
  const makeBride = (isFlipped = false) => {
    const actors = new Map();
    return (layer, x, floor, { arm = 'flowers', blown = 0, ...pose } = {}) => {
      const name = `${arm} ${blown}`;
      if (!actors.has(name)) actors.set(name, actorOf(brideLook(arm, blown), isFlipped));
      const actor = actors.get(name);
      actor(layer, x, floor, pose);
    };
  };

  // ---- the groom of today and the earlier ones
  const drawShirt = (brush) => {
    brush(4, 10, 3, 6, white[4]);
    brush(4, 10, 3, 1, red[2]);
  };
  const drawArmAtCollar = (brush) => {
    brush(10, 11, 2, 3, black[2]);
    brush(8, 11, 3, 2, black[3]);
    brush(7, 10, 2, 2, skin[3]);
  };
  const GROOM = { hair: 'brown', top: 'black', legs: 'black' };
  const groomLook = (name, extra = {}) => ({ ...GROOM, id: `brigi-groom-${name}`, front: drawShirt, ...extra });
  const tugsAtCollar = { raised: 'right', front: (brush) => { drawShirt(brush); drawArmAtCollar(brush); } };
  const makeGroom = () => {
    const actors = {
      down: actorOf(groomLook('bare'), true),
      collar: actorOf(groomLook('collar', tugsAtCollar), true),
    };
    const hat = thingOf(26, 20, (part) => HATS.tall(gridBrush(part, 7, 10, true)));
    return (layer, x, floor, { arm = 'down', hatUp = 0, hatAside = 0, ...pose } = {}) => {
      const { sink = 0, nod = 0, lift = 0, lean = 0 } = pose;
      actors[arm](layer, x, floor, pose);
      const headTop = floor - 24 + Math.round(sink) + Math.round(nod) - Math.round(lift);
      layer.stamp(hat, x - 13 + Math.round(lean) + hatAside, headTop - 10 - hatUp);
    };
  };

  // ---- the room
  const CANDLE_XS = [22, 74];
  const drawRoom = (layer) => {
    drawEveningRoom(layer, [purple[0], purple[1]]);
    CANDLE_XS.forEach((x) => layer.outlined((part) => {
      part.rect(x - 2, 13, 5, 2, gold[2]);
      part.rect(x, 9, 1, 4, white[4]);
    }));
  };
  const FLAMES = [
    [[1, 1, 1, 3]],
    [[1, 2, 1, 2], [2, 1, 1, 1]],
    [[1, 1, 1, 3], [1, 0, 1, 1]],
    [[1, 2, 1, 2], [0, 1, 1, 1]],
  ];
  const drawnFlames = () => FLAMES.map((rects) => thingOf(5, 6, (part) => rects.forEach(([x, y, wide, tall]) => part.rect(x + 1, y + 1, wide, tall, gold[4]))));
  const drawCandleLight = (layer, flames, time, loop, { size = 1 } = {}) => CANDLE_XS.forEach((x, i) => {
    if (size <= 0) return;
    const isBrighter = swing(time, loop / (4 + i), i * 0.4) > 0.3;
    const flicker = swing(time, loop / (11 + i * 2), i * 0.4) + swing(time, loop / 17, i * 0.2);
    const radius = Math.round(11 * size + (isBrighter ? 1 : 0));
    const shape = flicker > 1 ? 2 : flicker > 0.4 ? 1 : flicker < -0.8 ? 3 : 0;
    drawGlow(layer, x, 9, radius);
    layer.stamp(flames[shape], x - 2, 4);
  });
  const drawTable = (layer) => layer.outlined((part) => {
    part.rect(33, 43, 30, 2, wood[4]);
    [36, 57].forEach((x) => part.rect(x, 45, 3, 5, wood[2]));
  });

  // ---- the cake, floor by floor. places[row] = [aside, up, squash]; whoever has no place is not there yet.
  const CAKE = { x: 48, floor: 43, floors: 7, tall: 5 };
  const drawCakeFloor = (part, row, [aside, up, squash = 0]) => {
    const half = 13 - row * 1.5 + squash;
    const tall = CAKE.tall - squash;
    const y = CAKE.floor - CAKE.tall * (row + 1) - up + squash;
    const x = CAKE.x + aside;
    part.rect(x - half, y, half * 2, tall, white[3]);
    part.rect(x + half - 3, y, 3, tall, white[1]);
    part.rect(x - half, y, half * 2, 1, pink[3]);
    for (let left = -half + 1; left < half - 1; left += 3) part.rect(x + left, y + 1, 1, 1, pink[3]);
  };
  const drawCherry = (part, [aside, up]) => part.rect(CAKE.x - 1 + aside, CAKE.floor - 38 - up, 3, 3, red[3]);
  const drawCake = (layer, places, cherry) => layer.outlined((part) => {
    places.forEach((place, row) => {
      if (place) drawCakeFloor(part, row, place);
    });
    if (cherry) drawCherry(part, cherry);
  });
  const stillPlaces = () => Array.from({ length: CAKE.floors }, () => [0, 0]);
  const drawGlint = (layer, time, loop) => {
    const share = shareOf((time % loop) / loop, 0.1, 0.35);
    if (share <= 0 || share >= 1) return;
    const row = Math.floor(share * 7);
    const x = CAKE.x - 11 + Math.floor(row * 1.5);
    const y = CAKE.floor - 3 - row * 5;
    const isBig = (share * 7) % 1 < 0.6;
    layer.dot(x, y, white[4]);
    if (!isBig) return;
    layer.dot(x - 1, y, gold[4]);
    layer.dot(x + 1, y, gold[4]);
    layer.dot(x, y - 1, gold[4]);
    layer.dot(x, y + 1, gold[4]);
  };

  // ---- the two of them on a quiet evening
  const BRIDE = { x: 17, floor: FLOOR };
  const GROOM_PLACE = { x: 80, floor: FLOOR };
  const CALM = 6; // seconds
  const calmBride = (time) => {
    const isSmelling = isBetween(time, 2.2, 3.5);
    const wave = swing(time, CALM / 2, 0.2);
    const blown = wave > 0.75 ? 2 : wave > 0 ? 1 : 0;
    if (isSmelling) return { arm: 'nose', nod: 1, eyesClosed: time > 2.45, blown };
    return { eyesClosed: isBlinkAt(time, [0.9, 4.6]), blown };
  };
  const calmGroom = (time) => {
    const isTugging = isBetween(time, 4, 5);
    if (isTugging) return { arm: 'collar', smiling: true };
    return { smiling: true, eyesClosed: isBlinkAt(time, [0.5, 3.1, 5.5]) };
  };

  // 1 ---- everything lives
  const usual = {
    intro: 0,
    loop: CALM,
    make() {
      const room = drawnOnce(drawRoom);
      const table = drawnOnce(drawTable);
      const cake = drawnOnce((layer) => drawCake(layer, stillPlaces(), [0, 0]));
      const flames = drawnFlames();
      const bride = makeBride();
      const groom = makeGroom();
      return (layer, time) => {
        layer.stamp(room);
        drawCandleLight(layer, flames, time, CALM);
        bride(layer, BRIDE.x, BRIDE.floor, calmBride(time));
        groom(layer, GROOM_PLACE.x, GROOM_PLACE.floor, calmGroom(time));
        layer.stamp(table);
        layer.stamp(cake);
        drawGlint(layer, time, CALM);
      };
    },
  };
  const PETAL_COUNT = 16;
  const PETAL_TONES = [pink[3], pink[4], red[3], white[4]];
  Array.from({ length: PETAL_COUNT }, (petal, i) => ({
    x: noiseAt(i, 21) * 96, start: noiseAt(i, 22), wide: 2 + noiseAt(i, 23) * 5, rounds: 1 + (i % 2), color: PETAL_TONES[i % 4],
  }));

  MOVING_PICTURES['bridget-again-yes'] = usual;
}
