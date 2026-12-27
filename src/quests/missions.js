// Long missions, which the king calls deals, and how he gets rid of them. He ends one in the room of the deals (deals/place.js),
// and it rests at once. The next guest is the one who runs it: angry, and with the same paper to sign once more. After a yes it
// goes on as before. After a no it is over. Nobody takes anything for it, and its owner can come with a new one on another day.
const STOP_VISIT = 'stop-';
const MISSION_MOODS = { stopped: { happiness: 2 }, goesOn: { happiness: -1 } };

const MISSION_WORDS = {
  'telon-pusk': {
    voice: { voice: 'basil', tone: -1 },
    stop: { words: 'You turned off my data center, my barn full of thinking boxes! Nobody does that to me! Sign here, and it hums again. Then I pay you every evening. Will you sign?', thanks: 'I knew it! It hums again. It is so happy!', sorry: 'Fine. FINE. Then I hum alone. Hmmmmm.' },
  },
  'shady-sid': {
    voice: { voice: 'shape', tone: 4 },
    stop: { words: 'Psst! Somebody closed my secret market. That was a mistake, right? Sign here, and I open it again. Then you get gold every evening. Deal?', thanks: 'Good king. My market opens again tonight.', sorry: 'Hm. Sleep well. I know where your window is.' },
  },
  'professor-oops': {
    voice: { voice: 'ambrose', tone: -1 },
    stop: { words: 'You switched it off? It was smarter than everybody in this hall. Sign it again. I left my coffee for this.', thanks: 'Of course it stays on. Why did you wake me up?', sorry: 'There. It is off. My coffee is cold now, too.' },
  },
  'adam-wondra': {
    voice: { voice: 'woody', tone: 2 },
    stop: { words: 'You closed my bar?! There are still people on the climbing wall, Your Majesty! Will you sign again?', thanks: 'Good! Come and climb with us, Your Majesty!', sorry: 'Fine. I tell them. They will come down one by one.' },
  },
  'barnaby-bugg': {
    voice: { voice: 'ambrose', tone: 4 },
    stop: { words: 'You closed the museum?! Four thousand beetles are crying, Your Majesty! Horst, too! Will you sign again?', thanks: 'The beetles are clapping! It sounds like rain.', sorry: 'Then I let the beetles out. Please lift your feet!' },
  },
  'zark-muckerberg': {
    voice: { voice: 'ben', tone: 1 },
    stop: { words: 'You left my network?! Nobody leaves, Your Majesty! You only have to read nine hundred pages. Do you come back?', thanks: 'I knew that you would stay. I always know.', sorry: 'What a pity that you go. Here are nine more questions.' },
  },
  'al-liance': {
    voice: { voice: 'robin', tone: -2 },
    stop: { words: 'You sent my friends home, Your Majesty! They came from so far away! Shall they come again with their offers?', thanks: 'Wonderful! They were all still waiting at the door.', sorry: 'Then I say goodbye to them for you.' },
  },
  'doctor-downside': {
    voice: { voice: 'ambrose', tone: 5 },
    stop: { words: 'You switched my machine off, Your Majesty! Everything fell down, even my mother! Shall I switch it on again, and you pay every evening?', thanks: 'Very good! My mother is floating again, too.', sorry: 'Watch your head! Here comes the soup.' },
  },
};

const isAboutMission = ({ id }) => id.startsWith(STOP_VISIT);
const missionGuestOf = ({ id }) => id.replace(STOP_VISIT, '');

// They stand beside the tax collector and the angry villagers: nobody plans them.
function addMissionVisitor(id, { name, rank, voice, look, visit }) {
  REALM_VISITORS.push({ id, name, rank, voice, visits: [visit] });
  REALM_LOOKS[id] = look;
  IDS_OF_THE_REALM.add(id);
}

Object.entries(MISSION_WORDS).forEach(([guestId, { voice, stop }]) => {
  const { name, rank } = TODAYS_CAST.get(guestId);
  const owner = { name, rank, voice, look: TODAYS_LOOKS[guestId] };
  const said = spokenWords(stop.words);
  Object.assign(stop, said);
  addMissionVisitor(`${STOP_VISIT}${guestId}`, { ...owner, visit: stop });
});

// What somebody says who comes about a mission.
function missionRequest(request) {
  const { stopped, goesOn } = MISSION_MOODS;
  return { ...request, change: { ...goesOn }, changeIfRefused: { ...stopped } };
}
