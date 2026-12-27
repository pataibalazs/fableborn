// The small cast of today: these guests come to the king and nobody else, besides the tax collector and the angry villagers.
// Everybody else who was ever in the game stays known, so that older kingdoms can still be opened, but is not planned any more.
// Head line: "# id | name | group in the book of faces | rank | role | days until the next visit | how prices are told | when a yes pays"
// The ids are older than some of the names. They stay, because kingdoms and rankings are saved with them.
// Whoever sees a guest for the first time has to understand from the words alone who that is, what he wants, what the king gives, and
// roughly what for. One bubble has 168 letters at most. " // " stands between several bubbles, with 106 letters each: the last one
// says the wish and the price, and makes sense alone.
// Every other line is one visit: "words | thanks | sorry | what a yes changes / what a no changes | evening line for a yes | for a no"
// The words can be several speech bubbles, one after the other, with " // " between them, see bubbles.js.
// g gold, b bread, w wood, p people, h happiness; without an h the happiness follows from the role, see realm-rules.js.
const TODAYS_CAST_TEXT = `
# granny-purl | Granny Turbo | village |  | funny | 4 | hints | evening
I break world records, dear. Today: the longest scarf ever knitted on one leg. I only need a little wool money. If I win, the prize is yours. Yes? | Start the clock! And hold my tea. | Then I shall train on the stairs again. | g-30
I break world records, dear. Today: fifty pancakes in one minute. The flour costs a few coins. If I win, you get the prize, and a pancake. May I? | Three, two, one... where are my glasses? | I will be back, dear. Faster. | g-30
World record, dear: the fastest granny down the castle hill! On a tea tray! It needs wheels, and wheels need coins. The prize would be yours. Yes? | If you hear a scream, that is joy. | Then I go without wheels. And without brakes. | g-30
World record, dear: the longest nap on one chair! I trained for years. A good cushion costs a few coins. If I win, the prize is yours. May I? | Wake me when I am famous. | Then I nap for free. It does not count. | g-30
World record, dear: the most cats on one granny! The best so far is eleven. The fish costs me a small purse. The prize would be yours. Will you help? | Twelve! Thirteen! Ow. Fourteen! | Then they sit on somebody else. | g-30
# paloma-daub | Coco Splatt | court | court | funny | 5 | says | now
I am an artist, Your Majesty. I threw paint at a wall, and the wall won. One hundred gold for the picture, with the wall. The people will stare. Yes? | You understand me! Nobody else does. Not even me. | Then I shall sell it to somebody with a worse wall. | g-100 h4
My new picture is big and wet, Your Majesty, and I do not know which side is up. Two hundred and fifty gold, and the whole town may guess. Do you want it? | Turn it every Monday. It gets bored. | The painting is crying. No, wait. It is still wet. | g-250 h8
People want to look at your pictures and laugh, Your Majesty. They will even pay for it! May they come in? | They laughed for an hour. Art is alive! | Then nobody laughs. How sad. How deep. | g60 | People paid to laugh at the pictures. One laughed at the wrong wall.
I shall paint you, Your Majesty! From behind. It is your better side. Eighty gold. Shall I? | Do not turn around. Not for three days. | Then I paint the chair. It holds still. | g-80 | The king sat with his back to Coco all day. The picture is very honest.
A rich lady wants my old apron. She thinks it is a picture! Shall I sell it and share with you? | She hung it over the fireplace. Upside down. | Then I wipe my brushes on it again. | g90 | A rich lady bought an apron and hung it over her fireplace.
# odo-bigpumpkin | Big Gourdon | village |  | trade | 4 | says | now
I grow vegetables, Your Majesty, and they grow too much. This pumpkin follows me everywhere. Thirty gold, and it is yours. It feeds a whole street. Quick! | Free! Do not look it in the eye. | Then we go home. It walks slowly. | g-30 b25 h3 | A pumpkin moved into the castle. It chose the room itself.
This carrot goes right through the hill, Your Majesty. Sixty gold, and you own both ends. Shall I pull? | Pull slowly. The hill is still on it. | Then I leave it in. It was holding up the hill. | g-60 b50 h3 | A giant carrot came out of the hill. All the rabbits came with it.
A cabbage rolled over my barn, Your Majesty. May I sell it leaf by leaf at your gate? We share the money! | One leaf is enough for a family. Or for a tent. | Then we live in it. It has many rooms. | g75 b4 | The whole town ate cabbage at the gate. One man is still inside it.
I grow giant vegetables, Your Majesty. Do not laugh, but this is a carrot. You can hold it in one hand. Ten gold for it? | Thank you. We do not talk about this at home. | Then I plant it again. It needs the practice. | g-10 b7 h1 | Big Gourdon brought a small carrot. The people came to stare at it.
This pumpkin has a door, Your Majesty. I did not make the door. Somebody lives in there. Sixty gold, and they are your people now. Will you take it? | Knock first. They are having supper. | Then I move in. It is warm inside. | g-60 p2 h3 | The new pumpkin has a door. Please knock.
This carrot won first prize at the fair! It is taller than the judge. Do you want half of the money? | We are both very proud. The carrot more. | Then the carrot keeps it. It has earned it. | g90 | The prize carrot did not fit through the gate. The prize money did.
My vegetables are giants, Your Majesty. But it was a dry month, and this cabbage is as small as a cabbage. Fifteen gold for it? | It even fits into a pot. I have never seen that. | It is still young. It may grow. | g-15 b10 h1 | The cabbage of Big Gourdon fits into a pot. He is taking it well.
My melon pushes the church, Your Majesty. A little more every day. Forty gold for a strong fence? | Thank you! The priest says thank you, too. | Then the church has to move. | g-40 | The church has room again. The melon is not sorry.
I can sell pumpkin soup at your gate, Your Majesty. The pot is as big as a pond. We share. May I? | They are swimming in it. Is that allowed? | Then I eat it all. See you in spring. | g75 b4 | Two people swam in the pumpkin soup. A third one is looking for his shoe.
This is my smallest pumpkin, Your Majesty. My wife thought it was a button. Twenty gold for it? | Carry it in your pocket. It likes that. | Then it stays on the shelf. Next to the cups. | g-20 b14 h1 | A small pumpkin came to the castle. Nobody had to move the furniture.
# a-quiet-stranger | Diogenes | village |  | villager | 3 | none | now
I live in a barrel, king. Some call me homeless. I call myself a philosopher. The barrel says nothing. // I look for honest people. I only ask questions. It is free, and people laugh. May I ask around in here? | Two honest ones, and a dog. That was a good day. | An honest no! I nearly found one. | h4
I am a philosopher. You own a castle, king, and it keeps you awake. I own a barrel, and I sleep. May I tell your people how? It is free, and they will laugh. | They laughed. Then they went quiet. That is how it works. | Then I tell the barrel. It is a good listener. | h4
I live in a barrel, king. I had a cup, but I saw a child drink from its hands. So I threw the cup away. May I teach your people to need less? It is free. | Now they have less, and miss nothing. | Keep your cups. Soon the cups keep you. | h4
I am a philosopher, king. You could give me gold, but I only want the sun, and you stand in it. Will you take one step to the left? It will make people smile. | Thank you. No king has ever given me more. | Then I wait. The sun moves. Kings do, too. | h4
The wise men say: a man has two legs and no feathers. So this plucked hen is a man. May I show him to your people? It is free, and they need a laugh. | Behold, a man! They will talk about it for days. | Then we eat the philosopher. | h4
I live in a barrel, king, and I beg from statues. It is good practice: they always say no. May I sit down with yours? People like to watch. | It said no. We understand each other. | You are good at this. The statue is better. | h4
I live in a barrel, king, but I say that I come from the whole world. Then nobody is a stranger. May I tell that to the people at your market? It is free. | A child asked if the world has a door. Good child. | Then I come from the barrel. That is shorter. | h4
# midnight-mittens | Midnight Mittens | animals |  | funny | 4 | none | now
Mrow. (He asks for a law: black cats bring GOOD luck. He has already put his paw on the paper.) | Mrow! (He walks across your path. Twice.) | (He walks under a ladder and looks at you.) | h2
Mrow? (The black cat wants to go hunting for you. He takes no money. He brings back a purse of gold, or only a mouse. May he go?) |  | (He sits down in front of the door. For hours.) | -
Mrrr. (The black cat knows a house where nobody locks the cupboard. He could bring you gold from there, or only a mouse. Shall he have a look?) |  | (He washes one paw. Slowly. At you.) | - / h1
# chancellor-quillby | Lord Redtape | court | court | villager | 4 | says | now
I write all your forms, Your Majesty, even the form for asking for a form. They need a shelf: four logs and twenty gold. Everybody will find things. May we? | Sign here. And here. And here, that you signed here. | A no needs form nine. I have it with me. | g-20 w-4 h2
A new law, Your Majesty: puddles must keep to the left. The signs are forty gold. Will you sign it? | I shall read it aloud to the puddles. | Then the puddles have won. | g-40 h3
I found an old law from your grandfather, Your Majesty. Everybody with a loud goose must pay the king. Shall I collect the money? | The geese are furious. I have it in writing. | Then the geese are free. And loud. | g70 / h1 | All the loud geese have paid. They are not quieter.
Nobody stands in line properly. I need a rope, a bell and thirty gold. Shall there be order? | Now they queue for the queue. Beautiful. | Then they stand as they like. I cannot look. | g-30 | There is a queue for the queue now. Everybody is very proud.
I counted the stamps, Your Majesty. We have too many! A collector pays well. May I sell some? | He licked one. He is very happy. | Then I count them again. With joy. | g55 | Somebody bought a bag of old stamps. He has not been seen since.
# griselda-the-witch | Brock Chain | special |  | trade | 4 | says | evening
Bro. Your Majesty. Bro. Give me ALL your gold and I make it ten times more. By tonight. You in? | Legend! Do not look at it. Nobody look at it. | Enjoy being poor in a castle, bro. | - | All the gold left the castle on a very thick chain.
Bro, I buy things that do not exist yet. Give me ALL your gold, and by tonight you have ten times more. Or a story. It is so early, bro. Are you in? | To the moon! It is out there, I checked. | You will tell your grandchildren about this no. | - | The gold is gone again. The man with the chain calls it a dip.
Bro, I make gold out of gold. I wrote a paper about it. It has one page, and it says YES. ALL your gold, and tonight we are both kings. Deal? | You did not read it. That is trust, bro. | It is okay, bro. Not everybody can be early. | - | The king has put all his gold into one page of paper.
# scarlet-the-pirate | Captain Forgetbeard | special |  | trade | 5 | hints | evening
I am a pirate, and I buried a huge treasure! Under a tree. Or a cow. Digging costs a handful of gold, and half of the treasure is yours. Shall I? | Arr! Which way is out? | No to what? What did I ask? | g-40 | There are holes under every tree now. One cow looks worried.
I am a pirate, and I forget things. So I tie knots into my beard. This one says: treasure! A few coins for a search, and half of it is yours? | And this knot says: buy milk. | Then I tie a knot, so I remember to ask again. | g-40 | A captain is digging. He has asked twice what for.
Good news, I found the map of my treasure! It is a map of this room. A little gold, and I dig up your garden. Half of the treasure is yours. Yes? | X marks the spot! Oh. That is jam. | Have we met? | g-40 | Somebody dug up the garden. The potatoes were very surprised.
My parrot knows where my treasure is! But I forgot where the parrot is. Some gold for two searches? Half of the treasure is yours. The parrot is mine. | Polly! Treasure! Whoever answers first! | Then I wait until one of them comes home. | g-40 | A captain calls for his parrot. A parrot calls for his captain.
# sir-cedric-clatterby | Sir Bastian Steele | court | noble | villager | 4 | says | now
Trouble at the market, Your Majesty! Two men and one cabbage. Sixty gold, and I end it. Shall I? | Consider it ended. And the cabbage saved. | As you wish. I hear breaking plates. | g-60 h8 / h-5 | The market is quiet again. The cabbage is safe. | Two men still fight over one cabbage. The cabbage is losing.
Riots at the bridge, Your Majesty. Eighty gold, and I ride at once. My cape is already moving. Yes? | Ha! Hold my other sword. | Then I shall stand here and look worried. | g-80 h8 / h-5 | The riots at the bridge are over. A cape was seen. | They riot at the bridge. The bridge has not done anything.
They are throwing chairs at the inn. Good chairs! One hundred gold, and there will be sitting. Yes? | Tonight, everybody sits. | Then duck when you pass the inn. | g-100 h8 / h-5 | Everybody at the inn is sitting down. Nobody dares to stand up. | Chairs fly out of the inn. Some of them were good chairs.
I caught three robbers, Your Majesty. They were robbing each other. Will you keep their chest? | It is heavy. They carried it here themselves. | Then I give it back. They will start again. | g85 | Three robbers lost a chest that was not theirs.
A dragon was seen, Your Majesty! Or a big goose. Seventy gold, and I find out. May I ride? | It was a goose. It nearly won. | Then we lock the pond and hope. | g-70 h8 / h-5 | The dragon was a goose. It nearly won. | Nobody goes to the pond any more. Something there says honk.
# count-valentin-plumeworth | Giga Chadwick | special |  | funny | 4 | hints | now
I am the looksmaxer, Your Majesty: I make people beautiful. I sold my shirt. It was holding me back. // For a purse of gold I train your people until they shine. Others will move here to see it. Shall I start? | Day one: lift the horse. Day two: thank the horse. | I respect that. (He flexes, but sadly.) | g-40 p3
I am the looksmaxer, Your Majesty: I make people beautiful. Your jaw is four out of ten. For less than a good horse I make it a six, and people will come to look. Yes? | Chin up. More. Now you look at the ceiling. Perfect. | Spoken like a four. | g-40 p3
I am the looksmaxer, Your Majesty: I make people beautiful. I sleep standing up. For a purse of gold I tell your town my other secrets. Are you ready? | Eat eleven eggs. Then ask the hen for forgiveness. | Then sit. Kings are good at sitting. | g-40 p3
Some ladies pay to watch me chop wood, Your Majesty. They bring chairs. May I do it in your yard? You get the money and the wood. I get the looks. | Nobody needs the wood. Everybody needs more of it. | Then I chop at night. The owls will come. | g55 w5
I carried your bridge to the other side of the river. It looks better there. A purse for bringing it back? | One hand is enough. The other one waves. | Then buy a boat. | g-40 p3
# florian-holdstill | Isabella Rose | court | noble | villager | 4 | hints | now
I am the most beautiful woman in town, Your Majesty. My hair needs honey, and that costs a small purse. Everybody likes to look at me. Would you pay? | Feel the wind? That is me, turning my head. | Then I must shine from the inside. It is slower. | g-40 h2
I need rose water for my cheeks, Your Majesty. The roses asked for me by name. They are not cheap, but the whole town likes to look at me. Would you pay? | Somebody fainted outside. I am so sorry. Again. | The roses will hear about this. | g-60 h2
My mirror cracked. It could not take any more. A better one costs a fine full purse. Would you? | It says that I am the fairest. It is new, but honest. | Then I look into the pond. The fish stare back. | g-80 h2
One bath in milk, and I am ready for something great. It costs more than the cow. Will you help me? | Thank you, Your Majesty. Tomorrow I must ask you something. | Then I bathe in water, like a duck. | g-120 h2 | The king paid for a whole bath of milk. The cow was not asked.
You have been so kind to my hair. Now my heart asks, too. The people would love a beautiful queen. Your Majesty... will you marry me? | Yes? YES! Mind the hair, darling. | (One perfect tear. She checks it in the mirror.) | h10
# fungilina | Fungilina | special |  | funny | 5 | none | now
I pick strange mushrooms, dear. I found this one behind the moon. One bite, and the whole hall dances in colours until tonight. Will you eat it? | Good? Now listen to the colours. | Then I eat it. Good evening, purple king. | h5
This mushroom sang all night, dear. Now it wants to meet your tummy. One bite, and until tonight the walls will wave at you. Will you? | Say hello to the walls. They say hello to you. | Shh, little one. The king is shy. | h5
Red mushrooms make you big, dear, and blue ones make you small. I forgot what this one does, but the hall will look funny until tonight. Shall we see? | Oh! THAT one. Hold on to your beard. | A careful king. How grey. | h5
# doc-tremor | Doc Tremor | special |  | funny | 5 | hints | now
I am a scientist, Your Majesty, and I mix drinks. One sip of this, and even the walls go soft until tonight. It costs a few coins. Cheers? | Do not lean on anything. Or do. It is fun. | More for me! (He falls through the floor a little.) | g-15 h6
I mix strong drinks, Your Majesty. After this one the whole hall shakes until tonight. The last king is still waving. It costs a few coins. Bottoms up? | THERE it goes! Hold on to the throne! | Then I pour it into the river. Watch the bridge. | g-15 h6
My new drink tastes of earthquake with a little lemon, Your Majesty! The hall will shake until tonight. The lemon was not free. Will you try it? | You can taste the lemon when the floor comes back. | Then I give it to the cook. Soup for everybody. | g-15 h6
# chestnut | Chestnut | animals |  | villager | 4 | hints | now
Neigh! (There is a race on Sunday, and you would get the prize money. She has never won. The others are only much faster. May she run?) | (She came last. But somebody had put money on last!) | (She runs around the well instead. She wins.) | g60
Neigh! (She has been a good horse for nine years. She would like a few apples.) | Neeeigh! (She nods. Horses are very good at nodding.) | (She looks at you for a very long time.) | b-3
Neigh! (She would pull a cart to the market for you, and you keep the money. She only wants a few apples for it. Shall she go?) | (She takes the long way, past the orchard.) | (She sits down on the cart.) | g45 b-4
Neigh! (The forest road is full of fallen trees. She could pull some home. For an apple or two?) | (She also brought a small house. It was in the way.) | (The trees stay. A bird thanks you.) | w8 b-2
# bumbles | Bumbles | animals |  | funny | 4 | hints | now
Bzzz! (He is too round to fly, but nobody told him. More flowers, please? They cost a pinch of gold.) | Bzzzzz! (He bumps into the window, very happily.) | (He sits down on your nose and waits.) | g-15
Bzzz?! (Somebody told him that he cannot fly. He brought honey. Will you say that it is fine?) | BZZZ! (He flies into the wall, happily.) | (He walks home. It takes him all day.) | b5
Bzzz! (He made too much honey and fell in. People would buy it. May he sell it at the gate?) | (Everybody wants the jar with him in it.) | (He eats it all. Now he is even rounder.) | g40 b3
# bridget-again | Bridget Again | village |  | villager | 3 | says | evening
I am getting married tonight, Your Majesty! He is the one! The cake is forty gold. Will you help? | You must come! Sit on the left. The right is full of aunts. | Then we marry without a cake. He will cry. | g-40 h4 | Bridget got married! The cake had seven floors. He fell asleep on the third.
My first husband chewed too loudly, Your Majesty. It is over. But tonight I marry the baker, and the whole town may dance! The dress is sixty gold. Will you help? | This time it is for ever! I have a feeling. | Then I wear the old one. It knows the way. | g-60 h5 | Bridget married the baker! He threw bread at everybody, with love.
I marry a lot, Your Majesty. The baker loved his dough more than me. Tonight it is the fisherman! Fifty gold for flowers, and the whole town may dance. Yes? | He smells of the sea, and I smell of roses. It will be fine. | Then he brings seaweed. It is nearly a flower. | g-50 h4 | Bridget married the fisherman! It rained. He was the only one who liked it.
My husband, the fisherman, went out for milk. By boat. Tonight I marry his brother, and the whole town may dance! Seventy gold for the music? | They know our song by now. They have played it a lot. | Then somebody has to hum. | g-70 h5 | Bridget married the brother of the fisherman! The band played her usual song.
My husband and I divorced at breakfast. It was a good breakfast. Tonight I marry the next one, and the whole town may dance! Eighty gold for a carriage? | The horses know the way to the church. They go alone. | Then I walk. In these shoes. For love. | g-80 h6 | Bridget got married again! The priest only said: as always.
# sir-evenfall | Sir Evenfall | court | noble | trade | 3 | says | evening
I am a knight, Your Majesty. A dragon sleeps on two sacks of gold. For forty gold I ride out, and tonight the sacks are yours. If the dragon does not win. Shall I ride? | I ride. Two swords, two shadows, two sandwiches. | Then the dragon sleeps on. So do I. | g-40 | A dark knight rode out to a dragon. He took two sandwiches.
Another dragon sleeps on gold, Your Majesty. Sixty gold for a new horse, and I fight it tonight. If I win, the treasure is yours. If not, it stays there. Shall I ride? | If I am late, eat both halves of my soup. | Then both of us sleep tonight. The dragon and I. | g-60 | A dark knight rode out to a dragon. His soup is getting cold.
This dragon has eaten a knight already, Your Majesty, and it sits on his gold. Eighty gold for better armour, and I fight it tonight. If I win, the gold is yours. Yes? | One knight is not even a pair. | Then it waits for somebody else. It has time. | g-80 | A dark knight in new armour went to a dragon. Nobody had told the dragon.
A dragon snores so loudly that two villages cannot sleep. Fifty gold, Your Majesty, and I fight it tonight. If I win, its gold is yours. If not, it snores on. May I? | I will be very quiet. And then it will be, too. | Then buy two pillows for everybody. | g-50 | A dark knight went to a dragon that snores. He walked on his toes.
# sir-oddbright | Sir Oddbright | court | noble | trade | 3 | says | evening
I am a knight, and I found a dragon on a heap of gold! Forty gold for the road, Your Majesty, and tonight the heap is yours. If it does not eat me. May I? | Three cheers for me! I will start. Hurrah! | Then I polish my helmet. For the fifth time. | g-40 | A bright knight rode out to a dragon. The whole valley heard him sing.
One more dragon, Your Majesty, and one more chest of gold! Sixty gold for the road, and I fight it tonight. If I win, the chest is yours. If not, it eats me. Yes? | I shall surprise it. I sing when I ride. | It will be so sad. It made tea. | g-60 | A bright knight wanted to surprise a dragon. He sang all the way.
A dragon sleeps behind seven locks, on a chest of gold! Eighty gold for the tools, Your Majesty, and I fight it tonight. If I win, the chest is yours. Yes? | Seven locks! One of them must be open. | Then it stays in there. Alone, with all that gold. | g-80 | A bright knight opened seven locks. There was a dragon behind the last one.
This dragon has only five teeth left, and a chest of gold! Fifty gold, Your Majesty, and I fight it tonight. If I win, the chest is yours. What can go wrong? | Five teeth! I counted them from very far away. | Then it keeps its teeth. And the gold. | g-50 | A bright knight rode to a dragon with five teeth. They are large ones.
# telon-pusk | Telon Pusk | special |  | trade | 5 | none | now
I build a data center in your town, Your Majesty: a barn full of boxes that think and hum, day and night. I pay you now, and then every evening. May I? | It hums. It will always hum. You get used to it. Or not. | Then I build it on the moon. Next year. Surely. | g100 | The data center hums. Nobody knows the tune.
I build data centers, Your Majesty: barns full of thinking boxes. The new one is hot, and it drinks a whole lake. I pay you well, now and every evening. May I? | There goes the small lake. We still have the big one. | You will be sorry in the future. I was there. | g150 | The new data center drank the small lake. The ducks have moved.
I build a data center as big as your town, Your Majesty. It hums, it drinks, and nobody will sleep. But I pay very well, now and every evening. Are you in? | People ask what it thinks about. Mostly about cats. | Then I sell hats again. | g200 | The data center is as big as the town now. It thinks about cats.
# dozy-dave | Dozy Dave | village |  | funny | 4 | says | now
I am the laziest man in town, Your Majesty. I nearly got up today. It was awful. Twenty gold, and I stay in bed. It makes the others smile. Yes? | Good night. What time is it? Never mind. | Then I lie down here. The floor is fine. | g-20 h6
My bed has a hole. I fell through it and slept on. Thirty gold for a new one? | I will test it. For about a week. | The hole is warm, too. | g-30 h6
I have a plan for tomorrow: nothing. It needs forty gold and soft slippers. May I? | I started early. I am doing nothing right now. | Then I have to do something. I must lie down first. | g-40 h6
# shady-sid | Shady Sid | special |  | trade | 5 | none | now
Psst. I was never here. I open a grey market: only at night, no questions, no bills. The people will not like it, but you get a share every evening. Deal? | You did not see me. I did not see you. Lovely. | What market? I sell... fog. Good night. | h-8 | A market opens at night. Nobody has seen it. Everybody was there.
Psst. I run a grey market at night: clocks, cheese, and one clock made of cheese. Honest people hate it, but you get a share every evening. Deal? | If anybody asks: the cheese was like that. | Then I was a coat stand all along. | h-8 | Somebody sells clocks made of cheese at night. They run a little soft.
Psst. I run a grey market at night. This week: a statue that I found before it was lost. People will be angry, but you get a share every evening. Deal? | It looks like you. A bit. In the dark. | I put it back. Nearly in the same place. | h-8 | A statue is for sale at night. It looks a bit like the king.
# coughing-carl | Coughing Carl | village |  | trade | 6 | none | now
It is only a cough, Your Majesty. And the spots. And the green. I pay very well if I may come in! | Thank you! Where does everybody drink from? | Understood. I cough at the next castle. | g100 h-2 / h2 | The new one drank from the well. Everybody drinks from the well.
I am a little ill, Your Majesty, but it is much better! Only the left half is green now. I pay well for a bed in town. May I? | So kind! Let me shake everybody's hand. | Then I sleep in the ditch. The frogs left. | g100 h-2 / h2 | Somebody green shook every hand in town.
The doctor said I am special. Then he ran. I pay well, and I stay only one night. Yes? | I brought a cake. I blew out the candles myself. | You are the ninth king. The others ran, too. | g100 h-2 / h2 | There was cake for everybody. It was a little damp.
# brother-gabriel | Brother Gabriel | village | church | villager | 3 | none | now
Peace, Your Majesty. I walk from town to town and read a few good words from an old book. It is free, and people go home lighter. May I read here? | (He reads. The hall goes quiet.) | Then I keep them warm for you. Peace. | h5
I walked all night, and the road was kind. May I read something to your people? It is short. | (He reads. Somebody takes off his hat.) | Then I read it to the road. It listens well. | h5
There was a quarrel at your gate. I have a line for days like this. May I read it? | (He reads. Two people shake hands.) | Then I sit down between them. That helps, too. | h5
You look tired, Your Majesty. I bring no advice, only one good sentence. Would you like to hear it? | (He reads slowly. Nobody coughs.) | Then rest. That is a good word as well. | h5
An old woman gave me bread today and asked for a verse. There is enough for two. May I read it to you, too? | (He reads. It smells a little of bread.) | Then I give you the bread. Peace. | h5
It is dark early these days. I carry no lamp, but I know a line about light. May I read it to your people? | (He reads. The candles stand very still.) | Then I wait until the morning. It always comes. | h5
A child asked me what is worth more than gold. I know a good answer. May I read it out? | (He reads. The child nods, as if she knew.) | Then she will find it alone. Children do. | h5
Your people carry a lot, Your Majesty. My words weigh nothing. May I share a few? | (He reads. Some shoulders drop a little.) | Then I carry a basket for somebody. Peace. | h5
I met a man who was angry with everybody. We talked until sunrise. May I tell you how it ended? | (He reads. It ended well.) | Then I tell you when you are ready. | h5
I leave no bill and no flyer, Your Majesty. Only a verse, and then I walk on. May I? | (He reads. The door stays open for a while.) | Then I only walk on. God bless you. | h5
# grumbold | Grumbold | special |  | trade | 6 | says | now
I AM HUNGRY, SMALL KING. FIFTEEN LOAVES, OR I EAT SOME OF YOUR PEOPLE. BREAD? | MMH. CRUSTY. I LIKE YOU. | THEN PEOPLE. THEY ARE CRUSTY, TOO. | b-15 / p-2 | Grumbold ate a whole cart of bread. Then he wiped his mouth with the cart. | Grumbold ate some of our people. He says that they were crusty.
I EAT PEOPLE, KING. I TRIED SALAD. IT WAS A GARDENER, AND HE RAN AWAY. TWENTY LOAVES INSTEAD? | GOOD. THE GARDENER SAYS THANK YOU. | THEN I LOOK FOR HIM AGAIN. | b-20 / p-2 | Grumbold left the gardener alone and ate the bread. The gardener cried a little. | Grumbold came for salad again. Some of our people are gone.
IT IS MY BIRTHDAY. I AM SIX HUNDRED. TWENTY-FIVE LOAVES, OR I EAT YOUR PEOPLE. WITH CANDLES. WELL? | NOBODY EVER BAKED FOR ME. I HAVE SMOKE IN MY EYE. | THEN I INVITE THEM MYSELF. | b-25 / p-2 | Grumbold had a birthday. He blew out the candles, and the bakery. | Grumbold invited some of our people to dinner. They were the dinner.
# horrible-beast | The Horrible Beast | special |  | trade | 7 | says | now
ROAR! I am a real monster! One hundred and fifty gold, or I eat HALF of the village! (Hihi.) | ROAR! Thank you! I mean: ROAR! (Run, run, run!) | Roar? Oh. (He said no. What do we do now?) | g-150 / h3 | Children bought all the sweets in town. They paid in gold and giggled. | Somebody giggled behind the barn: He nearly believed us!
ROAR! I am a DIFFERENT monster! Two hundred gold, or half of the village is gone! (Stop pushing!) | ROAR! (We can buy a pony! Two ponies!) | Then I eat them... tomorrow! (I must be home by six.) | g-200 / h3 | Some children ride a new pony through the town. They paid in gold and giggled. | Somebody giggled behind the barn: Next time I am the head!
ROAR! I am the FATHER of all monsters! Two hundred and fifty gold, or I eat the WHOLE village! (Ow, my foot!) | ROAR! (I told you! The deep voice works!) | Grr. (He knows. He looked at our shoes.) | g-250 / h3 | The children own a sweet shop now. They laugh about it all day long. | Somebody giggled behind the barn: We need longer trousers!
# timber-tom | Timber Tom | village |  | villager | 4 | says | now
I cut wood, Your Majesty. Two gold a log. You say how many, I say ouch. Do we start? | Timber! Sorry. I always say that. | Then the trees are happy. I am not. | g-2 w1 h1 / h-1
My axe is sharp today, Your Majesty. Two gold a log, and you say how many. Shall I? | Done. The forest asked who sent me. I said you. | Then I cut my toenails. It is louder. | g-2 w1 h1 / h-1
# crumbs | Crumbs | village |  | villager | 4 | says | now
The oven is hot, Your Majesty! Two gold a loaf, and you say how many. Shall I bake? | Careful, hot! I say that to the bread, too. | Then I eat the dough. Again. | g-2 b1 h1 / h-1
I got up at three, Your Majesty. Nobody asked me to. Two gold a loaf. Do you want some? | Fresh! If it squeaks, that is the crust. I hope. | Then I go back to bed. It smells of bread there. | g-2 b1 h1 / h-1
# doctor-pricey | Doctor Pricey | village |  | trade | 6 | says | now
I cure everybody, Your Majesty. All of them, before supper. One hundred gold. Shall I open my door? | Say aah. That was two gold. I am joking. It was three. | Then stay healthy. All of you. Good luck. | g-100 h10 | The doctor opened his door for a day. The whole street said aah.
I am a doctor, Your Majesty, and your town sneezes. I can hear it from here. One hundred and twenty gold, and by supper everybody is healthy. Yes? | The next one, please! And the next bill! | I leave you an apple. That is all I can do for free. | g-120 h12 | The doctor was back. Nobody is ill, but everybody has a bill.
# professor-oops | Rick | special |  | trade | 6 | says | now
I built something, Your Majesty. You would not understand it. Sixty gold. Can we get this over with? | Do not touch it. Do not thank me, either. | Fine. I had already forgotten you. | g-60 | Something new hums behind the castle. It hops a little, too.
The last one was perfect, Your Majesty. You held it wrong. Sixty gold for a better one. Yes? | It works. Of course it works. Probably. | Then stay in the dark ages. It suits you. | g-60 | A new invention stands in the yard. The lid is already gone.
# glitchy-glenn | Glitchy Glenn | village |  | trade | 6 | none | evening
G-good day, Your Majesty. I would like to l-live here. I pay well. My head is only sometimes over there. | Thank y-y-you! I will be very n-normal. Mostly. | I under-under-understand. I walk out through the wall. | h0 / h2
Hello. Hello. I live in half a house, Your Majesty. The other half wants to m-move in, too. The neighbours may scream, but I pay well! May it? | I love my new half. I am in the k-kitchen. And in the roof. | Then I f-fall through the floor. It is quicker. | h0 / h2
# just-norman | Just Norman | village |  | funny | 5 | none | now
This is a game, Your Majesty. Nobody here is real. I am code, too. I know a bug that makes gold. Shall I? | There. From nowhere. I will tell everybody how it works. | You had to say that. It is one of two buttons. | g10 h-1 / h1
I checked the code of this game, Your Majesty. Nobody in this hall feels anything. But there is a bug that makes gold for you. Shall I use it? | See? Now I go and tell the baker that he is a list. | Fine. I walk to the right now. We all do. | g10 h-1 / h1
This is a game, Your Majesty. Did you notice that seven people come every day? Never eight. I know a bug that makes gold for you. Shall I press it? | It worked. I told the queue. They took it badly. | Then I wait outside. There is no outside, by the way. | g10 h-1 / h1
# the-dark-one | The Dark One | special |  | funny | 12 | none | now
国王，你怕黑吗？ | 给你。 | …… | g200 h0 / h-2 | A heavy purse stood in the dark. Nobody had put it there. | All the candles went out for a moment. Nobody saw why.
# don-banana | Don Banana | special |  | trade | 6 | says | now
I am Don Banana, CEO of all bananas. Forty gold for a crate. Do not ask if I know them. Deal? | A pleasure. Eat them before they get brown. | You will hear from my lawyers. They come in bunches. | g-40 b20 h2 / h-1 | A crate of bananas came to the castle. Nobody saw who brought it.
Your people still talk about pears, Your Majesty. Sixty gold for two crates of my bananas, and that stops. They fill everybody. Yes? | Breakfast: banana. Dinner: banana. You get used to it. | Mind the floor when you stand up. Somebody dropped a peel. | g-60 b30 h2 / h-1 | Everybody had bananas for supper. Nobody talks about pears any more.
I sell bananas, Your Majesty. Eighty gold for three crates, and never ask about the third. My lawyers are bananas, too. Well? | It was bananas. It is always bananas. | Then we leave. All of us, in one bunch. | g-80 b45 h3 / h-1 | The third crate was full of bananas as well. The town is almost disappointed.
# adam-wondra | Adam Wondra | special |  | trade | 9 | says | now
I want to open a boulder bar, Your Majesty: beer below, a climbing wall above. One hundred and fifty gold, and you get a share every evening. Shall we? | We open tonight. Please climb first, and drink later. | Then I climb your castle. It is free, and it has holds. | g-150 h0 / h-1 | The boulder bar is open. The first guest came down faster than planned.
My boulder bar is full, Your Majesty: beer below, a climbing wall above. One hundred and fifty gold for one more wall, and you get a share every evening? | It leans a little. That makes it better. | Fine. I will hang around a bit longer. | g-150 h0 / h-1 | The boulder bar has a second wall. It leans over the tables now.
# barnaby-bugg | Gubert | special |  | trade | 9 | hints | now
I have four thousand beetles and no roof, Your Majesty. A museum for a full purse? People will love it. The beetles want supper every evening, on your bill. | Doors open at nine. Mind the floor. It moves. | Then they all come home with me again. All of them. | g-80 h0 / h-1 | The beetle museum is open. Please count your buttons when you leave.
Horst is the best beetle in my museum, Your Majesty. People come only for him. A full purse for his own room? He eats every evening, and he never pays. | He says thank you. That was the clicking. | I will tell him. Please do not look him in the eyes. | g-80 h0 / h-1 | A beetle called Horst has his own room now. It has a balcony.
# zark-muckerberg | Zark Muckerberg | special |  | trade | 9 | none | now
I build a network, Your Majesty. Everybody sees the dinner of everybody else, all day. They may get jealous, but it is free, and I pay YOU every evening. May I? | Great. They have already stopped talking. | I understand. I have read your diary, so I knew. | h0 / h1 | Everybody looks at the dinner of somebody else. Their own gets cold.
In my network everybody can compare their hut with a castle, Your Majesty. Some will cry a little, but I pay you every evening. Shall I start it? | Perfect. Nobody will look up again. | No problem. I will ask again tomorrow. And tonight. | h0 / h1 | A whole street compared its huts with the castle. Nobody waved today.
# lumber-jill | Lumber Jill | village |  | villager | 6 | says | now
I cut all this wood before breakfast, Your Majesty. Twenty gold for the whole cart. Do we have a deal? | Good. Mind your toes. | Your loss. It was very straight wood. | g-20 w15 h0 / h-1
I named this tree after you, Your Majesty. Then I cut it down. Twenty gold for all of him. Deal? | He was a good tree. A bit loud. | Then you stay in my garden. | g-20 w15 h0 / h-1
This oak was very old, Your Majesty. It had enough of everybody. Twenty gold, and it is yours. Yes? | Do not put it near other oaks. They talk. | Then I make a chair of it. For me. | g-20 w15 h0 / h-1
# queen-mimi-the-small | Queen Mimi the Small | village |  | funny | 5 | says | now
I am Queen Mimi. My kingdom is our back garden. I rule two hens. One of them listens. // May I try your throne and wave to everybody? My feet hang in the air. I need three loaves under them. | Bring me a pancake! Oh, this is good. | My kingdom will hear about this. Both hens. | b-3
I am Queen Mimi of our back garden. My teddy is my ambassador. He needs a high chair at your table, for twenty-five gold. Everybody will like him. Yes? | He says thank you. He is shy. | He heard that, you know. | g-25
I am Queen Mimi of our back garden, and my army needs hats. It is six snails, so the hats are small. Ten gold, from queen to king? | They will march at once. You will see it by Friday. | Then they go to war without hats. | g-10
I am Queen Mimi, and I want a wall around our back garden. The hens agree. Six logs, please. We can still wave to each other. Yes? | You may visit. Knock, and bring cake. | Then I draw the wall. With a stick. | w-6
# sir-osbert-rustwick | Sir Osbert Rustwick | court | noble | funny | 6 | hints | now
I am an old knight in a good cloak, and my knees squeak. A little gold for oil, and I squeak at the shouting people from your window. It may calm them. Shall I? |  | Then I sit. That squeaks, too. | g-15
They shout down there again, Your Majesty. A few coins for an old knight, and I squeak at them from your window until they stop. Sometimes they do. Shall I? |  | What a waste of a good cloak. | g-15
I am the old knight who ended the Soup Riot, Your Majesty. For a small purse I squeak at the angry people from your window. Maybe they go home. Shall I? |  | As you wish. My knees say thank you. | g-15
# sir-pip-of-the-pot | Sir Pip of the Pot | village |  | villager | 5 | says | now
I am a very brave knight, and I am nearly seven! May I have three loaves for a quest? I run out now, and if I find a treasure, I share it with you. |  | I will be bigger on Thursday. Ask me then. | b-3
There is a dragon behind our shed, Your Majesty! It says meow. Ten gold for a wooden sword, and I run there now. If it has gold, I share it with you. May I? |  | Then I will talk to it. Bravely. | g-10
A brave knight needs a shield, Your Majesty! Five logs for a big one, and I run out on a quest now. If I find a treasure, I share it with you. May I? |  | Then the dragon will simply walk in! | w-5
# linus-hum | Linus Hum | special |  | villager | 5 | says | now
My bees made far too much honey, Your Majesty. Twenty gold for a whole pot? It goes on everything. | Sticky fingers are a royal right! | Then I will eat it myself. With a big spoon. | g-20 b14 h2
The bees were in your roses, Your Majesty. The honey is the best yet. Thirty gold for the big pot? | They say thank you for the roses. | I shall tell them gently. They take things personally. | g-30 b20 h3
This honey is so thick that it stands by itself. Twenty gold, and I leave it standing here. Yes? | Do not lean on it. I leaned on it. | Then it walks home with me. Slowly. | g-20 b14 h2
# nanette-slick | Nanette Slick | special |  | trade | 5 | hints | now
Everybody buys racing snails, Your Majesty! Thunder is the fastest. A few coins, and he is yours? | He likes you! He has just moved! Did you see it? | Tomorrow you will wish that you had! | g-40 / h-1 | The royal racing snail has started. It is expected at the finish in spring.
I sell racing snails, Your Majesty. Thunder has nobody to race against. This is Lightning, for a full purse. The race will be exciting. For days. Yes? | And they are off! Come back on Sunday. | Then Thunder wins. He always wins alone. | g-50 / h-1 | Thunder and Lightning had a race. Both of them fell asleep at the start.
I sell racing snails, Your Majesty. This is the Emperor, the best of all! Nobody else has asked yet. A heavy purse, and you win every race? | Sold! I must go! Do not ask me where! | Nobody wants him. Look at his little face. | g-60 / h-1 | The Emperor won the great snail race. He was the only one who came.
# osmund-threeroof | Osmund Threeroof | village |  | funny | 5 | hints | now
I am the mayor of Nook, Your Majesty, a village with three houses. You have a few more. Let us be one country! A few coins for the flag, and everybody cheers? | We are one! I must tell the hen. She has a house, too. | The hen said you would say no. She is never wrong. | g-20 h4 / h-1
I am the mayor of Nook, Your Majesty. Nook is a village with three houses. One belongs to the hen. // Nook and your city should be one country. The hen has signed. A few coins for a great feast for everybody? | All of Nook will come. We need four chairs. | Then she takes her signature back. It was a footprint. | g-25 h5 / h-1
I am the mayor of Nook, a village with three houses. If we are one country, Nook would like to be the capital. A few coins for the sign? People will laugh. | It is larger than the village. We are so proud. | The hen is very disappointed. I can tell by the eggs. | g-20 h4 / h-1
I am the mayor of Nook, the three houses next to your city. The border between us is a stick. A few coins, and we take it away and have a party. Yes? | It is gone! I can see your castle from here! | Then the stick stays. Please step over it. | g-15 h4 / h-1
# old-nemo | Old Nemo | village |  | villager | 5 | says | now
Fish jump into my boat before I even say good morning! Would you take a barrel, for ten gold? | Still fresh! That one winked at you. | Back into the sea, my friends! | g-10 b14
Today a fish brought its whole family, Your Majesty. Fifteen gold for all of them. Even the uncle? | The uncle talks a lot. Eat him first. | I will tell them that the king is shy. | g-15 b20
My boat is so full of fish that I have to swim beside it. May I have eight logs for a larger one? The first catch is yours. | The first catch is already on your table! | Then I keep swimming. The water is nice. | w-8 b14
# mawrice | Mawrice | special |  | trade | 8 | none | now
Good day, Your Majesty. I am a mountain. I would like three of your people. No reason. Just like that. If not, I howl. I am loud. May I? | Thank you. I will be gentle. Mostly. | Then I howl all night. I am very good at it. | p-3 h0 / h-4 | Mawrice took three people home. He asked them if they were warm enough. | Mawrice howled all night. Nobody slept, but everybody is still here.
I am a mountain, Your Majesty, and I collect people. Three more, please. The others never complained afterwards. If not, I howl all night. Yes? | You are a good host. I mean it. | Not even a small one? How rude. | p-3 h0 / h-4 | Three people went for a walk with a mountain. The mountain came back. | Mawrice was offended. He told the whole valley, very loudly.
I am a lonely mountain, Your Majesty. I am not even hungry, I only like to have people around. Three of yours, or nobody sleeps tonight. Yes? | We will have such a nice evening. | Then I sit under your window and sigh. | p-3 h0 / h-4 | Mawrice had guests. He says that they were delicious. He means delightful. | Somebody sighed under all the windows. Two of them fell out.
# ragnar-lothbrok | Ragnar Lothbrok | special |  | trade | 9 | says | now
I came to plunder, king. But my back hurts. One hundred gold, and I tell everybody that I did it. Deal? | Good. I will burn something small. For the look. | Then I start with the first house. Stand back. | g-100 h0 / p-2 | Ragnar burned an old broom and sailed home. He looked very pleased. | Ragnar plundered the village. Some people did not run fast enough.
I plunder villages, king, and the sea was boring. One hundred and twenty gold, or my axe goes for a walk in yours. What do you say? | You are the nicest victim I have. | My axe says thank you. It loves walks. | g-120 h0 / p-2 | Ragnar took the gold and left a good review of the kingdom. | Ragnar took his axe for a walk. The village is a lot quieter now.
My mother asks if I plunder enough, king. One hundred and forty gold, and she is proud of me. If not, I must plunder your village. Yes? | I will tell her that you cried. | Nobody disappoints my mother. | g-140 h0 / p-2 | The mother of Ragnar is proud. She hung the purse over the fireplace. | Ragnar plundered for his mother. She asked if he had worn a scarf.
# attila-the-hungry | Attila the Hungry | special |  | trade | 7 | says | now
I am Attila, king. Where my horse has been, no grass grows. He has seen your village. He is smiling. // Eighty gold, king, and we ride around your village. Or we ride through it. My arrows are sharp. Well? | We were never here. The floor will tell another story. | Then I ride through your village. Slowly. | g-80 h0 / p-3 h-2 | A rider left the hall without a single arrow. The horse had left something. | Attila rode home through the village. His arrows were faster than he was.
The grass is gone, and so is my patience. Eighty gold, or I practise with my bow in your village. Well? | My horse bows. He does not do that for everybody. | Then I practise. Your village is a good place for it. | g-80 h0 / p-3 h-2 | Attila rode on. The grass is already growing again. | Attila practised a little. Three people did not duck.
My grandfather took half of the world. I only take eighty gold, and nobody gets hurt. Do I get it? | A clever king. There are not many left. | Then I am less polite. He would be proud. | g-80 h0 / p-3 h-2 | Attila took his gold and thanked the king. His grandfather never did that. | Attila was less polite in the village. His grandfather would be proud.
# monky | Monky | village |  | villager | 5 | says | now
I found a riot behind the bakery, Your Majesty. Sixty gold, and I end it with one stick. After that it stays quiet for days. Yes? | It is over. They are all sitting down now. | Then I only watch. It is a good riot. | g-60 h8 / h-1 | One man with a stick ended a riot. The stick did not even touch anybody.
Twelve angry men fight over one bucket, Your Majesty. Sixty gold, and I end it with one stick. After that it stays quiet for days. Yes? | Done. The bucket has said sorry. | As you wish. I will stretch meanwhile. | g-60 h8 / h-1 | Twelve angry men are friends now. They share the bucket.
I hear shouting in the east, Your Majesty. My stick hears it, too. Sixty gold, and we make it quiet, for days. Shall we go? | Nobody was hurt. Only their feelings. | My stick is disappointed in you. | g-60 h8 / h-1 | It is quiet in the east again. Somebody is even whistling.
# al-liance | Al Liance | court | court | trade | 12 | hints | now
I am Al Liance, Your Majesty, a diplomat. I have a friend in every country. Nobody knows why. // I speak for a desert queen, a tea master and a man with a bagpipe. They all have something to offer you. // Hire me for a chest of gold, and every few days I bring you a guest from far away, with an offer. Yes? | Splendid! I have already packed. I always have. | Then I will be friends with your neighbours. Only them. | g-120 h0 / h-1 | Al Liance left through all the gates at once. He has friends behind each of them. | Al Liance shook hands with the door and left.
I am a diplomat, Your Majesty. I speak for my friends in the desert, in the mountains and in the snow. // They bring spices, tea and songs. Some even want to buy. You see each offer, and you may always say no. // A chest of gold for my work, and every few days a friend of mine comes to you with an offer. Shall I go? | I shake hands with both hands. It saves time. | They will be so sad. I will tell them slowly. | g-120 h0 / h-1 | Al Liance travels again. Four countries have put the kettle on. | Four countries took the kettle off again.
I am a diplomat, Your Majesty. I speak for nine countries, and all of them ask me what you are like. // If I say something nice, they come here, with goods to sell and purses to empty. You choose what you take. // A chest of gold, and I praise you everywhere. Then every few days a guest comes with an offer. Yes? | I will say that you are tall. | Then I will only say that you exist. | g-120 h0 / h-1 | Now the whole world believes that the king is tall. | The world knows now that there is a king. That is all it knows.
# sir-rave-of-the-crab | Sir Rave of the Crab | animals |  | funny | 8 | says | evening
Clack! (Sir Rave wants to give a party for the whole town. It costs two hundred gold. Do we dance?) | CLACK! (He is already dancing. Sideways.) | Clack. (He turns the music off. It was very quiet music.) | g-200 h12 / h-2 | The whole town danced until morning. Everybody walks sideways now. | There was no party. A crab swept the empty square alone.
Clack clack! (Sir Rave gives the best parties. His last one is still going on in a cellar. Two hundred gold, and the whole town may dance. Yes?) | Clack! (Everybody is invited. The hens, too.) | Clack... (He takes his shells and leaves along the wall.) | g-200 h12 / h-2 | Even the hens danced. One of them was really good. | The people had already put on their good shoes.
Clack! (Sir Rave has a plan: a party for the whole town, but louder. It costs two hundred gold, and the windows may break. Yes?) | CLACK CLACK! (The first window is gone. It is going well.) | Clack. (He dances alone in the yard. It is a sad dance.) | g-200 h12 / h-2 | The party was heard on the other side of the hills. They asked for more. | A crab danced alone in the yard. Three children cried.
# kingsley-knockoff | Kingsley Knockoff | special |  | trade | 7 | says | evening
I look exactly like you, Your Majesty. For eighty gold I speak to the town in your name, and you can rest. I always say what I think of people. Shall I? | Very good. I mean: very good, says the king. | Then I am only a man with a crown. Again. | g-80 h0 / h1 | The king was seen in the town. He was also seen on his throne. | A man with a crown went home on foot. People waved at him, just in case.
I look exactly like you, Your Majesty, and people believe every word. Eighty gold, and I tell them in your name what is wrong with their hats. You can rest. Yes? | I will be very honest. In your name. | As I wish. I mean, as you wish. | g-80 h0 / h1 | The king gave a long speech at the well. The king knows nothing about it. | A man with a crown asked for a discount at the bakery. He got none.
I look like you, Your Majesty, so I can talk to the people for you. Eighty gold for one more honest speech in your name. It is about their faces. May I? | I have not written anything down. It comes from the heart. | The other king is sad now. | g-80 h0 / h1 | There were two kings today. Only one of them had a plan. | The other king spoke to the pigeons. They left early.
# doctor-downside | Doctor Downside | special |  | trade | 10 | says | now
You are all upside down, Your Majesty. Or I am. One of us needs help, and it is not me. // I am an inventor. With my new device, hats float, chairs float, even my mother floats. // The device lets things float. One hundred and fifty gold, and oil every evening. Shall I switch it on? | Hold on to something. Not to me. | Then stay down there. Up there. Whatever. | g-150 h0 / h-1 | The new device works. Nobody knows what it is good for. | The children would have loved to float. Now they have to jump.
I have invented a device, Your Majesty! Your chair could float, and people would pay to see it. One hundred and fifty gold, and oil every evening. Shall we get rich? | It works! What is it good for? Good question. | You will regret it when everything falls. | g-150 h0 / h-1 | A chair hangs under the ceiling. Everybody agrees that it is up there. | The chair stays on the floor. Doctor Downside calls that old fashioned.
My device lets things float, Your Majesty. The new one is larger, so whole houses float. One hundred and fifty gold, and oil every evening. Shall I bring it? | Please do not look for the switch. There is none. | I would shake my head. But then I start to spin. | g-150 h0 / h-1 | The larger device is here. It does the same, but louder. | Doctor Downside shook his head and is still spinning.
# madame-dusa | Madame Dusa | special |  | trade | 8 | none | evening
I am Madame Dusa, Your Majesty. Whoever I look at turns into gold. Give me five of your people, and tonight they are golden statues, and yours to spend. Do you agree? | This way, please. Chin up. That is how you will stay. | As you like. They are softer this way. | p-5 h-2 / h1 |  | A lady with snakes left alone. She looked at nobody, to be polite.
Madame Dusa again, the one with the snakes. One look from me, and people turn into gold. I need ten of your people, and tonight all their gold is yours. May I? | Look at me, everybody. Not at the snakes. They are shy. | Then we practise on a turnip. The turnip trusts me. | p-10 h-2 / h1 |  | Somebody has looked at a turnip for a whole day. The turnip is gold now.
Madame Dusa, Your Majesty. My eyes turn people into gold. It does not hurt, they only stop talking. Fifteen of your people, and you get the gold tonight. Shall I? | The tall ones at the back, please. And nobody sneezes. | Then I close my eyes and go. Is there a step? Ow. | p-15 h-2 / h1 |  | A lady left with her eyes closed. She apologised to three doors.
Madame Dusa, Your Majesty. I had my eyes checked: they still turn people into gold. Give me twenty-five of your people, and tonight the gold is yours. Deal? | The eye doctor is gold now, too. He was very pleased. | All those small letters, for nothing. | p-25 h-2 / h1 |  | The eye doctor says that her eyes are fine. He says it very stiffly.
Madame Dusa, with a larger offer. I look at forty of your people, all at once, and they turn into gold. It is better for my neck, and you get the gold tonight. Yes? | Forty! I need a hill to see them all. Is that hill free? | Then we go home. So many heads, and nobody says a word. | p-40 h-2 / h1 |  | A lady walked home with all her snakes. None of them said a word.
`;

