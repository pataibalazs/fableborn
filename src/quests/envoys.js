// The deal with Al Liance brings nothing by itself, it only makes friends. On some evenings he tells whom he brings, and on the next
// morning he stands before the king together with somebody from another country, who has a present. Like the tax collector they take the
// place of a guest who was planned.
const DIPLOMAT = 'al-liance';
const ENVOY_VISIT = 'envoy-';
const ENVOY_RULES = { chance: 0.1, takesPlaceOf: 'trade' }; // on every evening
const FRIEND_WHO_STAYS = 'tea-master'; // see late/kenji.js

// "announced" is what he says on the evening before. "teaches" is a part of the bakery or of the lumber yard that gets one level more.
const ENVOYS = [
  {
    look: 'desert-queen', announced: 'Tomorrow I bring Queen Semira. She never smiles. Not even at jokes.',
    words: 'This is Semira, queen of the desert. There, three bakers feed a whole town. She gives you her best one, for free. Will you take him?',
    thanks: 'She smiled! She has not done that since the last rain.', sorry: 'She goes home. Her camels look at you angrily.',
    change: {}, teaches: { place: 'bakery', part: 'worker' },
  },
  {
    look: FRIEND_WHO_STAYS, announced: 'Tomorrow I bring Kenji, a samurai. He walked for a year to come here.',
    words: 'This is Kenji, the samurai. He walked for a year, and he likes your town very much. He wants to live here. In return he helps you in bad times. May he stay?',
    thanks: 'He bowed. I bowed. We are still bowing.', sorry: 'He walks home now. That takes another year.',
    change: {}, stays: true,
  },
  {
    look: 'highlander', announced: 'Tomorrow I bring Angus. You will hear him before you see him.',
    words: 'This is Angus from the misty hills. At home he played his bagpipe so loudly that a few trees fell over. He brings them to you. Do you take them?',
    thanks: 'He is so happy! This noise is his happy song.', sorry: 'Now he plays a sad song. It sounds just like the happy one.',
    change: { wood: 10 },
  },
  {
    look: 'llama-trader', announced: 'Tomorrow I bring Illari and Pablo. Be careful: Pablo spits.',
    words: 'This is Illari. Pablo carries her bags, and he spits. They bring potato bread from the high mountains, as a present. Do you take it?',
    thanks: 'Pablo likes you! He only spat next to you.', sorry: 'Pablo is angry now. He wants to spit. Please step back.',
    change: { bread: 20 },
  },
  {
    look: 'hussar', announced: 'Tomorrow I bring Captain Bence. He won a horse race. The horse helped.',
    words: 'This is Captain Bence. He won a horse race, and he gives you half of the prize. The horse got the other half. Do you take it?',
    thanks: 'He kissed your hand, my hand, and the horse.', sorry: 'He rides home fast. He forgot his hat here.',
    change: { gold: 50 },
  },
  {
    look: 'mask-maker', announced: 'Tomorrow I bring Signor Bellini. In his town the streets are water.',
    words: 'This is Signor Bellini. It is carnival in his town today, and here, too, if you like. He has a mask for everybody. May he hand them out?',
    thanks: 'Wonderful! Now nobody knows who is who.', sorry: 'He is crying. No, he is laughing. It is the mask.',
    change: { happiness: 5 },
  },
  {
    look: 'singer', announced: 'Tomorrow I bring Rosa. She sings. She has cousins. They sing, too.',
    words: 'This is Rosa. Five of her cousins want to live in your town. All five of them sing. At the same time. May they come?',
    thanks: 'She is calling them now. Cover your ears.', sorry: 'Then she sings to them at home. It is a long song.',
    change: { people: 5 },
  },
  {
    look: 'drummer', announced: 'Tomorrow I bring Prince Kofi. His small drums are as big as you.',
    words: 'This is Prince Kofi. He builds drums as big as houses. He wants to sell some at your market, and 50 gold are for you. May he?',
    thanks: 'He will drum for you at home. You will hear it even here.', sorry: 'He is angry. He tells you with his drum.',
    change: { gold: 50 },
  },
  {
    look: 'northerner', announced: 'Tomorrow I bring Aino. She talks very, very little.',
    words: 'This is Aino from the north. She looked at your axes and said: "Blunt." She shows you how to sharpen them, for free. May she?',
    thanks: 'She said: "Good." For her that is a long speech.', sorry: 'She says nothing. But she looks a little sad.',
    change: {}, teaches: { place: 'yard', part: 'axe' },
  },
].map((envoy) => ({ id: `${ENVOY_VISIT}${envoy.look}`, ...envoy, ...spokenWords(envoy.words) }));

const isEnvoy = ({ id }) => id.startsWith(ENVOY_VISIT);
const envoyWithLook = (look) => ENVOYS.find((envoy) => envoy.look === look);

// Nobody teaches what cannot get any better, and nobody brings people on a closed road. Kenji only has to come once.
function canEnvoyCome({ teaches, stays, change }, { places, isRoadBlocked, hasKenji }) {
  if (stays) return !hasKenji;
  if (change.people > 0) return !isRoadBlocked;
  if (!teaches) return true;
  const { place, part } = teaches;
  return places[place].canGetBetter(part);
}

const envoysWhoCanCome = (town) => ENVOYS.filter((envoy) => canEnvoyCome(envoy, town));

// Whom Al Liance brings tomorrow, or undefined on most evenings.
function drawEnvoy(possible) {
  const hasFriend = Math.random() < ENVOY_RULES.chance;
  return hasFriend ? pickLine(possible) : undefined;
}

ENVOYS.forEach(({ id, look, words, bubbles, thanks, sorry }) => {
  const { name, rank } = TODAYS_CAST.get(DIPLOMAT);
  const { voice } = MISSION_WORDS[DIPLOMAT];
  addMissionVisitor(id, { name, rank, voice, look: TODAYS_LOOKS[`${DIPLOMAT} ${look}`], visit: { words, bubbles, thanks, sorry } });
});

function envoyRequest(request) {
  const { change, teaches, stays } = ENVOYS.find(({ id }) => id === request.id);
  const asked = { ...request, change: { ...change }, changeIfRefused: {} };
  if (teaches) asked.teaches = teaches;
  if (stays) asked.stays = stays;
  return asked;
}
