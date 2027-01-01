// What the book of faces remembers, as it stands in the save:
// { faces: { "<guestId>": { day, yes, no, isNew } }, seals: { "<sealId>": { isNew } }, refusedInRow, since }
// "day" is the first meeting, 0 when nobody wrote it down, and "since" is the moment
// when the player has started the whole game again, if ever. Nothing here needs the page, so it can be tested alone.
const RECORD_ID = /^[a-z0-9-]{1,60}$/;
const MOST_RECORDS = 400; // a damaged save must not fill the memory
const MOST_MEETINGS = 999999;

function emptyRecords() {
  return { faces: new Map(), seals: new Map(), refusedInRow: 0, since: 0 };
}

function cleanMoment(value) {
  return Number.isSafeInteger(value) && value > 0 ? value : 0;
}

function cleanCount(value) {
  const isCount = Number.isInteger(value) && value >= 0;
  return isCount ? Math.min(value, MOST_MEETINGS) : 0;
}

function entriesOf(list) {
  const isList = list !== null && typeof list === 'object' && !Array.isArray(list);
  if (!isList) return [];
  const entries = Object.entries(list);
  const usable = entries.filter(([id, value]) => RECORD_ID.test(id) && value !== null && typeof value === 'object');
  return usable.slice(0, MOST_RECORDS);
}

function cleanFace({ day, yes, no, isNew }) {
  return { day: cleanCount(day), yes: cleanCount(yes), no: cleanCount(no), isNew: isNew === true };
}

// Takes whatever stands in a save and keeps what is right. People and seals that this game does not know stay in it:
// a newer game may have written them, and they must not get lost here.
function readRecords(saved) {
  const { faces, seals, refusedInRow, since } = saved ?? {};
  const cleanFaces = entriesOf(faces).map(([id, face]) => [id, cleanFace(face)]);
  const metFaces = cleanFaces.filter(([, { yes, no }]) => yes + no > 0);
  const cleanSeals = entriesOf(seals).map(([id, { isNew }]) => [id, { isNew: isNew === true }]);
  return { faces: new Map(metFaces), seals: new Map(cleanSeals), refusedInRow: cleanCount(refusedInRow), since: cleanMoment(since) };
}

function packRecords({ faces, seals, refusedInRow, since }) {
  const packed = { faces: Object.fromEntries(faces), seals: Object.fromEntries(seals), refusedInRow };
  return since > 0 ? { ...packed, since } : packed;
}

// Kingdoms that are older than the book: whoever has got an answer is in the history of the planner. The day of the
// first meeting is not known, and nobody is marked as new.
function recordsFromHistory(history) {
  const records = emptyRecords();
  entriesOf(history).forEach(([id, { visitsDone, nextDay, lastPlanned }]) => {
    const yes = cleanCount(visitsDone);
    const isStillExpected = id === WEDDING.guest && cleanCount(lastPlanned) === 0; // she has a first day of her own
    const wasAnswered = cleanCount(nextDay) > 1 && !isStillExpected; // it is 1 until the first answer
    const no = yes === 0 && wasAnswered ? 1 : 0;
    if (yes + no > 0) records.faces.set(id, { day: 0, yes, no, isNew: false });
  });
  return records;
}
