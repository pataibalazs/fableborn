// Little Sir Pip: up goes his wooden sword, down comes the pot over his eyes. He pushes it up again with one finger.
{
  const P = PALETTE;
  const SKIN = SKIN_TONES.light;
  const SLEEVE = P.orange;
  const EMPTY = new PixelLayer(1, 1);

  // What is seen from which second on.
  // sword: see SWORDS; pot: squares that the pot is too low; finger: whether his other hand is at the pot; mouth: 'smile' | 'open' | 'small'
  const COURSE = [
    { from: 0, sword: 'away', pot: 0, finger: false, mouth: 'smile' },
    { from: 0.05, sword: 'belt', pot: 0, finger: false, mouth: 'smile' },
    { from: 0.17, sword: 'low', pot: 0, finger: false, mouth: 'open' },
    { from: 0.22, sword: 'ahead', pot: 0, finger: false, mouth: 'open' },
    { from: 0.26, sword: 'slanting', pot: 0, finger: false, mouth: 'open' },
    { from: 0.3, sword: 'highest', pot: 0, finger: false, mouth: 'open' },
    { from: 0.4, sword: 'high', pot: 0, finger: false, mouth: 'open' },
    { from: 0.52, sword: 'high', pot: 1, finger: false, mouth: 'open' },
    { from: 0.55, sword: 'high', pot: 3, finger: false, mouth: 'open' },
    { from: 0.58, sword: 'high', pot: 4, finger: false, mouth: 'small' },
    { from: 0.64, sword: 'high', pot: 3, finger: false, mouth: 'small' },
    { from: 0.96, sword: 'high', pot: 3, finger: true, mouth: 'small' },
    { from: 1.1, sword: 'high', pot: 2, finger: true, mouth: 'small' },
    { from: 1.14, sword: 'high', pot: 1, finger: true, mouth: 'small' },
    { from: 1.18, sword: 'high', pot: -1, finger: true, mouth: 'smile' },
    { from: 1.27, sword: 'high', pot: 0, finger: true, mouth: 'smile' },
    { from: 1.36, sword: 'high', pot: 0, finger: false, mouth: 'smile' },
    { from: 1.46, sword: 'slanting', pot: 0, finger: false, mouth: 'smile' },
    { from: 1.5, sword: 'ahead', pot: 0, finger: false, mouth: 'smile' },
    { from: 1.55, sword: 'low', pot: 0, finger: false, mouth: 'smile' },
    { from: 1.6, sword: 'belt', pot: 0, finger: false, mouth: 'smile' },
    { from: 1.69, sword: 'away', pot: 0, finger: false, mouth: 'smile' },
  ];
  const CLONK = 0.58; // the pot sits on his nose
  const CROUCH = { from: 0.03, length: 0.24, depth: 0.07 };
  const HOP = { from: 0.24, length: 0.28, height: 3 };
  const LANDING = { from: 0.52, length: 0.18, depth: 0.06 };

  const stepAt = (time) => COURSE.findLast(({ from }) => time >= from) ?? COURSE[0];
  const asPerson = (layer) => ({ legs: layer, body: EMPTY, head: EMPTY });

  // ---- the arm with the sword, on the grid of the people: 12 wide, looking to the right. Everything is [x, y, wide, tall].
  const SWORDS = {
    away: null,
    belt: { arm: null, hand: null, guard: [10, 14, 3, 1], grip: [12, 12, 1, 2], blade: [] },
    low: { arm: [[10, 11, 3, 2], [12, 12, 2, 2]], hand: [13, 13, 2, 2], guard: [14, 15, 2, 1], grip: null, blade: [[15, 16, 2, 2], [16, 17, 2, 2], [17, 18, 1, 1]] },
    ahead: { arm: [[10, 11, 4, 2]], hand: [14, 11, 2, 2], guard: [16, 10, 1, 4], grip: null, blade: [[17, 11, 8, 2], [25, 11, 1, 1]] },
    slanting: {
      arm: [[10, 10, 3, 2], [12, 9, 2, 2]], hand: [14, 7, 2, 2], guard: [15, 5, 2, 1], grip: [16, 7, 1, 1],
      blade: [[16, 4, 2, 2], [17, 3, 2, 2], [18, 2, 2, 2], [19, 1, 2, 2], [20, 0, 2, 2], [21, -1, 2, 2], [22, -2, 1, 1]],
    },
    high: { arm: [[10, 10, 4, 2], [13, 7, 2, 4]], hand: [14, 5, 2, 2], guard: [13, 4, 4, 1], grip: null, blade: [[14, -5, 2, 9], [14, -6, 1, 1]] },
    highest: { arm: [[10, 10, 4, 2], [13, 6, 2, 5]], hand: [14, 3, 2, 2], guard: [13, 2, 4, 1], grip: null, blade: [[14, -7, 2, 9], [14, -8, 1, 1]] },
  };

  const drawSword = (brush, { arm, hand, guard, grip, blade }) => {
    blade.forEach(([x, y, wide, tall]) => {
      const isUpright = tall > wide;
      brush(x, y, wide, tall, P.wood[4]);
      if (isUpright && wide > 1) brush(x + 1, y, 1, tall, P.wood[3]);
      if (!isUpright && tall > 1) brush(x, y + 1, wide, 1, P.wood[3]);
    });
    brush(...guard, P.wood[2]);
    if (grip) brush(...grip, P.wood[2]);
    arm?.forEach((place) => brush(...place, SLEEVE[3]));
    if (hand) brush(...hand, SKIN[3]);
  };

  // His other arm: the finger stays below the edge of the pot, wherever the pot is.
  const POT_EDGE = 3;
  const drawFinger = (brush, pot) => {
    const edge = POT_EDGE + pot;
    brush(0, 10, 2, 3, SLEEVE[3]);
    brush(-2, edge + 5, 2, 8 - edge, SLEEVE[3]);
    brush(-2, edge + 3, 2, 2, SKIN[3]);
    brush(-1, edge + 1, 1, 2, SKIN[3]);
  };

  const MOUTH_POSES = { smile: { smiling: true }, open: { mouthOpen: true }, small: {} };

  const drawPip = (look, { sword, pot, finger, mouth }, breadLevel) => {
    const place = SWORDS[sword];
    const hasArmUp = Boolean(place?.arm);
    const withoutArmOf = (rows, side, isGone) => (isGone ? withoutArm(rows, side) : rows);
    const pose = { ...STANDING, ...MOUTH_POSES[mouth] };
    const colors = castColors(look, pose);
    const sprite = new PixelLayer(SPRITE.width, SPRITE.height);
    const left = SPRITE.footX - 6;
    const top = SPRITE.footY - 19; // a child is five squares smaller
    sprite.outlined((layer) => {
      const brush = gridBrush(layer, left, top, true);
      const potBrush = gridBrush(layer, left, top + pot, true);
      const legs = pickRows(TROUSER_ROWS.stand, [0, -3, -2, -1]);
      const withoutFront = withoutArmOf(TORSO_ROWS, 'right', hasArmUp);
      const arms = withoutArmOf(withoutFront, 'left', finger);
      const torso = pickRows(arms, [0, 1, 3, 5, 6]);
      layer.map(legs, colors, left, SPRITE.footY - legs.length, true);
      layer.map(torso, colors, left, top + 10, true);
      drawHead(layer, { ...look, hat: null }, pose, colors, left, top, true);
      HATS[look.hat](potBrush);
      if (place) drawSword(brush, place);
      if (finger) drawFinger(brush, pot);
    });
    colorSkinForBread(sprite, look, breadLevel);
    return sprite;
  };

  HALL_SHOWS.pot = {
    seconds: 1.75,
    sounds: ['armour'],
    make(hall) {
      const pip = hall.first;
      const [nextGuest] = hall.others;
      const breadLevel = hall.levels.bread;
      const pictures = new Map(COURSE.map((step) => [step, asPerson(drawPip(pip.look, step, breadLevel))]));
      const style = { noShadow: true }; // the shadow is drawn apart, as wide as the game draws it
      let isHeard = false;

      pip.draw = (painter, levels, light) => {
        const picture = pictures.get(stepAt(hall.showTime));
        const { shadow } = figureOf(pip.look);
        drawShadow(painter, pip.x - shadow.x, pip.y, shadow.radius - (style.lift ?? 0) * 0.5);
        drawStyled(painter, style, pip, () => stampPerson(painter, picture, pip.x, pip.y, {}, light));
      };

      return {
        update(time) {
          const crouch = arch(shareOf(time, CROUCH.from, CROUCH.length)) * CROUCH.depth;
          const landing = arch(shareOf(time, LANDING.from, LANDING.length)) * LANDING.depth;
          style.lift = HOP.height * arch(shareOf(time, HOP.from, HOP.length));
          style.tall = 1 - crouch - landing;
          style.wide = 1 + (crouch + landing) * 0.6;
          style.middle = 0;
          if (isHeard || time < CLONK) return;
          isHeard = true;
          sound.play('armour', { volume: 0.2, tone: 5 });
          if (nextGuest) nextGuest.time = 0; // the next guest blinks
        },
        end() {
          delete pip.draw;
        },
      };
    },
  };
}
