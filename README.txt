MYTHLOOM
Any world you can describe, told as your own novel and narrated by Grok.

START
  Double-click "Start Mythloom.bat". The app opens in its own window (it uses Microsoft Edge or Chrome
  underneath, with a separate profile kept in the "data" folder here).
  The first time, open Settings, paste your Grok API key (console.x.ai) and press "Check key and load models".

YOUR DATA
  Stories, worlds and your API key are saved in the "data" folder next to this file, on this computer only.
  The key is sent only to the API address shown in Settings.
  To back up or move everything: Settings > Export backup (or copy the whole folder).
  If you open index.html directly in your normal browser instead of using the launcher, the app works the
  same but keeps a separate library in that browser.

WHAT IT DOES
  - Worlds: three are built in (The Immortal Sect, Blue Moon City, The Greywatch Frontier). "Build a world
    with AI" turns a few lines of description into a full world you can edit: facts, power system, money,
    character-creation questions, story cards, calendar. "Customize" copies a built-in world for editing.
  - Character creation: gender, name generator, age, looks, plus the world's own questions (background,
    talent, secret past, hidden power...). Every answer is given to the narrator and many change your start.
  - Play: Do / Say / Story / Ask. Continue, Retry, Undo, Redo, edit any passage, rewind to an earlier one.
    "Pass time" skips days to train or rest.
  - The app keeps the records: HP, energy, money, belongings, skills, conditions, growth stage and progress,
    people and how they feel about you, secrets and who knows them, goals, calendar, day and place.
    Everything can be corrected by hand in the side panels.
  - Story cards work like AI Dungeon's, and AI Dungeon card files can be imported (World tab).
  - Per story you can change the model, passage length, point of view, tense, whether the narrator writes
    your character's small talk in conversations, dice and memory (World tab).

COSTS
  Each turn makes two API calls: the story passage, then a short bookkeeping call. Settings shows the
  tokens used. A cheaper "Records model" can be set for bookkeeping and summaries.

FILES
  index.html, css/, js/     the app (plain files, no install, no build step)
  assets/                   art generated with ChatGPT: backgrounds, frame, icon sheet, covers, emblem
  design/                   the ChatGPT mockups and the prompts used for the art
  data/                     created on first launch: your stories, worlds and settings

Fonts: Cinzel, EB Garamond and Inter (SIL Open Font License), embedded in css/fonts.css.
