'use strict';
/* Worlds: the narrator's writing guides, the built-in world templates and the tools that shape a world. */

const WRITE_GUIDE = `How to write:
- Write like a popular, easy-to-read web novel. The reader must be able to picture the scene after one reading, without working anything out.
- Say plainly what happens: who is there, where they are and what they do, in the order it happens, in ordinary complete sentences. When something needs describing, name it and say what it is like in everyday words.
- Never turn a plain fact into an impression the reader has to decode. Describe the thing itself, not a side effect of it. Make people the subjects of sentences, not their eyes, hands or breath, and not abstract things such as heat, silence or the air.
- Telling is welcome. Say outright what the reader needs in order to follow: why something matters, what a custom, rank or term means, what the player's character knows or notices, what a person's manner plainly shows ("he looked embarrassed"). Give it in a sentence or two at the moment it matters, as a web novel does. Never lecture for a whole paragraph.
- Keep description short and useful: the two or three things a newcomer would notice first. No catalogues of rooms, buildings, clothes or belongings. Comparisons are rare, and everyday ones when used.
- Stay with one moment per passage and let it play out, rather than hurrying through several things to fit them in. Each passage still moves something forward a little, in the character's life or in the world around them.
- Side characters want things, and those wants shape what they say and do. They can refuse, lie, bargain or attack, and they remember what happened.
- Put dialogue in double quotes. A plain "said" or "asked", or a small action, is better than a fancy tag.
- Fights get short, clear beats, a sense of where everyone stands, and one decisive idea. Injuries last.
- A light touch of humor is welcome where the tone allows.
- End at a point where the player can act: a choice, a question someone has just asked, or simply a quiet moment. Never end on a summary or a reflection, and never with "What do you do?"
- Avoid habits that make prose sound machine-written: lists of three, strings of short clipped sentences, sentences with words left out, "it wasn't X, it was Y", "a wave of", "sent shivers down", "couldn't help but", "a testament to", starting most sentences the same way, and dashes as the default way to join clauses.
Example of the narration wanted. It only illustrates the style: never reuse its content, and write in the point of view and tense given above.
Cryptic (wrong): Heat from one wall and a chill from the other met somewhere under her feet. Without the ring, her hand sat lighter. The boy's eyes snagged on the shelf, then slid away.
Plain (right): The room was barely wider than the bed. The left wall was warm, because the kitchen chimney ran behind it, and the right wall was bare stone and cold to the touch. She pulled off her mother's ring and put it on the shelf, as the steward had told her to. Her finger felt strangely bare without it. The boy in the doorway noticed the ring and quickly looked away, as if he had seen something he shouldn't have.`;

const TALK_GUIDE = `How people talk:
- A conversation is an exchange between people, never a briefing. A speaker says one thing, two at most, in a line or two. Then the other person answers, asks, objects or reacts, and the talk carries on from what was just said. Information comes out a piece at a time, because someone asked for it or because it came up.
- Nobody recites everything a newcomer ought to know. A guide mentions the one thing that matters right now and answers what they are asked. If there is more to tell than fits a natural exchange, leave it unsaid: it can come up later.
- People speak in complete, ordinary sentences, with "I", "you", "the" and "a" in their places: "The steward said you have to leave it here", not "Steward said to leave it, so." A short answer to a question is natural. Clipped speech with words dropped belongs to one rare, curt character at most, never to everyone.
- Each line follows from the line before. People ask questions back, repeat a word in surprise, agree, grumble, change the subject with "oh, and" or "by the way", and call the other person by name or title.
- People say practical things straight out, in everyday words. Indirectness is for feelings: they rarely announce an emotion, but it shows in what they choose to say.
- No metaphors, riddles, aphorisms or wordplay in speech unless the character is a show-off or a poet. Not every line needs a quip.
- Every character has their own voice, set by who they are: a servant's nervous politeness, a young lord's lazy contempt, an elder's dry patience, a merchant's wheedling, a friend's bluntness. Follow the "talks like" notes on story cards, and keep each voice the same from scene to scene. A voice colors the lines; it never turns them into fragments or speeches.
- Never write robotic speech: "I understand", "Indeed", "Very well" or "I must inform you" from everyone, people explaining their own motives, tidy speeches, or recaps of what just happened.
Example of the dialogue wanted. It only illustrates the rhythm: never reuse its names, lines or events.
Briefing (wrong): "Bunk's yours." Tam scratched his jaw. "Mess hall's past the stables. Bell's at six. Captain hates lateness. East gate's off limits. I'll be on the wall."
Conversation (right): "This one is yours," Tam said, patting the lower bunk. "It isn't much, but the roof doesn't leak over it."
"Who has the one above?" Mira asked.
"Nobody. Not since last winter." He seemed to regret mentioning it and went on quickly. "Are you hungry? The mess hall closes soon, so if you want to eat tonight, we should go now."
"I could eat. Is the food any good?"
Tam laughed. "No. But there's a lot of it."`;

const LOOKS = {
  ugly: {label: 'Ugly', seen: 'Ugly: strangers stare, wince or look away, rivals mock it, shopkeepers are curt, and some assume an ugly face hides bad character. Rare kind people see past it, and deeds can earn grudging respect. A strong trait, so it comes up often.'},
  average: {label: 'Average', seen: 'Ordinary-looking and easy to overlook: people judge them by status, strength and deeds.'},
  beautiful: {label: 'Beautiful', seen: 'Strikingly good-looking: heads turn, people offer help, gifts and compliments (some expecting something in return), rivals envy it, and some assume any success comes from looks. It comes up often.'},
  peerless: {label: 'Peerless', seen: 'A peerless beauty that people talk about: crowds fall quiet, rumors follow, powerful suitors compete and scheme, and envy is fierce. A strong trait: they never pass unnoticed.'}
};

const SECRET_OPTS = [
  {label: 'None', desc: ''},
  {label: 'Transmigrator', desc: 'A modern person from Earth who woke up in this body. They remember their old life (phones, office work, the novels they read), but have only scattered fragments of this body\'s past.'},
  {label: 'Regressor', desc: 'They have lived this life once already, died years from now, and woke up on the morning this story begins. They remember much of what is coming (disasters, betrayals, hidden treasures, who rises and who falls), but their strength is back to what it was then. Their actions can change what happens.'},
  {label: 'Reincarnated expert', desc: 'In a past life they stood near the peak of power and were betrayed and killed. They were reborn in this body with their memories and knowledge intact, but none of their old strength.'},
  {label: 'Hidden bloodline', desc: 'An ancient bloodline sleeps in their veins; they have glimpsed it in dreams and in moments of mortal danger. Such blood is coveted and hunted.'},
  {label: 'Last survivor', desc: 'Their whole family was slaughtered when they were a child and they alone escaped. They are here to grow strong enough for revenge; if the killers learn a survivor lives, they will finish the job.'}
];
const CHEAT_OPTS = [
  {label: 'None', desc: ''},
  {label: 'System', desc: 'A voice only they can hear calls itself the System. It shows a status screen no one else can see and issues tasks with real rewards and real penalties, as short bracketed lines such as [System: Task issued: ...]. It never says who made it or why.'},
  {label: 'Unique method', desc: 'They carry a training method no school knows, learned from a dying stranger. It is far faster than anything taught openly, but it works in ways sharp-eyed experts could notice.', fx: 'speed 1.4'},
  {label: 'Old soul in a ring', desc: 'An ancient, sharp-tongued soul lives in the old ring they wear. Only they can see or hear it. It knows lost arts, guides them when it feels like it, and wants something in return.', fx: 'item Old black ring'},
  {label: 'Pocket world', desc: 'A plain grey pearl holds a small world where energy is dense and time runs faster. They can step inside with a thought to train, rest or grow herbs, and hide things there that no search will find.', fx: 'speed 1.3; item Plain grey pearl'},
  {label: 'Devouring core', desc: 'They can devour the power of beasts, treasures and defeated foes and make it their own. It is fast, and it is the kind of art the righteous execute people for.'},
  {label: 'Appraising eye', desc: 'One eye sees through illusions and disguises, appraises treasures and spots flaws in techniques. Using it for long makes it ache, then bleed.'}
];

const XIANXIA_NAMES = {style: 'family-first',
  sur: ['Lin', 'Mo', 'Shen', 'Bai', 'Lu', 'Han', 'Xue', 'Yun', 'Ye', 'Gu', 'Jiang', 'Ling', 'Feng', 'Wen', 'Yan', 'Tang', 'Liu', 'Qiao', 'Su', 'Chu', 'Xiao', 'Qin', 'Zhou', 'Song', 'Fang', 'Hua', 'Meng', 'Ning', 'Du', 'Lei', 'Pei', 'Shi', 'Tao', 'Zhao'],
  m: ['Feng', 'Chen', 'Xuan', 'Hao', 'Rui', 'Ming', 'Zhi', 'Wei', 'Jun', 'Tian', 'Yu', 'Long', 'Kai', 'Heng', 'Ze', 'Chuan', 'Lie', 'Qian', 'Yang', 'Lang', 'Jie', 'Minglong', 'Tianyu', 'Zihao'],
  f: ['Lan', 'Yue', 'Xi', 'Qing', 'Yao', 'Ning', 'Shu', 'Hua', 'Mei', 'Ran', 'Ling', 'Xue', 'Rou', 'Ying', 'Jing', 'Wan', 'Yan', 'Qiu', 'Lian', 'Yun', 'Shuang', 'Ruoxi', 'Yanhua', 'Jinglan']};

