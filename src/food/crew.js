// The baker and his workers. Everybody makes his own bread from beginning to end: he takes dough from the tub, rolls it out, throws it
// into the air, puts it into the oven, waits, takes the bread out and puts it on the rack. Nobody is as fast as the others and everybody
// began at another moment, so they never move together. Where everybody is follows from the time alone.
const CREW_LANES = { back: 101, front: 107 }; // the floor behind the table, and right at the table
const CREW_SPEED = 22; // squares in a second
const CREW_SECONDS = { takeDough: 0.9, roll: 3.6, throw: 1.2, putIn: 0.8, wait: 1.6, takeOut: 0.8, putAway: 1 }; // throw: every single one
const DOUGH_THROW_HIGH = 16;
const THROWING_HANDS_HIGH = 11; // above the floor
const SHOULDERS_HIGH = 12;
const ROLLS_A_SECOND = 0.8;
const ROLL_WIDE = 3; // how far the pin goes to each side
const HANDS_HIGH = 9; // above the floor
const BESIDE_OVEN = 15; // from the middle of its mouth, so that the fire can be seen
const PUT_DOWN = 0.7; // the share of the last step after which the bread lies on the rack
const DOUGH_TUB = { x: 2, y: 83, width: 24, height: 13, middle: 14, besideIt: 32 };
// table: the own place at the table, side: on which side of an oven, head: how many seconds ahead. Everybody has his own ways, too: pace is
// how fast he is, roll and wait how long he takes for these, and throws how often the dough flies.
const CREW_PLACES = [
  { table: 78, column: 1, side: 1, rack: 112, pace: 1, head: 1.5, roll: 1, throws: 2, wait: 1 }, // the baker
  { table: 46, column: 0, side: 1, rack: 122, pace: 0.8, head: 9.5, roll: 1.5, throws: 1, wait: 0.6 },
  { table: 110, column: 1, side: -1, rack: 131, pace: 1.25, head: 16.1, roll: 0.7, throws: 3, wait: 2.4 },
  { table: 62, column: 0, side: -1, rack: 116, pace: 0.92, head: 5.2, roll: 1.2, throws: 3, wait: 0.5 },
  { table: 126, column: 1, side: 1, rack: 135, pace: 0.7, head: 20.8, roll: 0.6, throws: 1, wait: 1.6 },
  { table: 30, column: 0, side: -1, rack: 127, pace: 1.35, head: 12.4, roll: 1.8, throws: 2, wait: 1.2 },
  { table: 94, column: 1, side: -1, rack: 119, pace: 1.12, head: 24.7, roll: 0.9, throws: 1, wait: 3 },
];
const CREW_CLOTHES = { top: 'white', legs: 'black', hat: 'baker' };
const CREW_LOOKS = [
  { ...CREW_CLOTHES, hair: 'brown', beard: 'brown' }, // the baker
  { ...CREW_CLOTHES, hair: 'black', skin: 'ebony' },
  { ...CREW_CLOTHES, hair: 'gold', skirt: true },
  { ...CREW_CLOTHES, hair: 'black', skin: 'umber' },
  { ...CREW_CLOTHES, hair: 'orange', skirt: true },
  { ...CREW_CLOTHES, hair: 'grey', skin: 'tan' },
  { ...CREW_CLOTHES, hair: 'black', skin: 'ebony', skirt: true },
];

function drawTub(part) {
  const { wood, stone } = PALETTE;
  const { width, height } = DOUGH_TUB;
  part.rect(1, 1, width, 2, wood[4]);
  part.rect(2, 3, width - 2, height - 3, wood[2]);
  for (let x = 5; x < width; x += 4) part.rect(x, 3, 1, height - 3, wood[1]);
  part.rect(2, 3, 2, height - 3, wood[3]);
  [5, height - 2].forEach((y) => part.rect(2, y, width - 2, 1, stone[2]));
}

const drawCrewThings = () => ({
  bread: outlinedThing(10, 7, (part) => part.map(BREAD_ROWS, BREAD_INKS, 1, 1)),
  pin: outlinedThing(17, 5, (part) => {
    const { wood } = PALETTE;
    part.rect(1, 2, 15, 1, wood[2]);
    part.rect(4, 1, 9, 3, wood[4]);
    part.rect(4, 3, 9, 1, wood[3]);
  }),
  coin: outlinedThing(7, 7, (part) => {
    const { gold } = PALETTE;
    part.rect(2, 1, 3, 5, gold[3]);
    part.rect(1, 2, 5, 3, gold[3]);
    part.rect(2, 2, 1, 2, gold[4]);
    part.rect(4, 3, 1, 2, gold[2]);
  }),
  tub: outlinedThing(DOUGH_TUB.width + 2, DOUGH_TUB.height + 2, drawTub),
  tubDough: outlinedThing(DOUGH_TUB.width, 12, (part) => {
    const { plaster } = PALETTE;
    const half = DOUGH_TUB.width / 2;
    [5, 8, 9, 10, 10, 10, 10, 10, 10, 10].forEach((wide, row) => part.rect(half - wide, 1 + row, wide * 2, 1, plaster[3]));
    part.rect(half - 5, 2, 5, 1, plaster[4]);
    part.rect(half - 7, 3, 3, 1, plaster[4]);
    part.rect(half + 4, 4, 3, 1, plaster[2]);
    part.rect(half - 2, 5, 4, 1, plaster[2]);
  }),
});

