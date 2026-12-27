// Long missions, which the king calls deals, and how he gets rid of them. He ends one in the room of the deals (deals/place.js),
// and it rests at once. The next guest is the one who runs it: angry, and with the same paper to sign once more. After a yes it
// goes on as before. After a no it is over. Nobody takes anything for it, and its owner can come with a new one on another day.
const STOP_VISIT = 'stop-';
const MISSION_MOODS = { stopped: { happiness: 2 }, goesOn: { happiness: -1 } };

const MISSION_WORDS = {
  'telon-pusk': {
    voice: { voice: 'basil', tone: -1 },
    stop: { words: 'You switched OFF my humming barn?! Nobody switches me off, Your Majesty! Sign again. Here. And here!', thanks: 'I knew it! It hums louder already. From joy.', sorry: 'Fine. FINE. Then I hum alone. Hmmmmm.', news: { yes: 'The data center hums on. A little prouder than before.', no: 'The data center is dark. You can hear the crickets again.' } },
  },
  'shady-sid': {
    voice: { voice: 'shape', tone: 4 },
    stop: { words: 'Psst! Somebody closed my market. That somebody made a mistake. Right? Sign here again, and I forget it.', thanks: 'Good king. I put the goose back into the bag.', sorry: 'Hm. Sleep well. I know where your window is.', news: { yes: 'The night market stays open. Nobody has seen it.', no: 'The night market is closed. It was never there, people say.' } },
  },
  'professor-oops': {
    voice: { voice: 'ambrose', tone: -1 },
    stop: { words: 'You switched it off? It was smarter than everybody in this hall. Sign it again. I left my coffee for this.', thanks: 'Of course it stays on. Why did you wake me up?', sorry: 'There. It is off. My coffee is cold now, too.', news: { yes: 'The invention stays on. Nobody is sure what it does.', no: 'The invention is switched off. One wheel still turns, out of protest.' } },
  },
  'adam-wondra': {
    voice: { voice: 'woody', tone: 2 },
    stop: { words: 'You closed my bar?! There are still people on the wall! Sign again, Your Majesty, or they stay up there!', thanks: 'Good! The next one is on the house. Really ON it.', sorry: 'Fine. I tell them. They will come down one by one.', news: { yes: 'The boulder bar stays open. Mind your head in front of it.', no: 'The boulder bar is closed. One guest still hangs on the wall.' } },
  },
  'barnaby-bugg': {
    voice: { voice: 'ambrose', tone: 4 },
    stop: { words: 'You closed the museum?! Four thousand beetles are crying, Your Majesty! Sign again! Horst wants it, too!', thanks: 'They are clapping! It sounds like rain, but it is love.', sorry: 'I open the glass now. I would lift my feet.', news: { yes: 'The beetle museum stays. A beetle called Horst waved at the king.', no: 'The beetle museum is closed. The beetles are open.' } },
  },
  'zark-muckerberg': {
    voice: { voice: 'ben', tone: 1 },
    stop: { words: 'You left my network?! Nobody leaves! Agree again, Your Majesty. It is only page one of nine hundred.', thanks: 'I knew that you would stay. I always know.', sorry: 'We are sad to see you go. Here are nine more questions.', news: { yes: 'The networks stay on. The town square is very quiet.', no: 'The networks are off. A man looked up and saw his wife.' } },
  },
  'al-liance': {
    voice: { voice: 'robin', tone: -2 },
    stop: { words: 'You sent my friend HOME?! After such a long way! Sign again, Your Majesty, before the soup gets cold!', thanks: 'Wonderful! Nobody had really left. We stood outside.', sorry: 'Then I say goodbye for you. With both hands.', news: { yes: 'Al Liance brought his friend back in through the gate.', no: 'The king has one friend less. Al Liance waved for an hour.' } },
  },
  'doctor-downside': {
    voice: { voice: 'ambrose', tone: 5 },
    stop: { words: 'You switched it off?! Everything came down! Also my mother! Sign again, Your Majesty, quickly!', thanks: 'Very good. I would jump for joy, but where to?', sorry: 'Mind your head. That was the soup.', news: { yes: 'The device stays on. The hats stay up.', no: 'The device is off. It rained hats for a while.' } },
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
  const { news } = MISSION_WORDS[missionGuestOf(request)].stop;
  const { stopped, goesOn } = MISSION_MOODS;
  return { ...request, change: { ...goesOn }, changeIfRefused: { ...stopped }, news };
}