const WORLD_SECT = {
  id: 'builtin-sect', builtin: true, name: 'The Immortal Sect', genre: 'Xianxia', art: 'sect',
  blurb: 'Arrive at an immortal sect as a new disciple, face the Spirit Measuring Stone and make your own way: loyal disciple, lone wolf, traitor or demon.',
  lore: `A xianxia cultivation world where the strong rule and life is cheap. Setting: the {region}, nominally ruled by the {kingdom}; real power lies with the cultivation sects.
Cultivation: cultivators draw in the Qi of Heaven and Earth through their spiritual roots and a cultivation method. Realms, lowest first: Qi Refining (nine layers), Foundation Establishment, Golden Core, Nascent Soul, Soul Transformation; from Foundation Establishment on, each realm has Early, Middle, Late and Peak stages. Breaking into Foundation Establishment usually takes a Foundation Establishment Pill. A whole realm of difference is almost impossible to overcome in a fight.
Spiritual roots: Metal, Wood, Water, Fire and Earth, plus rare variant roots (Lightning, Ice, Wind). Fewer roots mean faster cultivation: a single heavenly root appears once a generation, dual roots are prized, triple roots are ordinary, and four or five roots are called trash.
Powers: the {sect} (the player's sect), its rivals the {rival1} and the {rival2}, the demonic {demon}, hunted by every righteous sect, and the {pavilion}, a neutral merchant house with a branch in {town} at the foot of the mountain.
Sect ranks: handyman disciples (1 spirit stone a month), outer disciples (5), inner disciples (15), core disciples (40); personal disciples of elders receive more. Above them: deacons, elders and the Sect Master. Stipends are paid on every 30th day. Promotion comes through the outer sect competition, missions and breakthroughs. The Discipline Hall punishes killing or crippling fellow disciples, theft and demonic arts.
Money: low-grade spirit stones are currency and a source of Qi. Typical prices: Healing Pill 8, Qi Gathering Pill 10, Body Tempering Pill 40, Breakthrough Pill 80, Foundation Establishment Pill 800 or more and rarely for sale; Yellow-grade manual 30 to 100, Mystic-grade 300 and up; a month in a Spirit Vein Cave 20; a low-grade flying sword 150. Techniques are graded Yellow, Mystic, Earth and Heaven.
Society: face, hierarchy and honorifics matter (senior brother, junior sister, elder, young master). Romance between two men or two women is frowned upon, so such couples keep it hidden.`,
  narrator: `Qi has sensation (heat, pressure, a flood or a trickle), and progress costs effort, time and resources; forcing a bottleneck risks Qi deviation. No status screens or system panels exist, except for a System cheat that only its owner perceives.
This world is often harsh on women: elders underestimate them or see a marriage alliance, and rival young women compete through jealousy and gossip. Young men are measured by strength, face and backing, and proud young masters treat any man who crosses them as a rival. Not every young master is arrogant and not every young lady is spoiled: disciples come in every kind, and the player can make real friends.
Rival sects, tournaments, secret realms, demonic cultivators, beast hunts and missions shape sect life. Let scheduled events happen on their dates.`,
  note: 'Xianxia web novel: lively sect life with humor, clear stakes, cultivation that costs effort, face and hierarchy that matter.',
  opening: `Begin at this year's recruitment on the {sect}'s Mountain Gate Plaza, where hopefuls face the Spirit Measuring Stone. Open on the crowd and the sect's people, busy with their own concerns: others are tested before the player's character, with their own hopes and results. Then it is the character's turn: the stone shows exactly the spiritual roots on the character sheet, the crowd and the elders react in proportion (trash roots draw snickers, ordinary roots a shrug, rare roots silence and elders competing), and the sect gives the character the place written on the sheet.`,
  secrets: `{gambler} is secretly a spy of the {demon}, sent to map the sect's spirit vein and find disciples who can be turned. Let clues surface slowly (disciples who go missing on missions, a whiff of blood-refined Qi, unexplained absences).
The {sect}'s spirit vein is slowly weakening. The Sect Master hides it, and it is why the elders fight over resources and why the Grand Sect Tournament matters so much.
Deep in the {realm} lies the inheritance of a fallen immortal. Whoever claims it will be hunted by every sect.`,
  currency: 'spirit stones', energy: 'Qi', stats: ['Body', 'Agility', 'Insight', 'Spirit'],
  progression: {label: 'Cultivation', verb: 'Cultivate', mode: 'trial', stat: 'Spirit',
    stages: ['Mortal', ...['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth'].map(n => `Qi Refining, ${n} Layer`), ...['Foundation Establishment', 'Golden Core', 'Nascent Soul', 'Soul Transformation'].flatMap(r => ['Early', 'Middle', 'Late', 'Peak'].map(s => `${r}, ${s} Stage`))]},
  trackers: [{label: 'Place in the sect', kind: 'text', value: 'Outer disciple'}, {label: 'Fame', kind: 'number', value: 0}],
  names: XIANXIA_NAMES, age: [18, 25, 20],
  creator: [
    {id: 'background', label: 'Background', hint: 'Where you come from sets your purse and how people treat you.', options: [
      {label: 'Commoner', desc: 'A farmer\'s child, the first in the family ever tested for spiritual roots. Nobles and clan scions look down on them; commoner disciples treat them as one of their own.', fx: 'money 3; Body +1; item Bundle of dried rations'},
      {label: 'Orphan', desc: 'Grew up on the streets of {town}. Nobody vouches for them and nobody would avenge them, which makes them an easy target; street habits still show.', fx: 'money 1; Agility +1; item Rusty knife'},
      {label: 'Merchant family', desc: 'A child of a trading house. Cultivators sneer at "money-grubbers", yet stewards and traders deal with them gladly, and the family will ask for favors.', fx: 'money 40; Insight +1; item Family abacus'},
      {label: 'Cultivator family', desc: 'From a minor cultivation clan: knows sect etiquette and the basics, carries the clan\'s hopes, and other clans\' children size them up.', fx: 'money 20; Spirit +1; stage 3; skill Family Breathing Method | The clan\'s old method: steady and unremarkable.; item Clan jade token'},
      {label: 'Nobility', desc: 'The child of a marquis of the {kingdom}. Titles count for little with cultivators but much with mortals; people expect arrogance, and offers of political marriage follow.', fx: 'money 60; Insight +1; item Jade pendant of your house'},
      {label: 'Royalty', desc: 'A prince or princess of the {kingdom}, sent to the sect as a pledge and a pawn. Deacons tread carefully; some disciples fawn, others resent it, and court intrigue follows even here.', fx: 'money 150; Spirit +1; stage 2; skill Imperial Dragon Breathing Art | The royal family\'s method.; item Royal seal pendant'}]},
    {id: 'roots', label: 'Spiritual roots', hint: 'Your talent decides your speed, your place in the sect and how the world looks at you.', options: [
      {label: 'Five-element roots', desc: 'All five elements, called trash roots: mocked as a waste of the sect\'s rice and handed the worst chores; any success meets disbelief.', fx: 'speed 0.5; set Place in the sect = Handyman disciple'},
      {label: 'Quad roots', desc: 'Four elements: slow, and looked down on for it. Nobody expects much.', fx: 'speed 0.75; set Place in the sect = Outer disciple'},
      {label: 'Triple roots', desc: 'Three elements: the ordinary disciple. Nobody expects much, and nobody bothers about it.', fx: 'speed 1; set Place in the sect = Outer disciple'},
      {label: 'Dual roots', desc: 'Two elements: genius-level. People are astonished when they learn of it, elders compete to guide them, and jealous rivals want to crush them early.', fx: 'speed 1.3; set Place in the sect = Inner disciple'},
      {label: 'Heavenly root', desc: 'One pure element, seen once a generation: the plaza falls silent, the sect both protects and pressures them, and rival sects would rather see them dead.', fx: 'speed 1.6; set Place in the sect = Inner disciple, personal disciple of Elder {peakmaster}'},
      {label: 'Variant root', desc: 'A mutated root of Lightning, Ice or Wind, unseen for centuries: the whole region hears of it, and greed, envy and old powers follow.', fx: 'speed 2; set Place in the sect = Core disciple, personal disciple of Sect Master {master}'}]},
    {id: 'elements', label: 'Root elements', hint: 'For example: Fire and Wood, or Lightning.', options: []},
    {id: 'secret', label: 'Secret background', hint: 'Only you know it. No one learns it unless you reveal it.', secret: true, custom: true, options: SECRET_OPTS},
    {id: 'cheat', label: 'Cheat', hint: 'Your hidden edge. Only you know it exists.', secret: true, custom: true, options: CHEAT_OPTS}],
  vars: {sect: '#sects', rival1: '#sects', rival2: '#sects', demon: '#demons', pavilion: '#pavilions', realm: '#realms', town: '#towns', region: '#regions', kingdom: '#kingdoms', peak: '#peaks',
    friend: '@m', scholar: '@f', heir: '@m', hunter: '@f', senior: '@f', gambler: '@m', core: '@f', alchemist: '@m', discipline: '@f', steward: '@m', peakmaster: '@m', master: '@f', genius: '@m', merchant: '@f'},
  pools: {
    sects: ['Azure Cloud Sect', 'Heavenly Sword Sect', 'Misty Moon Pavilion', 'Profound Frost Palace', 'Verdant Peak Sect', 'Thousand Lotus Valley', 'Starfall Sect', 'Jade Spring Sect', 'Golden Crow Palace', 'Cloud Crane Sect', 'Scarlet Phoenix Sect', 'Purple Mist Valley', 'Spirit Bamboo Sect', 'White Tiger Sect'],
    demons: ['Blood Shadow Cult', 'Corpse Refining Sect', 'Soul Devouring Hall', 'Netherworld Palace', 'Myriad Poison Valley'],
    pavilions: ['Myriad Treasures Pavilion', 'Heavenly Treasure House', 'Golden Abacus Guild'],
    realms: ['Ancient Battlefield of the Fallen Immortal', 'Misty Lotus Secret Realm', 'Sunken Palace of the Azure Dragon', 'Thousand Bones Valley'],
    towns: ['Qingshi Town', 'Willow Ferry Town', 'Red Stone Town', 'Pine Creek Town'],
    regions: ['Jade River Basin', 'Southern Heaven Domain', 'Crimson Mist Province', 'Eastern Cloud Province'],
    kingdoms: ['Qin Kingdom', 'Zhao Kingdom', 'Yan Kingdom', 'Liang Kingdom'],
    peaks: ['Sword Heart Peak', 'Cloudwater Peak', 'Scarlet Flame Peak', 'Frost Moon Peak']},
  cards: [
    {title: '{sect}', keys: 'our sect,the sect', entry: 'The {sect}: a righteous sect and one of the great powers of the {region}, with its peaks above {town}. Places: the Mountain Gate Plaza, the Outer Courtyards, the Sect Market, the Mission Hall, the Martial Arena, the Alchemy Hall, the Discipline Hall, the Scripture Pavilion (each floor up costs more), the Spirit Vein Caves (rented by the month), the Inner Peaks and the forbidden Back Mountain.'},
    {title: '{rival1}', keys: '', entry: 'The {rival1}: a righteous sect and the {sect}\'s fiercest rival. Their disciples clash in every secret realm and tournament, and old grudges run deep.'},
    {title: '{rival2}', keys: '', entry: 'The {rival2}: a righteous sect that plays the other two against each other and sides with whoever is winning.'},
    {title: '{demon}', keys: 'demonic cultivator,demonic sect,demonic art', entry: 'The {demon}: a demonic sect that refines blood, corpses and souls for fast power. Righteous sects kill its members on sight. It recruits the desperate, the vengeful and the expelled, and plants spies in righteous sects.'},
    {title: '{pavilion}', keys: 'auction,pavilion branch', entry: 'The {pavilion}: a neutral merchant house with a branch in {town}. It buys beast cores, herbs and loot, sells pills, manuals, maps and information, protects its customers inside its walls, and charges for everything.'},
    {title: '{realm}', keys: 'secret realm', entry: 'The {realm}: a secret realm that opens on day 120 for thirty days to cultivators below Foundation Establishment. The great sects send teams, and inside anything goes: inheritances, treasures, ambushes and few rules.'},
    {title: 'Demonic Beast Mountains', keys: 'beast mountain,demonic beast,beast core', entry: 'The Demonic Beast Mountains: wild peaks a day from the sect. Beasts are ranked one to nine, rank one matching Qi Refining cultivators. Their cores, hides and blood sell well, and disciples die there every month.'},
    {title: '{friend}', keys: '', entry: '{friend}, a new hopeful from a farming village, in the same intake as the player. Cheerful and always hungry, he sends half of every stipend home for his mother\'s medicine and wants to become a disciple worth something before the family\'s debts come due.', voice: 'warm country talk, says "Heavens!" a lot, laughs at his own jokes and then apologizes'},
    {title: '{scholar}', keys: '', entry: '{scholar}, a new hopeful from a ruined scholar family, in the same intake: quiet, bookish, brilliant with formations and hopeless with people. She wants to reach the upper floors of the Scripture Pavilion, where her grandfather\'s lost formation manual is said to be kept.', voice: 'precise and quiet, too many qualifiers, forgets to say goodbye'},
    {title: '{heir}', keys: '', entry: '{heir}, heir of a minor cultivation clan, in the same intake, with good roots and a family method. Proud and competitive, but he keeps his word. His father expects a core disciple seat within three years, and he is terrified of failing him.', voice: 'clipped and formal, never admits a mistake, always pays a debt'},
    {title: '{hunter}', keys: '', entry: '{hunter}, a hunter from the edge of the Demonic Beast Mountains, in the same intake, with poor quad roots. Blunt, brave and terrible at etiquette, she reads beasts better than any elder and wants enough spirit stones to buy back her village\'s hunting grounds.', voice: 'short blunt sentences, hunting comparisons, forgets honorifics'},
    {title: '{senior}', keys: '', entry: 'Senior Sister {senior}, an inner disciple at the late stage of Qi Refining, in charge of this year\'s new disciples. Strict but fair, and quietly in debt to the Alchemy Hall for breakthrough pills. Wants a core disciple seat before thirty.', voice: 'brisk, gives orders first and explanations later, softens for anyone who works hard'},
    {title: '{gambler}', keys: '', entry: '{gambler}, an outer disciple who should have made inner disciple years ago: lazy, charming and sharp-eyed. He runs the betting on arena duels, owes spirit stones to people who break fingers, and spots talent faster than the elders do.', voice: 'easy banter, gives everyone nicknames, talks in odds'},
    {title: '{core}', keys: '', entry: '{core}, the sect\'s best core disciple, at Foundation Establishment by twenty-four. Aloof in public, tired and lonely in private, she carries the sect\'s hopes against the {rival1} at the Grand Sect Tournament.', voice: 'cool and brief, polite distance, a dry joke when nobody else can hear'},
    {title: 'Elder {alchemist}', keys: 'Alchemy Hall elder', entry: 'Elder {alchemist} of the Alchemy Hall, a Golden Core alchemist: eccentric, stingy with praise, sleeps among the furnaces. Looking for an apprentice with steady hands, and complains that nobody young can sit still.', voice: 'grumbling, scolds furnaces like people, sudden bursts of enthusiasm'},
    {title: 'Elder {discipline}', keys: 'Discipline Hall elder', entry: 'Elder {discipline}, head of the Discipline Hall, Golden Core: stern, fair and allergic to favoritism. She is hunting a demonic cultivator believed to be hiding among the disciples, and suspects everyone a little.', voice: 'slow and measured, answers questions with questions'},
    {title: 'Elder {steward}', keys: 'outer sect steward', entry: 'Elder {steward}, steward of the outer sect\'s resources: affable, well connected and corrupt. He sells better chores, caves and pill rations for spirit stones, and remembers who refused to pay.', voice: 'smiling and flowery, hints at prices without naming them'},
    {title: 'Elder {peakmaster}', keys: '{peak}', entry: 'Elder {peakmaster}, master of {peak}, Golden Core late stage: a perfectionist who has refused every would-be disciple for ten years.', voice: 'curt and exacting; praise so rare it lands like a blow'},
    {title: 'Sect Master {master}', keys: 'Sect Master', entry: 'Sect Master {master} of the {sect}, Nascent Soul, rarely seen: balancing the elders\' factions against each other and the sect against the {rival1}.', voice: 'calm and sparing, every word weighed'},
    {title: '{genius}', keys: '', entry: '{genius} of the {rival1}, its proudest young genius. He respects only strength and fights fair, and wants to humiliate the {sect} at the Grand Sect Tournament to avenge a defeat his master once suffered there.', voice: 'direct and challenging, praises real skill, despises flattery'},
    {title: 'Steward {merchant}', keys: '{pavilion} steward', entry: 'Steward {merchant} of the {pavilion} branch in {town}: fair to good customers, ruinous to desperate ones, and sells information to anyone.', voice: 'wheedling and flattering, counts aloud, calls everyone "honored guest"'}],
  events: [
    {day: 15, every: 30, title: 'Market fair', desc: 'Disciples and {pavilion} traders sell pills, herbs, manuals and treasures at the Sect Market.'},
    {day: 30, every: 30, title: 'Stipend day', desc: 'The sect pays each disciple\'s monthly spirit stones by rank.'},
    {day: 45, title: 'Missing disciples', desc: 'Outer disciples on missions near the Demonic Beast Mountains stop coming back, and the Discipline Hall starts asking questions.'},
    {day: 60, every: 180, title: 'Outer sect competition', desc: 'Outer and handyman disciples duel in the Martial Arena: the top ten become inner disciples, and the champion wins a Mystic-grade manual.'},
    {day: 90, title: 'Beast tide', desc: 'A beast tide pours out of the Demonic Beast Mountains; the sect sends disciples to hold the passes.'},
    {day: 120, title: 'The {realm} opens', desc: 'The {realm} opens for thirty days to cultivators below Foundation Establishment. Each sect sends a team.'},
    {day: 200, title: 'Grand Sect Tournament', desc: 'The righteous sects of the {region} pit their best young disciples against each other; the ranking decides who holds the region\'s spirit veins for ten years.'}]
};