// They are drawn when somebody enters the bakery for the first time.
let crewThings = null;
function crewThing(name) {
  crewThings ??= drawCrewThings();
  return crewThings[name];
}

// ---- who does what now
function walkStep(name, from, to) {
  const way = Math.abs(to.x - from.x);
  return { name, from, to, way, seconds: Math.max(0.3, way / CREW_SPEED) };
}

const standStep = (name, place, times = 1) => ({ name, from: place, to: place, way: 0, seconds: CREW_SECONDS[name] * times });

function crewSteps({ table, column, side, rack, roll, throws, wait }, ovens) {
  const atTub = { x: DOUGH_TUB.besideIt, footY: CREW_LANES.back };
  const hasOwnOven = storeysOf(ovens, column) > 0;
  const mouth = OVEN_COLUMNS[hasOwnOven ? column : 1];
  const atTable = { x: table, footY: CREW_LANES.front };
  const atOven = { x: mouth + side * BESIDE_OVEN, footY: CREW_LANES.back, mouth };
  const atRack = { x: rack, footY: CREW_LANES.back };
  return [
    standStep('takeDough', atTub),
    walkStep('bringDough', atTub, atTable),
    standStep('roll', atTable, roll),
    standStep('throw', atTable, throws),
    walkStep('bringFlat', atTable, atOven),
    standStep('putIn', atOven),
    standStep('wait', atOven, wait),
    standStep('takeOut', atOven),
    walkStep('bringBread', atOven, atRack),
    standStep('putAway', atRack),
    walkStep('goBack', atRack, atTub),
  ];
}

// The step of this moment, and which share of it is over.
function crewStepAt(place, ovens, time) {
  const steps = crewSteps(place, ovens);
  const round = steps.reduce((sum, { seconds }) => sum + seconds, 0);
  let moment = (time * place.pace + place.head) % round;
  for (const step of steps) {
    if (moment < step.seconds) return { ...step, share: moment / step.seconds };
    moment -= step.seconds;
  }
  return { ...steps[0], share: 0 };
}

// How many loaves somebody has put on the rack until now.
function deliveredBy(place, ovens, time) {
  const steps = crewSteps(place, ovens);
  const secondsOf = (list) => list.reduce((sum, { seconds }) => sum + seconds, 0);
  const round = secondsOf(steps);
  const last = steps.findIndex(({ name }) => name === 'putAway');
  const untilThen = secondsOf(steps.slice(0, last)) + steps[last].seconds * PUT_DOWN;
  const moment = time * place.pace + place.head;
  return Math.floor((moment - untilThen) / round) + 1;
}

// What is heard of somebody in one round, see work-sounds.js: the dough on the table and in his hands, the bread in the oven and on the rack.
function crewRound(place, ovens) {
  const steps = crewSteps(place, ovens);
  const { pace, head, throws } = place;
  const firstThrow = startOfStep(steps, 'throw');
  const catches = Array.from({ length: throws }, (_, index) => ({ name: 'catch', at: firstThrow + (index + 1) * CREW_SECONDS.throw }));
  const moments = [
    { name: 'dough', at: startOfStep(steps, 'roll') },
    ...catches,
    { name: 'oven', at: startOfStep(steps, 'putIn') + CREW_SECONDS.putIn },
    { name: 'rack', at: startOfStep(steps, 'putAway') + CREW_SECONDS.putAway * PUT_DOWN },
  ];
  const seconds = steps.reduce((sum, step) => sum + step.seconds, 0);
  return { pace, head, seconds, moments };
}

// Where somebody stands, and to which side he looks.
function crewPositionAt({ from, to, way, share, name }) {
  const isWalking = way > 0;
  const x = from.x + (to.x - from.x) * share;
  const footY = from.footY + (to.footY - from.footY) * share;
  const isAtOven = !isWalking && from.mouth !== undefined;
  const lookedAt = isAtOven ? from.mouth : to.x;
  const isFlipped = lookedAt < x || name === 'takeDough';
  const distanceLeft = isWalking ? way * (1 - share) : 0;
  return { x, footY, isWalking, isFlipped, distanceLeft, name };
}

