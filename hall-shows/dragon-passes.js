// A dragon flies past the windows, once. The knight who has just promised to fight it looks back, and his head follows it.
{
  const FLY_Y = 24; // squares of the hall
  const BEAT_LENGTH = 0.52;
  // One step lighter than the ramps of the game, because the shade of the hall lies over the windows, too.
  const SKIN = [...PALETTE.green.slice(1), '#d3f3a4'];
  const WING = [...PALETTE.orange.slice(1), '#ffe08c'];
  const BELLY = [...PALETTE.gold.slice(1), '#fff9c8'];
  const HORN = PALETTE.plaster;

  // ---- brushes
  const fillTriangle = (layer, points, color) => {
    const heights = points.map(([, y]) => y);
    for (let y = Math.floor(Math.min(...heights)); y < Math.max(...heights); y += 1) {
      const [left, right] = layer.crossingsAt(points, y + 0.5);
      if (right === undefined) continue;
      layer.rect(left, y, Math.max(1, Math.round(right) - Math.round(left)), 1, color);
    }
  };
  // Between the points of a profile [[x, y], ...].
  const heightOn = (profile, x) => {
    const next = profile.findIndex(([pointX]) => pointX >= x);
    if (next <= 0) return profile[next === 0 ? 0 : profile.length - 1][1];
    const [fromX, fromY] = profile[next - 1];
    const [toX, toY] = profile[next];
    const share = smooth((x - fromX) / (toX - fromX));
    return fromY + (toY - fromY) * share;
  };
  const isScale = (x, y) => {
    const row = Math.floor(y / 3);
    const column = (x + (row % 2) * 3) % 6;
    return y % 3 === 0 ? column > 0 && column < 4 : y % 3 === 2 && (column === 0 || column === 4);
  };

  // ---- the whole dragon, it flies to the left
  const BODY = { width: 196, height: 64, slice: 4 };
  const MIDDLE_LINE = [[24, 24], [44, 21], [66, 27], [90, 31], [118, 29], [150, 23], [190, 31]];
  const THICKNESS = [[24, 8], [44, 9], [66, 13], [90, 15], [112, 11], [140, 6], [176, 2], [190, 1]];

  const drawBodyLine = (part) => {
    for (let x = 48; x < 176; x += 9) { // the spikes on the back
      const top = heightOn(MIDDLE_LINE, x) - heightOn(THICKNESS, x);
      const high = Math.max(2, 7 - Math.abs(x - 84) * 0.045);
      fillTriangle(part, [[x - 3, top + 2], [x + 5, top + 2], [x + 5, top - high]], WING[3]);
      part.rect(x + 4, top - high + 1, 1, high, WING[2]);
    }
    for (let x = 22; x < 188; x += 1) {
      const middle = heightOn(MIDDLE_LINE, x);
      const thick = heightOn(THICKNESS, x);
      for (let y = Math.round(middle - thick); y < middle + thick; y += 1) {
        const down = (y - middle) / thick;
        const isBelly = down > 0.38 && thick > 3;
        const bellyTone = x % 5 === 0 ? 1 : down > 0.8 ? 2 : 3;
        const skinTone = down < -0.66 ? 4 : down < 0.1 ? 3 : 2;
        const scaled = isScale(x, y) ? Math.max(1, skinTone - 1) : skinTone;
        part.dot(x, y, isBelly ? BELLY[bellyTone] : SKIN[scaled]);
      }
    }
  };
  const drawTailEnd = (part) => {
    fillTriangle(part, [[178, 30], [188, 20], [195, 34]], WING[3]);
    fillTriangle(part, [[180, 31], [195, 33], [184, 43]], WING[2]);
  };
  const drawLeg = (part, x, y) => {
    part.blob(x, y, 7, 6, SKIN, -0.05);
    part.rect(x + 3, y + 4, 9, 4, SKIN[2]);
    [0, 3, 6].forEach((claw) => part.rect(x + 5 + claw, y + 8, 2, 2, HORN[4]));
  };
  // From the nose to the eye and the horns.
  const HEAD_TOP = [[2, 17], [5, 13], [9, 14], [15, 13], [20, 8], [26, 6], [32, 9], [38, 14]];
  const drawDragonHead = (part) => {
    part.line(27, 8, 43, 1, HORN[3]);
    part.line(27, 9, 42, 3, HORN[2]);
    part.line(27, 10, 40, 5, HORN[2]);
    fillTriangle(part, [[30, 12], [44, 11], [32, 20]], WING[3]); // the fins behind the cheek
    fillTriangle(part, [[30, 17], [42, 23], [30, 26]], WING[2]);
    part.rect(5, 24, 25, 4, SKIN[2]); // the lower jaw
    part.rect(7, 28, 20, 1, SKIN[1]);
    part.rect(6, 21, 20, 3, '#4a1020');
    part.rect(10, 23, 14, 1, PALETTE.red[3]);
    for (let x = 2; x < 36; x += 1) {
      const top = Math.round(heightOn(HEAD_TOP, x));
      const bottom = x < 26 ? 21 : 27 - Math.max(0, x - 30) * 0.8;
      for (let y = top; y < bottom; y += 1) {
        const tone = y < top + 2 ? 4 : y > bottom - 3 ? 2 : 3;
        part.dot(x, y, SKIN[x > 24 && isScale(x, y) ? tone - 1 : tone]);
      }
    }
    [4, 9, 14, 19].forEach((x) => { part.rect(x, 21, 2, 2, PALETTE.white[4]); part.dot(x, 23, PALETTE.white[3]); });
    [7, 12, 17].forEach((x) => part.dot(x, 23, PALETTE.white[3]));
    part.rect(4, 15, 2, 2, SKIN[0]); // the nostril
    part.rect(18, 11, 7, 5, BELLY[3]);
    part.rect(19, 11, 4, 1, BELLY[4]);
    part.rect(20, 11, 2, 5, OUTLINE);
    part.line(16, 9, 25, 12, SKIN[0]); // the brow
    part.line(16, 10, 25, 13, SKIN[1]);
  };

  // The whole dragon is cut into slices, so that it can wave like a flag.
  const buildBodySlices = () => {
    const whole = new PixelLayer(BODY.width, BODY.height);
    whole.outlined((part) => {
      drawTailEnd(part);
      drawBodyLine(part);
      drawLeg(part, 74, 41);
      drawLeg(part, 108, 38);
    });
    const head = new PixelLayer(BODY.width, BODY.height);
    head.outlined((part) => drawDragonHead(part));
    whole.stamp(head);
    const slices = [];
    for (let x = 0; x < BODY.width; x += BODY.slice) {
      const layer = new PixelLayer(BODY.slice, BODY.height);
      layer.stamp(whole, -x, 0);
      slices.push({ layer, x });
    }
    return slices;
  };

  // Wings: the shoulder, the wrist and the ends of the fingers, for the way of a beat from above to below.
  const WING_SIZE = { width: 90, height: 100, x: 12, y: 50 };
  const WING_PLACE = { x: 70, y: 21 }; // the shoulder in the drawing of the body
  const WING_SHAPES = [
    { wrist: [6, -34], ends: [[22, -48], [44, -42], [58, -26], [56, -8], [40, 4]] },
    { wrist: [-4, -20], ends: [[24, -38], [52, -32], [66, -14], [60, 4], [40, 10]] },
    { wrist: [-6, 8], ends: [[16, 24], [40, 30], [60, 22], [62, 8], [42, 2]] },
    { wrist: [-2, 22], ends: [[14, 44], [34, 42], [50, 32], [56, 16], [42, 4]] },
  ];
  const buildWing = ({ wrist, ends }, darker) => {
    const layer = new PixelLayer(WING_SIZE.width, WING_SIZE.height);
    const place = ([x, y]) => [WING_SIZE.x + x, WING_SIZE.y + y];
    const shoulder = place([0, 0]);
    const hand = place(wrist);
    const tips = ends.map(place);
    layer.outlined((part) => {
      fillTriangle(part, [shoulder, hand, tips[tips.length - 1]], WING[3 - darker]);
      tips.slice(1).forEach((tip, i) => {
        const before = tips[i];
        const innerX = (before[0] + tip[0]) / 2 + (hand[0] - (before[0] + tip[0]) / 2) * 0.16;
        const innerY = (before[1] + tip[1]) / 2 + (hand[1] - (before[1] + tip[1]) / 2) * 0.16;
        fillTriangle(part, [hand, before, [innerX, innerY]], WING[3 - darker]);
        fillTriangle(part, [hand, [innerX, innerY], tip], WING[2 - darker]);
      });
      tips.forEach((tip) => part.line(...hand, ...tip, WING[1]));
      [0, 1, 2].forEach((thick) => part.line(shoulder[0] + thick, shoulder[1], hand[0] + thick, hand[1], SKIN[3 - darker]));
      part.rect(hand[0] - 2, hand[1] - 2, 3, 3, HORN[4]); // the thumb
    });
    return layer;
  };

  // ---- in the air
  const wingAt = (time) => {
    const share = ((time + 0.1) % BEAT_LENGTH) / BEAT_LENGTH;
    const high = 0.5 + 0.5 * Math.cos(share * 2 * Math.PI); // 1 is above
    const shape = Math.floor((1 - high) * WING_SHAPES.length);
    return clamp(shape, 0, WING_SHAPES.length - 1);
  };
  const buildFlyingDragon = () => {
    const slices = buildBodySlices();
    const wings = WING_SHAPES.map((shape) => buildWing(shape, 0));
    const farWings = WING_SHAPES.map((shape) => buildWing(shape, 1));
    // nose: where its nose is, in squares of the hall
    const draw = (painter, nose, time) => {
      const y = FLY_Y + 2 * Math.sin(time * 6);
      const wing = wingAt(time);
      const waveAt = (x) => Math.round(Math.sin(time * 9 - x * 0.045) * clamp((x - 30) / 30, 0, 5));
      const wingX = nose + WING_PLACE.x - WING_SIZE.x;
      const wingY = y + WING_PLACE.y - WING_SIZE.y + waveAt(WING_PLACE.x);
      painter.stamp(farWings[wing], wingX - 9, wingY - 2);
      slices.forEach(({ layer, x }) => {
        const left = nose + x;
        const isSeen = WINDOWS.some((window) => Math.abs(window.x - left - BODY.slice / 2) < window.width / 2 + BODY.slice);
        if (isSeen) painter.stamp(layer, left, y + waveAt(x));
      });
      painter.stamp(wings[wing], wingX, wingY);
    };
    return { draw, width: BODY.width };
  };

  // ---- the show
  const WAY = { from: 191, to: 3, seconds: 1.72 }; // its nose comes into the first window, its tail leaves the last one
  const BLINK = 0.08; // a head turns behind closed eyes, as everywhere in the game
  const SEES = 0.1;

  HALL_SHOWS['dragon-passes'] = {
    seconds: 1.8,
    make(hall) {
      const dragon = buildFlyingDragon();
      const knight = hall.first;
      const long = WAY.from - WAY.to + dragon.width;
      const noseAt = (time) => WAY.from - (long * time) / WAY.seconds;
      const passesAt = ((WAY.from + 10 - knight.x) * WAY.seconds) / long + 0.12; // its eye is just past him
      let now = 0;
      let isHeard = false;
      const plainPose = Visitor.prototype.pose;
      knight.pose = () => {
        const pose = plainPose.call(knight);
        const isLookingBack = now > SEES && now < passesAt;
        const isTurning = [SEES, passesAt].some((moment) => Math.abs(now - moment) < BLINK / 2);
        return { ...pose, headTurned: isLookingBack, eyesClosed: pose.eyesClosed || isTurning };
      };
      return {
        update(time) {
          now = time;
          if (isHeard) return;
          isHeard = true;
          sound.hiss({ from: 380, to: 120, seconds: 0.9, volume: 0.22, attack: 0.3 });
        },
        outside(painter, time) { dragon.draw(painter, noseAt(time), time); },
        end() { delete knight.pose; },
      };
    },
  };
}