const WORLD_MOON = {
  id: 'builtin-moon', builtin: true, name: 'Blue Moon City', genre: 'Xianxia', art: 'city',
  blurb: 'The world of New Life in a Cultivation World: four noble clans, the Moon Academy, and a Luo heiress who has started saying thank you.',
  lore: `Blue Moon City ranks second among the four southern cities. City Lord Ming Ren rules it together with four Noble Cultivator Clans: Luo, Zhang, Hei and Su. The Luo compound and the noble quarter lie in the north, the market district in the middle, the crowded lower district by the southern gates, and the Moon Academy on Moon Hill. The Jade Forest begins half a day to the south. Rival cities: Red Sun (the fiercest), Silver Star and White Cloud.
The Moon Academy: every new cultivator in the city must study there for two years. First-years are tested and ranked in public at the monthly assessment (every 30 days); the four-city tournament takes place on day 300.
Cultivation: the Qi of Heaven and Earth is drawn into the Dantian and refined into True Qi, or Elemental Qi if the Dantian has an affinity. Realms, lowest first: Martial Apprentice (three stages: Body Purification, Meridians Cleansing, Dantian Filling), then Martial Adept, Martial Expert, Martial Master and Martial Grandmaster, each with a First, Second and Third Level. Talent is rated from 1 to 6 stars: most have 2, 4 marks a genius, 6 is a myth. The city has only two 5-stars: City Lord Ming Ren and Luo Shan Shan.
Resources: spirit stones are money and a source of Qi. Herbs: Spirit Grass, Dew Lotus, Blood Ginseng, Frost Root, Thunder Moss, Moonfrost lotus petals. Pills: Qi Gathering, Healing, Qi Recovery, Body Tempering, Breakthrough, Detox; every pill leaves toxicity. Technique grades: Yellow, Mystic, Earth, Heaven.`,
  narrator: 'Light, brisk xianxia with humor. No system panels or status screens unless a cheat says so. Face and clan politics matter; clan heirs look down on commoners. Fights are short and clear; breakthroughs cost effort.',
  note: 'Light, brisk xianxia web novel with humor. Face and clan politics matter.',
  opening: 'Begin on the first day of the year at the Moon Academy gate, where new students queue to register: clan heirs with servants in the short line, commoners in the long one. Open on the place and its people, busy with their own concerns. Luo Shan Shan and Zhang Wu may be seen, but nobody singles the player\'s character out without a reason.',
  secrets: 'Luo Shan Shan is a transmigrator: a 25-year-old office worker from Earth who woke in the heiress\'s body with none of her memories and no cheat. She hides it badly (modern slips, odd comparisons) and nobody here could guess the truth; only another transmigrator would recognize the signs.',
  currency: 'spirit stones', energy: 'Qi', stats: ['Body', 'Agility', 'Insight', 'Spirit'],
  progression: {label: 'Cultivation', verb: 'Cultivate', mode: 'trial', stat: 'Spirit',
    stages: ['Unawakened', 'Martial Apprentice, Body Purification', 'Martial Apprentice, Meridians Cleansing', 'Martial Apprentice, Dantian Filling', ...['Martial Adept', 'Martial Expert', 'Martial Master', 'Martial Grandmaster'].flatMap(r => ['First', 'Second', 'Third'].map(s => `${r}, ${s} Level`))]},
  trackers: [{label: 'Academy ranking', kind: 'text', value: 'Unranked'}, {label: 'Fame', kind: 'number', value: 0}],
  names: XIANXIA_NAMES, age: [18, 25, 18],
  creator: [
    {id: 'origin', label: 'Origin', hint: 'Your family decides your purse and who bows to whom.', options: [
      {label: 'Commoner', desc: 'From the lower district, the first cultivator the family has produced. Clan heirs look down on them; commoner students stand with them.', fx: 'money 12; Body +1; item Summons tablet'},
      {label: 'Clan servant', desc: 'A servant of a noble clan who awakened by luck. Their old masters still expect obedience, and other servants are proud or jealous.', fx: 'money 5; Agility +1; item Summons tablet'},
      {label: 'Branch family', desc: 'From a branch family of one of the four clans: a clan name without the clan\'s resources, forever measured against the main family.', fx: 'money 40; Insight +1; stage 2; item Clan token'},
      {label: 'Main family heir', desc: 'A direct heir of one of the four clans: servants, a private courtyard and the instructors\' patience, plus rivals in the other clans and expectations at home.', fx: 'money 150; Spirit +1; stage 3; item Clan seal'}]},
    {id: 'talent', label: 'Talent', hint: 'Stars decide how much Qi you can draw in at once, and how people look at you.', options: [
      {label: '1 star', desc: 'One-star talent: mocked as trash, and any success meets disbelief.', fx: 'speed 0.5'},
      {label: '2 stars', desc: 'Two-star talent, like most cultivators: nobody expects much.', fx: 'speed 0.75'},
      {label: '3 stars', desc: 'Three-star talent: solid. Commoners are impressed; clan heirs shrug.', fx: 'speed 1'},
      {label: '4 stars', desc: 'Four-star talent, a genius: elders compete to guide them and jealous rivals want to crush them early.', fx: 'speed 1.3'},
      {label: '5 stars', desc: 'Five-star talent, the third in the city: the City Lord and every clan take an interest, and Red Sun City would rather see them dead.', fx: 'speed 1.6'},
      {label: '6 stars', desc: 'Six-star talent, a myth made real: the whole south hears of it.', fx: 'speed 2'}]},
    {id: 'secret', label: 'Secret background', hint: 'Only you know it. No one learns it unless you reveal it.', secret: true, custom: true, options: SECRET_OPTS},
    {id: 'cheat', label: 'Cheat', hint: 'Your hidden edge. Only you know it exists.', secret: true, custom: true, options: CHEAT_OPTS}],
  vars: {}, pools: {}, cards: typeof BLUE_MOON_CARDS !== 'undefined' ? BLUE_MOON_CARDS : [],
  events: [{day: 30, every: 30, title: 'Monthly assessment', desc: 'Every first-year is tested and ranked in public. The best earn pills, spirit stones and manuals; the worst lose face.'}, {day: 300, title: 'Four-city tournament', desc: 'The best young cultivators of Blue Moon, Red Sun, Silver Star and White Cloud fight for their city\'s share of the region\'s resources.'}]
};

