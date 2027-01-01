// Glitchy Glenn comes apart like a broken computer picture while he speaks: slices of him slip, his head visits the guard and the
// king, a second Glenn looks at the first one, and some blocks of the hall jump. Short bursts with quiet in between.
{
  const CYAN = '#3fe0e8';
  const MAGENTA = '#e83fc0';
  const TICK = 0.09; // seconds; a broken picture jumps, it never glides
  const FIRST_SLIP = [0.5, 0.95];
  const BEFORE_TRIP = [1.45, 1.6];
  const HEAD_ON_GUARD = [1.6, 2.4];
  const HEAD_ON_KING = [2.4, 3.1];
  const AFTER_TRIP = [3.1, 3.3];
  const SECOND_GLENN = [3.85, 4.75];
  const HALL_JUMPS = [[3.85, 4.12], [4.55, 4.75]];
  const TIDY = [4.75, 5.55]; // for once nothing is wrong with him...
  const LAST_SLIP = 5.55; // ...and then he is as always again
  const SLIPS = [FIRST_SLIP, BEFORE_TRIP, AFTER_TRIP];
  const STRIPS = [[20, 7], [27, 3], [30, 4], [34, 3], [37, 5], [42, 3], [45, 8]]; // rows of the drawing: first and count
  const SECOND_PLACE = 101;
  const NECK_ROW = 36; // the first row below his head
  // Parts of the hall, in squares, and where each of them jumps to. None of them is near the bubble.
  const BLOCKS = [
    { x: 58, y: 84, wide: 20, high: 6, right: 9, down: 0 },
    { x: 148, y: 74, wide: 26, high: 5, right: -8, down: 0 },
    { x: 96, y: 98, wide: 34, high: 6, right: 12, down: -2 },
    { x: 3, y: 76, wide: 16, high: 7, right: 6, down: 0 },
    { x: 176, y: 88, wide: 22, high: 4, right: -6, down: 3 },
    { x: 30, y: 17, wide: 22, high: 6, right: -7, down: 0 },
  ];

  const isWithin = (time, [from, to]) => time >= from && time < to;
  const isInOneOf = (time, spans) => spans.some((span) => isWithin(time, span));
  const jumpOf = (time, seed) => {
    const tick = Math.floor(time / TICK);
    const random = noiseAt(tick, seed, 3);
    return Math.round((random - 0.5) * 12);
  };

  // All the parts of somebody in one drawing, standing in the light of the speaker.
  const inOnePiece = (look, pose, flipped) => {
    const parts = personSprite(look, pose, flipped, 1);
    const lit = litParts(parts, PERSON_BEAM);
    return blankSprite((layer) => [lit.legs, lit.body, lit.head].forEach((part) => layer.stamp(part)));
  };
  const inOneColor = (drawing, color) => {
    const copy = blankSprite((layer) => layer.stamp(drawing));
    copy.context.globalCompositeOperation = 'source-in';
    copy.rect(0, 0, SPRITE.width, SPRITE.height, color);
    return copy;
  };
  const withEdges = (drawing) => ({ drawing, cyan: inOneColor(drawing, CYAN), magenta: inOneColor(drawing, MAGENTA) });

  // Only some rows of a drawing of a person whose feet are at (x, y).
  const stampStrip = (painter, { canvas }, [row, count], x, y) => {
    const left = Math.round((x - SPRITE.footX) * ROOM_SCALE);
    const top = Math.round((y - SPRITE.footY + row + CEILING_HEIGHT) * ROOM_SCALE);
    painter.context.drawImage(canvas, 0, row, SPRITE.width, count, left, top, SPRITE.width * ROOM_SCALE, count * ROOM_SCALE);
  };
  const stampWithEdges = (painter, { drawing, cyan, magenta }, strip, x, y) => {
    stampStrip(painter, cyan, strip, x - 1, y);
    stampStrip(painter, magenta, strip, x + 1, y);
    stampStrip(painter, drawing, strip, x, y);
  };
  const stampSlipping = (painter, figure, time, x, y) => {
    STRIPS.forEach((strip, index) => stampWithEdges(painter, figure, strip, x + jumpOf(time, index), y));
  };

  // What is left where his head was: some loose squares of it.
  const drawLooseSquares = (painter, time, x, y) => {
    const tick = Math.floor(time / (TICK * 2));
    const colors = [PALETTE.brown[3], CYAN, PALETTE.skin[3], MAGENTA, PALETTE.skin[3]];
    colors.forEach((color, index) => {
      const right = Math.round((noiseAt(tick, index, 5) - 0.5) * 10);
      const up = Math.round(noiseAt(tick, index, 6) * 7);
      painter.rect(x + right, y - 16 - up, 1, 1, color);
    });
  };

  HALL_SHOWS['glenn-breaks'] = {
    seconds: 6,
    sounds: ['shimmer'],
    make(hall) {
      const { first, guard, king, hasGuard } = hall;
      const tripBegins = hasGuard ? HEAD_ON_GUARD[0] : HEAD_ON_KING[0]; // a small kingdom has no guard, then his head only visits the king
      const usual = first.look;
      const tidy = { id: 'glenn-in-one-piece', hair: 'brown', top: 'green', legs: 'brown' };
      const talking = { ...STANDING, mouthOpen: true };
      const proud = { ...STANDING, smiling: true };
      const broken = withEdges(inOnePiece(usual, STANDING, true));
      const whole = withEdges(inOnePiece(tidy, STANDING, true));
      const wholeProud = inOnePiece(tidy, proud, true);
      const second = withEdges(inOnePiece(tidy, STANDING, false));
      const headParts = [STANDING, talking].map((pose) => personSprite(tidy, pose, false, 1).head);
      const soundsDone = new Set();

      const once = (name, time, at, play) => {
        if (time < at || soundsDone.has(name)) return;
        soundsDone.add(name);
        play();
      };
      const crackle = (tone) => {
        sound.slide({ from: 420 * tone, to: 180 * tone, seconds: 0.07, shape: 'square', volume: 0.05 });
        sound.slide({ from: 900 * tone, to: 700 * tone, seconds: 0.05, shape: 'square', volume: 0.04, delay: 0.1 });
        sound.slide({ from: 300 * tone, to: 520 * tone, seconds: 0.08, shape: 'square', volume: 0.05, delay: 0.19 });
      };
      const playSounds = (time) => {
        once('slip', time, FIRST_SLIP[0], () => crackle(1));
        if (hasGuard) once('guard', time, HEAD_ON_GUARD[0], () => crackle(1.3));
        once('king', time, HEAD_ON_KING[0], () => crackle(1.7));
        once('back', time, AFTER_TRIP[0], () => crackle(0.8));
        once('second', time, SECOND_GLENN[0], () => crackle(1.1));
        once('gone', time, HALL_JUMPS[1][0], () => crackle(0.9));
        once('tidy', time, TIDY[0], () => sound.play('shimmer', { volume: 0.3, tone: 4 }));
        once('last', time, LAST_SLIP, () => sound.slide({ from: 260, to: 130, seconds: 0.16, shape: 'square', volume: 0.08 }));
      };

      const drawGlenn = (painter, time) => {
        const { x, y } = first;
        drawShadow(painter, x, y, 7);
        const isHeadAway = time >= tripBegins && time < HEAD_ON_KING[1];
        if (isHeadAway) {
          stampStrip(painter, whole.drawing, [NECK_ROW, SPRITE.height - NECK_ROW], x, y);
          drawLooseSquares(painter, time, x, y);
          return;
        }
        if (isInOneOf(time, SLIPS)) {
          stampSlipping(painter, broken, time, x, y);
          return;
        }
        stampStrip(painter, wholeProud, [0, SPRITE.height], x, y);
      };
      const drawSecond = (painter, time) => {
        if (!isWithin(time, SECOND_GLENN)) return;
        const isJumping = isInOneOf(time, HALL_JUMPS);
        drawShadow(painter, SECOND_PLACE, first.y, 7);
        if (isJumping) stampSlipping(painter, second, time, SECOND_PLACE, first.y);
        else stampWithEdges(painter, second, [0, SPRITE.height], SECOND_PLACE, first.y);
      };
      const headNow = (time) => headParts[Math.floor(time / 0.13) % 2];
      const drawHeadOnGuard = (painter, time) => {
        if (!hasGuard || !isWithin(time, HEAD_ON_GUARD)) return;
        painter.stamp(headNow(time), guard.x - SPRITE.footX, guard.y - SPRITE.footY);
      };
      // Under the crown: the king keeps his crown and his beard, only the face between them is another one.
      const drawHeadOnKing = (painter, time) => {
        if (!isWithin(time, HEAD_ON_KING)) return;
        const growth = KING_SCALE / ROOM_SCALE;
        const corner = hall.kingCorner();
        const hairRow = 28;
        const rowCount = NECK_ROW - hairRow;
        const x = corner.left + (king.x - 12 + 4) * growth;
        const y = corner.top + (king.y - 38 + 11) * growth;
        const left = Math.round(x * ROOM_SCALE);
        const top = Math.round((y + CEILING_HEIGHT) * ROOM_SCALE);
        const { canvas } = headNow(time);
        painter.context.drawImage(canvas, 17, hairRow, 14, rowCount, left, top, 14 * KING_SCALE, rowCount * KING_SCALE);
      };

      const actor = {
        y: first.y,
        draw(painter) {
          const time = hall.showTime;
          const isOwnDrawing = hall.styleOf(first).hidden;
          if (isOwnDrawing) drawGlenn(painter, time);
          drawSecond(painter, time);
        },
      };
      hall.addActor(actor);

      // Only now and then, because a show that bends the picture costs a copy of it in every frame.
      const moveBlocks = (context, time, picture) => {
        const square = SHOW_PICTURE.width / VIEW.width;
        const tick = Math.floor(time / (TICK * 1.5));
        BLOCKS.forEach(({ x, y, wide, high, right, down }, index) => {
          if (noiseAt(tick, index, 8) < 0.35) return;
          const fromX = x * square;
          const fromY = (y + CEILING_HEIGHT) * square;
          const toX = (x + right) * square;
          const toY = (y + down + CEILING_HEIGHT) * square;
          context.drawImage(picture, fromX, fromY, wide * square, high * square, toX, toY, wide * square, high * square);
          context.fillStyle = index % 2 ? CYAN : MAGENTA;
          context.fillRect(toX, toY + high * square, wide * square * 0.4, square);
        });
      };

      return {
        over: null,
        update(time) {
          playSounds(time);
          this.over = isInOneOf(time, HALL_JUMPS) ? moveBlocks : null;
          const isAway = time >= tripBegins && time < HEAD_ON_KING[1];
          hall.styleOf(first).hidden = isAway || isInOneOf(time, SLIPS) || isWithin(time, TIDY);
          const guardHop = arch(shareOf(time, HEAD_ON_GUARD[1] + 0.05, 0.3));
          const kingHop = arch(shareOf(time, HEAD_ON_KING[1] + 0.05, 0.3));
          const [next] = hall.others;
          const fright = arch(shareOf(time, tripBegins + 0.1, 0.3));
          if (hasGuard) hall.styleOf(guard).lift = guardHop * 4;
          hall.styleOf(king).lift = kingHop * 2.5;
          if (next) hall.styleOf(next).lift = fright * 3;
        },
        front(painter, time) {
          drawHeadOnGuard(painter, time);
          drawHeadOnKing(painter, time);
        },
        end() { hall.removeActor(actor); },
      };
    },
  };
}