// Who is still the way he was, see stories.js and the files of the cast.
const UNCHANGED_GUESTS = ['goldie-the-wish-fish'];

// Who is not ready yet. They do not come to the king, and the page of the characters says that they will.
const COMING_SOON = new Set(['professor-oops']);

// Whoever leaves something to luck. It is seen in the evening, or isAtOnce: then the guest says it instead of his thanks.
// "share" is how often it goes well.
// onDays: no luck at all, but a quest that only goes well on 'even' or on 'odd' days of the kingdom; pays: so many times the price
// from: the first visit with luck, isLast: nobody comes again after he was lucky, times: so many times the gold that he took
// isDeadly: when it goes badly, he is dead, and later his brother comes, see BROTHERS; outcomes: what can happen when it never goes well
const LUCK = {
  'granny-purl': {
    share: 0.1, isLast: true,
    good: { change: { gold: 400 }, lines: ['WORLD RECORD! The prize is yours, dear. I am retiring!'] },
    bad: { change: { happiness: 1 }, lines: ['So close, dear! I am fourth. There are only three steps.', 'One second too slow. I waved at somebody.'] },
  },
  'scarlet-the-pirate': {
    share: 0.1, isLast: true,
    good: { change: { gold: 500 }, lines: ['THE TREASURE! It was in the hole! I dug it myself! Half of it is yours!'] },
    bad: { change: { happiness: 1 }, lines: ['I found a boot! It is mine. I was looking for that, too.', 'I dug all day, and here is the treasure! No, wait. It is a boot.'] },
  },
  'griselda-the-witch': {
    share: 0.1, times: 10,
    good: { change: {}, lines: ['TEN TIMES, BRO! I am as surprised as you are!'] },
    bad: { change: {}, lines: ['So, bro. Funny story. It is gone. But we made friends!', 'Bro, it is not gone. It is just not here. Or anywhere.'] },
  },
  'sir-evenfall': {
    onDays: 'even', pays: 2.5, isDeadly: true,
    good: { change: {}, lines: ['The dragon is dead, Your Majesty. I counted the gold in pairs.', 'I won. Two sacks of gold, and one dragon less. It was a good, even day.'] },
    bad: { change: {}, lines: ['The dragon won. It was an odd day. The knight has a quiet gravestone now.', 'Only his helmet came back. The gold is gone, and the dragon did not even wake up.'] },
  },
  'sir-oddbright': {
    onDays: 'odd', pays: 2.5, isDeadly: true,
    good: { change: {}, lines: ['VICTORY! The dragon is dead, and the chest is full! Three times hurrah!', 'I won! The dragon fell over! The odds were with me!'] },
    bad: { change: {}, lines: ['It was an even day, and the dragon won. The knight was its lunch. He was crunchy.', 'Only the helmet and the boots are left. The dragon cleans its teeth with his sword.'] },
  },
  // The old knight is not worth much, but now and then he really ends the unrest.
  'sir-osbert-rustwick': {
    share: 0.35, isAtOnce: true,
    good: { change: { happiness: 9 }, lines: ['(He squeaks out of the window.) They think that an army is coming! Look, they all go home!', '(He squeaks out of the window.) They laugh so much that they forgot why they shouted!'] },
    bad: { change: { happiness: 1 }, lines: ['(He squeaks out of the window.) They did not hear me, Your Majesty. They shout too loudly.', '(He squeaks out of the window.) Now they shout at me. One of them says: oil.'] },
  },
  'sir-pip-of-the-pot': {
    share: 0.4, isAtOnce: true,
    good: { change: { gold: 20, happiness: 1 }, lines: ['(He runs out and is back at once.) I found a treasure! It was under our stove! Here is your half!', '(He runs out and is back at once.) The dragon gave up! It gave me its gold. And a mouse.'] },
    bad: { change: { happiness: 1 }, lines: ['(He runs out and is back at once.) I won against a bush! It started it. It had no gold.', '(He runs out and is back at once.) No treasure today. Mother says that I must eat my soup.'] },
  },
  // Whatever he says in the name of the king, it ends badly.
  'kingsley-knockoff': {
    outcomes: [
      { change: { happiness: -8 }, lines: ['I told them what you really think of their hats. In your name. They threw tomatoes.', 'I called the baker a potato, says the king. It was meant kindly. He threw an egg.'] },
    ],
  },
  'midnight-mittens': {
    share: 0.5, from: 1, isAtOnce: true,
    good: { change: { gold: 25 }, most: 60, lines: ['(He is back already. He puts a purse of gold on your knee. It is a little wet.)'] },
    bad: { change: { happiness: 1 }, lines: ['(He is back already. He puts a mouse on your knee. He is very proud.)'] },
  },
};

