// The deal with Al Liance brings nothing by itself, it only makes friends. On every fourth evening of it he tells whom he brings,
// and on the next morning he stands before the king together with somebody from another country, who has an offer. They come one
// after the other, and then the first one comes again. Like the tax collector they take the place of a guest who was planned.
const DIPLOMAT = 'al-liance';
const ENVOY_VISIT = 'envoy-';
const ENVOY_RULES = { everyEvenings: 4, takesPlaceOf: 'trade' };

// "announced" is what he says on the evening before.
const ENVOYS = [
  {
    look: 'desert-queen', announced: 'Tomorrow I bring Queen Semira. She never smiles. Not even at jokes.',
    words: 'This is Semira, queen of the desert. She sells you her best spices for a full purse of gold. She never smiles. Do we buy them?',
    thanks: 'She smiled! She has not done that since the last rain.', sorry: 'She goes home. Her camels look at you angrily.',
    change: { gold: -60, happiness: 8 }, changeIfRefused: {},
  },
  {
    look: 'tea-master', announced: 'Tomorrow I bring Master Kenji. He walked for a year to bring us tea.',
    words: 'This is Master Kenji. He walked for a year, and his tea is still hot! For some gold he makes tea for the whole town. Do you want that?',
    thanks: 'He bowed. I bowed. We are still bowing.', sorry: 'He walks home now. That takes another year.',
    change: { gold: -40, happiness: 6 }, changeIfRefused: {},
  },
  {
    look: 'highlander', announced: 'Tomorrow I bring Angus. You will hear him before you see him.',
    words: 'This is Angus from the misty hills. He brings you a lot of wood and plays the bagpipe. He wants a full purse of gold. Do we pay him?',
    thanks: 'He is so happy! This noise is his happy song.', sorry: 'Now he plays a sad song. It sounds just like the happy one.',
    change: { gold: -50, wood: 40, happiness: -1 }, changeIfRefused: {},
  },
  {
    look: 'llama-trader', announced: 'Tomorrow I bring Illari and Pablo. Be careful: Pablo spits.',
    words: 'This is Illari. Pablo carries her bags, and he spits. She sells you potatoes from the high mountains for a full purse of gold. Do we buy them?',
    thanks: 'Pablo likes you! He only spat next to you.', sorry: 'Pablo is angry now. He wants to spit. Please step back.',
    change: { gold: -45, bread: 45, happiness: 1 }, changeIfRefused: {},
  },
  {
    look: 'hussar', announced: 'Tomorrow I bring Captain Bence. His horses are hungry. So is he.',
    words: 'This is Captain Bence. His horses are hungry, and he is, too. He wants to buy a cartload of bread from you. He pays well. Do we sell it?',
    thanks: 'He kissed your hand, my hand, and the horse.', sorry: 'He rides home fast. He forgot his hat here.',
    change: { gold: 75, bread: -25, happiness: 1 }, changeIfRefused: {},
  },
  {
    look: 'mask-maker', announced: 'Tomorrow I bring Signor Bellini. In his town the streets are water.',
    words: 'This is Signor Bellini. In his town the streets are water. He brings a mask for everybody and wants a full purse of gold. Do we buy the masks?',
    thanks: 'Wonderful! Now nobody knows who is who.', sorry: 'He is crying. No, he is laughing. It is the mask.',
    change: { gold: -80, happiness: 11 }, changeIfRefused: {},
  },
  {
    look: 'singer', announced: 'Tomorrow I bring Rosa. She sings. She has cousins. They sing, too.',
    words: 'This is Rosa. She sings so well that even flowers listen. Her cousins want to live in your town. They need a little gold for that. May they come?',
    thanks: 'She is calling them now. Cover your ears.', sorry: 'Then she sings to them at home. It is a long song.',
    change: { gold: -30, people: 6, happiness: 1 }, changeIfRefused: {},
  },
  {
    look: 'drummer', announced: 'Tomorrow I bring Prince Kofi. His small drums are as big as you.',
    words: 'This is Prince Kofi. He builds drums as big as houses. He wants to buy a cart of wood from you. He pays well. Do we sell it?',
    thanks: 'He will drum for you at home. You will hear it even here.', sorry: 'He is angry. He tells you with his drum.',
    change: { gold: 85, wood: -25, happiness: 1 }, changeIfRefused: {},
  },
  {
    look: 'northerner', announced: 'Tomorrow I bring Aino. She talks very, very little.',
    words: 'This is Aino from the north. She builds a sledge as long as a street, and the whole town can ride on it! She needs a pile of wood. May she build it?',
    thanks: 'First it goes fast, then everybody sits in the snow. What fun!', sorry: 'She says nothing. But she looks a little sad.',
    change: { wood: -15, happiness: 7 }, changeIfRefused: {},
  },
].map((envoy) => ({ id: `${ENVOY_VISIT}${envoy.look}`, ...envoy, ...spokenWords(envoy.words) }));

const isEnvoy = ({ id }) => id.startsWith(ENVOY_VISIT);

// "heard" are the envoys who have been here, and how often: { 'envoy-hussar': 1 }.
function nextEnvoy(heard) {
  const visits = Object.values(heard);
  const count = visits.reduce((sum, times) => sum + times, 0);
  return ENVOYS[count % ENVOYS.length];
}

// Whether the evening with this number since the yes is one on which Al Liance has news.
const isNewsEvening = (evening) => evening > 0 && evening % ENVOY_RULES.everyEvenings === 0;

ENVOYS.forEach(({ id, look, words, bubbles, thanks, sorry }) => {
  const { name, rank } = TODAYS_CAST.get(DIPLOMAT);
  const { voice } = MISSION_WORDS[DIPLOMAT];
  addMissionVisitor(id, { name, rank, voice, look: TODAYS_LOOKS[`${DIPLOMAT} ${look}`], visit: { words, bubbles, thanks, sorry } });
});

function envoyRequest(request) {
  const { change, changeIfRefused } = ENVOYS.find(({ id }) => id === request.id);
  return { ...request, change: { ...change }, changeIfRefused: { ...changeIfRefused } };
}
