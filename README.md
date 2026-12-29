# FableBorn

A small pixel art game about a king and his people. Open `index.html` in a browser to play.

On the real site the front page (`front.html`) is at `/` and the game (`index.html`) is at `/play`, see `vercel.json`. Its pictures are made by scripts that need Chrome and `cwebp`:

- `node tools/front/pictures.mjs` takes the pictures of the running game, one for each language (`hall.webp`, `hall-de.webp`). Run it again when the hall or the numbers look different.
- `node tools/front/drawings.mjs` draws the night with the throne, the picture for links and the icon for phones.

## The castle

- **Trophy room:** the medal at the top opens it. Its shelves keep what guests leave behind after a yes, and a glass case shows the royal seals.
- **Saving:** on the real site the kingdom lives on the server. The page sends only what the king does, the server counts (`lib/kingdom.mjs`, with the rules of the page itself), and it tells nothing that the king cannot know yet. A game on one's own computer without a server counts and saves in the browser. "Restart the game" in the settings forgets everything; only the name of the kingdom stays.
- **Trying it out:** `node tools/try/start.mjs` starts the whole site on one's own computer, with a database in memory and a sign-in that only asks for a name.

A map with a harbour, a kitchen, a forest and an inn was part of the game until December 2026. Older kingdoms keep what they had bought there in their save (`src/old-places.js`).

## Languages

English is the source. The game and all its pages are in English, Spanish, Hungarian and German; only the admin page has one language. A new player gets the first of these four that the browser asks for (`navigator.languages`), otherwise English, and a language that somebody has clicked always wins. On `/ideas` only our own words are translated, never what players wrote. Saves, ids, rules and the server know only the English texts: a text is translated where it is shown, with `translated('English text')` of `src/languages/language.js`.

- **A new or changed sentence:** one line in each of `src/languages/es.js`, `hu.js` and `de.js`: `'English': 'Translation',`. Values stand in braces, `'Day {day} is over': 'Tag {day} ist vorbei'`; `{name}`, `{names}` and `{title}` can be several words, every other value is one. Until then the sentence is shown in English.
- **What is missing:** `node --test tests/languages/*.test.mjs` prints it, and fails when it is more than 3%.
- **Another language:** a file like `de.js`, its name in `LANGUAGES`, and its id in the two tests of the languages.

## New in `motion-sound-stories`

![The same moments before and after](docs/motion-sound-stories.gif)

[Watch it with sound (19 seconds)](docs/motion-sound-stories.mp4)

- **Motion:** people, animals and the king move in parts: feet, body and head. Goods fly between the visitor and the numbers.
- **Queue:** wide animals get the room they need, so nobody stands inside somebody else.
- **Keys and taps:** A accepts, D refuses, S is the third button that only some guests have (`src/quests/third-answer.js`), space or Enter goes on to the next day. A tap in the hall shows the whole sentence, and after an answer it brings the next guest at once (`src/hall-input.js`).
- **Night and morning:** the evening brings what guests have promised (at once, that evening or in parts for some days, see `src/quests/timings.js`), counts up the day and tells its news. Today's guests stand under it, bright after a yes and in the shade after a no. In the morning houses rise one by one, then the richer hall arrives behind a band of light.
- **Sound:** music, effects and a voice for each of the 117 guests, with a button to turn it all off. 25 of the animal sounds are only stand-ins for now.
- **Stories:** eight new visitors, put together from the existing hats, clothes and items. Answers lead to later chapters.

`style.css`, `src/cast/` and `src/quests/` are unchanged. The interface motion is in `motion.css`.