// ---- drawing
// A round piece of dough, or a flat one seen from the side.
function drawDough(painter, x, bottom, wide, high) {
  const { plaster } = PALETTE;
  const rows = Math.max(2, Math.round(high));
  const top = bottom - rows - CEILING_HEIGHT;
  const halves = Array.from({ length: rows }, (_, row) => {
    const fromMiddle = ((row + 0.5) / rows) * 2 - 1;
    return Math.round((wide / 2) * Math.sqrt(1 - fromMiddle * fromMiddle * 0.8));
  });
  halves.forEach((half, row) => {
    painter.rect(x - half - 1, top + row, half * 2 + 2, 1, OUTLINE);
    painter.rect(x - half, top + row - 1, half * 2, 3, OUTLINE);
  });
  halves.forEach((half, row) => {
    const isLast = row === rows - 1;
    painter.rect(x - half, top + row, half * 2, 1, isLast ? plaster[1] : plaster[3]);
    if (row === 0) painter.rect(x - half, top, half, 1, plaster[4]);
  });
}

function drawBreadAt(painter, x, bottom) {
  const bread = crewThing('bread');
  painter.stamp(bread, x - bread.width / 2, bottom + 1 - bread.height - CEILING_HEIGHT);
}

// It rises and sinks a little, as good dough does.
function drawDoughTub(painter, time) {
  const { x, y } = DOUGH_TUB;
  const rise = Math.sin(time * 1.3);
  painter.stamp(crewThing('tubDough'), x, y - 6 - rise - CEILING_HEIGHT);
  painter.stamp(crewThing('tub'), x - 1, y - 1 - CEILING_HEIGHT);
}

function stampCrew(painter, look, { isBlinking, handsHidden, armsHidden }, { x, footY, isWalking, isFlipped, distanceLeft }, bend) {
  const legs = isWalking ? walkingLegs(distanceLeft) : 'stand';
  const sink = isWalking ? walkingSink(distanceLeft) : bend;
  const pose = { ...STANDING, legs, eyesClosed: isBlinking, smiling: true, handsHidden, armsHidden };
  const parts = personSprite(look, pose, isFlipped, 1);
  const left = x - SPRITE.footX;
  const top = footY - SPRITE.footY - CEILING_HEIGHT;
  painter.stamp(parts.legs, left, top);
  painter.stamp(parts.body, left, top + sink);
  painter.stamp(parts.head, left, top + sink);
}

// From -1 to 1. The pin goes to and fro a whole number of times, so it begins and ends in the middle.
function rollSwing({ share, seconds }) {
  const rolls = Math.round(seconds * ROLLS_A_SECOND);
  return Math.sin(share * rolls * Math.PI * 2);
}

// On its way through the air, from the hands to a place or back.
function flightBetween(from, to, share) {
  const way = smooth(share);
  return { x: from.x + (to.x - from.x) * way, y: from.y + (to.y - from.y) * way - arch(way) * 5 };
}

// What somebody has in his hands, or what flies between him and the tub, the oven or the rack.
function drawInHands(painter, { x, footY, isFlipped }, { name, share, from }, next) {
  const hands = { x: x + (isFlipped ? -6 : 6), y: footY - HANDS_HIGH };
  const tub = { x: DOUGH_TUB.middle, y: DOUGH_TUB.y };
  const door = { x: from.mouth, y: OVEN_STOREYS[0].floor };
  const drawDoughIn = ({ x: middle, y }) => drawDough(painter, middle, y, 9, 6);
  const drawFlatIn = ({ x: middle, y }) => drawDough(painter, middle, y, 11, 2);
  const drawBreadIn = ({ x: middle, y }) => drawBreadAt(painter, middle, y);
  const draws = {
    takeDough: () => drawDoughIn(flightBetween(tub, hands, share)),
    bringDough: () => drawDoughIn(hands),
    bringFlat: () => drawFlatIn(hands),
    putIn: () => drawFlatIn(flightBetween(hands, door, share)),
    takeOut: () => drawBreadIn(flightBetween(door, hands, share)),
    bringBread: () => drawBreadIn(hands),
    putAway: () => { if (share < PUT_DOWN) drawBreadIn(flightBetween(hands, next, share / PUT_DOWN)); },
  };
  draws[name]?.();
}

