// The moving evening of Lord Ferdinand, when his time is over and the whole tax is ours again.
{
  const P = PALETTE;
  const WIDE = DEAL_PICTURE.width;
  const TALL = DEAL_PICTURE.height;
  const FLOOR = DEAL_PICTURE.ground;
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

  // ---- the people
  const FUR_SPOTS = [[1, 10], [4, 11], [8, 10], [11, 11], [5, 15], [4, 19]];
  const drawStaff = (brush, x, up = 0) => {
    brush(x, 3 - up, 1, 20, P.gold[2]);
    brush(x - 1, 1 - up, 3, 3, P.gold[3]);
  };
  const drawContract = (brush, x, y, tall = 11) => {
    brush(x - 1, y, 10, 2, P.plaster[3]);
    brush(x, y + 2, 8, tall - 4, P.plaster[4]);
    for (let row = y + 3; row < y + tall - 4; row += 2) brush(x + 1, row, 5, 1, P.stone[2]);
    brush(x - 1, y + tall - 2, 10, 2, P.plaster[2]);
    if (tall > 9) brush(x + 4, y + tall - 5, 3, 3, P.red[2]);
  };
  // Lord Ferdinand as he is known, in parts. arms: staff | tap | paper | reach | none, and 'tail1' for the other swing of his train.
  // face: 'feather1' for the other swing of the feather, 'nohat', 'nofeather'.
  const NOBLE_ARMS = {
    staff: (brush) => drawStaff(brush, 15),
    tap: (brush) => drawStaff(brush, 15, 2),
    paper: (brush) => drawContract(brush, 15, 7),
    reach: () => {},
    none: () => {},
  };
  const nobleLook = (arms, face) => {
    const [arm, tail = ''] = arms.split(' ');
    const swing = tail === 'tail1' ? 1 : 0;
    const isCut = tail === 'notail';
    return {
      build: 'round', hair: 'black', beard: 'black', top: 'red', legs: 'black', raised: 'right', id: `noble-${arms}-${face}`,
      back: (brush) => {
        if (!isCut) {
          brush(-9 - swing, 18, 9 + swing, 5, P.red[1]);
          brush(-9 - swing, 18 - swing, 7, 1, P.red[2]);
          brush(-10 - swing, 22, 12 + swing, 2, P.white[4]);
        }
        brush(-4, 12, 6, 11, P.red[1]);
      },
      front: (brush) => {
        brush(-3, 10, 7, 14, P.red[1]);
        brush(-3, 10, 2, 14, P.red[2]);
        brush(4, 10, 2, 14, P.white[4]);
        brush(-1, 9, 14, 3, P.white[4]);
        FUR_SPOTS.forEach(([x, y]) => brush(x, y, 1, 1, OUTLINE));
        brush(7, 13, 4, 1, P.gold[3]);
        brush(8, 14, 2, 2, P.gold[4]);
        const handY = arm === 'reach' ? 10 : 12;
        brush(11, handY, 3, 3, P.red[2]);
        NOBLE_ARMS[arm](brush);
        brush(14, handY, 3, 2, P.skin[3]);
        if (arm === 'reach') brush(17, handY, 2, 1, P.skin[3]);
      },
      face: (brush) => {
        if (face.includes('nohat')) return;
        brush(-2, 0, 16, 2, P.black[1]);
        brush(1, -3, 10, 3, P.black[1]);
        brush(1, -3, 5, 1, P.black[3]);
        brush(1, -1, 10, 1, P.gold[3]);
        if (face.includes('nofeather')) return;
        const up = face.includes('feather1') ? 1 : 0;
        brush(-4, -5 - up, 5, 4, P.white[4]);
        brush(-5 - up, -3 - up, 3, 3, P.white[2]);
      },
    };
  };
  const WORKER = TOWNSPEOPLE[0];
  // arms as in armFront; face 'feather' when he wears what the noble has lost.
  const workerLook = (arms, face) => ({
    ...WORKER, id: `noble-worker-${arms}-${face}`, raised: RAISED_ARMS.includes(arms) ? 'right' : undefined,
    front: (brush) => {
      armFront(brush, arms === 'bothUp' ? 'up' : arms, P.blue);
      if (arms !== 'bothUp') return;
      brush(-1, 10, 3, 3, P.blue[3]);
      brush(-2, 6, 2, 5, P.blue[3]);
      brush(-2, 4, 2, 2, P.skin[3]);
    },
    face: (brush) => {
      if (face.includes('sad')) {
        [[4, 4], [5, 3], [8, 3], [9, 4]].forEach(([x, y]) => brush(x, y, 1, 1, P.brown[1]));
        [4, 7].forEach((x) => brush(x, 9, 1, 1, P.skin[1]));
      }
      if (!face.includes('feather')) return;
      brush(1, -6, 3, 7, P.white[4]);
      brush(0, -5, 1, 4, P.white[4]);
      brush(3, -4, 1, 5, P.white[2]);
    },
  });

  // ---- the things
  const NOBLE_X = 78 ;
  const WORKER_X = 44;
  const HEAP = [];
  for (let row = 0; row < 4; row += 1) {
    for (let i = 0; i < 4 - row; i += 1) HEAP.push([8 + i * 5 + Math.round(row * 2.5), FLOOR - 4 - row * 4]);
  }
  const drawHeap = (layer, coins) => layer.outlined((part) => coins.forEach(([x, y]) => drawPictureCoin(part, x, y)));

  // ---- what goes on for as long as somebody reads
  const lifeOf = (rhythm) => {
    const putNoble = actorOf(nobleLook);
    const putWorker = actorOf(workerLook);
    const heap = drawnOnce((layer) => drawHeap(layer, HEAP));
    const drawNoble = (layer, time) => {
      const phase = rhythm.phase(time); // his staff stands on the floor, so only his head moves
      const isBlinking = rhythm.isNow(time, 3, 0.55, 0.14);
      { // once more he looks back at the gold, and then he lifts his nose
        const isLooking = isIn(phase, 0.45, 0.66);
        const isProud = isIn(phase, 0.68, 0.84);
        putNoble(layer, NOBLE_X, FLOOR, { arms: 'staff', isTurned: isLooking, headDrop: isProud ? -1 : 0, isBlinking: isBlinking || isProud });
        return;
      }
    };
    const drawOver = (layer, time) => {
      const phase = rhythm.phase(time);
      layer.stamp(heap);
      [[11, 44, 0.05], [25, 45, 0.2], [18, 36, 0.38], [15, 41, 0.56], [21, 41, 0.72], [13, 45, 0.9]].forEach(([x, y, at]) => {
        const share = rhythm.phase(time, 1, -at) * 11;
        if (share < 1) drawGlint(layer, x, y, share);
      });
      const isCounting = isIn(phase, 0.1, 0.34); // he looks at the gold, and it makes him hop
      const hop = isIn(phase, 0.24, 0.32) ? arch((phase - 0.24) / 0.08) * 4 : 0;
      const breath = rhythm.wave(time, 3) > 0.2 ? 1 : 0;
      putWorker(layer, WORKER_X, FLOOR, { isSmiling: true, isTurned: isCounting, lift: hop, arms: hop > 0 ? 'bothUp' : 'down', sink: hop > 0 ? 0 : breath, isBlinking: rhythm.isNow(time, 2, 0.15, 0.14) });
    };
    return (layer, time) => {
      {
        drawOver(layer, time);
        drawNoble(layer, time);
        return;
      }
    };
  };
  // The dust in the light of the evening.
  const drawDust = (layer, rhythm, time) => {
    for (let i = 0; i < 9; i += 1) {
      const share = rhythm.phase(time, 1, noiseAt(i, 1));
      const x = noiseAt(i, 2) * WIDE + rhythm.wave(time, 1, noiseAt(i, 3)) * 3;
      const y = 4 + noiseAt(i, 4) * 12 + share * 20;
      const strength = arch(share) * 0.3;
      layer.dot(x, y, `rgba(255, 226, 180, ${strength.toFixed(2)})`);
    }
  };

  // ---- 1. the picture of today, alive
  const usual = {
    intro: 0,
    loop: 7,
    make() {
      const rhythm = rhythmOf(usual);
      const room = drawnOnce((layer) => drawEveningRoom(layer));
      const drawLife = lifeOf(rhythm);
      return (layer, time) => {
        layer.stamp(room);
        drawDust(layer, rhythm, time);
        drawLife(layer, time);
      };
    },
  };

  MOVING_PICTURES['noble-good'] = usual;
}