// Takes everything the king has, but not more than he can carry. Whoever has nothing gets a coin or two himself.
const TAKES_ALL = {
  guest: 'griselda-the-witch',
  most: 300,
  tooRich: { words: 'Bro. That is a LOT of gold. I can only carry three hundred. By tonight it is ten times more. You in?' },
  poor: { words: 'Bro. You have no gold? Respect. That is very early. Take ten of mine. For the look. Okay?', thanks: 'Now we are both investors.', sorry: 'Proud and poor. That is a whole brand, bro.', change: { gold: 10 } },
};

// Long missions: with a yes they run until the king ends them, see missions.js. "everyEvening" has one entry for each visit.
// mostGold: the gold is another amount on every evening, from the one in "everyEvening" up to this one. isOpen: it never ends by
// itself; only an invention does.
const OPEN_END = 999; // evenings
const MISSIONS = {
  'telon-pusk': { title: 'Data center', evenings: OPEN_END, isOpen: true, everyEvening: [{ gold: 20, happiness: -3 }, { gold: 25, happiness: -3 }, { gold: 30, happiness: -3 }] },
  'shady-sid': { title: 'Night market', evenings: OPEN_END, isOpen: true, everyEvening: [{ gold: 25 }, { gold: 30 }, { gold: 35 }] },
  'professor-oops': { title: 'An invention', evenings: 10, isInvention: true },
  'adam-wondra': { title: 'Boulder bar', evenings: OPEN_END, isOpen: true, everyEvening: [{ gold: 20, happiness: 1 }, { gold: 20, happiness: 1 }], mostGold: 30 },
  'barnaby-bugg': { title: 'Beetle museum', evenings: OPEN_END, isOpen: true, everyEvening: [{ gold: -10, happiness: 2 }, { gold: -10, happiness: 2 }] },
  'zark-muckerberg': { title: 'Fakebook and Instaglum', evenings: OPEN_END, isOpen: true, everyEvening: [{ gold: 30, happiness: -3 }, { gold: 30, happiness: -3 }] },
  'al-liance': { title: 'Friends everywhere', evenings: OPEN_END, isOpen: true, everyEvening: [{}, {}, {}] }, // he only brings people, see envoys.js
  'doctor-downside': { title: 'Antigravity device', evenings: OPEN_END, isOpen: true, everyEvening: [{ gold: -15 }, { gold: -15 }, { gold: -15 }] },
};

