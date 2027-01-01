// The geese of the wish fish: a whole flock storms in, skids to a stop before the king, stares at him, and then it bursts:
// HONK! Geese run and fly in all directions, one lands on the guard's head, one on the king's lap, one against a window.
// At the very end a lost gosling comes running after them.
{
  const TIMES = { seconds: 6, rumble: 0.1, enter: 0.25, stare: 1.3, breath: 1.62, burst: 1.74, gosling: 2.95, goslingStops: 4.35, motherCalls: 4.6, motherJumps: 4.85 };
  const FLOCK = 18;
  const GREY_ONES = [2, 7, 13, 17];
  const GUARD_RIDER = 1;
  const LOUDEST = 5; // one single honk in the silence
  const DREAMER = 8; // looks the wrong way first
  const DOOR_X = 218; // behind the right edge of the picture
  const LEFT_EDGE = -14;
  const FRAME = { width: 24, height: 24, footX: 9, footY: 22 };
  const LEG_SPEED = 15; // drawings per second
  const WING_SPEED = 13;
  const GUARD_HEAD = { x: 7.5, y: 96, lift: 26 };
  const KING_LAP = { x: 48, y: 97, lift: 31 };
  const WINDOW = { x: 148, y: 74, lift: 30 };

  // ---- drawings. All of them look to the right; 4 to 1 are the feathers from light to dark.
  const HEADS = {
    run: { x: 13, y: 7, rows: ['444..', '4X4oo', '444O.'] },
    runHonk: { x: 13, y: 7, rows: ['444ooo', '4X4t..', '444OO.'] },
    up: { x: 10, y: 5, rows: ['444..', '4X4oo', '444O.'] },
    upHonk: { x: 10, y: 5, rows: ['444ooo', '4X4t..', '444OO.'] },
  };
  const NECKS = {
    run: { x: 10, y: 10, rows: ['..444', '.444.', '444..'] },
    up: { x: 9, y: 8, rows: ['.44', '.44', '.44', '.44', '444'] },
  };
  const BODY = { x: 1, y: 12, rows: ['2..........', '44..4444444', '44444444444', '.4444444443', '.2444444432', '..22222222.'] };
  const LEGS = {
    spread: { x: 2, y: 18, rows: ['..O..o...', '.O....o..', '.OO....oo'] },
    pass: { x: 2, y: 18, rows: ['...Oo....', '..O.o....', '....oo...'] },
    spreadBack: { x: 2, y: 18, rows: ['..o..O...', '.o....O..', '.oo....OO'] },
    passBack: { x: 2, y: 18, rows: ['...oO....', '..o.O....', '....OO...'] },
    stand: { x: 2, y: 18, rows: ['...o.o...', '...o.o...', '...oooo..'] },
    fly: { x: 0, y: 17, rows: ['..oo......', 'oooo......'] },
    none: { x: 0, y: 0, rows: [] },
  };
  const WINGS = {
    up: { x: 0, y: 4, rows: ['.22......', '2442.....', '24442....', '.24442...', '.244442..', '..244442.', '..1444442', '...144442', '....1111.'] },
    level: { x: 0, y: 11, rows: ['222.......', '.24422222.', '..244444421', '...1244421.', '....11111..'] },
    down: { x: 4, y: 13, rows: ['.2222.', '144442', '144442', '144442', '.14442', '.1442.', '..11..'] },
    folded: { x: 2, y: 14, rows: ['.222222', '1222222', '.11111.'] },
  };
  const WHITE = { 4: '#ffffff', 3: PALETTE.white[2], 2: PALETTE.white[2], 1: PALETTE.white[1] };
  const GREY = { 4: PALETTE.stone[4], 3: PALETTE.stone[3], 2: PALETTE.stone[2], 1: PALETTE.stone[1] };
  const BEAK = { o: PALETTE.orange[3], O: PALETTE.orange[2], t: PALETTE.red[2], X: OUTLINE };
  const LEG_ROUND = ['spread', 'pass', 'spreadBack', 'passBack'];
  const WING_ROUND = ['up', 'level', 'down', 'level'];

  const drawGoose = (feathers, { neck, head, legs, wings }) => {
    const layer = new PixelLayer(FRAME.width, FRAME.height);
    const colors = { ...feathers, ...BEAK };
    const pieces = [LEGS[legs], NECKS[neck], BODY, HEADS[head], WINGS[wings]];
    layer.outlined((part) => pieces.forEach(({ rows, x, y }) => part.map(rows, colors, x + 1, y + 1)));
    return layer;
  };
  const bothSides = (layer) => ({ right: layer, left: mirrored(layer) });

  // Every pose is drawn once: run0 to run3, runHonk0 to runHonk3, fly0 to fly3, stand, standHonk, sit, sitHonk, sitFlap.
  const drawingsOf = (feathers) => {
    const drawings = {};
    const add = (name, parts) => {
      const layer = drawGoose(feathers, parts);
      drawings[name] = bothSides(layer);
    };
    [0, 1, 2, 3].forEach((step) => {
      const legs = LEG_ROUND[step];
      const wings = WING_ROUND[step];
      add(`run${step}`, { neck: 'run', head: 'run', legs, wings });
      add(`runHonk${step}`, { neck: 'run', head: 'runHonk', legs, wings });
      add(`fly${step}`, { neck: 'run', head: 'runHonk', legs: 'fly', wings });
    });
    add('stand', { neck: 'up', head: 'up', legs: 'stand', wings: 'folded' });
    add('standHonk', { neck: 'up', head: 'upHonk', legs: 'stand', wings: 'folded' });
    add('sit', { neck: 'up', head: 'up', legs: 'none', wings: 'folded' });
    add('sitHonk', { neck: 'up', head: 'upHonk', legs: 'none', wings: 'folded' });
    add('sitFlap', { neck: 'up', head: 'upHonk', legs: 'none', wings: 'up' });
    return drawings;
  };

  // Flat against the glass, seen from behind.
  const FLAT_ROWS = [
    '44.......44.......44',
    '2444....4444....4442',
    '.24444..4444..44442.',
    '.2244444444444444422',
    '...22444444444422...',
    '.....2444444442.....',
    '......24444442......',
    '......22444422......',
    '.....oo.2222.oo.....',
    '.....o...22...o.....',
  ];
  const flatGoose = () => {
    const layer = new PixelLayer(22, 12);
    layer.outlined((part) => part.map(FLAT_ROWS, { ...WHITE, ...BEAK }, 1, 1));
    return layer;
  };

  const GOSLING = { yellow: { 4: PALETTE.gold[4], 3: PALETTE.gold[3], 2: PALETTE.gold[2] }, width: 12, height: 12, footX: 5 };
  const GOSLING_BODY = ['.....33..', '....3X3oo', '....333..', '3..3333..', '43444333.', '.3443333.', '..22222..'];
  const GOSLING_LEGS = { stand: ['...o.o...', '...oooo..'], run0: ['..o...o..', '.oo...oo.'], run1: ['....oo...', '....oo...'] };
  const drawGosling = (legs) => {
    const layer = new PixelLayer(GOSLING.width, GOSLING.height);
    const rows = [...GOSLING_BODY, ...GOSLING_LEGS[legs]];
    layer.outlined((part) => part.map(rows, { ...GOSLING.yellow, ...BEAK }, 1, 1));
    return bothSides(layer);
  };

  const FEATHER_ROWS = [['.44', '442', '2..'], ['44.', '.244', '..2'], ['4442', '.22.']];
  const drawFeather = (rows) => {
    const layer = new PixelLayer(6, 5);
    layer.outlined((part) => part.map(rows, WHITE, 1, 1), PALETTE.white[0]);
    return layer;
  };

  // ---- a way: places with times. Between two of them one moves evenly, with an extra hop if wanted.
  class Way {
    constructor(time, place) {
      this.keys = [{ time, lift: 0, pose: 'stand', hop: 0, ...place }];
    }

    get last() { return this.keys[this.keys.length - 1]; }

    wait(until, pose, side) {
      const { x, y, lift } = this.last;
      Object.assign(this.last, { pose, side, hop: 0 });
      this.keys.push({ time: Math.max(until, this.last.time), x, y, lift, pose, hop: 0 });
      return this;
    }

    // "speed" in squares per second, or "seconds"
    go({ x, y = this.last.y, lift = 0, speed = 80, seconds = null, pose = 'run', hop = 0, curve = null }) {
      const from = this.last;
      const distance = Math.hypot(x - from.x, y - from.y);
      const length = seconds ?? distance / speed;
      Object.assign(from, { pose, hop, curve, side: null });
      this.keys.push({ time: from.time + length, x, y, lift, pose, hop: 0 });
      return this;
    }

    at(time) {
      const next = this.keys.findIndex((key) => key.time > time);
      if (next === 0) return { ...this.keys[0], isHere: false };
      if (next === -1) return { ...this.last, isHere: false };
      const from = this.keys[next - 1];
      const to = this.keys[next];
      const plainShare = shareOf(time, from.time, to.time - from.time);
      const share = from.curve ? from.curve(plainShare) : plainShare;
      const x = from.x + (to.x - from.x) * share;
      const y = from.y + (to.y - from.y) * share;
      const lift = from.lift + (to.lift - from.lift) * plainShare + from.hop * arch(plainShare);
      const wayX = to.x - from.x;
      const side = from.side ?? (wayX < 0 ? 'left' : 'right');
      return { x, y, lift, pose: from.pose, side, isHere: true };
    }
  }

  const skid = (share) => 1 - (1 - share) ** 1.8;

  // ---- who goes where after the bang
  const RUNS = [
    [{ x: 60, y: 104 }, { x: LEFT_EDGE, y: 108 }],
    [{ x: 50, y: 110 }, { x: LEFT_EDGE, y: 102 }],
    [{ x: 76, y: 101 }, { x: 54, y: 106 }, { x: 96, y: 110 }, { x: DOOR_X, y: 104 }], // changes his mind
    [{ x: 30, y: 99 }, { x: LEFT_EDGE, y: 111 }],
    [{ x: 140, y: 103 }, { x: DOOR_X, y: 99 }],
    [{ x: 150, y: 110 }, { x: DOOR_X, y: 111 }],
    [{ x: 132, y: 84 }, { x: 176, y: 80 }, { x: DOOR_X, y: 86 }],
    [{ x: 165, y: 104 }, { x: 128, y: 109 }, { x: DOOR_X, y: 107 }], // another one
    [{ x: 100, y: 80 }, { x: 150, y: 82 }, { x: DOOR_X, y: 78 }],
    [{ x: 120, y: 106 }, { x: 66, y: 103 }, { x: LEFT_EDGE, y: 105 }],
    [{ x: 118, y: 140 }], // towards us
    [{ x: 74, y: 140 }],
  ];
  const FLIGHTS = [
    [{ x: 160, y: 98, lift: 62 }, { x: DOOR_X, y: 98, lift: 70 }],
    [{ x: 74, y: 112, lift: 84 }, { x: LEFT_EDGE, y: 112, lift: 92 }],
    [{ x: 128, y: 112, lift: 78 }, { x: DOOR_X, y: 112, lift: 50 }],
  ];

  // The bunch stands in three rows.
  const pileOf = (index) => {
    const row = index % 3;
    const column = Math.floor(index / 3);
    const restlessX = 3 * noiseAt(index, 31);
    const restlessY = 2 * noiseAt(index, 33);
    return { x: 71 + column * 7.4 + row * 2.3 + restlessX, y: 97.5 + row * 5 + restlessY };
  };

  const entranceOf = (index) => {
    const pile = pileOf(index);
    const start = TIMES.enter + 0.28 * noiseAt(index, 3);
    const way = new Way(start, { x: DOOR_X + index * 1.5, y: pile.y });
    const arrival = TIMES.stare - 0.18 * noiseAt(index, 5);
    way.go({ ...pile, seconds: arrival - start, curve: skid });
    const jump = TIMES.burst + 0.07 * noiseAt(index, 7);
    const isDreamer = index === DREAMER;
    if (isDreamer) way.wait(TIMES.stare + 0.2, 'stand', 'right');
    const isLoudest = index === LOUDEST;
    if (isLoudest) way.wait(TIMES.stare + 0.08, 'stand', 'left');
    if (isLoudest) way.wait(TIMES.stare + 0.2, 'standHonk', 'left');
    way.wait(TIMES.breath, 'stand', 'left');
    way.wait(jump, 'standHonk', 'left');
    return way;
  };

  const runaway = (index, places) => {
    const way = entranceOf(index);
    const speed = 50 + 17 * places.length + 24 * noiseAt(index, 11);
    const [first, ...others] = places;
    const pop = 14 + 16 * noiseAt(index, 13);
    const { x, y } = way.last;
    way.go({ x: x + (first.x - x) * 0.6, y: y + (first.y - y) * 0.6, seconds: 0.42, hop: pop, pose: 'fly' });
    [first, ...others].forEach((place) => way.go({ ...place, speed }));
    return way;
  };

  const flyer = (index, places) => {
    const way = entranceOf(index);
    const [first, second] = places;
    way.go({ ...first, seconds: 0.75, pose: 'fly' });
    way.go({ ...second, seconds: 0.85, pose: 'fly' });
    return way;
  };

  const guardRider = (index) => {
    const way = entranceOf(index);
    way.go({ x: 34, y: 103, seconds: 0.42, hop: 12, pose: 'fly' });
    way.go({ ...GUARD_HEAD, seconds: 0.36, hop: 9, pose: 'fly' });
    way.wait(TIMES.motherCalls, 'ride', 'right');
    way.wait(TIMES.motherJumps, 'sitHonk', 'right');
    way.go({ x: 24, y: 103, seconds: 0.34, hop: 8, pose: 'fly' });
    way.wait(5.32, 'stand', 'right');
    way.go({ x: LEFT_EDGE, y: 106, speed: 78 });
    return way;
  };

  const lapSitter = (index) => {
    const way = entranceOf(index);
    way.go({ ...KING_LAP, seconds: 0.55, hop: 14, pose: 'fly' });
    way.wait(2.95, 'sit', 'right');
    way.wait(3.2, 'sitHonk', 'right');
    way.go({ x: 110, y: 99, lift: 52, seconds: 0.5, pose: 'fly' }); // deeply offended
    way.go({ x: DOOR_X, y: 99, lift: 66, seconds: 0.72, pose: 'fly' });
    return way;
  };

  const windowFlyer = (index) => {
    const way = entranceOf(index);
    way.go({ ...WINDOW, seconds: 0.5, hop: 5, pose: 'fly' });
    way.wait(way.last.time + 0.45, 'flat');
    way.go({ ...WINDOW, lift: 2, seconds: 0.75, pose: 'flat', curve: smooth });
    way.go({ x: DOOR_X, y: 80, speed: 80 });
    return way;
  };

  // A small kingdom has no guard: she stands at his place.
  const mother = (index) => {
    const way = entranceOf(index);
    way.go({ x: 30, y: 103, seconds: 0.5, hop: 12, pose: 'fly' });
    way.wait(TIMES.motherCalls, 'stand', 'right');
    way.wait(5.32, 'standHonk', 'right');
    way.go({ x: LEFT_EDGE, y: 106, speed: 78 });
    return way;
  };

  const waysOfFlock = (hasGuard) => {
    const specials = { [GUARD_RIDER]: hasGuard ? guardRider : mother, 3: lapSitter, 12: windowFlyer };
    const runs = [...RUNS];
    const flights = [...FLIGHTS];
    return Array.from({ length: FLOCK }, (_, index) => {
      const special = specials[index];
      if (special) return special(index);
      const isFlyer = flights.length > 0 && index % 5 === 4;
      if (isFlyer) return flyer(index, flights.shift());
      const places = runs.shift();
      return runaway(index, places);
    });
  };

  const waysOfGosling = () => {
    const way = new Way(TIMES.gosling, { x: DOOR_X, y: 105 });
    way.go({ x: 76, y: 105, seconds: TIMES.goslingStops - TIMES.gosling });
    way.wait(4.55, 'stand', 'left');
    way.wait(4.72, 'stand', 'right');
    way.wait(4.9, 'stand', 'left');
    way.go({ x: 70, y: 105, seconds: 0.26, hop: 7 }); // there she is!
    way.go({ x: LEFT_EDGE, y: 107, seconds: 0.72 });
    return way;
  };

  const stepOf = (time, speed, offset) => Math.floor(time * speed + offset) % 4;

  const gooseLayer = (drawings, flat, place, time, index) => {
    const { pose, side } = place;
    if (pose === 'flat') return flat;
    const offset = index * 1.7;
    const isHonking = noiseAt(Math.floor(time * 3 + offset), index, 2) > 0.5;
    const wingStep = stepOf(time, WING_SPEED, offset);
    const legStep = stepOf(time, LEG_SPEED, offset);
    const names = {
      run: isHonking ? `runHonk${legStep}` : `run${legStep}`,
      fly: `fly${wingStep}`,
      ride: wingStep < 2 && isHonking ? 'sitFlap' : 'sit',
    };
    const name = names[pose] ?? pose;
    return drawings[name][side];
  };

  const drawGooseAt = (painter, layer, place) => {
    const { x, y, lift, pose, side } = place;
    const shadowStrength = Math.max(0.1, 0.32 - lift * 0.004);
    const isOnFloor = pose !== 'flat' && !['ride', 'sit', 'sitHonk', 'sitFlap'].includes(pose);
    if (isOnFloor) drawShadow(painter, x, y, 6, shadowStrength);
    if (pose === 'flat') {
      painter.stamp(layer, x - 11, y - lift - 12);
      return;
    }
    const footX = side === 'right' ? FRAME.footX : FRAME.width - FRAME.footX;
    painter.stamp(layer, x - footX, y - FRAME.footY - lift);
  };

  // ---- people hop when a goose runs between their feet
  const HOP = { seconds: 0.36, height: 6, rest: 0.12, tilt: 0.09 };
  class Hopper {
    constructor(hall, figure) {
      this.hall = hall;
      this.figure = figure;
      this.reach = figure.look ? figureOf(figure.look).front : 8;
      this.start = -9;
      this.direction = 1;
    }

    isTouchedBy({ x, y, lift, pose, isHere }) {
      const isNear = Math.abs(x - this.figure.x) < this.reach;
      const isAtFeet = Math.abs(y - this.figure.y) < 13 && lift < 9;
      return isHere && pose !== 'stand' && isNear && isAtFeet;
    }

    jump(time) {
      if (time < this.start + HOP.seconds + HOP.rest) return;
      this.start = time;
      this.direction = -this.direction;
    }

    update(time, places) {
      if (places.some((place) => this.isTouchedBy(place))) this.jump(time);
      const up = arch(shareOf(time, this.start, HOP.seconds));
      const style = this.hall.styleOf(this.figure);
      style.lift = HOP.height * up;
      style.turn = HOP.tilt * up * this.direction;
    }
  }

  // ---- feathers: thrown up by the bang, then they sail down
  const FEATHERS = 20;
  const makeFeather = (index) => {
    const isFromBang = index < 14;
    const start = isFromBang ? TIMES.burst + 0.1 * noiseAt(index, 21) : 2 + 1.6 * noiseAt(index, 22);
    return {
      start,
      x: 94 + (noiseAt(index, 23) - 0.5) * (isFromBang ? 90 : 150),
      top: 30 + 38 * noiseAt(index, 24),
      floor: 100 + 11 * noiseAt(index, 25),
      fall: 15 + 9 * noiseAt(index, 26),
      phase: 6 * noiseAt(index, 27),
      drawing: index % FEATHER_ROWS.length,
      isFromBang,
    };
  };

  const placeOfFeather = (feather, time) => {
    const age = time - feather.start;
    const rise = slowDown(shareOf(age, 0, 0.35));
    const bangX = 94 + (feather.x - 94) * rise;
    const fallen = Math.max(0, age - 0.3) * feather.fall;
    const risenTop = feather.isFromBang ? 92 + (feather.top - 92) * rise : feather.top;
    const y = Math.min(feather.floor, risenTop + fallen);
    const sway = y < feather.floor ? 3 * Math.sin(age * 3 + feather.phase) * rise : 0;
    const x = (feather.isFromBang ? bangX : feather.x) + sway;
    return { x, y };
  };

  // ---- sounds: [second, recording, half tones, volume]
  const HONKS = [
    [0.25, 'goose-ask', 3, 0.14], [0.5, 'goose-happy', -2, 0.2], [0.75, 'goose-ask', 5, 0.26], [1, 'goose-happy', 2, 0.24],
    [1.4, 'goose-ask', 4, 0.2], [1.64, 'goose-happy', -4, 0.5], [1.76, 'goose-happy', 3, 0.4], [1.9, 'goose-sad', 6, 0.35], [2.1, 'goose-happy', 0, 0.35],
    [2.35, 'goose-ask', 7, 0.3], [2.6, 'goose-happy', -6, 0.35], [2.85, 'goose-sad', 2, 0.28], [3.15, 'goose-happy', 5, 0.26],
    [3.4, 'goose-ask', -3, 0.34], [4.4, 'goose-ask', 13, 0.3], [4.62, 'goose-happy', -2, 0.45], [4.95, 'goose-happy', 14, 0.34],
  ];
  const NOISES = [
    [1.72, 'whoosh', 2, 0.35], [1.74, 'hop', 0, 0.3], [2.24, 'boot', 5, 0.4], [2.52, 'armour', 2, 0.4], [4.85, 'armour', 5, 0.2],
  ];

  HALL_SHOWS.geese = {
    seconds: TIMES.seconds,
    sounds: ['goose-ask', 'goose-happy', 'goose-sad', 'whoosh', 'hop', 'boot', 'armour'],
    make(hall) {
      const white = drawingsOf(WHITE);
      const grey = drawingsOf(GREY);
      const flat = flatGoose();
      const goslingDrawings = { stand: drawGosling('stand'), run0: drawGosling('run0'), run1: drawGosling('run1') };
      const featherDrawings = FEATHER_ROWS.map(drawFeather);
      const feathers = Array.from({ length: FEATHERS }, (_, index) => makeFeather(index));
      const ways = waysOfFlock(hall.hasGuard);
      const goslingWay = waysOfGosling();
      const hoppers = hall.crowd.map((figure) => new Hopper(hall, figure));
      const calls = [...HONKS, ...NOISES.filter(([, name]) => hall.hasGuard || name !== 'armour')].sort((one, other) => one[0] - other[0]);
      let now = 0;
      let hasShaken = false;

      const geese = ways.map((way, index) => {
        const drawings = GREY_ONES.includes(index) ? grey : white;
        const goose = { y: 0, place: way.at(0) };
        goose.update = (time) => {
          goose.place = way.at(time);
          goose.y = goose.place.y;
        };
        goose.draw = (painter) => {
          if (!goose.place.isHere) return;
          const layer = gooseLayer(drawings, flat, goose.place, now, index);
          drawGooseAt(painter, layer, goose.place);
        };
        return goose;
      });
      const gosling = {
        y: 105,
        place: goslingWay.at(0),
        update(time) { gosling.place = goslingWay.at(time); },
        draw(painter) {
          const { x, y, lift, pose, side, isHere } = gosling.place;
          if (!isHere) return;
          const legs = pose === 'run' ? `run${Math.floor(now * 18) % 2}` : 'stand';
          const layer = goslingDrawings[legs][side];
          drawShadow(painter, x, y, 4, 0.3);
          painter.stamp(layer, x - GOSLING.width / 2, y - GOSLING.height + 1 - lift);
        },
      };
      const actors = [...geese, gosling];
      actors.forEach((actor) => hall.addActor(actor));

      const playCalls = (time) => {
        while (calls.length > 0 && calls[0][0] <= time) {
          const [, name, tone, volume] = calls.shift();
          sound.play(name, { tone, volume });
        }
      };

      // The goose on his head goes up and down with him.
      const followGuard = () => {
        if (!hall.hasGuard) return;
        const { place } = geese[GUARD_RIDER];
        const isRiding = ['ride', 'sitHonk'].includes(place.pose);
        if (isRiding) place.lift += hall.styleOf(hall.guard).lift ?? 0;
      };

      const moveGuard = (time) => {
        if (!hall.hasGuard) return;
        const landing = arch(shareOf(time, 2.5, 0.3));
        const leaving = arch(shareOf(time, TIMES.motherJumps, 0.22));
        const isRidden = time > 2.52 && time < TIMES.motherJumps;
        const style = hall.styleOf(hall.guard);
        style.middle = 0;
        style.tall = 1 - 0.12 * landing - 0.07 * leaving;
        if (isRidden) style.turn = 0.035 * Math.sin(time * 9);
      };

      const moveKing = (time) => {
        const fright = arch(shareOf(time, TIMES.burst, 0.34));
        const landing = arch(shareOf(time, 2.28, 0.26));
        const style = hall.styleOf(hall.king);
        style.lift = 3 * fright - 1.2 * landing;
      };

      return {
        update(time) {
          now = time;
          actors.forEach((actor) => actor.update(time));
          playCalls(time);
          const places = geese.map((goose) => goose.place);
          hoppers.forEach((hopper) => hopper.update(time, places));
          moveGuard(time);
          followGuard();
          if (!hasShaken && time >= 2.95) hall.king.shakeHead();
          if (time >= 2.95) hasShaken = true;
          moveKing(time);
          const coming = shareOf(time, TIMES.rumble, 0.5) * (1 - shareOf(time, 1, 0.3));
          const bang = 1 - shareOf(time, TIMES.burst, 0.3);
          hall.shake = time < TIMES.burst ? 0.28 * coming : 0.7 * bang;
          const isLookingBack = time > 0.15 && time < 0.95;
          hall.others.forEach((other) => other.turnTo(!isLookingBack));
        },
        front(painter, time) {
          feathers.forEach((feather) => {
            const age = time - feather.start;
            const fading = 1 - shareOf(time, TIMES.seconds - 1, 0.8);
            if (age < 0 || fading <= 0) return;
            const { x, y } = placeOfFeather(feather, time);
            const layer = featherDrawings[feather.drawing];
            const coming = shareOf(age, 0, 0.15);
            painter.faded(fading * coming, () => painter.stamp(layer, x, y));
          });
        },
        end() {
          actors.forEach((actor) => hall.removeActor(actor));
          hall.others.forEach((other) => other.turnTo(true));
        },
      };
    },
  };
}
