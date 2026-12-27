// Madame Dusa: long blue snakes instead of braids, and a white dress. Drawn on the grid of the people kit: x 0-11 is the body, y 0
// the top of the head, y 24 the floor, everybody looks to the right. Every snake has an outline of its own, so that they stay apart.
const MEDUSA = 'madame-dusa';
{
  const P = PALETTE;
  const T = SKIN_TONES;
  const { dots, headOf } = LOOK_TOOLS;

  // part: draws something with an outline of its own; bare: without one
  const medusa = (draw) => ({
    isWithoutOutline: true,
    animal: (layer, pose) => {
      const left = SPRITE.footX - 6;
      const top = SPRITE.footY - 24;
      const bare = gridBrush(layer, left, top, false);
      const part = (paintPart) => layer.outlined((inner) => {
        const brush = gridBrush(inner, left, top, false);
        paintPart(brush);
      });
      draw(part, bare, pose);
    },
  });

  // All squares on the way from point to point.
  const wayAlong = (points) => {
    const squares = [];
    points.slice(1).forEach(([toX, toY], index) => {
      const [fromX, fromY] = points[index];
      const steps = Math.max(Math.abs(toX - fromX), Math.abs(toY - fromY));
      for (let step = 0; step < steps; step += 1) {
        const x = Math.round(fromX + ((toX - fromX) * step) / steps);
        const y = Math.round(fromY + ((toY - fromY) * step) / steps);
        squares.push([x, y]);
      }
    });
    return [...squares, points.at(-1)];
  };

  // A snake from its root on the head to its own head, with golden rings. looks: 1 to the right, -1 to the left
  const SQUARES_FOR_A_RING = 4;
  const snake = (part, bare, points, { looks, hasTongue = false }) => {
    const ramp = P.blue;
    const squares = wayAlong(points);
    const [endX, endY] = points.at(-1);
    const from = looks > 0 ? endX - 1 : endX - 2;
    const eye = looks > 0 ? from + 3 : from + 1;
    const tongue = looks > 0 ? from + 5 : from - 2;
    part((brush) => {
      squares.forEach(([x, y], index) => {
        const isRing = index % SQUARES_FOR_A_RING === SQUARES_FOR_A_RING - 1;
        brush(x, y, 2, 2, isRing ? P.gold[3] : ramp[2]);
        if (!isRing) brush(x, y, 1, 1, ramp[3]);
      });
      brush(from, endY - 1, 5, 3, ramp[3]);
      brush(from + (looks > 0 ? 0 : 1), endY - 2, 4, 1, ramp[3]);
      brush(from, endY + 1, 5, 1, ramp[2]);
      brush(from + 1, endY - 2, 2, 1, ramp[4]);
    });
    bare(eye, endY - 1, 1, 1, OUTLINE);
    if (hasTongue) bare(tongue, endY, 2, 1, P.red[3]);
  };

  // Shoulders, a slim waist, a dress down to the floor and two bare arms that hang down.
  const HEM = 3; // so much wider than the waist, on each side
  const dress = (part, cloth, skin) => part((brush) => {
    brush(5, 9, 2, 2, skin[2]);
    brush(3, 10, 6, 2, skin[3]);
    brush(3, 11, 6, 5, cloth[3]);
    brush(7, 11, 2, 5, cloth[2]);
    for (let y = 16; y < 24; y += 1) {
      const spread = Math.round(((y - 15) / 8) * HEM);
      const from = 3 - spread;
      const width = 6 + spread * 2;
      brush(from, y, width, 1, cloth[3]);
      brush(from + 1, y, 1, 1, cloth[4]);
      brush(from + width - 3, y, 3, 1, cloth[2]);
    }
    [18, 20, 22].forEach((y) => brush(5, y, 1, 2, cloth[2]));
    brush(3, 15, 6, 1, P.gold[3]);
  });
  const arm = (part, skin, x) => part((brush) => {
    brush(x, 11, 2, 7, skin[3]);
    brush(x + 1, 12, 1, 6, skin[2]);
  });
  const face = (part, pose, skin) => part((brush) => {
    headOf(brush, pose, { skin, lips: P.red[2], lashes: true, chin: 4 });
    dots(brush, [[4, 6], [9, 6]], P.pink[2]);
  });
  // The top of the head, where the snakes grow, with a parting.
  const RINGS_ON_TOP = [[3, -3], [2, -1], [1, 1], [8, -3], [9, -1]];
  const topOfHair = (part, bare) => {
    part((brush) => {
      brush(1, -2, 10, 3, P.blue[2]);
      brush(2, -3, 8, 1, P.blue[3]);
      brush(1, 0, 2, 4, P.blue[2]);
      brush(9, 0, 2, 2, P.blue[2]);
    });
    RINGS_ON_TOP.forEach(([x, y]) => bare(x, y, 1, 2, P.gold[3]));
    bare(6, -3, 1, 3, P.blue[1]);
  };

  TODAYS_LOOKS[MEDUSA] = medusa((part, bare, pose) => {
    const skin = T.tan;
    snake(part, bare, [[1, 0], [-3, 2], [-4, 6], [-7, 8]], { looks: -1, hasTongue: true });
    snake(part, bare, [[9, 0], [13, 1], [14, 3], [17, 2]], { looks: 1, hasTongue: true });
    dress(part, P.white, skin);
    arm(part, skin, 1);
    arm(part, skin, 9);
    snake(part, bare, [[2, -1], [-1, 4], [-1, 11], [-4, 15], [-7, 15]], { looks: -1 });
    face(part, pose, skin);
    snake(part, bare, [[9, -1], [10, 4], [10, 7], [13, 9]], { looks: 1 });
    topOfHair(part, bare);
  });
  TODAYS_LOOKS[MEDUSA].id = `today-${MEDUSA}`;
}
