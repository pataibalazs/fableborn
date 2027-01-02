// The deal with Al Liance brings nothing by itself, it only makes friends. On some evenings he tells whom he brings, and on the next
// morning he stands before the king together with somebody from another country, who has an offer or a present. Like the tax collector they take the
// place of a guest who was planned.
const DIPLOMAT = 'al-liance';
const ENVOY_VISIT = 'envoy-';
const ENVOY_RULES = { takesPlaceOf: 'trade' };
const FRIEND_WHO_STAYS = 'tea-master'; // see late/kenji.js

// { present, offer }: both of them like the visit of a guest.
function visitsOfEnvoy({ words, thanks, sorry, amounts, offer }) {
  const visits = { present: readCastVisit([words, thanks, sorry, amounts]) };
  if (offer) visits.offer = readCastVisit([offer.words, offer.thanks ?? thanks, sorry, offer.amounts]);
  return visits;
}

// "announced" is what he says on the evening before. "teaches" is a part of the bakery or of the lumber yard that gets one level more.
// The amounts are written like those of a guest, see amounts.js. Some can come in two ways, with a "present" or with an "offer".
const ENVOYS = [
  {
    look: 'desert-queen', announced: 'Tomorrow I bring Queen Semira. She never smiles. Not even at jokes.',
    words: 'This is Semira, queen of the desert. There, three bakers feed a whole town. She gives you her best one, for free. Will you take him?',
    thanks: 'She smiled! She has not done that since the last rain.', sorry: 'She goes home. Her camels look at you angrily.',
    amounts: '-', teaches: { place: 'bakery', part: 'worker' },
  },
  {
    look: FRIEND_WHO_STAYS, announced: 'Tomorrow I bring Kenji, a samurai. He walked for a year to come here.',
    words: 'This is Kenji, the samurai. He walked for a year, and he likes your town very much. He wants to live here. In return he helps you in bad times. May he stay?',
    thanks: 'He bowed. I bowed. We are still bowing.', sorry: 'He walks home now. That takes another year.',
    amounts: '-', stays: true,
  },
  {
    look: 'highlander', announced: 'Tomorrow I bring Angus. You will hear him before you see him.',
    words: 'This is Angus from the misty hills. He brings you {wood} wood and plays the bagpipe all night. He wants {gold} gold. Do we pay him?',
    thanks: 'He is so happy! This noise is his happy song.', sorry: 'Now he plays a sad song. It sounds just like the happy one.',
    amounts: 'g-50:100:120:140:160 w20%p(40..250) h-4',
  },
  {
    look: 'llama-trader', announced: 'Tomorrow I bring Illari and Pablo. Be careful: Pablo spits.',
    words: 'This is Illari. Pablo carries her bags, and he spits. They bring potato bread from the high mountains, as a present. Do you take it?',
    thanks: 'Pablo likes you! He only spat next to you.', sorry: 'Pablo is angry now. He wants to spit. Please step back.',
    amounts: 'b20',
    offer: { words: 'This is Illari. Pablo carries her bags, and he spits. She sells you potatoes from the high mountains for {gold} gold. Do we buy them?', amounts: 'g-45 b45 h1' },
  },
  {
    look: 'hussar', announced: 'Tomorrow I bring Captain Bence. He won a horse race. The horse helped.',
    words: 'This is Captain Bence. He won a horse race, and he gives you half of the prize. The horse got the other half. Do you take it?',
    thanks: 'He kissed your hand, my hand, and the horse.', sorry: 'He rides home fast. He forgot his hat here.',
    amounts: 'g50',
  },
  {
    look: 'mask-maker', announced: 'Tomorrow I bring Signor Bellini. In his town the streets are water.',
    words: 'This is Signor Bellini. It is carnival in his town today, and here, too, if you like. He has a mask for everybody. May he hand them out?',
    thanks: 'Wonderful! Now nobody knows who is who.', sorry: 'He is crying. No, he is laughing. It is the mask.',
    amounts: 'h5',
    offer: { words: 'This is Signor Bellini. In his town the streets are water. He brings a mask for everybody and wants {gold} gold. Do we buy the masks?', amounts: 'g-80:80:150:250:350 h11' },
  },
  {
    look: 'singer', announced: 'Tomorrow I bring Rosa. She sings. She has cousins. They sing, too.',
    words: 'This is Rosa. She sings so well that even flowers listen. {people} of her cousins want to live in your town, and they need {gold} gold for that. May they come?',
    thanks: 'She is calling them now. Cover your ears.', sorry: 'Then she sings to them at home. It is a long song.',
    amounts: 'g-40:60:200:350:500 p10:10:7:6:5%p h1', bringsPeople: true,
  },
  {
    look: 'drummer', announced: 'Tomorrow I bring Prince Kofi. His small drums are as big as you.',
    words: 'This is Prince Kofi. He builds drums as big as houses. He wants to sell some at your market, and 50 gold are for you. May he?',
    thanks: 'He will drum for you at home. You will hear it even here.', sorry: 'He is angry. He tells you with his drum.',
    amounts: 'g50',
    offer: { words: 'This is Prince Kofi. He builds drums as big as houses. He wants to buy {wood} wood from you for {gold} gold. Do we sell it?', amounts: 'g85 w-25 h1' },
  },
  {
    look: 'northerner', announced: 'Tomorrow I bring Aino. She talks very, very little.',
    words: 'This is Aino from the north. She looked at your axes and said: "Blunt." She shows you how to sharpen them, for free. May she?',
    thanks: 'She said: "Good." For her that is a long speech.', sorry: 'She says nothing. But she looks a little sad.',
    amounts: '-', teaches: { place: 'yard', part: 'axe' },
    offer: { words: 'This is Aino from the north. She builds a sledge as long as a street, and the whole town can ride on it! She needs {wood} wood. May she build it?', thanks: 'First it goes fast, then everybody sits in the snow. What fun!', amounts: 'w-15:15:60:100:140 h7' },
  },
].map((envoy) => ({ id: `${ENVOY_VISIT}${envoy.look}`, ...envoy, visits: visitsOfEnvoy(envoy) }));