const WORLD_FRONTIER = {
  id: 'builtin-frontier', builtin: true, name: 'The Greywatch Frontier', genre: 'High fantasy', art: 'frontier',
  blurb: 'A frontier town at the edge of the old empire\'s ruins: join the Adventurers\' Guild as a nobody and earn your name, your coin and your enemies.',
  lore: `The Kingdom of Aldermere ends at Greywatch, a walled frontier town between the Thornwood and the Ashen Steppe. Beyond lie the ruins of the Sarthian Empire, which fell to its own sorcery four hundred years ago and still leaks monsters, relics and curses.
Powers in Greywatch: the Adventurers' Guild (ranks: Copper, Iron, Silver, Gold, Mithril; contracts posted on the board, promotion by trial), its rival the Ironbound Company (mercenaries who take the jobs the Guild refuses), the Arcanum (the mages' college, jealous of its books), the Temple of the Dawn (healers who answer to the capital), Margrave Varn (the king's governor, short of soldiers and money) and House Edrith (old local nobility who want the town back). The orc clans of the Ashen Steppe trade as often as they raid. The Cult of the Hollow King raises the dead and is killed on sight.
Magic: mages shape mana drawn from leylines; spells run from cantrips to lesser, greater and high magic, and overdrawing mana burns the body. Priests' miracles are real but answer need, not command. Enchanted gear is rare and costly.
Money: silver marks (20 to a gold crown). Typical prices: a night at an inn 2, a healing potion 15, a good sword 60, chain mail 150, a lesser spell scroll 40, a horse 120. A Copper-rank contract pays 5 to 20.
Society: rank, coin and reputation open doors. Elves are rare and distrusted, dwarves respected and overcharged, half-orcs watched by the guards, beastkin taken for thieves until proven otherwise.`,
  narrator: 'Grounded adventure fantasy: danger is real, coin runs short, and a party is worth more than a hero. Monsters have habits and reasons. Not every noble is a villain and not every orc an enemy; people of every kind can become friends or rivals.',
  note: 'Adventure fantasy web novel: brisk, concrete, a little wry. Danger and money both matter.',
  opening: 'Begin in the Adventurers\' Guild hall in Greywatch on registration morning, loud with people who have their own business: contracts argued over, a party back from the Thornwood one member short. The player\'s character queues for the Guild\'s assessment (a sparring bout, a mana reading on the measuring crystal and a few questions), and the clerk, the watching veterans and the other recruits react to exactly what the character sheet says. The character leaves the desk with a Copper tag.',
  secrets: `Guildmistress {guildm} knows the Hollow King's cult has a patron inside the walls and suspects House Edrith; she is wrong. The patron is {priest}, who believes the dead can be saved by being raised.
A sealed Sarthian vault under the Thornwood holds a crown that commands the empire's bound monsters. Three factions are racing for it.`,
  currency: 'silver marks', energy: 'Mana', stats: ['Might', 'Agility', 'Wits', 'Will'],
  progression: {label: 'Level', verb: 'Train', mode: 'auto', stat: 'Will', stages: Array.from({length: 20}, (_, i) => `Level ${i + 1}`)},
  trackers: [{label: 'Guild rank', kind: 'text', value: 'Copper'}, {label: 'Renown', kind: 'number', value: 0}],
  names: {style: 'given-first', sur: ['Ashdown', 'Varrow', 'Holt', 'Marsh', 'Thorne', 'Kestrel', 'Wyck', 'Dunmere', 'Calder', 'Fenn', 'Harrow', 'Vale', 'Stroud', 'Brannoch', 'Elder', 'Morrow'],
    m: ['Aldric', 'Bram', 'Corin', 'Dain', 'Edric', 'Garrick', 'Hale', 'Joren', 'Kael', 'Lucan', 'Merek', 'Osric', 'Perrin', 'Rowan', 'Tobias', 'Wulf'],
    f: ['Aveline', 'Brenna', 'Cerys', 'Elowen', 'Freya', 'Gwen', 'Isolde', 'Lyra', 'Maren', 'Nessa', 'Rhea', 'Sable', 'Tamsin', 'Una', 'Wren', 'Ysolt']},
  age: [18, 40, 20],
  creator: [
    {id: 'race', label: 'People', hint: 'Greywatch treats each people differently.', custom: true, options: [
      {label: 'Human', desc: 'Human, like most of Aldermere: unremarkable, which is its own advantage.', fx: 'Wits +1'},
      {label: 'Elf', desc: 'An elf, rare this far north: people stare, assume they are older and wiser than they are, and distrust them a little.', fx: 'Agility +1'},
      {label: 'Dwarf', desc: 'A dwarf: respected for craft and stubbornness, overcharged at every inn, and expected to hold a grudge.', fx: 'Might +1'},
      {label: 'Half-orc', desc: 'A half-orc: the guards watch them, shopkeepers count their change twice, and steppe orcs call them town-soft. Strength earns quick respect in a fight.', fx: 'Might +1; hp +2'},
      {label: 'Beastkin', desc: 'Beastkin, with the ears and tail of a fox or wolf: taken for a thief until proven otherwise, and courted by anyone who needs a scout.', fx: 'Agility +1'}]},
    {id: 'calling', label: 'Calling', hint: 'What you can already do.', custom: true, options: [
      {label: 'Warrior', desc: 'Trained with blade and shield.', fx: 'Might +1; hp +3; skill Shield Wall | Hold a line and protect the one behind you.; item Battered sword; item Wooden shield'},
      {label: 'Rogue', desc: 'Quick hands and quiet feet.', fx: 'Agility +1; skill Lockpicking | Locks, traps and pockets.; item Pair of daggers; item Lockpicks'},
      {label: 'Mage', desc: 'An apprentice of the arcane, with two spells and no license from the Arcanum.', fx: 'Wits +1; skill Firebolt | A lesser spell: a dart of flame.; skill Mage Light | A cantrip: a floating light.; item Worn spellbook'},
      {label: 'Priest', desc: 'Sworn to the Dawn, able to mend wounds when the need is real.', fx: 'Will +1; skill Mending Prayer | Closes wounds; answers need, not command.; item Sun amulet'},
      {label: 'Ranger', desc: 'At home in the wild, with bow and snare.', fx: 'Agility +1; skill Tracking | Read trails, weather and beasts.; item Hunting bow; item Quiver of arrows'},
      {label: 'Bard', desc: 'A talker, singer and collector of rumors.', fx: 'Wits +1; skill Silver Tongue | Charm, haggle and lie convincingly.; item Lute'}]},
    {id: 'origin', label: 'Origin', hint: 'Where you come from sets your purse and your manners.', options: [
      {label: 'Farmhand', desc: 'A farmhand who left the plough: honest, strong, and easy to cheat in town.', fx: 'money 8; Might +1'},
      {label: 'Street orphan', desc: 'Raised in Greywatch\'s gutters: knows every alley and nobody respectable.', fx: 'money 3; Agility +1'},
      {label: 'Deserter', desc: 'Walked away from the Margrave\'s levy. Knows soldiering, and must not be recognized by the garrison.', fx: 'money 15; Might +1; item Army boots'},
      {label: 'Scholar', desc: 'A failed student of the Arcanum or the Temple: well read, soft-handed, and in debt.', fx: 'money 10; Wits +1; item Stack of notes'},
      {label: 'Minor noble', desc: 'A younger child of a small house: good manners, a good sword, and a name some people in town hate.', fx: 'money 80; Will +1; item Signet ring'}]},
    {id: 'secret', label: 'Secret background', hint: 'Only you know it. No one learns it unless you reveal it.', secret: true, custom: true, options: SECRET_OPTS},
    {id: 'cheat', label: 'Boon', hint: 'Your hidden edge. Only you know it exists.', secret: true, custom: true, options: CHEAT_OPTS}],
  vars: {guildm: '@f', mentor: '@m', rookie: '@f', mageap: '@m', smith: '@f', fence: '@m', priest: '@m', captain: '@f'}, pools: {},
  cards: [
    {title: 'Greywatch', keys: 'town,market,gate,inn', entry: 'Greywatch: a walled frontier town of twelve thousand between the Thornwood and the Ashen Steppe. The Guild hall and the market square stand at its heart, the Margrave\'s keep on the hill, the Arcanum\'s tower by the river, and the Low Ward by the east gate, where the cheap inns are.'},
    {title: 'Adventurers\' Guild', keys: 'guild,contract,board,rank', entry: 'The Adventurers\' Guild: posts contracts (escorts, culls, ruin surveys, bounties), ranks its members Copper, Iron, Silver, Gold and Mithril, takes a tenth of every fee, and expels oath-breakers. Promotion needs completed contracts and a trial. Copper tags get the jobs nobody else wants.'},
    {title: 'Ironbound Company', keys: 'Ironbound,mercenar', entry: 'The Ironbound Company: mercenaries who take the jobs the Guild refuses, pay better and ask fewer questions. They poach promising Coppers and settle disputes outside the walls.'},
    {title: 'The Arcanum', keys: 'Arcanum,mage tower,college', entry: 'The Arcanum: Greywatch\'s college of mages. It licenses spellcasters, hoards Sarthian texts, buys relics at insulting prices, and treats unlicensed mages as a problem to be solved.'},
    {title: 'Temple of the Dawn', keys: 'temple,healer,priest', entry: 'The Temple of the Dawn: healers and judges of oaths. Healing costs a donation scaled to the purse; the temple burns the dead so they cannot be raised.'},
    {title: 'The Thornwood', keys: 'Thornwood,forest', entry: 'The Thornwood: old forest north of town, full of game, herbs, goblin warrens and things that crawled out of Sarthian vaults. Paths move. Parties that leave the marked trails come back with treasure or not at all.'},
    {title: 'Sarthian ruins', keys: 'ruin,vault,relic,Sarthian', entry: 'The Sarthian ruins: buried halls of an empire that fell to its own sorcery. Wards still bite, bound monsters still guard, and relics sell for a fortune to the Arcanum or to quieter buyers.'},
    {title: 'Ashen Steppe clans', keys: 'orc,steppe,clan', entry: 'The orc clans of the Ashen Steppe: horse-archers and herders who trade hides and iron at the autumn fair and raid when the winter is hard. Each clan keeps its own word; an insult to one is not an insult to all.'},
    {title: 'Cult of the Hollow King', keys: 'cult,undead,necromanc,Hollow King', entry: 'The Cult of the Hollow King: necromancers who believe the Sarthian emperor will return. They rob graves, raise the dead, and recruit the grieving. Membership is a hanging offense.'},
    {title: 'Guildmistress {guildm}', keys: 'guildmistress', entry: 'Guildmistress {guildm}: a retired Gold-rank spearwoman who runs the Greywatch hall. Fair, overworked and short of veterans, she is quietly hunting the cult\'s patron inside the walls.', voice: 'dry and direct, no patience for excuses, remembers every name'},
    {title: '{mentor}', keys: '', entry: '{mentor}: a one-eyed Silver-rank veteran who drinks at the Guild hall and trains Coppers for coin. He lost his party in a Sarthian vault and will not say how.', voice: 'gruff, teaches by insult, goes quiet when ruins come up'},
    {title: '{rookie}', keys: '', entry: '{rookie}: a new Copper who registered the same morning as the player, a farmer\'s daughter with a borrowed spear. Eager and brave to a fault; she needs coin to keep her family\'s land.', voice: 'fast and earnest, asks too many questions, swears mildly'},
    {title: '{mageap}', keys: '', entry: '{mageap}: an Arcanum apprentice who takes Guild contracts in secret to pay his fees. Clever, vain about his spells, and terrified his masters will find out.', voice: 'precise, lectures when nervous, corrects people'},
    {title: '{smith}', keys: 'smith,forge', entry: '{smith}: a half-orc smith in the Low Ward. Her work is better than her prices suggest; she gives credit to people who come back alive.', voice: 'few words, blunt kindness, haggles by silence'},
    {title: '{fence}', keys: 'fence', entry: '{fence}: a smiling broker in the Low Ward who buys what the Arcanum would confiscate. He knows who is hiring for jobs that never reach the board.', voice: 'smooth and friendly, never names a price first'},
    {title: 'Father {priest}', keys: '', entry: 'Father {priest} of the Temple of the Dawn: gentle, tireless, loved in the Low Ward for healing those who cannot pay.', voice: 'soft and patient, asks about your family'},
    {title: 'Captain {captain}', keys: 'Ironbound captain', entry: 'Captain {captain} of the Ironbound Company: sharp, generous to her own and ruthless to rivals. She wants the Guild\'s best recruits and its ruin contracts.', voice: 'amused and confident, makes offers that sound like favors'}],
  events: [
    {day: 10, every: 10, title: 'Market day', desc: 'Caravans, steppe traders and peddlers fill the square; rare goods and rumors change hands.'},
    {day: 30, every: 60, title: 'Guild promotion trials', desc: 'Members with enough completed contracts can stand trial for the next rank.'},
    {day: 45, title: 'The Thornwood stirs', desc: 'Woodcutters vanish and something large is seen from the walls; the Guild posts a survey contract at triple pay.'},
    {day: 90, title: 'Autumn fair', desc: 'The steppe clans come to trade under truce. Old feuds and new deals crowd the town.'},
    {day: 150, title: 'Tournament of Blades', desc: 'The Margrave\'s tournament: open lists, a purse of gold crowns, and nobles looking for champions.'},
    {day: 200, title: 'The long eclipse', desc: 'A day-long eclipse the Hollow King\'s cult has waited years for.'}]
};

