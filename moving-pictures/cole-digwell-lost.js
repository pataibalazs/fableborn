// Nobody has helped the eight people in the mine: eight suppers are ready, and eight chairs are empty. Five moving versions.
{
  const P = PALETTE;

  const WIDE = 96;

  const TALL = 52;

  // From -1 to 1 and back again in so many seconds.
  const wave = (time, seconds, shift = 0) => {
    const turns = time / seconds + shift;
    return Math.sin(turns * Math.PI * 2);
  };

  // How far something is that happens once in every round, from 0 to 1. Before and after it stands at 1.
  const againShare = (time, every, at, length) => {
    const since = (((time - at) % every) + every) % every;
    return clamp(since / length, 0, 1);
  };

  const isBetween = (time, from, to) => time >= from && time < to;

  const mix = (from, to, share) => from + (to - from) * share;

  const drawnOnce = (draw, wide = WIDE, tall = TALL) => {
    const layer = new PixelLayer(wide, tall);
    draw(layer);
    return layer;
  };

  const outlinedOnce = (draw, wide = WIDE, tall = TALL, line = OUTLINE) => {
    const layer = new PixelLayer(wide, tall);
    layer.outlined(draw, line);
    return layer;
  };

  const stampFaded = (layer, sprite, strength, x = 0, y = 0) => {
    if (strength <= 0) return;
    layer.context.globalAlpha = Math.min(1, strength);
    layer.stamp(sprite, x, y);
    layer.context.globalAlpha = 1;
  };

  // Bands of colour from the top, [first row, colour]. A row of single dots joins two of them.
  const drawSky = (layer, bands) => {
    bands.forEach(([top, color], index) => {
      layer.rect(0, top, WIDE, TALL - top, color);
      if (index === 0) return;
      for (let x = 0; x < WIDE; x += 2) layer.dot(x, top - 1, color);
    });
  };

  const ROUND = 6; // seconds, the same for all five

  // ---- 5: much later. The winter is over, and flowers grow in the eight helmets
  const BLOSSOMS = [P.red[3], P.gold[3], P.pink[2], P.white[4], P.blue[3], P.orange[3], P.purple[3], P.gold[4]];
  const BACK_FIRST = [0, 2, 4, 6, 1, 3, 5, 7];
  const surprise = {
    intro: 4.6,
    loop: ROUND,
    make() {
      const WINGS = [['.....', 'W...W', 'WBKBW', '.BKB.', '.W.W.'], ['W...W', 'WB.BW', 'BBKBB', '.BKB.', 'WB.BW']]; // half closed, open
      const butterfly = WINGS.map((rows) => outlinedOnce((part) => part.map(rows, { W: '#ffffff', B: '#9cd4f4', K: '#2c3454' }, 1, 1), 7, 7, '#3c5484'));
      const sky = drawnOnce((layer) => drawSky(layer, [[0, '#7ea8d8'], [9, '#a4c4dc'], [17, '#dcd4c4'], [25, '#f4dca8']]));
      const winterSky = drawnOnce((layer) => drawSky(layer, [[0, '#6a7cae'], [9, '#8a9cc4'], [17, '#b4bed6'], [25, '#d4d6e2']]));
      const drawHill = ([edge, usual, shade, ground]) => drawnOnce((layer) => {
        fillCorners(layer, [[-8, 44], [8, 26], [28, 13], [48, 7], [72, 12], [104, 30], [104, 44]], usual);
        fillCorners(layer, [[8, 26], [28, 13], [48, 7], [72, 12], [104, 30], [104, 32], [72, 14], [48, 9], [28, 15], [8, 28]], edge);
        fillCorners(layer, [[62, 44], [80, 24], [104, 34], [104, 44]], shade);
        layer.rect(0, 31, WIDE, 21, ground);
        for (let x = 0; x < WIDE; x += 2) layer.dot(x, 30, ground);
        for (let i = 0; i < 22; i += 1) {
          const x = Math.floor(noiseAt(i, 21) * 94);
          const y = 33 + Math.floor(noiseAt(i, 22) * 18);
          layer.rect(x, y, 2, 1, shade);
        }
      });
      const hill = drawHill([P.grass[3], P.grass[2], '#479439', P.grass[2]]);
      const snowHill = drawHill(['#ffffff', '#dfe4f2', '#c3cbe4', '#dfe4f2']);
      const mine = drawnOnce((layer) => {
        layer.outlined((part) => {
          part.rect(36, 13, 24, 3, P.wood[3]);
          part.rect(36, 13, 24, 1, P.wood[4]);
          part.rect(38, 16, 3, 13, P.wood[2]);
          part.rect(55, 16, 3, 13, P.wood[2]);
          part.rect(41, 16, 14, 13, '#2a1c38');
        });
        layer.outlined((part) => fillCorners(part, [[39, 18], [42, 17], [58, 25], [56, 28]], P.wood[3])); // closed with two boards
        layer.outlined((part) => fillCorners(part, [[38, 25], [54, 17], [57, 19], [41, 28]], P.wood[4]));
        layer.rect(35, 30, 26, 1, 'rgba(30, 40, 50, .3)');
      });
      // four helmets stand behind and four in front: [left, floor]
      const places = [[6, 41], [14, 50], [29, 41], [37, 50], [52, 41], [60, 50], [75, 41], [80, 50]];
      const helmet = outlinedOnce((part) => { // it lies on its back like a pot
        part.rect(1, 1, 13, 1, P.stone[1]);
        part.rect(2, 2, 11, 3, P.stone[3]);
        part.rect(2, 2, 3, 2, P.stone[4]);
        part.rect(11, 2, 2, 3, P.stone[2]);
        part.rect(3, 5, 9, 1, P.stone[2]);
        part.rect(4, 6, 7, 1, P.stone[2]);
        part.rect(6, 2, 4, 4, P.gold[3]);
        part.rect(7, 3, 2, 2, P.gold[4]);
      }, 15, 8);
      const snowCap = drawnOnce((layer) => {
        layer.rect(3, 0, 9, 1, '#ffffff');
        layer.rect(1, 1, 13, 1, '#ffffff');
      }, 15, 2);
      const drawFlower = (layer, time, index, grown) => {
        if (grown <= 0) return;
        const sway = wave(time - this.intro, index % 2 ? ROUND / 2 : ROUND / 4, index * 0.11);
        const tall = Math.round(grown * (7 + (index * 5) % 4));
        const [left, floor] = places[index];
        const foot = left + 7;
        const ground = floor - 7;
        for (let up = 0; up < tall; up += 1) {
          const aside = Math.round(sway * (up / 10) ** 2 * 2.4);
          layer.rect(foot + aside, ground - up, 1, 1, P.leaf[1]);
        }
        if (tall > 3) {
          layer.rect(foot - 2, ground - 2, 2, 1, P.leaf[3]);
          layer.rect(foot + 1, ground - 3, 2, 1, P.leaf[2]);
        }
        const open = shareOf(grown, 0.7, 0.3);
        if (open <= 0) return;
        const headX = foot + Math.round(sway * (tall / 10) ** 2 * 2.4);
        const headY = ground - tall;
        const color = BLOSSOMS[index];
        if (open < 0.5) {
          layer.rect(headX - 1, headY - 1, 2, 2, color);
          return;
        }
        layer.rect(headX - 2, headY - 1, 5, 2, color);
        layer.rect(headX - 1, headY - 2, 3, 4, color);
        layer.rect(headX, headY - 1, 1, 2, index === 1 || index === 7 ? P.orange[2] : P.gold[3]);
      };
      const drawBird = (layer, x, y, { isFlying, flap, isPecking }) => {
        layer.outlined((part) => {
          part.rect(x - 3, y - 4, 6, 3, P.blue[3]);
          part.rect(x - 1, y - 2, 4, 2, P.orange[3]);
          part.rect(x - 5, y - 4, 2, 1, P.blue[2]);
          const head = isPecking ? 2 : 0;
          part.rect(x + 1, y - 7 + head, 4, 4, P.blue[3]);
          if (isFlying) part.rect(x - 3, flap ? y - 8 : y - 2, 4, 4, P.blue[2]);
          else part.rect(x - 3, y - 4, 4, 2, P.blue[2]);
        });
        const headDown = isPecking ? 2 : 0;
        layer.dot(x + 3, y - 6 + headDown, OUTLINE);
        layer.rect(x + 5, y - 5 + headDown, 1, 1, P.gold[3]);
      };
      return (layer, time) => {
        const thaw = smooth(shareOf(time, 0.8, 1.3));
        layer.stamp(sky);
        stampFaded(layer, winterSky, 1 - thaw);
        const drift = (time - this.intro) / ROUND;
        [[10, 5, 0], [58, 9, 0.4]].forEach(([, y, shift]) => { // clouds
          const share = (((drift + shift) % 1) + 1) % 1;
          const x = Math.round(share * 120) - 22;
          layer.rect(x + 3, y - 1, 10, 1, '#f4f4f4');
          layer.rect(x, y, 19, 2, '#f4f4f4');
          layer.rect(x + 2, y + 2, 15, 1, '#dce4ee');
        });
        layer.stamp(hill);
        stampFaded(layer, snowHill, 1 - thaw);
        layer.stamp(mine);
        if (thaw < 0.7) layer.rect(35, 12, 26, 1, '#ffffff');
        for (let i = 0; i < 9; i += 1) { // the meadow becomes colourful
          const x = Math.floor(noiseAt(i, 12) * 92);
          const y = 19 + Math.floor(noiseAt(i, 13) * 11);
          const isOnMine = (x > 32 && x < 64) || x < 18 || x > 82;
          const isOpen = time > 2 + noiseAt(i, 14) * 1.5;
          if (isOpen && !isOnMine) layer.dot(x, y, i % 2 ? '#ffffff' : P.gold[4]);
        }
        BACK_FIRST.forEach((seat) => {
          const begin = 1.7 + ((seat * 3) % 8) * 0.17;
          const grown = overshoot(shareOf(time, begin, 1.2));
          drawFlower(layer, time, seat, time < begin ? 0 : grown);
          const [left, floor] = places[seat];
          layer.rect(left + 1, floor - 1, 13, 1, 'rgba(24, 60, 50, .35)');
          layer.stamp(helmet, left, floor - 8);
          stampFaded(layer, snowCap, 1 - thaw * 1.4, left, floor - 9);
        });
        if (thaw < 0.9) {
          for (let i = 0; i < 26; i += 1) { // the last snow
            const fall = (time * (0.35 + noiseAt(i, 2) * 0.2) + noiseAt(i, 1)) % 1;
            const x = (noiseAt(i, 6) * WIDE + Math.sin(fall * 6 + i) * 3 + WIDE) % WIDE;
            const isLate = fall * TALL > 50 * (1 - thaw) + 4;
            if (!isLate) layer.rect(x, fall * TALL, 1, 1, '#ffffff');
          }
        }
        // a little bird comes, and it stays
        const arriving = shareOf(time, 3.5, 0.9);
        const landX = 51;
        if (arriving > 0) {
          const x = Math.round(mix(104, landX, slowDown(arriving)));
          const y = Math.round(mix(2, 13, smooth(arriving)));
          const hopShare = againShare(time - this.intro, ROUND, 4.1, 0.3);
          const hop = time > this.intro ? Math.round(arch(hopShare) * 3) : 0;
          const beat = (time - this.intro) % ROUND;
          const isPecking = time > this.intro && (isBetween(beat, 1.2, 1.4) || isBetween(beat, 1.6, 1.8) || isBetween(beat, 5.6, 5.8));
          const isFlying = arriving < 1;
          drawBird(layer, x, y - hop, { isFlying, flap: Math.floor(time * 10) % 2, isPecking });
        }
        if (time > 3.4) { // a butterfly goes from flower to flower
          const turn = (time - this.intro) / ROUND;
          const x = 30 + Math.sin(turn * Math.PI * 2) * 22;
          const y = 21 + Math.sin(turn * Math.PI * 4) * 4 + Math.sin(turn * Math.PI * 12) * 1.5;
          const isOpen = Math.floor(time * 6) % 3 > 0 ? 1 : 0;
          const strength = shareOf(time, 3.4, 0.4);
          stampFaded(layer, butterfly[isOpen], strength, Math.round(x) - 3, Math.round(y) - 3);
        }
      };
    },
  };

  MOVING_PICTURES['cole-digwell-lost'] = surprise;
}
