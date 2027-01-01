// The quiet Glenn: nobody changes, only the picture itself trembles twice for a moment while he speaks, like a loose cable.
{
  const TICK = 0.06; // seconds; a broken picture jumps, it never glides
  const BURSTS = [{ from: 0.55, to: 0.91, power: 1 }, { from: 1.75, to: 1.99, power: 0.6 }];
  const BANDS = 14; // the picture trembles in so many rows
  const WIDEST = 3; // squares
  const EDGES = [{ color: 'rgba(63, 224, 232, 0.5)', side: -1 }, { color: 'rgba(232, 63, 192, 0.5)', side: 1 }];

  const burstAt = (time) => BURSTS.find(({ from, to }) => time >= from && time < to);

  HALL_SHOWS['glenn-trembles'] = {
    seconds: 2.2,
    make() {
      let burstsHeard = 0;
      const square = SHOW_PICTURE.width / VIEW.width;
      const bandHeight = Math.ceil(SHOW_PICTURE.height / BANDS);

      // Most rows stand still in every tick, and the others slip to one side with a coloured edge.
      const tremble = (context, time, picture) => {
        const { power } = burstAt(time);
        const tick = Math.floor(time / TICK);
        for (let band = 0; band < BANDS; band += 1) {
          const chance = noiseAt(tick, band, 4);
          if (chance < 0.45) continue;
          const side = noiseAt(tick, band, 9) < 0.5 ? -1 : 1;
          const slip = side * Math.ceil(chance * WIDEST * power) * square;
          const top = band * bandHeight;
          context.drawImage(picture, 0, top, picture.width, bandHeight, slip, top, picture.width, bandHeight);
          const edge = EDGES[band % EDGES.length];
          const isLineSeen = chance > 0.8;
          if (!isLineSeen) continue;
          context.fillStyle = edge.color;
          context.fillRect(0, top, picture.width, square);
        }
      };

      const crackle = ({ power }) => {
        sound.slide({ from: 420, to: 180, seconds: 0.07, shape: 'square', volume: 0.05 * power });
        sound.slide({ from: 900, to: 700, seconds: 0.05, shape: 'square', volume: 0.04 * power, delay: 0.1 });
        sound.slide({ from: 300, to: 520, seconds: 0.08, shape: 'square', volume: 0.05 * power, delay: 0.19 });
      };

      return {
        over: null,
        update(time) {
          const next = BURSTS[burstsHeard];
          const isNextDue = next && time >= next.from;
          if (isNextDue) {
            crackle(next);
            burstsHeard += 1;
          }
          this.over = burstAt(time) ? tremble : null; // a copy of the picture costs something, so only then
        },
      };
    },
  };
}