const BLANK_WORLD = {name: 'New world', genre: 'Fantasy', art: 'book', blurb: '', lore: '', narrator: '', note: '', opening: 'Begin where the character is, with what they are doing or need, and the everyday life of the place around them.', secrets: '',
  currency: 'coins', energy: '', stats: ['Might', 'Agility', 'Wits', 'Will'], progression: {label: 'Level', verb: 'Train', mode: 'auto', stat: '', stages: Array.from({length: 10}, (_, i) => `Level ${i + 1}`)},
  trackers: [], names: null, age: [18, 60, 20], creator: [], vars: {}, pools: {}, cards: [], events: []};
const BUILTIN = () => [WORLD_SECT, WORLD_MOON, WORLD_FRONTIER];
const ART = {sect: 'World of sects and peaks', city: 'Moonlit city', frontier: 'Frontier keep', book: 'Open book'};

/* ---------- world tools ---------- */
function normWorld(w) {
  w = Object.assign(clone(BLANK_WORLD), clone(w || {}));
  w.id = w.id || 'w' + uid();
  for (const k of ['name', 'genre', 'blurb', 'lore', 'narrator', 'note', 'opening', 'secrets', 'currency', 'energy']) w[k] = String(w[k] ?? '').trim();
  w.name = w.name || 'Untitled world'; w.currency = w.currency || 'coins';
  w.stats = (Array.isArray(w.stats) ? w.stats : lines(w.stats)).map(s => String(s).trim()).filter(Boolean).slice(0, 6);
  if (!w.stats.length) w.stats = [...BLANK_WORLD.stats];
  const p = w.progression;
  if (p && Array.isArray(p.stages) && p.stages.filter(Boolean).length > 1) w.progression = {label: String(p.label || 'Level'), verb: String(p.verb || 'Train'), mode: p.mode === 'trial' ? 'trial' : 'auto', stat: w.stats.find(s => same(s, p.stat)) || '', stages: p.stages.map(s => String(s).trim()).filter(Boolean).slice(0, 80)};
  else w.progression = null;
  w.trackers = (w.trackers || []).filter(t => t && t.label).slice(0, 8).map(t => ({label: String(t.label).slice(0, 40), kind: t.kind === 'number' ? 'number' : 'text', value: t.kind === 'number' ? num(t.value) : String(t.value ?? '')}));
  w.creator = (w.creator || []).filter(f => f && f.label).slice(0, 10).map((f, i) => ({id: f.id || 'f' + i, label: String(f.label).slice(0, 40), hint: String(f.hint || ''), secret: !!f.secret, custom: !!f.custom,
    options: (f.options || []).filter(o => o && o.label).slice(0, 12).map(o => ({label: String(o.label).slice(0, 60), desc: String(o.desc || ''), fx: String(o.fx || '')}))}));
  w.cards = (w.cards || []).filter(c => c && (c.title || c.name) && c.entry).slice(0, 80).map(c => ({title: String(c.title || c.name).slice(0, 80), keys: Array.isArray(c.keys) ? c.keys.join(',') : String(c.keys || ''), entry: String(c.entry || c.value || ''), voice: String(c.voice || '')}));
  w.events = (w.events || []).filter(e => e && e.title && num(e.day) > 0).slice(0, 30).map(e => ({day: Math.round(num(e.day)), every: Math.max(0, Math.round(num(e.every))), title: String(e.title), desc: String(e.desc || '')}));
  w.age = Array.isArray(w.age) && w.age.length === 3 ? w.age.map(n => Math.round(num(n))) : [18, 60, 20];
  if (w.names && !(Array.isArray(w.names.m) && Array.isArray(w.names.f) && w.names.m.length && w.names.f.length)) w.names = null;
  w.vars = w.vars && typeof w.vars === 'object' ? w.vars : {}; w.pools = w.pools && typeof w.pools === 'object' ? w.pools : {};
  return w;
}
const GENERIC_NAMES = {style: 'given-first', sur: ['Ashford', 'Blackwood', 'Corvane', 'Dray', 'Evermoor', 'Farrow', 'Greaves', 'Hawke', 'Ironwood', 'Lorne', 'Maddox', 'Nightingale', 'Quill', 'Ravenel', 'Storm', 'Vance'],
  m: ['Alaric', 'Bastian', 'Cael', 'Darian', 'Emrys', 'Finn', 'Gideon', 'Ivo', 'Jasper', 'Leander', 'Milo', 'Niall', 'Orin', 'Ronan', 'Silas', 'Theron'],
  f: ['Adela', 'Briar', 'Calla', 'Dalia', 'Elara', 'Fiora', 'Gwyneth', 'Ilse', 'Juno', 'Liora', 'Mira', 'Nyx', 'Odette', 'Rosalind', 'Seren', 'Thea']};