// What the owner of a mission says on every evening of it.
const EVENING_LINES_OF_MISSIONS = {
  'doctor-downside': [
    'Three houses float now, Your Majesty. The rent does not. That is fifteen gold.',
    'The cat floats now. She acts as if she had planned it. The device needs oil.',
    'One sock went up to the ceiling. Nobody knows whose. The device is very hungry.',
    'It works perfectly! A hen is on the roof. From below. The bill is on the roof, too.',
    'All the hats are under the ceiling. Everybody looks up to you now.',
  ],
};
// What happens only once, in the evening after the yes. It has a card with a picture, see deals/pictures.js. "lines" has one for
// each visit, and so has "changes" when it is not always the same "change".
const EVENING_EVENTS = {
  'glitchy-glenn': {
    title: 'A house for Glenn', change: { gold: 150, happiness: -8 },
    lines: [
      'I moved in! Here is the r-rent. My house is only half l-loaded, but the screaming is complete.',
      'My neighbours saw the new half t-tonight. They ran. They forgot their shoes. Here is the r-rent.',
    ],
  },
  // The people have gone with the yes. All of them together bring more from visit to visit, but each of them less: 12 gold at first
  // and 8 at last, because the town grows. It is always less than Giga Chadwick takes for a new one.
  'madame-dusa': {
    title: 'People of gold', changes: [{ gold: 60 }, { gold: 110 }, { gold: 150 }, { gold: 225 }, { gold: 320 }],
    lines: [
      'All five are gold! The last one was just scratching his head.',
      'Ten people, and all of them gold! One still wanted to ask something.',
      'Gold from head to toe! One of them had an itch. Now he has it for ever.',
      'All of them are gold! One was still thinking about it. He still is.',
      'Forty, and all gold! One raised his hand to ask when it starts.',
    ],
  },
};
const EVENINGS_THAT_COUNT = 30; // of a mission without an end, for the most that it can cost

