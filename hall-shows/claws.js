// Sir Rave of the Crab: he clicks with one claw, then with the other, and hops a little each time.
{
  const CLICKS = [
    { claw: 0, from: 0.1 }, // the claw on the left of the picture
    { claw: 1, from: 0.52 },
  ];
  // All seconds are counted from the beginning of one click.
  const CROUCH = { from: -0.1, length: 0.2, depth: 0.07 };
  const HOP = { from: 0.06, length: 0.26, height: 2.6 };
  const LANDING = { from: 0.32, length: 0.16, depth: 0.05 };
  const REACH = { down: -0.1, downLength: 0.14, low: 1.5, up: 0.04, upLength: 0.13, high: 5, back: 0.3, backLength: 0.2 };
  const PINCERS = { wide: -0.04, shut: 0.15, open: 0.29 };

  // ---- the claws, drawn for the right side of the picture: L the edge in the light, R and r the two pincers, d the shade
  const OPEN_ROWS = ['.rr....RR..', 'rrr....RRL.', 'rrr....RRRL', 'drrr..RRRRL', 'drrrRRRRRRL', '.drrRRRRRR.', '..drrRRRR..', '...ddrrr...'];
  const WIDE_ROWS = ['rr......RR.', 'rrr.....RRL', 'rrr.....RRL', 'drrr...RRRL', 'drrrRRRRRRL', '.drrRRRRRR.', '..drrRRRR..', '...ddrrr...'];
  const SHUT_ROWS = ['...rr.RR...', '..rrrkRRL..', '.rrrrkRRRL.', '.rrrrkRRRL.', 'drrrrkRRRRL', 'drrrrRRRRRL', '.drrRRRRRR.', '..ddrrrr...'];
  const ROWS_OF = { open: OPEN_ROWS, wide: WIDE_ROWS, shut: SHUT_ROWS };
  const PINCERS_TOP = 21; // the first row of the pincers in the drawing of a person
  // The claws of the real drawing are cut away row by row: until which column on the left, and from which one on the right.
  const CUTS = [
    { top: 0, rows: 32, leftUntil: 15, rightFrom: 33 },
    { top: 32, rows: 1, leftUntil: 13, rightFrom: 36 },
    { top: 33, rows: 1, leftUntil: 7, rightFrom: 42 },
  ];
  const ARM = { foreTop: 29, upperTop: 31, upperTall: 8 };
  const EMPTY = new PixelLayer(1, 1);

  const drawClaw = (rows, isRight) => {
    const ramp = PALETTE.red;
    const colors = { L: ramp[4], R: ramp[3], r: isRight ? ramp[3] : ramp[2], d: ramp[2], k: OUTLINE };
    const arm = isRight ? ramp[3] : ramp[2];
    const left = isRight ? 36 : 2;
    const foreLeft = isRight ? 39 : 5;
    const upperLeft = isRight ? 37 : 8;
    return blankSprite((layer) => layer.outlined((part) => {
      part.rect(upperLeft, ARM.upperTop, 4, ARM.upperTall, ramp[2]);
      part.rect(foreLeft, ARM.foreTop, 4, 4, arm);
      part.map(rows, colors, left, PINCERS_TOP, !isRight);
    }));
  };

  const drawBody = (crab, mouthOpen) => {
    const pose = { ...STANDING, smiling: true, mouthOpen };
    const parts = personSprite(crab.look, pose, true, 1);
    const body = blankSprite((layer) => Object.values(parts).forEach((part) => layer.stamp(part)));
    CUTS.forEach(({ top, rows, leftUntil, rightFrom }) => {
      body.context.clearRect(0, top, leftUntil, rows);
      body.context.clearRect(rightFrom, top, SPRITE.width - rightFrom, rows);
    });
    return body;
  };

  // So that the light of the hall falls on a layer as on everybody else.
  const asPerson = (layer) => ({ legs: layer, body: EMPTY, head: EMPTY });

  const clawsOf = (isRight) => {
    const entries = Object.entries(ROWS_OF);
    const drawn = entries.map(([state, rows]) => [state, asPerson(drawClaw(rows, isRight))]);
    return Object.fromEntries(drawn);
  };

  // ---- the movement of one click
  const clawLift = (age) => {
    const goesDown = smooth(shareOf(age, REACH.down, REACH.downLength));
    const goesUp = overshoot(shareOf(age, REACH.up, REACH.upLength));
    const comesBack = smooth(shareOf(age, REACH.back, REACH.backLength));
    const hasStarted = age > REACH.up;
    const risen = hasStarted ? goesUp : 0;
    const height = -REACH.low * goesDown + (REACH.high + REACH.low) * risen;
    return height * (1 - comesBack);
  };

  const pincersAt = (age) => {
    if (age < PINCERS.wide || age >= PINCERS.open) return 'open';
    return age < PINCERS.shut ? 'wide' : 'shut';
  };

  const hopAt = (age) => HOP.height * arch(shareOf(age, HOP.from, HOP.length));
  const squashAt = (age) => {
    const crouch = arch(shareOf(age, CROUCH.from, CROUCH.length)) * CROUCH.depth;
    const landing = arch(shareOf(age, LANDING.from, LANDING.length)) * LANDING.depth;
    return crouch + landing;
  };

  const clickSound = (index) => {
    const tone = index * 180;
    sound.slide({ from: 1500 + tone, to: 700 + tone, seconds: 0.045, shape: 'triangle', volume: 0.16 });
  };

  HALL_SHOWS.claws = {
    seconds: 1.15,
    make(hall) {
      const crab = hall.first;
      const quietBody = asPerson(drawBody(crab, false));
      const happyBody = asPerson(drawBody(crab, true));
      const claws = [clawsOf(false), clawsOf(true)];
      const style = { noShadow: true }; // the shadow is drawn apart, as wide as the game draws it
      const [nextGuest] = hall.others;
      let clicksHeard = 0;

      crab.draw = (painter, levels, light) => {
        const time = hall.showTime;
        const ages = CLICKS.map(({ from }) => time - from);
        const isClicking = ages.some((age) => pincersAt(age) === 'shut');
        const body = isClicking ? happyBody : quietBody;
        const { shadow } = figureOf(crab.look);
        drawShadow(painter, crab.x - shadow.x, crab.y, shadow.radius - (style.lift ?? 0) * 0.5);
        drawStyled(painter, style, crab, () => {
          CLICKS.forEach(({ claw }, i) => {
            const picture = claws[claw][pincersAt(ages[i])];
            const lift = clawLift(ages[i]);
            stampPerson(painter, picture, crab.x, crab.y, { lift }, light);
          });
          stampPerson(painter, body, crab.x, crab.y, {}, light);
        });
      };

      return {
        update(time) {
          const ages = CLICKS.map(({ from }) => time - from);
          const hop = ages.reduce((sum, age) => sum + hopAt(age), 0);
          const squash = ages.reduce((sum, age) => sum + squashAt(age), 0);
          style.lift = hop;
          style.tall = 1 - squash;
          style.wide = 1 + squash * 0.6;
          style.middle = 0;
          const isNextClick = clicksHeard < CLICKS.length && ages[clicksHeard] >= PINCERS.shut;
          if (!isNextClick) return;
          clickSound(clicksHeard);
          clicksHeard += 1;
          const isLast = clicksHeard === CLICKS.length;
          if (isLast && nextGuest) nextGuest.time = 0; // the next guest blinks
        },
        end() {
          delete crab.draw;
        },
      };
    },
  };
}