function genName(world, sex) {
  const N = (world && world.names) || GENERIC_NAMES, g = pick(sex === 'm' ? N.m : N.f), s = N.sur && N.sur.length ? pick(N.sur) : '';
  return !s ? g : N.style === 'family-first' ? `${s} ${g}` : `${g} ${s}`;
}
/* Rolls this adventure's values for a world's {placeholders}. */
function rollVars(world, taken = []) {
  const out = {}, used = {}, names = new Set(taken.map(n => String(n).toLowerCase())), fam = n => { const p = String(n).toLowerCase().split(' '); return world.names && world.names.style === 'family-first' ? p[0] : p[p.length - 1]; }, fams = new Set(taken.map(fam));
  for (const [k, spec] of Object.entries(world.vars || {})) {
    const s = String(spec);
    if (s.startsWith('#')) {
      const pool = (world.pools || {})[s.slice(1)] || [], u = used[s] = used[s] || [];
      const left = pool.filter(x => !u.includes(x));
      out[k] = left.length ? pick(left) : pool.length ? pick(pool) : k; u.push(out[k]);
    } else if (s.startsWith('@')) {
      let n = '';
      for (let i = 0; i < 40; i++) { n = genName(world, s === '@m' ? 'm' : s === '@f' ? 'f' : pick(['m', 'f'])); if (!names.has(n.toLowerCase()) && !fams.has(fam(n))) break; }
      names.add(n.toLowerCase()); fams.add(fam(n)); out[k] = n;
    } else out[k] = s;
  }
  return out;
}
const fillVars = (t, vars) => String(t ?? '').replace(/\{(\w+)\}/g, (m, k) => vars && vars[k] != null ? vars[k] : m);
/* Effects mini-language: "money 40; Body +1; stage 3; speed 1.3; hp +4; item Rusty knife; skill Name | note; set Tracker = value". */
function parseFx(str, world) {
  const fx = {money: 0, hp: 0, stage: 0, speed: 1, stats: {}, items: [], skills: [], set: {}};
  for (const tok of String(str || '').split(';').map(s => s.trim()).filter(Boolean)) {
    let m;
    if ((m = tok.match(/^money\s+(-?\d+)/i))) fx.money += +m[1];
    else if ((m = tok.match(/^hp\s+([+-]?\d+)/i))) fx.hp += +m[1];
    else if ((m = tok.match(/^stage\s+(\d+)/i))) fx.stage = Math.max(fx.stage, +m[1] - 1);
    else if ((m = tok.match(/^speed\s+([\d.]+)/i))) fx.speed *= clamp(parseFloat(m[1]) || 1, 0.1, 5);
    else if ((m = tok.match(/^item\s+(.+)/i))) fx.items.push(m[1].trim());
    else if ((m = tok.match(/^skill\s+(.+)/i))) { const [n, note] = m[1].split('|').map(s => s.trim()); fx.skills.push({name: n, note: note || ''}); }
    else if ((m = tok.match(/^set\s+(.+?)\s*=\s*(.+)/i))) fx.set[m[1].trim()] = m[2].trim();
    else if ((m = tok.match(/^(.+?)\s+([+-]\d+)$/))) { const s = (world.stats || []).find(x => same(x, m[1])); if (s) fx.stats[s] = (fx.stats[s] || 0) + +m[2]; }
  }
  return fx;
}
/* Asks the model to design a complete world from a short description. */
function worldBuilderPrompt(idea) {
  return [{role: 'system', content: 'You design worlds for an AI-narrated interactive novel app. Answer with one JSON object only.'}, {role: 'user', content: `Design a complete, original world for this request:
<request>
${idea}
</request>

Return a JSON object with exactly these keys:
- "name": short world title.
- "genre": two or three words.
- "blurb": one or two sentences that sell the premise to the player.
- "lore": 250 to 400 words of plain facts the narrator must always know: setting, powers and factions, how power or magic works, ranks, money and typical prices, social rules. Facts only, no story.
- "narrator": 60 to 120 words of guidance on tone and on how this world treats people (by gender, class, looks, talent), and what kinds of events drive life here.
- "note": one sentence on style.
- "opening": 60 to 100 words instructing the narrator how to open the first scene (a place and an event that tests or introduces a newcomer), without naming the player's character.
- "secrets": two or three hidden truths only the narrator knows, to surface slowly.
- "currency": name of the money in the plural, such as "gold coins".
- "energy": name of the spendable power pool, such as "Mana" or "Qi", or "" if none.
- "stats": array of exactly 4 attribute names used for dice checks.
- "progression": {"label": name of the growth track, "verb": the verb for training it, "mode": "trial" if advancing is a risky breakthrough or "auto" if it simply happens, "stat": which of the 4 stats governs it, "stages": array of 8 to 30 stage names, lowest first}.
- "trackers": array of 1 to 3 {"label", "kind": "text" or "number", "value"} for things worth tracking in this world, such as rank in an organization or fame.
- "names": {"style": "family-first" or "given-first", "sur": 16 surnames, "m": 16 male given names, "f": 16 female given names} fitting the culture.
- "age": [minimum, maximum, default] starting age; the minimum is 18 unless the request says otherwise.
- "creator": array of 3 to 5 character-creation questions, each {"id", "label", "hint", "secret": true only if the answer is known to the player alone, "custom": true if the player may write their own answer, "options": 4 to 6 of {"label", "desc": one or two sentences on what it means and how people in this world treat such a person, "fx": optional effects}}. Effects are a semicolon-separated string using only: "money 40", "<stat name> +1", "stage 2" (start at that stage number), "speed 1.3" (progress multiplier, 0.5 to 2), "hp +3", "item <name>", "skill <name> | <short note>", "set <tracker label> = <value>". Include one question about origin or social class, one about talent or aptitude that uses "speed", and one secret question (a hidden past or hidden power) with "None" as its first option.
- "cards": array of 12 to 16 story cards {"title", "keys": comma-separated trigger words, "entry": 40 to 80 words that name their subject, "voice": for people only, a few words on how they talk}. About half are places, factions and events; the rest are named people with their own goals, including possible friends, rivals, mentors and enemies, of mixed genders and temperaments.
- "events": array of 4 to 7 scheduled events {"day": day number from 10 to 300, "every": repeat interval in days or 0, "title", "desc"}.`}];
}
/* Makes sense of a world as an AI wrote it: wrapped inside another object, under other key names,
   or with text given as lists or sections. Returns a plain world object for normWorld. */