// What he builds for the king. In the evening it turns out whether it is a good one ("share" says how often), and then it runs
// for some evenings like any other mission.
const INVENTIONS = {
  share: 0.6,
  good: [
    { title: 'Coin washer', everyEvening: { gold: 12 }, line: 'It washes coins, and more come out than go in. Do not ask. You would not follow.' },
    { title: 'Tickle engine', everyEvening: { happiness: 3 }, line: 'It tickles the whole town at once. They love it. I find it embarrassing.' },
  ],
  bad: [
    { title: 'Coin eater', everyEvening: { gold: -8 }, line: 'It eats coins. I built the mouth first. Even I make a mistake. Once.' },
    { title: 'Toast cannon', everyEvening: { bread: -3 }, line: 'It shoots our bread at the moon. The moon is not even hungry. Nor grateful.' },
    { title: 'Screaming clock', everyEvening: { happiness: -2 }, line: 'It tells the time. It screams it. All night. You wanted a clock.' },
  ],
};

// They sell as many pieces as the king wants: after a yes they ask for the number. The change of a visit is that of one piece.
const SELLERS = {
  'timber-tom': { good: 'wood', price: 2, most: 30, asks: ['How many logs? I can carry thirty.', 'How many? The forest is listening.'] },
  crumbs: { good: 'bread', price: 2, most: 30, asks: ['How many loaves? Thirty is all the oven can take.', 'How many? Say a number. I love numbers. They are round.'] },
};