// From a ball to a thin round cake, with both hands on the pin.
function drawRolling(painter, { x }, look, step) {
  const { y } = BAKER_TABLE;
  const skin = PALETTE[look.skin ?? 'skin'];
  const flat = smooth(step.share);
  const pin = crewThing('pin');
  const pinX = Math.round(x + rollSwing(step) * ROLL_WIDE);
  const pinTop = Math.round(y - 9 + flat * 3) - CEILING_HEIGHT;
  drawDough(painter, x, y, 9 + flat * 6, 6 - flat * 4);
  painter.stamp(pin, pinX - Math.floor(pin.width / 2), pinTop);
  [-7, 5].forEach((side) => {
    painter.rect(pinX + side - 1, pinTop, 4, 4, OUTLINE);
    painter.rect(pinX + side, pinTop + 1, 2, 2, skin[3]);
  });
}

// ---- the throwing: a small one in front of the face, with short arms that go along
// A short sleeve from the shoulder to a round little hand. side: -1 is left, 1 is right.
function drawShortArm(painter, { x, footY }, side, handHigh, look) {
  const skin = PALETTE[look.skin ?? 'skin'];
  const sleeve = PALETTE[look.top];
  const sleeveInk = side < 0 ? sleeve[3] : sleeve[2];
  const shoulder = { x: x + side * 5, y: footY - SHOULDERS_HIGH };
  const hand = { x: x + side * 7, y: footY - handHigh };
  const long = Math.max(2, Math.round(Math.abs(hand.y - shoulder.y)));
  const spots = Array.from({ length: long + 1 }, (_, index) => {
    const share = index / long;
    const middleX = shoulder.x + (hand.x - shoulder.x) * share;
    const middleY = shoulder.y + (hand.y - shoulder.y) * share;
    return { left: Math.round(middleX) - 1, top: Math.round(middleY) - 1 - CEILING_HEIGHT };
  });
  const { left: handLeft, top: handTop } = spots.at(-1);
  spots.forEach(({ left, top }) => {
    painter.rect(left - 1, top, 5, 3, OUTLINE);
    painter.rect(left, top - 1, 3, 5, OUTLINE);
  });
  spots.forEach(({ left, top }) => painter.rect(left, top, 3, 3, sleeveInk));
  painter.rect(handLeft, handTop, 3, 3, skin[3]);
  painter.rect(handLeft, handTop + 2, 3, 1, skin[2]);
}

// How high the dough is, from 0 in the hands to 1.
function throwHeight({ share, seconds }) {
  const throws = Math.round(seconds / CREW_SECONDS.throw);
  return arch((share * throws) % 1);
}

function drawThrowing(painter, { x, footY }, look, step) {
  const high = throwHeight(step);
  const sink = Math.round(1 - high);
  const middle = Math.round(x);
  const handHigh = THROWING_HANDS_HIGH + high * 2;
  [-1, 1].forEach((side) => drawShortArm(painter, { x: middle, footY: footY + sink }, side, handHigh, look));
  drawDough(painter, middle, Math.round(footY - THROWING_HANDS_HIGH - 2 - high * DOUGH_THROW_HIGH), 13, 3);
}

// The rack is behind everybody, and drawTable is called when everybody has been drawn, because they all stand behind the table.
function drawCrew(painter, { workers, ovens, stock, boards, time, isBlinking }, drawTable) {
  const places = CREW_PLACES.slice(0, 1 + workers);
  const delivered = places.reduce((sum, place) => sum + deliveredBy(place, ovens, time), 0);
  const crew = `${workers} ${ovens}`;
  if (stock.crew !== crew || stock.boards !== boards) {
    stock.crew = crew;
    stock.begin(boards, delivered);
  }
  stock.update(delivered, time);
  const everybody = places.map((place, index) => {
    const step = crewStepAt(place, ovens, time);
    return { look: CREW_LOOKS[index], step, position: crewPositionAt(step) };
  });
  const fromBack = [...everybody].sort((one, other) => one.position.footY - other.position.footY);
  drawRackStock(painter, stock, time);
  drawDoughTub(painter, time);
  fromBack.forEach(({ look, step, position }) => {
    const isRolling = step.name === 'roll';
    const isThrowing = step.name === 'throw';
    const rollBend = isRolling ? Math.abs(rollSwing(step)) : 0;
    const bend = isThrowing ? Math.round(1 - throwHeight(step)) : rollBend;
    stampCrew(painter, look, { isBlinking, handsHidden: isRolling, armsHidden: isThrowing }, position, bend);
    if (isThrowing) drawThrowing(painter, position, look, step);
    drawInHands(painter, position, step, stock.nextPlace);
  });
  drawTable();
  everybody.forEach(({ look, step, position }) => {
    if (step.name === 'roll') drawRolling(painter, position, look, step);
  });
}