const isEnvoy = ({ id }) => id.startsWith(ENVOY_VISIT);
const envoyWithLook = (look) => ENVOYS.find((envoy) => envoy.look === look);

// Nobody brings people on a closed road, and Kenji only has to come once. Whoever has nothing left to teach has to have an offer.
function canEnvoyCome(envoy, { places, isRoadBlocked, hasKenji }) {
  const { stays, bringsPeople, teaches, offer } = envoy;
  if (stays) return !hasKenji;
  if (bringsPeople) return !isRoadBlocked;
  return !teaches || offer !== undefined || canTeach(envoy, places);
}

function canTeach({ teaches }, places) {
  if (!teaches || !places) return Boolean(teaches);
  const { place, part } = teaches;
  return places[place].canGetBetter(part);
}

const envoysWhoCanCome = (town) => ENVOYS.filter((envoy) => canEnvoyCome(envoy, town));

// Whom Al Liance brings tomorrow, or undefined on most evenings. The friends come in turn, and there are as many good evenings as it needs
// for the days between two visits of each of them. "metOn" says when each of them was here last: id -> day.
function drawEnvoy(possible, metOn = {}) {
  const chance = possible.length / GUEST_SETTINGS.daysBetweenFriends;
  const hasFriend = Math.random() < chance;
  if (!hasFriend) return undefined;
  const lastDayOf = ({ id }) => metOn[id] ?? NO_EVENING;
  const lastDays = possible.map(lastDayOf);
  const longestAgo = Math.min(...lastDays);
  const waiting = possible.filter((envoy) => lastDayOf(envoy) === longestAgo);
  return pickLine(waiting);
}

ENVOYS.forEach(({ id, look, visits }) => {
  const { name, rank } = TODAYS_CAST.get(DIPLOMAT);
  const { voice } = MISSION_WORDS[DIPLOMAT];
  addMissionVisitor(id, { name, rank, voice, look: TODAYS_LOOKS[`${DIPLOMAT} ${look}`], visit: visits.present.said });
});

// Whoever teaches only has his offer when there is nothing left to learn. For the others it stands in guest-settings.js.
function kindOfVisit(envoy, places) {
  if (!envoy.offer) return 'present';
  if (envoy.teaches) return canTeach(envoy, places) ? 'present' : 'offer';
  return GUEST_SETTINGS.friendsComeWith[envoy.id];
}

const costsNothing = (change) => Object.values(change).every((amount) => !isRule(amount) && amount >= 0);

function isEnvoyForFree(envoy, places) {
  const kind = kindOfVisit(envoy, places);
  return costsNothing(envoy.visits[kind].plan.change);
}

// "places" are the bakery and the lumber yard.
function envoyRequest(request, asked, places) {
  const envoy = ENVOYS.find(({ id }) => id === request.id);
  const kind = kindOfVisit(envoy, places);
  const ready = requestWithNumbers({ ...request, ...envoy.visits[kind] }, asked);
  const { teaches, stays } = envoy;
  if (teaches && kind === 'present') ready.teaches = teaches;
  if (stays) ready.stays = stays;
  return ready;
}
