// The deal with Al Liance brings nothing by itself, it only makes friends. On every fourth evening of it he tells whom he brings,
// and on the next morning he stands before the king together with somebody from another country, who has an offer. They come one
// after the other, and then the first one comes again. Like the tax collector they take the place of a guest who was planned.
const DIPLOMAT = 'al-liance';
const ENVOY_VISIT = 'envoy-';
const ENVOY_RULES = { everyEvenings: 4, takesPlaceOf: 'trade' };

// "announced" is what he says on the evening before.
const ENVOYS = [
  {
    look: 'desert-queen', announced: 'Tomorrow I bring Queen Semira. She never smiles. Please do not try.',
    words: 'This is Queen Semira of the desert. She brings her best spices for a full purse. She never smiles. Yes?',
    thanks: 'She smiled! She has not done that since the last rain.', sorry: 'She leaves. Her camels will look at you for a long time.',
    change: { gold: -60, happiness: 8 }, changeIfRefused: { happiness: -1 },
    news: { yes: 'The whole town smells of cinnamon. Somebody is still sneezing.', no: 'A caravan left the town. The last camel is still leaving.' },
  },
  {
    look: 'tea-master', announced: 'Tomorrow I bring Master Kenji. He has walked for a year. The tea is still hot.',
    words: 'This is Master Kenji. He walked for a year, and the tea is still hot. Forty gold, and the town may drink?',
    thanks: 'He bowed. I bowed. We are still bowing.', sorry: 'He bows and walks home. That is another year.',
    change: { gold: -40, happiness: 6 }, changeIfRefused: { happiness: -1 },
    news: { yes: 'A master poured tea for the whole street. You could hear it.', no: 'The tea went home again. It is still hot.' },
  },
  {
    look: 'highlander', announced: 'Tomorrow I bring Angus. You will hear him before you see him.',
    words: 'This is Angus from the misty hills. He has many trees and one bagpipe. Both for a full purse?',
    thanks: 'He is happy! That sound is him being happy.', sorry: 'He plays a sad song now. It is the same song.',
    change: { gold: -50, wood: 40, happiness: -1 }, changeIfRefused: { happiness: -1 },
    news: { yes: 'Wood came down from the misty hills. So did the music.', no: 'Angus went home with his trees. One can still hear him.' },
  },
  {
    look: 'llama-trader', announced: 'Tomorrow I bring Illari and Pablo. One of them spits. You will see which one.',
    words: 'This is Illari, and this is Pablo. He spits. They bring potatoes from above the clouds. A full purse?',
    thanks: 'Pablo likes you! He only spat next to you.', sorry: 'Pablo has an opinion about that. Please step back.',
    change: { gold: -45, bread: 45, happiness: 1 }, changeIfRefused: { happiness: -1 },
    news: { yes: 'Potatoes came down from the clouds. Pablo carried them all.', no: 'Pablo carried the potatoes home again. He was not amused.' },
  },
  {
    look: 'hussar', announced: 'Tomorrow I bring Captain Bence. His horses are hungry. So is he.',
    words: 'This is Captain Bence. He pays well for twenty-five loaves. They are for his horses, one is for him. Yes?',
    thanks: 'He kissed your hand, my hand, and the horse.', sorry: 'He gallops home. He has to come back for his hat.',
    change: { gold: 75, bread: -25, happiness: 1 }, changeIfRefused: { happiness: -1 },
    news: { yes: 'Forty horses had supper in the town. They were very polite.', no: 'Forty hungry horses left. They looked into every window.' },
  },
  {
    look: 'mask-maker', announced: 'Tomorrow I bring Signor Bellini. His town stands in water. On purpose.',
    words: 'This is Signor Bellini. His town stands in the water. He has a mask for everybody, for eighty gold. Yes?',
    thanks: 'Wonderful! Who said that? Nobody knows.', sorry: 'He is crying. No, he is laughing. It is the mask.',
    change: { gold: -80, happiness: 11 }, changeIfRefused: { happiness: -1 },
    news: { yes: 'Everybody wore a mask. The baker danced all night with his own wife.', no: 'A boat left the town. Nobody knows how it came here.' },
  },
  {
    look: 'singer', announced: 'Tomorrow I bring Rosa. She sings. She has cousins. They sing, too.',
    words: 'This is Rosa. She sings to flowers, and they listen. For thirty gold her cousins move into your town. Yes?',
    thanks: 'She is calling them now. Cover your ears.', sorry: 'Then she sings to them at home. It is a long song.',
    change: { gold: -30, people: 6, happiness: 1 }, changeIfRefused: { happiness: -1 },
    news: { yes: 'The cousins of Rosa have moved in. All six of them sing.', no: 'Rosa took her guitar and left. The flowers turned around.' },
  },
  {
    look: 'drummer', announced: 'Tomorrow I bring Prince Kofi. His small drums are as big as you.',
    words: 'This is Prince Kofi. He builds drums as big as houses. He pays well for twenty-five of your logs. Yes?',
    thanks: 'He will drum for you. You will hear it from his home.', sorry: 'He said it with the drum. It was not a nice word.',
    change: { gold: 85, wood: -25, happiness: 1 }, changeIfRefused: { happiness: -1 },
    news: { yes: 'A prince bought wood for a drum. It will be taller than the mill.', no: 'A prince drummed all the way home. On his old drum.' },
  },
  {
    look: 'northerner', announced: 'Tomorrow I bring Aino. She has said two words since June.',
    words: 'This is Aino from the north. She builds a hut that is much too hot, and people like it. For fifteen logs?',
    thanks: 'You go in, you run out, you lie in the snow. Lovely.', sorry: 'She says nothing. In the north that is a long speech.',
    change: { wood: -15, happiness: 7 }, changeIfRefused: { happiness: -1 },
    news: { yes: 'The whole town sits in a hot hut. Nobody talks. They love it.', no: 'Aino took her hut home. The reindeer carried the door.' },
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
  const { change, changeIfRefused, news } = ENVOYS.find(({ id }) => id === request.id);
  return { ...request, change: { ...change }, changeIfRefused: { ...changeIfRefused }, news };
}