// With them the king has a third button: he can flirt. It is a no with other words, one answer for each visit.
const FLIRTS = {
  'lumber-jill': {
    change: { happiness: 1 }, // the whole court has heard it
    replies: [
      'That is sweet, Your Majesty. But I only work with wood.',
      'Still only wood, Your Majesty. You are more of a marble man.',
      'You are not even a little bit wooden, Your Majesty. Sorry.',
    ],
  },
};

// What somebody carries, one name for each visit, when it is not always the same: Big Gourdon has only one harvest at a time.
// The look with such a thing is TODAYS_LOOKS["<guest id> <name>"]; without a name it is the usual look.
const CARRIES = {
  'odo-bigpumpkin': ['', 'carrot', 'cabbage', 'small-carrot', '', 'carrot', 'small-cabbage', 'melon', '', 'small-pumpkin'],
};

// Asks several things in a row, and only the right answers bring something. All of them together are one decision.
const QUESTIONS = {
  'the-dark-one': { asks: ['国王，你怕黑吗？', '你看得见我的脸吗？', '你要我走吗？', '那么，你要我的金子吗？'], rightAnswers: [false, false, false, true] },
};

// Whoever gets nothing eats a part of the people, but never the last ones.
const EATERS = { grumbold: { share: 0.1, least: 2 }, 'ragnar-lothbrok': { share: 0.05, least: 2 }, 'attila-the-hungry': { share: 0, least: 3 } };

