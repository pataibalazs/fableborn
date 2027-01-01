// A white dove glides in, lands on Brother Gabriel's shoulder and folds its wings. He turns his head to it and smiles.
// It stays there and leaves the hall with him.
{
  const TIMES = { seconds: 1.75, arrive: 1, settle: 1.13, fold: 1.24, look: 0.8, blink: 1.36, tilt: 1.42 };
  const SHOULDER = { x: 7, y: -14.5 }; // from his feet; to the side where he does not look
  const START = { x: 92, y: -70 }; // from his feet
  const WHITE = { W: '#ffffff', w: PALETTE.white[2], v: PALETTE.white[1], X: OUTLINE, o: PALETTE.orange[3], p: PALETTE.red[3] };
  const SIZE = { width: 20, height: 22, footX: 9, footY: 18 };

  // ---- the dove looks to the left; the letters are white, its shade, and the shade of the feathers
  const BODIES = {
    flying: { x: 2, y: 10, rows: ['.WWW.........', 'WXWWWWW......', 'oWWWWWWWWw.vv', '.WWWWWWWwwwvv', '..wWWWwwwv.vv', '....wwww.....'] },
    landing: { x: 4, y: 8, rows: ['.WWW......', 'WXWWW.....', 'oWWWWW....', '.WWWWWw...', '.WWWWWww..', '..WWWwwvv.', '...wwwvvvv', '...p.p.vvv'] },
    sitting: { x: 4, y: 9, rows: ['.WWW......', 'WXWWW.....', 'oWWWW.....', '.WWWWww...', '.WWWWwwwv.', '..WWWWwwvv', '...wwww.vv', '...p.p....'] },
    asking: { x: 4, y: 9, rows: ['..WWW.....', '.WXWW.....', '.oWWW.....', '.WWWWww...', '.WWWWwwwv.', '..WWWWwwvv', '...wwww.vv', '...p.p....'] },
  };
  const WINGS = {
    up: { x: 6, y: 1, rows: ['.....WW..', '....WWWw.', '...WWWww.', '..WWWWwv.', '.WWWWwwv.', '.WWWwwv..', 'WWWWwwv..', 'WWWwwv...', 'WWwwv....', '.Wwv.....'] },
    level: { x: 6, y: 7, rows: ['........WWWw.', '....WWWWWwwwv', '..WWWWWwwwvv.', 'WWWWWwwvv....', 'vwwwvv.......', '.vvv.........'] },
    down: { x: 5, y: 12, rows: ['WWWww....', 'WWWWwv...', '.WWWwwv..', '.WWWwwv..', '..WWwwv..', '...Wwv...'] },
    braking: { x: 7, y: 0, rows: ['.....WW...', '...WWWWw..', '..WWWWwww.', '.WWWWwwwv.', '.WWWWwwwv.', 'WWWWwwwv..', 'WWWwwwv...', 'WWWwwv....', 'WWwwv.....', '.Wwv......'] },
    halfFolded: { x: 7, y: 6, rows: ['.....WWw.', '...WWWwwv', '..WWWwwv.', '.WWWwwv..', '.WWwwv...', '.Wwwv....'] },
    folded: { x: 7, y: 12, rows: ['.wwww..', 'wwwwwv.', '.vvvvvv'] },
  };

  const drawDove = (bodyName, wingName) => {
    const layer = new PixelLayer(SIZE.width, SIZE.height);
    const pieces = [BODIES[bodyName], WINGS[wingName]];
    layer.outlined((part) => pieces.forEach(({ rows, x, y }) => part.map(rows, WHITE, x, y + 1)));
    return { left: layer, right: mirrored(layer) };
  };

  // ---- when it does what
  const BEATS = [0, 0.1, 0.19, 0.27, 0.35]; // a few beats of the wings, then it glides
  const BEAT_ROUND = ['up', 'level', 'down', 'level'];
  const wingInFlight = (time) => {
    if (time > TIMES.arrive - 0.2) return 'braking';
    if (time > 0.42) return 'level';
    const step = BEATS.filter((start) => time >= start).length - 1;
    return BEAT_ROUND[step % BEAT_ROUND.length];
  };

  // It comes in a long curve, sinks a little below the shoulder, and rises to it with open wings.
  const placeInFlight = (time) => {
    const share = shareOf(time, 0, TIMES.arrive);
    const way = 1 - (1 - share) ** 2;
    const sinking = 1 - (1 - share) ** 1.25;
    const dip = 4 * arch(shareOf(share, 0.55, 0.45));
    return { x: START.x + (SHOULDER.x - START.x) * way, y: START.y + (SHOULDER.y - START.y) * sinking + dip };
  };

  HALL_SHOWS.dove = {
    seconds: TIMES.seconds,
    make(hall) {
      const brother = hall.first;
      const inFlight = { up: drawDove('flying', 'up'), level: drawDove('flying', 'level'), down: drawDove('flying', 'down'), braking: drawDove('landing', 'braking') };
      const landed = drawDove('landing', 'braking');
      const folding = drawDove('sitting', 'halfFolded');
      const sitting = drawDove('sitting', 'folded');
      const asking = drawDove('asking', 'folded');
      let now = 0;

      const pictureOf = (time) => {
        if (time < TIMES.arrive) return inFlight[wingInFlight(time)];
        if (time < TIMES.settle) return landed;
        if (time < TIMES.fold) return folding;
        return time > TIMES.tilt ? asking : sitting;
      };

      const plainPose = Visitor.prototype.pose;
      brother.pose = () => {
        const pose = plainPose.call(brother);
        const isLooking = now >= TIMES.look && !brother.isWalking;
        const isTurning = Math.abs(now - TIMES.look) < 0.05;
        const isBlinking = now > TIMES.blink && now < TIMES.blink + 0.16;
        return { ...pose, headTurned: isLooking, smiling: true, eyesClosed: isTurning || isBlinking };
      };

      const dove = {
        isGone: () => !hall.isInHall(brother),
        get y() { return brother.y + 0.1; }, // just in front of him, also on the way out
        draw(painter) {
          const isFlying = now < TIMES.arrive;
          const lookingSide = brother.flipped ? 1 : -1;
          const { x, y } = isFlying ? placeInFlight(now) : SHOULDER;
          const sink = brother.motion().sink;
          const weight = arch(shareOf(now, TIMES.arrive, 0.2));
          const picture = pictureOf(now);
          const drawing = brother.flipped ? picture.left : picture.right;
          const footX = brother.flipped ? SIZE.footX : SIZE.width - SIZE.footX;
          painter.stamp(drawing, brother.x + x * lookingSide - footX, brother.y + y + sink + weight - SIZE.footY);
        },
      };
      hall.addActor(dove);
      [0.02, 0.2, 0.38].forEach((delay) => sound.hiss({ from: 900, to: 500, seconds: 0.1, volume: 0.05, delay }));
      sound.hiss({ from: 700, to: 400, seconds: 0.22, volume: 0.06, delay: TIMES.arrive - 0.15 });

      return {
        update(time) { now = time; },
        // It stays with him, unless it is still in the air.
        end() {
          const hasLanded = now >= TIMES.arrive;
          if (hasLanded) {
            now = TIMES.seconds;
            return;
          }
          hall.removeActor(dove);
          delete brother.pose;
        },
      };
    },
  };
}
