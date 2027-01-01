// Dozy Dave, small: he lifts his teddy and yawns with his whole face. The yawn jumps over to the guard, or to the king without a guard.
{
  const P = PALETTE;
  const SKIN = SKIN_TONES.light;
  const THROAT = '#4a1020';
  const MOUTH = '#7a1f2e';
  const EMPTY = new PixelLayer(1, 1);

  // What is seen from which second on. size: how far the mouth is open, arm: how high the arm with the teddy is, back: how far the head leans back
  const DAVE_COURSE = [
    { from: 0, size: 0, arm: 0, back: 0, eyes: 'heavy' },
    { from: 0.08, size: 0, arm: 0, back: -1, eyes: 'closed' }, // first the chin goes down
    { from: 0.22, size: 1, arm: 1, back: 0, eyes: 'closed' },
    { from: 0.3, size: 2, arm: 2, back: 0, eyes: 'closed' },
    { from: 0.38, size: 3, arm: 3, back: 1, eyes: 'tight' },
    { from: 0.46, size: 4, arm: 4, back: 1, eyes: 'tight' },
    { from: 0.94, size: 3, arm: 3, back: 1, eyes: 'tight' },
    { from: 1.01, size: 2, arm: 2, back: 0, eyes: 'closed' },
    { from: 1.08, size: 1, arm: 1, back: 0, eyes: 'closed' },
    { from: 1.15, size: 0, arm: 0, back: 0, eyes: 'closed' },
    { from: 1.42, size: 0, arm: 0, back: 0, eyes: 'heavy' },
  ];
  const STRETCH = { from: 0.34, length: 0.66, height: 0.045 }; // he grows a little on his toes
  // The other one does the same later and smaller.
  const OTHER_COURSE = [
    { from: 0.78, size: 0 },
    { from: 0.94, size: 1 },
    { from: 1.02, size: 2 },
    { from: 1.1, size: 3 },
    { from: 1.44, size: 2 },
    { from: 1.51, size: 1 },
    { from: 1.58, size: 0 },
    { from: 1.7, size: null }, // awake again
  ];

  const stepAt = (course, time) => course.findLast(({ from }) => time >= from);
  const asPerson = (layer) => ({ legs: layer, body: EMPTY, head: EMPTY });

  // ---- Dave, drawn on the grid of the people: 12 wide, looking to the right, and mirrored by the brush
  const MOUTHS = [null, { x: 6, y: 7, wide: 2, tall: 2 }, { x: 5, y: 6, wide: 4, tall: 4 }, { x: 5, y: 5, wide: 4, tall: 6 }, { x: 4, y: 5, wide: 6, tall: 6 }];

  const drawOpenMouth = (brush, { x, y, wide, tall }) => {
    brush(x, y, wide, tall, MOUTH);
    if (tall < 4) return;
    brush(x + 1, y + 1, wide - 2, tall - 3, THROAT);
    brush(x + 1, y, wide - 2, 1, P.white[4]); // the upper teeth
    brush(x + 1, y + tall - 2, wide - 2, 1, P.pink[2]); // the tongue
  };

  const drawEyes = (brush, eyes) => {
    if (eyes === 'heavy') {
      brush(5, 4, 1, 2, OUTLINE);
      brush(8, 4, 1, 2, OUTLINE);
      brush(5, 4, 1, 1, SKIN[2]);
      brush(8, 4, 1, 1, SKIN[2]);
      brush(5, 6, 1, 1, SKIN[2]);
      brush(8, 6, 1, 1, SKIN[2]);
      brush(4, 3, 2, 1, SKIN[1]);
      brush(8, 3, 2, 1, SKIN[1]);
      return;
    }
    const isTight = eyes === 'tight';
    const y = isTight ? 3 : 5;
    const wide = isTight ? 2 : 1;
    brush(isTight ? 3 : 5, y, wide, 1, SKIN[0]);
    brush(8, y, wide, 1, SKIN[0]);
  };

  const drawHeadOf = (brush, { size, eyes }) => {
    const mouth = MOUTHS[size];
    const chin = size >= 3 ? 2 : 0; // the jaw goes down with the mouth
    brush(2, 1, 8, 7 + chin, SKIN[3]);
    brush(2, 1, 1, 7 + chin, SKIN[2]);
    brush(3, 8 + chin, 6, 1, SKIN[3]);
    brush(3, 8 + chin, 1, 1, SKIN[2]);
    drawEyes(brush, eyes);
    const stubble = [[3, 7 + chin], [9, 7 + chin], [5, 9 + chin]];
    stubble.forEach(([x, y]) => brush(x, y, 1, 1, P.brown[3]));
    if (mouth) drawOpenMouth(brush, mouth);
    else drawMouth(brush, { smiling: true }, SKIN[1]);
    brush(2, -2, 8, 3, P.brown[3]);
    brush(1, -1, 3, 6, P.brown[2]);
    brush(9, -1, 2, 3, P.brown[2]);
  };

  // The point of the cap hangs behind him, and swings out when he leans back.
  const drawCap = (brush, back) => {
    const swing = Math.max(0, back) * 2;
    brush(1, 0, 10, 2, P.white[3]);
    brush(2, -3, 8, 3, P.blue[3]);
    brush(0, -5, 7, 3, P.blue[3]);
    brush(-3 - swing, -5, 4 + swing, 4, P.blue[2]);
    brush(-4 - swing, -2, 3, 5 - swing, P.blue[2]);
    brush(3, -3, 4, 1, P.blue[4]);
    brush(-5 - swing, 3 - swing, 4, 3, P.white[4]);
  };

  // The arm with the teddy goes up. elbow and hand are the left upper squares of the sleeve at these places.
  const ARMS = [
    { elbow: [11, 13], hand: [13, 13] },
    { elbow: [11, 12], hand: [14, 10] },
    { elbow: [11, 11], hand: [14, 6] },
    { elbow: [11, 9], hand: [14, 2] },
    { elbow: [11, 8], hand: [13, -1] },
  ];
  const SHOULDER = [8, 12];

  // A sleeve three squares thick from one place to another.
  const drawSleeve = (brush, [fromX, fromY], [toX, toY], ramp) => {
    const steps = Math.max(Math.abs(toX - fromX), Math.abs(toY - fromY), 1);
    for (let i = 0; i <= steps; i += 1) {
      const x = Math.round(fromX + ((toX - fromX) * i) / steps);
      const y = Math.round(fromY + ((toY - fromY) * i) / steps);
      brush(x, y, 2, 3, ramp[3]);
      if (i < steps) brush(x + 1, y + 2, 1, 1, ramp[2]);
    }
  };

  const TEDDY_ROWS = ['b..b.', 'bbbb.', 'bkbkb', 'bblbb', '.bbb.', 'bbllb', 'bblbb', '.bbb.', 'bb.bb'];

  const drawBodyOf = (layer, brush, arm) => {
    const cloth = P.blue;
    const rows = TROUSER_ROWS.stand;
    layer.map(rows, { P: cloth[3], p: cloth[2] }, 18, SPRITE.footY - rows.length, true);
    LOOK_TOOLS.chest(brush, cloth, SKIN, { right: arm === 0 ? 'out' : 'none' });
    [12, 14, 16].forEach((y) => brush(2, y, 8, 1, P.white[4]));
    const { elbow, hand } = ARMS[arm];
    if (arm > 0) {
      drawSleeve(brush, SHOULDER, elbow, cloth);
      drawSleeve(brush, elbow, hand, cloth);
      brush(hand[0], hand[1] - 1, 2, 2, SKIN[3]);
    }
    brush(2, 22, 4, 2, P.red[3]);
    brush(7, 22, 4, 2, P.red[2]);
  };

  const drawDave = ({ size, arm, back, eyes }) => blankSprite((sprite) => sprite.outlined((layer) => {
    const brush = gridBrush(layer, 18, 26, true);
    const headDown = back < 0 ? 1 : 0;
    const headBrush = gridBrush(layer, 18 + Math.max(0, back), 26 + headDown, true);
    drawBodyOf(layer, brush, arm);
    drawHeadOf(headBrush, { size, eyes });
    drawCap(headBrush, back);
    const [handX, handY] = ARMS[arm].hand;
    LOOK_TOOLS.paint(brush, TEDDY_ROWS, { b: P.dirt[3], l: P.dirt[4], k: OUTLINE }, handX, handY - 2);
  }));

  // ---- the guard: the same man with closed eyes, and a mouth that opens below his helmet
  const GUARD_MOUTHS = [null, { x: 6, y: 7, wide: 2, tall: 2 }, { x: 5, y: 6, wide: 4, tall: 3 }, { x: 5, y: 6, wide: 4, tall: 4 }];

  const drawGuardHead = (head, size) => {
    const mouth = GUARD_MOUTHS[size];
    return blankSprite((layer) => {
      layer.stamp(head);
      if (!mouth) return;
      const brush = gridBrush(layer, 18, 26, false);
      brush(mouth.x, mouth.y, mouth.wide, mouth.tall, MOUTH);
      if (size >= 2) brush(mouth.x + 1, mouth.y + 1, mouth.wide - 2, mouth.tall - 2, THROAT);
      if (size === 3) brush(mouth.x + 1, mouth.y + mouth.tall - 1, mouth.wide - 2, 1, P.pink[2]);
    });
  };

  const yawningGuard = (guard, levels) => {
    const look = { ...guardLookFor(levels.gold), socks: Boolean(guard.hasSocks) };
    const parts = personSprite(look, { ...STANDING, eyesClosed: true }, false, levels.bread);
    return GUARD_MOUTHS.map((_, size) => ({ ...parts, head: drawGuardHead(parts.head, size) }));
  };

  // ---- the king: his mouth is in his beard
  const KING_MOUTHS = [null, { x: 12, y: 17, wide: 2, tall: 1 }, { x: 11, y: 16, wide: 4, tall: 3 }, { x: 11, y: 16, wide: 4, tall: 4 }]; // in his own drawing
  const KING_SQUARE = KING_SCALE / ROOM_SCALE;

  const drawKingMouth = (painter, hall, size) => {
    const mouth = KING_MOUTHS[size];
    if (!mouth) return;
    const { king } = hall;
    const corner = hall.kingCorner();
    const { headY } = king.pose();
    const left = corner.left + (king.x - 12) * KING_SQUARE;
    const top = corner.top + (king.y - 38 + headY) * KING_SQUARE;
    const paint = (x, y, wide, tall, color) => {
      painter.rect(left + x * KING_SQUARE, top + y * KING_SQUARE, wide * KING_SQUARE, tall * KING_SQUARE, color);
    };
    paint(mouth.x, mouth.y, mouth.wide, mouth.tall, MOUTH);
    if (size < 2) return;
    paint(mouth.x + 1, mouth.y + 1, mouth.wide - 2, mouth.tall - 2, THROAT);
    if (size === 3) paint(mouth.x + 1, mouth.y + mouth.tall - 1, mouth.wide - 2, 1, P.pink[2]);
  };

  HALL_SHOWS.yawn = {
    seconds: 1.8,
    make(hall) {
      const dave = hall.first;
      const { guard, king, hasGuard } = hall;
      const daveStyle = { noShadow: true }; // the shadow is drawn apart, as wide as the game draws it
      const daves = new Map(DAVE_COURSE.map((step) => [step, asPerson(drawDave(step))]));
      const guards = hasGuard ? yawningGuard(guard, hall.levels) : [];
      let isHeard = false;

      const otherSize = () => stepAt(OTHER_COURSE, hall.showTime)?.size ?? null; // null: he does nothing

      dave.draw = (painter, levels, light) => {
        const step = stepAt(DAVE_COURSE, hall.showTime);
        const picture = daves.get(step);
        const { shadow } = figureOf(dave.look);
        drawShadow(painter, dave.x - shadow.x, dave.y, shadow.radius);
        drawStyled(painter, daveStyle, dave, () => stampPerson(painter, picture, dave.x, dave.y, {}, light));
      };

      const drawGuard = guard.draw;
      if (hasGuard) {
        guard.draw = (painter, levels, light) => {
          const size = otherSize();
          if (size === null) {
            drawGuard.call(guard, painter, levels, light);
            return;
          }
          const headDrop = size >= 2 ? -0.6 : 0;
          drawShadow(painter, guard.x, guard.y, 7);
          stampPerson(painter, guards[size], guard.x, guard.y, { headDrop }, light);
        };
      }

      const plainPose = king.pose;
      if (!hasGuard) {
        king.pose = () => {
          const pose = plainPose.call(king);
          const size = otherSize();
          return size === null ? pose : { ...pose, eyesClosed: true };
        };
      }

      return {
        update(time) {
          const stretched = smooth(arch(shareOf(time, STRETCH.from, STRETCH.length)));
          daveStyle.tall = 1 + STRETCH.height * stretched;
          daveStyle.middle = 0;
          if (isHeard || time < 0.3) return;
          isHeard = true;
          sound.slide({ from: 260, to: 120, seconds: 0.75, shape: 'triangle', volume: 0.07 });
        },
        front(painter) {
          const size = otherSize();
          if (hasGuard || size === null) return;
          drawKingMouth(painter, hall, size);
        },
        end() {
          delete dave.draw;
          delete guard.draw;
          delete king.pose;
        },
      };
    },
  };
}