// Nobody wants to see them too often: they never come before their time.
const GUESTS_WITH_PATIENCE = [...Object.keys(EATERS), 'mawrice', 'monky', 'kingsley-knockoff', 'madame-dusa'].filter((id) => id !== 'grumbold');

// He comes when the people are unhappy, before all the others. In good times he only comes now and then. After his work the angry
// villagers stay at home for some days.
const PEACEMAKER = { guest: 'monky', restInGoodTimes: 10, calmEvenings: 5 };

// Whoever brings an illness: in the evening so large a part of the people dies.
const ILLNESS = {
  'coughing-carl': { least: 0.2, most: 0.25, lines: ['I only shook a few hands. Then a few more. So many people died in the night. I am sorry.', 'I drank from the well first. Then everybody else did. Many of them are dead now.'] },
};

// Whose yes changes the whole picture for a while, see magic-view.js.
const MAGIC_OF_GUESTS = { fungilina: 'funky', 'doc-tremor': 'quake' };

// What somebody adds after his thanks, one thought for each visit: Diogenes his philosophy, Brother Gabriel a verse.
const WISDOM_OF_GUESTS = {
  'a-quiet-stranger': [
    'You said yes and did not ask what honest means. Only honest men forget to ask that.',
    'Whoever owns a lot has many small masters. Count your chairs tonight, king. Then count who sits.',
    'Everything you own has a tiny hand. You think you hold it. Look again who holds whom.',
    'The sun has no throne, and still everybody looks up. Think about that when you sit down.',
    'If a hen can be a man, then a man with a crown can be anything. Even a good king.',
    'Whoever can live with a no is free. Whoever only hears yes has never met anybody.',
    'A border is a line that birds cannot read. I often wonder which of us is the clever one.',
  ],
  // verses of the New Testament, World English Bible (free to use)
  'brother-gabriel': [
    "Love is patient and is kind; love doesn't envy. Love doesn't brag, is not proud. (1 Corinthians 13:4)",
    "Blessed are the peacemakers, for they shall be called children of God. (Matthew 5:9)",
    "Ask, and it will be given you. Seek, and you will find. Knock, and it will be opened for you. (Matthew 7:7)",
    "Come to me, all you who labor and are heavily burdened, and I will give you rest. (Matthew 11:28)",
    "As you would like people to do to you, do exactly so to them. (Luke 6:31)",
    "The light shines in the darkness, and the darkness hasn't overcome it. (John 1:5)",
    "But now faith, hope, and love remain—these three. The greatest of these is love. (1 Corinthians 13:13)",
    "Rejoice in the Lord always! Again I will say, Rejoice! (Philippians 4:4)",
    "Don't be overcome by evil, but overcome evil with good. (Romans 12:21)",
    "There is no fear in love; but perfect love casts out fear. (1 John 4:18)",
  ],
};

// The queen: with the yes to this visit she stays, and this comes at the end of every day.
const WEDDING = { guest: 'florian-holdstill', visit: 4, everyEvening: { happiness: 1 }, line: 'The king is married! Everybody threw rice. The hens stayed until late.' };

// Dead is dead. The brother of a knight comes when the family has mourned, with the same look and the same name. This is what he
// says until the first yes, then he has the visits of the dead one.
const MOURNING_EVENINGS = 14; // so he comes about 15 days later
const BROTHERS = {
  'sir-evenfall': {
    words: 'A dragon ate my brother, Your Majesty, so now I am Sir Evenfall. Forty gold, and I ride to the same dragon tonight. If I win, its gold is yours. Shall I ride?',
    thanks: 'We look the same. The dragon will think that it dreams.', sorry: 'Then I go home and tell the other brothers.',
    change: { gold: -40 }, changeIfRefused: {}, gift: '', effect: '',
    news: { yes: 'The brother of the dark knight rode out. The helmet was still warm.' },
  },
  'sir-oddbright': {
    words: 'A dragon ate my brother, so now I am Sir Oddbright! Forty gold, Your Majesty, and I fight the same dragon tonight. If I win, its gold is yours. May I?',
    thanks: 'Same song, same horse, other brother! Hurrah!', sorry: 'Then I go home. We are seven brothers. It is loud there.',
    change: { gold: -40 }, changeIfRefused: {}, gift: '', effect: '',
    news: { yes: 'The brother of the bright knight rode out. He sings the same song, only higher.' },
  },
};
const BROTHER_NUMBERS = ['Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth'];

// "count" is how many brothers have died before him.
function nameOfBrother(name, count) {
  if (count === 0) return name;
  const number = BROTHER_NUMBERS[count - 1] ?? 'Last';
  return `${name} the ${number}`;
}

const CHANGE_LETTERS = { g: 'gold', b: 'bread', w: 'wood', p: 'people', h: 'happiness' };

function readCastChange(text) {
  const words = text.split(' ').filter((word) => word && word !== '-');
  const pairs = words.map((word) => [CHANGE_LETTERS[word[0]], Number(word.slice(1))]);
  return Object.fromEntries(pairs);
}

function readCastVisit(cells) {
  const [text, thanks, sorry, changes, yesNews = '', noNews = ''] = cells;
  const { words, bubbles } = spokenWords(text);
  const [yesText, noText = ''] = changes.split('/');
  const change = readCastChange(yesText);
  const changeIfRefused = readCastChange(noText);
  const news = {};
  if (yesNews) news.yes = yesNews;
  if (noNews) news.no = noNews;
  return { words, bubbles, thanks, sorry, change, changeIfRefused, news, gift: '', effect: '' };
}

// What a quest brings home: the price again, and more.
const questReward = ({ pays }, { change }) => ({ gold: Math.round(-change.gold * pays) });

// The most that luck can bring with a yes; the ranking has to know it.
function mostLuckOf(id, visit) {
  const luck = LUCK[id];
  if (!luck) return {};
  if (luck.outcomes) return {};
  if (luck.pays) return questReward(luck, visit);
  if (luck.times) return { gold: luck.times * TAKES_ALL.most };
  return { gold: luck.good.most ?? luck.good.change.gold ?? 0 };
}

// What a mission brings and costs on every evening of it.
function missionOf(id, index) {
  const { evenings, everyEvening, mostGold, isOpen = false } = MISSIONS[id];
  const mission = { evenings, everyEvening: everyEvening[index], isOpen };
  if (mostGold) mission.mostGold = mostGold;
  return mission;
}

const mostGoldOfInventions = () => {
  const { evenings } = MISSIONS['professor-oops'];
  const missions = INVENTIONS.good.map(({ everyEvening }) => goldOfMission({ evenings, everyEvening }));
  return Math.max(...missions);
};