const nk = k => String(k).toLowerCase().replace(/[^a-z0-9]/g, '');
const W_ALIAS = {
  name: ['name', 'title', 'worldname', 'worldtitle', 'noveltitle', 'novelname'],
  genre: ['genre', 'genres', 'category', 'subgenre'],
  blurb: ['blurb', 'pitch', 'tagline', 'premise', 'summary', 'hook', 'logline', 'description', 'shortdescription'],
  lore: ['lore', 'worldfacts', 'facts', 'setting', 'worldbuilding', 'worldlore', 'background', 'worldinfo', 'details', 'overview'],
  narrator: ['narrator', 'narratornotes', 'narratorguidance', 'narratorinstructions', 'guidance', 'tone', 'instructions'],
  note: ['note', 'stylenote', 'style', 'writingstyle', 'prose'],
  opening: ['opening', 'openingscene', 'openinginstructions', 'firstscene', 'start', 'intro', 'introduction'],
  secrets: ['secrets', 'narratorsecrets', 'hiddentruths', 'hidden', 'mysteries', 'secret'],
  currency: ['currency', 'money', 'coin', 'coins', 'currencyname'],
  energy: ['energy', 'energypool', 'resource', 'powerpool', 'energyname'],
  stats: ['stats', 'attributes', 'abilities', 'statistics', 'attributenames'],
  progression: ['progression', 'growth', 'growthtrack', 'advancement', 'powerlevels', 'realms', 'ranks', 'levels', 'cultivation'],
  trackers: ['trackers', 'tracked', 'tracking'],
  names: ['names', 'namegenerator', 'namelists', 'naming'],
  age: ['age', 'startingage', 'ages', 'agerange'],
  creator: ['creator', 'charactercreation', 'charactercreator', 'creation', 'creatorquestions', 'questions', 'characteroptions'],
  cards: ['cards', 'storycards', 'codex', 'entries'],
  events: ['events', 'scheduledevents', 'calendar', 'timeline']
};
const CARD_GROUPS = ['characters', 'npcs', 'people', 'persons', 'places', 'locations', 'factions', 'organizations', 'sects', 'groups', 'items', 'artifacts', 'creatures'];
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
function getK(o, names) {
  if (!isObj(o)) return undefined;
  const keys = Object.keys(o), norm = keys.map(nk);
  for (const n of names) { const i = norm.indexOf(nk(n)); if (i >= 0 && o[keys[i]] != null && o[keys[i]] !== '') return o[keys[i]]; }
  return undefined;
}
const tryJson = v => { if (typeof v !== 'string' || !/^\s*(```|[{[])/.test(v)) return v; try { return parseLoose(v); } catch (_) { return v; } };
function worldScore(o) { return isObj(o) ? Object.keys(W_ALIAS).filter(k => getK(o, W_ALIAS[k]) !== undefined).length : 0; }
function bestWorldObj(v, depth = 0) {
  v = tryJson(v);
  let best = {o: null, s: -1};
  const look = x => { const b = bestWorldObj(x, depth + 1); if (b.s > best.s) best = b; };
  if (Array.isArray(v)) { if (depth < 4) v.slice(0, 3).forEach(look); return best; }
  if (!isObj(v)) return best;
  best = {o: v, s: worldScore(v)};
  if (depth < 4) Object.values(v).forEach(x => { if (x && typeof x === 'object' || typeof x === 'string') look(x); });
  return best;
}
const humanKey = k => cap1(String(k).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').toLowerCase().trim());
function itemText(o) {
  if (!isObj(o)) return asText(o, '; ');
  const t = getK(o, ['title', 'name', 'label', 'heading', 'topic']), d = getK(o, ['description', 'desc', 'text', 'details', 'content', 'value', 'entry', 'summary']);
  if ((t || d) && Object.keys(o).length <= 3) return [t, asText(d, '; ')].filter(Boolean).join(': ');
  return Object.entries(o).map(([k, x]) => `${humanKey(k)}: ${asText(x, '; ')}`).join('; ');
}
function asText(v, sep = '\n') {
  if (v == null) return '';
  if (typeof v === 'string') return v.trim();
  if (typeof v !== 'object') return String(v);
  if (Array.isArray(v)) return v.map(itemText).filter(Boolean).join(sep);
  return Object.entries(v).map(([k, x]) => `${humanKey(k)}: ${Array.isArray(x) ? x.map(itemText).join('; ') : isObj(x) ? itemText(x) : asText(x)}`).join(sep);
}
const nameOf = v => typeof v === 'string' ? v.trim() : isObj(v) ? String(getK(v, ['name', 'title', 'label', 'stage', 'realm', 'rank', 'level']) ?? '').trim() : v == null ? '' : String(v);
const listOf = v => Array.isArray(v) ? v : typeof v === 'string' ? v.split(/\n|,|;/) : isObj(v) ? Object.values(v) : [];
const firstNum = v => { const m = String(v ?? '').match(/-?\d+(\.\d+)?/); return m ? +m[0] : NaN; };
function fxText(v) {
  if (v == null) return '';
  if (typeof v === 'string') return v.trim();
  if (Array.isArray(v)) return v.map(fxText).filter(Boolean).join('; ');
  if (!isObj(v)) return String(v);
  const out = [];
  for (const [k, x] of Object.entries(v)) {
    const n = nk(k);
    if (['item', 'items'].includes(n)) listOf(x).map(nameOf).filter(Boolean).forEach(i => out.push(`item ${i}`));
    else if (['skill', 'skills', 'art', 'arts', 'technique', 'techniques'].includes(n)) listOf(x).forEach(i => out.push(`skill ${isObj(i) ? itemText(i).replace(': ', ' | ') : nameOf(i)}`));
    else if (['money', 'currency', 'coins', 'gold'].includes(n)) out.push(`money ${firstNum(x)}`);
    else if (['stage', 'speed', 'hp'].includes(n)) out.push(`${n} ${n === 'hp' ? signed(firstNum(x)) : firstNum(x)}`);
    else if (n === 'set' && isObj(x)) Object.entries(x).forEach(([t, val]) => out.push(`set ${t} = ${val}`));
    else if (Number.isFinite(firstNum(x))) out.push(`${k} ${signed(firstNum(x))}`);
  }
  return out.join('; ');
}
function coerceWorld(raw) {
  const {o} = bestWorldObj(raw);
  if (!o) return {};
  const g = k => getK(o, W_ALIAS[k]), w = {};
  for (const k of ['name', 'genre', 'blurb', 'currency', 'energy']) w[k] = nameOf(g(k)) || asText(g(k), ', ');
  w.lore = asText(g('lore'), '\n\n'); w.narrator = asText(g('narrator')); w.note = asText(g('note'), ' ');
  w.opening = asText(g('opening')); w.secrets = asText(g('secrets'));
  if (Array.isArray(g('genre'))) w.genre = g('genre').map(nameOf).join(', ');
  const st = g('stats');
  w.stats = (isObj(st) ? Object.keys(st) : listOf(st)).map(nameOf).filter(Boolean);
  let p = g('progression');
  if (Array.isArray(p) || typeof p === 'string') p = {stages: p};
  if (isObj(p)) {
    const mode = String(getK(p, ['mode', 'type', 'advancement']) || '');
    w.progression = {label: nameOf(getK(p, ['label', 'name', 'title', 'track'])) || 'Level', verb: nameOf(getK(p, ['verb', 'action', 'trainverb'])) || 'Train',
      mode: /trial|break|risk|roll|dice/i.test(mode) ? 'trial' : 'auto', stat: nameOf(getK(p, ['stat', 'attribute', 'governingstat', 'governedby'])),
      stages: listOf(getK(p, ['stages', 'levels', 'ranks', 'realms', 'steps', 'tiers'])).map(nameOf).filter(Boolean)};
  }
  const tr = g('trackers');
  w.trackers = (isObj(tr) ? Object.entries(tr).map(([label, value]) => ({label, value})) : listOf(tr)).map(t => {
    if (typeof t === 'string') return {label: t, kind: 'text', value: ''};
    const value = getK(t, ['value', 'initial', 'start', 'startingvalue', 'default']) ?? '', kind = String(getK(t, ['kind', 'type']) || '');
    return {label: nameOf(getK(t, ['label', 'name', 'title'])), kind: /num|int|score|count/i.test(kind) || (!kind && typeof value === 'number') ? 'number' : 'text', value};
  });
  const nm = g('names');
  if (isObj(nm)) {
    const arr = keys => listOf(getK(nm, keys)).map(nameOf).filter(Boolean);
    w.names = {style: /family|sur|last/i.test(String(getK(nm, ['style', 'order', 'nameorder']) || '')) ? 'family-first' : 'given-first',
      sur: arr(['sur', 'surnames', 'surname', 'familynames', 'family', 'lastnames', 'clannames', 'clans']),
      m: arr(['m', 'male', 'malenames', 'men', 'malegiven', 'malegivennames', 'male_given_names', 'boys', 'masculine']),
      f: arr(['f', 'female', 'femalenames', 'women', 'femalegiven', 'femalegivennames', 'girls', 'feminine'])};
  }
  const ag = g('age');
  if (Array.isArray(ag)) { const n = ag.map(firstNum).filter(Number.isFinite); w.age = n.length >= 3 ? n.slice(0, 3) : n.length === 2 ? [n[0], n[1], n[0]] : undefined; }
  else if (isObj(ag)) { const mn = firstNum(getK(ag, ['min', 'minimum', 'from'])), mx = firstNum(getK(ag, ['max', 'maximum', 'to'])), df = firstNum(getK(ag, ['default', 'start', 'typical', 'usual']));
    if (Number.isFinite(mn) && Number.isFinite(mx)) w.age = [mn, mx, Number.isFinite(df) ? df : mn]; }
  let cr = g('creator');
  if (isObj(cr) && !getK(cr, ['options', 'choices'])) cr = Object.entries(cr).map(([label, options]) => Array.isArray(options) ? {label, options} : Object.assign({label}, options));
  w.creator = listOf(cr).filter(isObj).map((q, i) => {
    const flag = v => v === true || /^(true|yes)$/i.test(String(v));
    return {id: String(getK(q, ['id', 'key']) || 'q' + i), label: nameOf(getK(q, ['label', 'question', 'name', 'title', 'prompt'])), hint: asText(getK(q, ['hint', 'description', 'desc', 'help']), ' '),
      secret: flag(getK(q, ['secret', 'hidden', 'private'])), custom: flag(getK(q, ['custom', 'freetext', 'allowcustom', 'writein'])),
      options: listOf(getK(q, ['options', 'choices', 'answers'])).map(op => typeof op === 'string' ? {label: op.trim()} : isObj(op) ? {label: nameOf(getK(op, ['label', 'name', 'title', 'option', 'choice'])),
        desc: asText(getK(op, ['desc', 'description', 'text', 'details', 'meaning']), ' '), fx: fxText(getK(op, ['fx', 'effects', 'effect', 'modifiers', 'bonuses', 'bonus']))} : null).filter(op => op && op.label)};
  });
  let cards = g('cards');
  if (isObj(cards)) cards = Object.values(cards).every(Array.isArray) ? Object.values(cards).flat() : Object.entries(cards).map(([title, x]) => isObj(x) ? Object.assign({title}, x) : {title, entry: x});
  cards = listOf(cards);
  if (!cards.length) for (const k of Object.keys(o)) if (CARD_GROUPS.includes(nk(k)) && Array.isArray(o[k])) cards.push(...o[k]);
  w.cards = cards.filter(isObj).map(c => {
    const keys = getK(c, ['keys', 'triggers', 'triggerwords', 'keywords', 'tags', 'aliases']);
    return {title: nameOf(getK(c, ['title', 'name', 'subject'])), keys: Array.isArray(keys) ? keys.map(nameOf).join(',') : String(keys || ''),
      entry: asText(getK(c, ['entry', 'text', 'description', 'content', 'value', 'details', 'summary', 'bio']), ' '), voice: asText(getK(c, ['voice', 'talkslike', 'speech', 'speechstyle', 'howtheytalk', 'manner']), ' ')};
  });
  w.events = listOf(g('events')).filter(isObj).map(e => {
    const rep = getK(e, ['every', 'repeat', 'interval', 'recurring', 'repeatevery']);
    return {day: Math.round(firstNum(getK(e, ['day', 'date', 'when', 'startday', 'onday']))), every: Number.isFinite(firstNum(rep)) ? Math.round(firstNum(rep)) : 0,
      title: nameOf(getK(e, ['title', 'name', 'event'])), desc: asText(getK(e, ['desc', 'description', 'details', 'text']), ' ')};
  });
  for (const k of Object.keys(w)) if (w[k] === undefined || w[k] === '') delete w[k];
  return w;
}
/* Which parts of a built world came back empty, in the editor's words. */
function worldGaps(w) {
  return [[!w.name || w.name === 'Untitled world', 'name'], [!w.blurb, 'pitch'], [!w.lore, 'world facts'], [!w.narrator, 'narrator notes'], [!w.opening, 'opening scene'],
    [!w.creator.length, 'character creation'], [!w.cards.length, 'story cards'], [!w.events.length, 'scheduled events'], [!w.names, 'name generator']].filter(x => x[0]).map(x => x[1]);
}
/* The world's exact shape, sent as a structured-output schema so Grok's reply has to contain every part. */
const WORLD_SCHEMA = (() => {
  const S = {type: 'string'}, list = (items, min, max) => Object.assign({type: 'array', items}, min ? {minItems: min} : {}, max ? {maxItems: max} : {});
  const obj = props => ({type: 'object', properties: props, required: Object.keys(props), additionalProperties: false});
  return obj({name: S, genre: S, blurb: S, lore: S, narrator: S, note: S, opening: S, secrets: S, currency: S, energy: S,
    stats: list(S, 4, 4),
    progression: obj({label: S, verb: S, mode: {type: 'string', enum: ['trial', 'auto']}, stat: S, stages: list(S, 2, 40)}),
    trackers: list(obj({label: S, kind: {type: 'string', enum: ['text', 'number']}, value: S}), 0, 3),
    names: obj({style: {type: 'string', enum: ['family-first', 'given-first']}, sur: list(S, 8, 24), m: list(S, 8, 24), f: list(S, 8, 24)}),
    age: list({type: 'integer'}, 3, 3),
    creator: list(obj({id: S, label: S, hint: S, secret: {type: 'boolean'}, custom: {type: 'boolean'}, options: list(obj({label: S, desc: S, fx: S}), 2, 8)}), 3, 6),
    cards: list(obj({title: S, keys: S, entry: S, voice: S}), 8, 20),
    events: list(obj({day: {type: 'integer'}, every: {type: 'integer'}, title: S, desc: S}), 2, 10)});
})();
/* Reads AI Dungeon story card exports ({keys, value, type, title}) and this app's own cards. */
function cardsFromJson(text) {
  const j = JSON.parse(text), arr = Array.isArray(j) ? j : j.cards || j.storyCards || [];
  return arr.filter(c => c && (c.value || c.entry)).map(c => ({title: String(c.title || c.name || String(c.keys || '').split(',')[0] || 'Card').slice(0, 80), keys: Array.isArray(c.keys) ? c.keys.join(',') : String(c.keys || ''), entry: String(c.value || c.entry), voice: String(c.voice || '')}));
}