const goldOfMission = ({ evenings, everyEvening }) => evenings * Math.max(0, everyEvening.gold ?? 0);

// The most gold that each deal without an end can bring in one evening, for the ranking: { 'shady-sid': 35 }
function goldOfDeals() {
  const open = Object.entries(MISSIONS).filter(([, { isOpen }]) => isOpen);
  const amounts = open.map(([id, { everyEvening, mostGold = 0 }]) => {
    const golds = everyEvening.map(({ gold = 0 }) => gold);
    return [id, Math.max(mostGold, ...golds)];
  });
  const paying = amounts.filter(([, gold]) => gold > 0);
  return Object.fromEntries(paying);
}

// The most gold that a yes can cost all in all: the price and every evening of a mission. The ranking has to know it, because whoever has paid so much can be in debt, and then the tax collector pays the debt.
function mostPriceOf(id, visit) {
  const { gold = 0 } = visit.change;
  const atOnce = Math.max(0, -gold);
  if (id === TAKES_ALL.guest) return TAKES_ALL.most;
  if (id in SELLERS) return atOnce * SELLERS[id].most;
  const outcomes = LUCK[id]?.outcomes ?? [];
  const worstOutcome = Math.max(0, ...outcomes.map(({ change }) => -(change.gold ?? 0)));
  if (!(id in MISSIONS)) return atOnce + worstOutcome;
  const { isInvention, isOpen } = MISSIONS[id];
  const evenings = isOpen ? EVENINGS_THAT_COUNT : MISSIONS[id].evenings;
  const worstEvenings = isInvention ? INVENTIONS.bad.map(({ everyEvening }) => everyEvening) : [visit.mission.everyEvening];
  const perEvening = worstEvenings.map(({ gold: amount = 0 }) => amount);
  const mostPerEvening = Math.max(0, ...perEvening.map((amount) => -amount));
  return atOnce + mostPerEvening * evenings;
}

// isLucky: the evening shows it. isLuckyAtOnce: the guest says it at once.
const luckNameOf = (id) => (LUCK[id].isAtOnce ? 'isLuckyAtOnce' : 'isLucky');

function addTodaysExtras(id, visit, index) {
  if (id in SELLERS) {
    const { asks, ...seller } = SELLERS[id];
    visit.sells = { ...seller, ask: asks[index] };
  }
  if (id in FLIRTS) visit.flirt = { reply: FLIRTS[id].replies[index], change: FLIRTS[id].change };
  if (id in CARRIES) visit.carries = CARRIES[id][index];
  if (id in QUESTIONS) visit.questions = QUESTIONS[id];
  if (id in EATERS) visit.eats = EATERS[id];
  if (id === PEACEMAKER.guest) visit.keepsCalm = true;
  if (MISSIONS[id]?.isInvention) Object.assign(visit, { isInvention: true, mostLuck: { gold: mostGoldOfInventions() } });
  else if (id in MISSIONS) {
    const mission = missionOf(id, index);
    visit.mission = mission; // what it brings in the evenings is no gain of the visit, see goldOfDeals()
  }
  if (id in EVENING_EVENTS) {
    const { changes, lines } = EVENING_EVENTS[id];
    const change = changes ? changes[index] : EVENING_EVENTS[id].change;
    Object.assign(visit, { event: { change, line: lines[index] }, mostLuck: { gold: change.gold } });
  }
  if (id in ILLNESS) visit.isIll = true;
  const isLuckyVisit = id in LUCK && index >= (LUCK[id].from ?? 0);
  if (isLuckyVisit) Object.assign(visit, { [luckNameOf(id)]: true, mostLuck: mostLuckOf(id, visit) });
  if (id in WISDOM_OF_GUESTS) visit.wisdom = WISDOM_OF_GUESTS[id][index];
  if (id === TAKES_ALL.guest) visit.takesAll = true;
  if (id in MAGIC_OF_GUESTS) visit.magic = MAGIC_OF_GUESTS[id];
  if (id === WEDDING.guest && index === WEDDING.visit) Object.assign(visit, { isWedding: true, news: { yes: WEDDING.line } });
  visit.mostPrice = mostPriceOf(id, visit);
  return visit;
}

function addBrothers(cast) {
  Object.entries(BROTHERS).forEach(([id, visit]) => {
    addTodaysExtras(id, visit, 0);
    cast.get(id).brother = visit;
  });
}

function readTodaysCast() {
  const cast = new Map();
  let guest = null;
  TODAYS_CAST_TEXT.trim().split('\n').forEach((line) => {
    const cells = line.replace(/^# /, '').split('|').map((cell) => cell.trim());
    if (line.startsWith('# ')) {
      const [id, name, group, rank, role, days, talk, timing] = cells;
      guest = { id, name, group, rank: rank || undefined, role, days: Number(days), talk, timing, visits: [] };
      cast.set(id, guest);
      return;
    }
    const visit = readCastVisit(cells);
    const visitWithExtras = addTodaysExtras(guest.id, visit, guest.visits.length);
    guest.visits.push(visitWithExtras);
  });
  addBrothers(cast);
  return cast;
}

const TODAYS_CAST = readTodaysCast();
const COMES_TO_COURT = new Set([...TODAYS_CAST.keys(), ...UNCHANGED_GUESTS].filter((id) => !COMING_SOON.has(id)));

// The tables of the other files say the same about them.
TODAYS_CAST.forEach(({ id, role, talk, timing }) => {
  GUEST_ROLES[id] = role;
  GUEST_TIMINGS[id] = { timing };
  delete LASTING_SIZES[id];
  if (talk === 'none') delete PRICE_TALK[id];
  else PRICE_TALK[id] = talk;
});

// ---- luck and the rest of what their answers do
function pickLine(lines) {
  const index = Math.floor(Math.random() * lines.length);
  return lines[index];
}

function goodLuckChange(luck, request) {
  const { times, pays, good } = luck;
  if (pays) return questReward(luck, request);
  if (times) return { gold: -request.change.gold * times };
  const { change, most } = good;
  if (!most) return change;
  const steps = (most - change.gold) / 5;
  const extra = Math.floor(Math.random() * (steps + 1)) * 5;
  return { gold: change.gold + extra };
}

function goesWell({ share, onDays }, day) {
  if (!onDays) return Math.random() < share;
  const isEvenDay = day % 2 === 0;
  return isEvenDay === (onDays === 'even');
}

// What luck brings after a yes on this day, or null: { change, line, isGood, isLast, isDead, outcome }. "outcome" is 'good', 'bad'
// or the place in the list of "outcomes", from 0. The card of the evening finds its picture with it, see deals/outcome-pictures.js.
function drawLuck(request, day) {
  const luck = LUCK[request.id];
  const isLuckyRequest = Boolean(request.isLucky || request.isLuckyAtOnce);
  if (!luck || !isLuckyRequest) return null;
  if (luck.outcomes) {
    const chosen = pickLine(luck.outcomes);
    const { change, lines } = chosen;
    const outcome = luck.outcomes.indexOf(chosen);
    return { change, line: pickLine(lines), isGood: false, isLast: false, outcome };
  }
  const isGood = goesWell(luck, day);
  const outcome = isGood ? 'good' : 'bad';
  const side = luck[outcome];
  const change = isGood ? goodLuckChange(luck, request) : side.change;
  const isLast = isGood && Boolean(luck.isLast);
  const isDead = !isGood && Boolean(luck.isDeadly);
  return { change, line: pickLine(side.lines), isGood, isLast, isDead, outcome };
}

// Somebody whose luck is seen at once: his thanks tell it, and "luckChange" comes with the yes.
function withLuckAtOnce(request, day) {
  const { isLuckyAtOnce, ...known } = request;
  const { change, line } = drawLuck(request, day);
  return { ...known, thanks: line, luckChange: change };
}

// The share of the people who will die this evening is decided with the yes.
function illnessOf(id) {
  const { least, most, lines } = ILLNESS[id];
  const illShare = least + Math.random() * (most - least);
  return { left: {}, evenings: 1, illShare, line: pickLine(lines), outcome: 'ill' };
}

// What the yes to an inventor starts. Nobody knows it before the evening.
function inventionOf(id) {
  const { share, good, bad } = INVENTIONS;
  const isGood = Math.random() < share;
  const { title, everyEvening, line } = pickLine(isGood ? good : bad);
  const { evenings } = MISSIONS[id];
  return { ...effectOfMission({ evenings, everyEvening }), title, line, isSecret: true };
}

// The angry villagers stay at home while this runs.
const calmOf = () => ({ left: {}, evenings: PEACEMAKER.calmEvenings, cost: {}, keepsCalm: true });

// Nobody comes from this family while it mourns.
const mourningOf = () => ({ left: {}, evenings: MOURNING_EVENINGS, cost: {}, isMourning: true });

// ---- as many as the king wants
function mostPiecesOf({ sells: { price, most } }, { gold }) {
  const canPay = Math.floor((gold - STOCK_LIMITS.gold) / price);
  return Math.max(0, Math.min(most, canPay));
}

function withPieces(request, count) {
  const { good, price } = request.sells;
  const change = { ...request.change, gold: -price * count, [good]: count };
  return { ...request, change };
}

// The king has flirted instead of an answer.
function withFlirt(request) {
  const { reply, change } = request.flirt;
  return { ...request, sorry: reply, changeIfRefused: change, isFlirt: true };
}

// How many somebody eats depends on how many there are now.
function hungryRequest(request, { people }) {
  const { share, least } = request.eats;
  const wanted = Math.max(least, Math.round(people * share));
  const mayGo = Math.max(0, people - UNREST_RULES.peopleWhoStay);
  const eaten = Math.min(wanted, mayGo);
  const { people: usually, ...others } = request.changeIfRefused;
  const changeIfRefused = eaten > 0 ? { ...others, people: -eaten } : others;
  return { ...request, changeIfRefused };
}

// He asks for what the king has in this moment.
function requestForAll(request, { gold }) {
  const { most, tooRich, poor } = TAKES_ALL;
  const visits = TODAYS_CAST.get(TAKES_ALL.guest).visits;
  const usual = visits.find(({ thanks }) => thanks === request.thanks) ?? visits[0];
  const askedOfPoor = spokenWords(poor.words);
  if (gold <= 0) return { ...request, ...poor, ...askedOfPoor, isLucky: false };
  const { words, bubbles } = gold > most ? spokenWords(tooRich.words) : usual;
  return { ...request, words, bubbles, change: { gold: -Math.min(gold, most) } };
}
