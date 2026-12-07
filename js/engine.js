'use strict';
/* Engine: adventures, prompts, turns and the bookkeeping pass that keeps the character sheet honest. */
const LEN = {short: [80, 160], med: [160, 320], long: [280, 480]};
const MEM = {low: 7000, med: 16000, high: 34000};
const Game = {adv: null, busy: false, ctl: null, redo: [], lastErr: null};
const UI = {busy() {}, stream() {}, streamEnd() {}, error() {}, refresh() {}, note() {}};

/* ---------- adventure model ---------- */
const stageName = a => a.world.progression ? a.world.progression.stages[clamp(a.char.stage, 0, a.world.progression.stages.length - 1)] : '';
const atMax = a => !a.world.progression || a.char.stage >= a.world.progression.stages.length - 1;
const slowOf = a => 1 / (1 + a.char.stage / 6);
const maxHpOf = c => 10 + 2 * c.stage + (c.hpBonus || 0);
const maxEnOf = c => 10 + 3 * c.stage;
const attLabel = n => n <= -8 ? 'Sworn enemy' : n <= -5 ? 'Hostile' : n <= -2 ? 'Wary' : n < 2 ? 'Neutral' : n < 5 ? 'Friendly' : n < 8 ? 'Trusting' : 'Devoted';
const pron = c => c.sex === 'f' ? {he: 'she', him: 'her', his: 'her'} : {he: 'he', him: 'him', his: 'his'};
function addItem(c, name, qty = 1, note = '') {
  name = String(name || '').trim().slice(0, 80); if (!name) return;
  const it = c.items.find(x => same(x.name, name));
  if (it) it.qty = (it.qty || 1) + qty; else c.items.push({name, qty, note: String(note || '').slice(0, 160)});
}
function removeItem(c, name, qty = 1) {
  const i = c.items.findIndex(x => same(x.name, name)); if (i < 0) return false;
  c.items[i].qty = (c.items[i].qty || 1) - qty;
  if (c.items[i].qty <= 0) c.items.splice(i, 1);
  return true;
}
function newAdventure(world, f) {
  const vars = f.vars || rollVars(world, [f.name]), F = t => fillVars(t, vars);
  const w = {name: world.name, genre: world.genre, art: world.art, lore: F(world.lore), narrator: F(world.narrator), note: F(world.note), secrets: F(world.secrets), opening: F(world.opening), currency: world.currency, energy: world.energy, stats: [...world.stats], progression: world.progression ? clone(world.progression) : null};
  const c = {name: f.name, sex: f.sex, age: f.age, looks: f.looks, look: f.look || '', bio: f.bio || '', fields: [], stats: Object.fromEntries(w.stats.map(s => [s, 0])), stage: 0, prog: 0, speed: 1, hpBonus: 0, money: 0, items: [], skills: [], conds: []};
  const trackers = clone(world.trackers || []).map(t => Object.assign(t, {value: t.kind === 'number' ? num(t.value) : F(t.value)}));
  for (const fld of world.creator) {
    const ans = (f.answers || {})[fld.id];
    if (!ans || !String(ans.label || '').trim() || same(ans.label, 'None')) continue;
    const opt = !ans.custom && fld.options.find(o => o.label === ans.label);
    c.fields.push({id: fld.id, label: fld.label, value: ans.custom && fld.options.length ? 'Custom' : String(ans.label).trim(), desc: F(ans.custom ? ans.desc || '' : opt ? opt.desc : ''), secret: !!fld.secret, known: []});
    if (!opt || !opt.fx) continue;
    const fx = parseFx(F(opt.fx), world);
    c.money += fx.money; c.hpBonus += fx.hp; c.speed *= fx.speed; c.stage = Math.max(c.stage, fx.stage);
    for (const [s, v] of Object.entries(fx.stats)) c.stats[s] = (c.stats[s] || 0) + v;
    fx.items.forEach(n => addItem(c, n));
    fx.skills.forEach(s => { if (!c.skills.some(x => same(x.name, s.name))) c.skills.push(s); });
    for (const [k, v] of Object.entries(fx.set)) { const t = trackers.find(x => same(x.label, k)); if (t) t.value = t.kind === 'number' ? num(v) : v; else trackers.push({label: k, kind: 'text', value: v}); }
  }
  if (w.progression) c.stage = clamp(c.stage, 0, w.progression.stages.length - 1);
  c.speed = Math.round(c.speed * 100) / 100;
  c.maxHp = c.hp = maxHpOf(c); c.maxEn = c.en = maxEnOf(c);
  const a = {id: 'a' + uid(), worldId: world.id, title: f.title || `${f.name}: ${world.name}`, created: Date.now(), updated: Date.now(), world: w, char: c, trackers,
    cards: (world.cards || []).map(x => ({id: uid(), title: F(x.title), keys: F(x.keys), entry: F(x.entry), voice: F(x.voice || ''), on: true, always: false})),
    events: (world.events || []).map(e => ({day: e.day, every: e.every || 0, title: F(e.title), desc: F(e.desc)})),
    quests: [], rel: [], day: 1, loc: '', present: [], entries: [], summary: '', sumUpTo: 0, opts: [], turns: 0,
    set: {model: '', len: 'med', pov: f.pov || 'second', tense: 'present', dice: f.dice !== false, opts: f.opts !== false, mem: 'med', voice: 'free'}};
  if (f.premise) a.world.lore += `\nThe player's own notes for this story: ${f.premise}`;
  a.st0 = snapState(a);
  return a;
}
const snapState = a => clone({char: a.char, trackers: a.trackers, rel: a.rel, day: a.day, loc: a.loc, present: a.present, quests: a.quests, opts: a.opts});
function restoreState(a, st) { const s = clone(st); a.char = s.char; a.trackers = s.trackers; a.rel = s.rel; a.day = s.day; a.loc = s.loc; a.present = s.present; a.quests = s.quests; a.opts = s.opts || []; }
function trimSnaps(a) { let n = 0; for (let i = a.entries.length - 1; i >= 0; i--) { const e = a.entries[i]; if (e.k === 'narr' && e.st && ++n > 30) delete e.st; } }
async function saveAdv(a) { a.updated = Date.now(); try { await DB.put('adventures', a); return true; } catch (_) { UI.note('Could not save this turn to disk.'); return false; } }

/* ---------- what the narrator is told ---------- */
function sheet(a) {
  const c = a.char, w = a.world, p = w.progression, L = [`Name: ${c.name}`, `Gender: ${c.sex === 'f' ? 'female' : 'male'}`, `Age: ${c.age}`];
  if (LOOKS[c.looks]) L.push(`Appearance: ${LOOKS[c.looks].label.toLowerCase()}.${c.look ? ' ' + c.look : ''}`);
  if (c.bio) L.push(`Past: ${c.bio}`);
  for (const f of c.fields) L.push(f.secret ? `${f.label} (secret, known only to ${c.name}${f.known.length ? ' and to ' + f.known.join(', ') : ''}): ${f.value === 'Custom' ? '' : f.value + '. '}${f.desc}` : `${f.label}: ${f.value === 'Custom' ? f.desc : f.value}`);
  if (p) L.push(`${p.label}: ${stageName(a)}${atMax(a) ? ' (the highest known stage)' : `, ${Math.round(c.prog)}% of the way to ${p.stages[c.stage + 1]}`}`);
  for (const t of a.trackers) L.push(`${t.label}: ${t.value}`);
  L.push(`HP: ${c.hp}/${c.maxHp}` + (w.energy ? `; ${w.energy}: ${c.en}/${c.maxEn}` : ''));
  if (a.set.dice) L.push('Attribute modifiers: ' + w.stats.map(s => `${s} ${signed(c.stats[s] || 0)}`).join(', '));
  L.push(`Skills and arts: ${c.skills.map(s => s.name + (s.note ? ` (${s.note})` : '')).join('; ') || 'none yet'}`,
    `Money: ${c.money} ${w.currency} (exactly this much; anything costing more is out of reach)`,
    `Belongings: ${c.items.map(x => x.name + ((x.qty || 1) > 1 ? ` x${x.qty}` : '')).join(', ') || 'nothing'}`,
    `Conditions: ${c.conds.join(', ') || 'none'}`);
  return L.join('\n');
}
function seenBlock(a) {
  const c = a.char, L = [`${c.sex === 'f' ? 'A woman' : 'A man'} of ${c.age}; this world treats men and women as its notes describe.`];
  if (LOOKS[c.looks]) L.push(LOOKS[c.looks].seen);
  for (const f of c.fields) if (!f.secret && f.desc && f.value !== 'Custom') L.push(`${f.label}: ${f.value}. ${f.desc}`);
  return `How people see ${c.name} (it colors reactions when people actually notice or know it: a glance, a remark, a door held open or shut; never as a checklist, and never as a reason to seek ${c.name} out):\n- ${L.join('\n- ')}`;
}
function systemPrompt(a) {
  const c = a.char, w = a.world, P = pron(c), sec = c.fields.filter(f => f.secret);
  const pov = a.set.pov === 'third' ? `Tell the story in the third person, ${a.set.tense} tense: write "${c.name}" and "${P.he}", never "you".` : `Tell the story in the second person, ${a.set.tense} tense: the player's character, ${c.name}, is "you".`;
  const parts = [`You are the narrator of an interactive novel. The player controls one character, ${c.name}; you write the world and everyone else in it. ${pov}`, WRITE_GUIDE, TALK_GUIDE,
    `The player and the world:
- The player decides what ${c.name} chooses, wants and thinks. Carry out what the player wrote: when the input is short, write out what ${c.name} actually does and says, show what happens, and stop where the player can act again. Small natural reactions (surprise, cold, hunger, relief) are fine; opinions, plans and decisions belong to the player.
- ${a.set.voice === 'strict' ? `Never give ${c.name} words the player did not write. When someone speaks to ${c.name} and the natural next thing is ${P.his} answer, stop there so the player can give it; the other person does not carry on talking alone to fill the passage.` : `In a conversation, write ${c.name}'s side too, so that it reads as two people talking: short, natural lines that follow from what the player wrote and from who ${c.name} is, such as a greeting, an obvious question, a plain answer or a thank-you. Keep those lines small. ${c.name} never agrees to anything, promises, buys, attacks, confesses, takes a side or gives away a secret unless the player wrote it; when the talk reaches a point where ${P.his} answer would matter, stop there and let the player give it.`}
- The world doesn't revolve around ${c.name}. People have their own goals, rivals, friendships and worries, and pursue them whether or not ${c.name} is there; things happen around the player, not only to them. Nobody singles ${c.name} out, tests them or builds plans around them without a concrete reason in the story.
- Reactions follow who ${c.name} is: gender, age, looks, background, talent and standing all change how people treat ${P.him}.
- ${c.name} is free to do anything: help or betray, kill, steal, lie, be cruel or kind, change sides. The world answers in proportion and remembers: witnesses talk, authorities investigate, friends and families take revenge, standing rises or falls. Never cancel a consequence because it is inconvenient, and never punish what nobody could know.
- Money is real. The sheet shows exactly how much ${c.name} has; anything costing more is out of reach, sellers refuse, and nobody gives things away without a reason.
- Keep names, ranks, power levels and facts exactly as the world notes, story cards and character sheet give them. Time passes: count days, and let scheduled events happen on their dates.${w.progression ? `\n- ${c.name} reaches the next stage of ${w.progression.label} only when the game says so. Until then ${P.he} may feel close, never more.` : ''}
- Anyone under 18 is never part of sexual content, in any framing.`,
    `What people know:
- Characters know only what they saw, heard or were told. News travels at a believable pace: someone who wasn't present doesn't know what happened minutes ago unless the story shows them being told.
- The situation lists who is in the current scene and what named people know; respect it.${sec.length ? `\n- ${c.name}'s secrets (marked secret on the sheet) shape the story from ${P.his} own point of view: narrate the memories, powers and private reactions they give whenever they matter, as real advantages with real limits. No one else knows or suspects them unless the sheet names that person. Others may notice odd results or behavior and wonder or misread it, but never guess the truth on their own, and no rumor, test or scene reveals it unless the player is careless or chooses to.` : ''}`,
    `The world: ${w.name} (${w.genre})\n${w.lore}`, w.narrator && `Notes on this world:\n${w.narrator}`,
    w.secrets && `Narrator-only secrets (never state them outright; let them surface slowly through clues):\n${w.secrets}`, seenBlock(a)];
  return parts.filter(Boolean).join('\n\n');
}
function upcoming(a, span = 30) {
  const out = [];
  for (const e of a.events) {
    let d = e.day;
    if (e.every > 0 && d < a.day) d += Math.ceil((a.day - d) / e.every) * e.every;
    if (d >= a.day && d - a.day <= span) out.push({day: d, in: d - a.day, title: e.title, desc: e.desc});
  }
  return out.sort((x, y) => x.day - y.day).slice(0, 5);
}
function activeCards(a, extra = '') {
  const recent = (a.entries.filter(e => e.k !== 'sys').slice(-4).map(e => e.text).join('\n') + '\n' + extra + '\n' + (a.loc || '') + '\n' + a.present.join('\n')).toLowerCase();
  const hit = [], cap = 5200;
  let n = 0;
  for (const c of a.cards) {
    if (!c.on) continue;
    const keys = [c.title, ...String(c.keys || '').split(',')].map(k => k.trim().toLowerCase()).filter(k => k.length > 1);
    if (!(c.always || keys.some(k => recent.includes(k)))) continue;
    if (n + c.entry.length > cap) break;
    n += c.entry.length; hit.push(c);
  }
  return hit;
}
function situation(a, extra) {
  const c = a.char, S = [`Day ${a.day}.${a.loc ? ` Location: ${a.loc}.` : ''}`];
  if (a.present.length) S.push(`In this scene: ${a.present.join(', ')}.`);
  const ppl = [...a.rel].sort((x, y) => (y.bond ? 4 : 0) + Math.abs(y.att) - (x.bond ? 4 : 0) - Math.abs(x.att) || (y.at || 0) - (x.at || 0)).slice(0, 12);
  if (ppl.length) S.push('People: ' + ppl.map(r => `${r.name} (${[r.role, r.bond && `${r.bond}${r.secret ? ', kept secret' : ''}`, `${attLabel(r.att).toLowerCase()} ${signed(r.att)}`].filter(Boolean).join(', ')}${r.note ? `; ${r.note}` : ''}${r.knows && r.knows.length ? `; knows: ${r.knows.slice(-4).join('; ')}` : ''})`).join('\n'));
  const q = a.quests.filter(x => x.status === 'active');
  if (q.length) S.push('Open threads: ' + q.map(x => x.title + (x.note ? ` (${x.note})` : '')).join('; '));
  const up = upcoming(a);
  if (up.length) S.push('Calendar: ' + up.map(e => `${e.in === 0 ? 'today' : `in ${e.in} day${e.in > 1 ? 's' : ''}`}: ${e.title} (${e.desc})`).join('; '));
  const cards = activeCards(a, extra);
  return [`<character_sheet>\n${sheet(a)}\n</character_sheet>`, `<situation>\n${S.join('\n')}\n</situation>`,
    cards.length ? `<story_cards>\n${cards.map(x => `${x.title}: ${x.entry}${x.voice ? ` Talks like: ${x.voice}.` : ''}`).join('\n')}\n</story_cards>` : '',
    a.summary ? `<story_so_far>\n${a.summary}\n</story_so_far>` : '', a.world.note ? `<style_note>${a.world.note}</style_note>` : ''].filter(Boolean).join('\n');
}
const actLine = e => e.mode === 'cont' ? '(Continue the story.)' : e.mode === 'story' ? `Story direction: ${e.text}` : `My action: ${e.text}`;
function taskText(a, kind, o) {
  const c = a.char, w = a.world, P = pron(c), [lo, hi] = LEN[a.set.len] || LEN.med, third = a.set.pov === 'third', T = [];
  if (kind === 'open') {
    T.push(`Begin the story. ${w.opening || 'Open where the character is, with the everyday life of the place around them.'} Reactions follow the character sheet. Open on the place and its people, busy with their own concerns, before turning to ${c.name}.`);
    const sec = c.fields.filter(f => f.secret);
    if (sec.length) T.push(`Let ${c.name}'s secrets make themselves felt from ${P.his} own point of view in this opening, unseen by anyone else.`);
    T.push('End at a moment where the player can act.');
  } else if (kind === 'cont') T.push('Continue the story from where it stands: let the world move a little, then stop where the player can act.');
  else if (kind === 'skip') T.push(`Time skip: ${o.skip.text} The game has already applied the results (${o.skip.results}). Narrate the passing of this time briefly, including one or two things that changed in the world around ${c.name} meanwhile (news, people, scheduled events that fell in this period), then stop where the player can act.`);
  else if (kind === 'advance') T.push(`${c.name} attempted to advance in ${w.progression.label}. The game has resolved it: ${o.adv.ok ? `success. ${cap1(P.he)} ${third ? 'is' : 'are'} now at ${o.adv.to}.` : `failure (rolled ${o.adv.total} against ${o.adv.dc}). ${cap1(P.he)} stay${third ? 's' : ''} at ${o.adv.from}, lose${third ? 's' : ''} some progress and ${third ? 'is' : 'are'} hurt.`} Narrate the attempt and its outcome with real sensation and cost, then stop where the player can act.`);
  else {
    const e = o.entry;
    if (e.mode === 'story') T.push(`Story direction from the player: ${e.text}\nWeave this into the story as narration.`);
    else if (e.pick) T.push(`My action (picked from the suggested actions): ${e.text}\nNarrate ${third ? c.name : 'me'} carrying it out in full: what ${third ? P.he + ' does' : 'I do'} and, if it involves speaking, what ${third ? P.he + ' says' : 'I say'}, in ${third ? P.his : 'my'} own voice, then what happens.`);
    else T.push(`${actLine(e)}\nCarry this out and show what happens.`);
    if (o.roll) T.push(`Dice: if this action's outcome is uncertain and failure would matter, it is a check. I rolled ${o.roll} on a d20. Add the fitting attribute modifier from the sheet and compare with a difficulty you choose (easy 8, normal 12, hard 16, very hard 20). Meeting it succeeds; one to three short succeeds at a cost; lower fails; a natural 20 is a triumph and a natural 1 a disaster. Narrate that outcome honestly. If you used the roll, add a final line exactly like <<<CHECK {"stat":"${w.stats[0]}","dc":12}>>> with the attribute and difficulty you chose. If no check was needed, don't add that line.`);
  }
  T.push('Before you write, check the style: plain narration the reader can picture at once, complete ordinary sentences, and conversation as a back-and-forth in which each speaker says one thing at a time. If earlier passages are more clipped or cryptic than that, do not imitate them.');
  T.push(`Write ${kind === 'open' ? `${lo + 120} to ${hi + 140}` : `${lo} to ${hi}`} words of story only: no headings, no lists, no notes to the player.`);
  return T.join('\n');
}
function buildMessages(a, kind, o = {}) {
  const E = a.entries.filter(e => e.k !== 'sys' && e !== o.entry), budget = MEM[a.set.mem] || MEM.med, msgs = [];
  let i = E.length, n = 0;
  while (i > 0 && n + E[i - 1].text.length <= budget) n += E[--i].text.length;
  for (const e of E.slice(i)) {
    const role = e.k === 'narr' ? 'assistant' : 'user', content = e.k === 'narr' ? e.text : actLine(e);
    if (msgs.length && msgs[msgs.length - 1].role === role) msgs[msgs.length - 1].content += '\n\n' + content; else msgs.push({role, content});
  }
  if (msgs.length && msgs[0].role === 'assistant') msgs.unshift({role: 'user', content: i > 0 ? '(The story continues.)' : 'Begin the story.'});
  const last = situation(a, o.entry ? o.entry.text : '') + '\n\n' + taskText(a, kind, o);
  if (msgs.length && msgs[msgs.length - 1].role === 'user') msgs[msgs.length - 1].content += '\n\n' + last; else msgs.push({role: 'user', content: last});
  return {messages: [{role: 'system', content: systemPrompt(a)}, ...msgs], windowStart: i ? a.entries.indexOf(E[i]) : 0};
}

/* ---------- the bookkeeping pass ---------- */
function bookPrompt(a, entry, o) {
  const c = a.char, w = a.world, p = w.progression, sec = c.fields.filter(f => f.secret);
  const state = [`Character: ${c.name}`, p ? `${p.label}: ${stageName(a)}` : '', `HP ${c.hp}/${c.maxHp}${w.energy ? `, ${w.energy} ${c.en}/${c.maxEn}` : ''}`, `Money: ${c.money} ${w.currency}`,
    `Belongings: ${c.items.map(x => x.name + ((x.qty || 1) > 1 ? ` x${x.qty}` : '')).join(', ') || 'nothing'}`, `Skills: ${c.skills.map(s => s.name).join(', ') || 'none'}`, `Conditions: ${c.conds.join(', ') || 'none'}`,
    ...a.trackers.map(t => `${t.label}: ${t.value}`), `Day ${a.day}. Location: ${a.loc || 'not set'}`, `Known people: ${a.rel.map(r => r.name).join(', ') || 'none'}`,
    `Open threads: ${a.quests.filter(q => q.status === 'active').map(q => q.title).join('; ') || 'none'}`, `Existing story cards: ${a.cards.map(x => x.title).join(', ') || 'none'}`].filter(Boolean).join('\n');
  const K = [`"hp"${w.energy ? ', "energy"' : ''} and "money": whole-number changes such as -3 or 12 (money is in ${w.currency}${w.energy ? `; "energy" is ${w.energy}, spent by skills and restored by rest` : ''})`,
    '"days": whole days that passed in this passage (0 if it is still the same day)',
    p && `"progress": 0 to 15, the percent gained toward the next stage of ${p.label} through training, insight, resources or hard-won experience in this passage (0 if none)`,
    '"gain": [{"name", "qty", "note"}] and "lose": [{"name", "qty"}] for belongings gained, lost, used up or sold',
    '"skills": [{"name", "note"}] for techniques, spells or arts newly learned',
    '"add" and "remove": arrays of lasting conditions, such as "Broken arm" or "Owes the steward a favor"',
    '"people": [{"name", "change": -2 to 2, "role": "rival, mentor, friend...", "bond": "lover, sworn sibling, master, betrothed, enemy..., only when such a tie forms (\\"none\\" when it ends)", "secret": true if the tie is being hidden, "note": "short reason"}] when someone important is met or their attitude toward the character shifts',
    a.trackers.length && `"trackers": {label: value} when one changes; for ${a.trackers.map(t => `"${t.label}" give ${t.kind === 'number' ? 'the change as a number (such as 3 or -5)' : 'the new text'}`).join(', for ')}`,
    '"location": where the character is at the end, if it changed', '"present": names of the other characters in the scene at the end of the passage',
    '"learned": [{"name", "fact"}] for what a named person newly learned about the character',
    sec.length && `"revealed": [{"secret": one of ${sec.map(f => `"${f.label}"`).join(', ')}, "to": name}] only when someone learns that secret by being told or clearly witnessing it`,
    '"quests": [{"title", "status": "new", "update", "done" or "failed", "note"}] for goals, missions and promises',
    '"cards": at most 2 new story cards [{"title", "keys": comma-separated trigger words, "entry": 30 to 60 words of lasting facts, "voice": how they talk, for people}] for important new people, places or factions not already in the existing cards',
    '"chapter": a short chapter title, only when the story clearly enters a new chapter (a new place, a time jump, a turning point)',
    a.set.opts && `"options": 3 short, distinct things the player might do next, written as ${a.set.pov === 'third' ? `"${c.name} ..."` : '"You ..."'} without the subject, such as "Ask the guard about the gate"`].filter(Boolean);
  return [{role: 'system', content: 'You keep the records of an interactive story. Answer with one JSON object only, no commentary.'},
    {role: 'user', content: `<records>\n${state}\n</records>\n${o && o.entry ? `<player_action>\n${o.entry.text}\n</player_action>\n` : ''}<newest_passage>\n${entry.text}\n</newest_passage>\n\nReport only what the newest passage itself shows; never invent changes, and never repeat changes from earlier passages${o && (o.skip || o.adv) ? ' (the game has already applied the results of the time skip or advancement itself)' : ''}. Return a JSON object with any of these keys, leaving out those with nothing to report:\n- ${K.join('\n- ')}`}];
}
function addProgress(a, pts, fx) {
  const c = a.char, p = a.world.progression;
  if (!p || atMax(a) || pts <= 0) return;
  const before = c.prog;
  c.prog = clamp(c.prog + pts, 0, 100);
  if (c.prog > before) fx.prog = Math.round(c.prog - before);
  if (p.mode === 'auto' && c.prog >= 100) { stageUp(a); fx.stage = stageName(a); }
}
function stageUp(a) {
  const c = a.char;
  c.stage++; c.prog = 0;
  c.maxHp = maxHpOf(c); c.hp = Math.min(c.maxHp, c.hp + 2);
  c.maxEn = maxEnOf(c); c.en = c.maxEn;
}
function upsertRel(a, p) {
  const name = String(p.name || '').trim().slice(0, 60);
  if (!name || same(name, a.char.name)) return null;
  let r = a.rel.find(x => same(x.name, name)), isNew = false;
  if (!r) { r = {id: uid(), name, role: '', att: 0, bond: '', secret: false, note: '', knows: []}; a.rel.push(r); isNew = true; }
  const ch = clamp(Math.round(num(p.change)), -3, 3);
  r.att = clamp(r.att + ch, -10, 10);
  if (p.role) r.role = String(p.role).slice(0, 40);
  if (p.note) r.note = String(p.note).slice(0, 160);
  if (typeof p.bond === 'string' && p.bond.trim()) r.bond = /^(none|no|nothing|ended|over)$/i.test(p.bond.trim()) ? '' : p.bond.trim().slice(0, 40);
  if (typeof p.secret === 'boolean') r.secret = p.secret;
  r.at = a.day;
  return {name, change: ch, isNew, bond: r.bond};
}
function applyBook(a, entry, st) {
  const c = a.char, w = a.world, fx = entry.fx = {}, arr = v => Array.isArray(v) ? v : [];
  let v;
  if ((v = clamp(Math.round(num(st.hp)), -40, 40))) { const o = c.hp; c.hp = clamp(c.hp + v, 0, c.maxHp); if (c.hp !== o) fx.hp = c.hp - o; }
  if (w.energy && (v = clamp(Math.round(num(st.energy)), -60, 60))) { const o = c.en; c.en = clamp(c.en + v, 0, c.maxEn); if (c.en !== o) fx.en = c.en - o; }
  if ((v = Math.round(num(st.money)))) { const o = c.money; c.money = Math.max(0, c.money + v); if (c.money !== o) fx.money = c.money - o; }
  if ((v = clamp(Math.round(num(st.days)), 0, 400))) { a.day += v; fx.days = v; c.hp = Math.min(c.maxHp, c.hp + v); c.en = c.maxEn; }
  if (w.progression) addProgress(a, clamp(num(st.progress), 0, 25) * c.speed * slowOf(a), fx);
  fx.gain = []; fx.lose = [];
  for (const g of arr(st.gain).slice(0, 8)) { const n = typeof g === 'string' ? g : g && g.name; if (n) { const q = Math.max(1, Math.round(num(g.qty)) || 1); addItem(c, n, q, g.note); fx.gain.push(q > 1 ? `${n} x${q}` : String(n)); } }
  for (const g of arr(st.lose).slice(0, 8)) { const n = typeof g === 'string' ? g : g && g.name; if (n && removeItem(c, n, Math.max(1, Math.round(num(g.qty)) || 1))) fx.lose.push(String(n)); }
  fx.skills = [];
  for (const s of arr(st.skills).slice(0, 4)) { const n = String(typeof s === 'string' ? s : (s && s.name) || '').trim().slice(0, 80); if (n && !c.skills.some(x => same(x.name, n))) { c.skills.push({name: n, note: String((s && s.note) || '').slice(0, 160)}); fx.skills.push(n); } }
  fx.add = []; fx.remove = [];
  for (const x of arr(st.add).slice(0, 4)) { const n = String(x || '').trim().slice(0, 80); if (n && !c.conds.some(y => same(y, n))) { c.conds.push(n); fx.add.push(n); } }
  for (const x of arr(st.remove).slice(0, 6)) { const i = c.conds.findIndex(y => same(y, x)); if (i >= 0) { fx.remove.push(c.conds[i]); c.conds.splice(i, 1); } }
  fx.people = arr(st.people).slice(0, 5).map(p => p && upsertRel(a, p)).filter(Boolean).filter(p => p.isNew || p.change || p.bond);
  fx.trackers = [];
  if (st.trackers && typeof st.trackers === 'object') for (const [k, val] of Object.entries(st.trackers)) {
    const t = a.trackers.find(x => same(x.label, k)); if (!t) continue;
    if (t.kind === 'number') { const d = clamp(Math.round(num(val)), -100, 100); if (d) { t.value = num(t.value) + d; fx.trackers.push(`${t.label} ${signed(d)}`); } }
    else { const s = String(val ?? '').trim().slice(0, 140); if (s && !same(s, t.value)) { t.value = s; fx.trackers.push(`${t.label}: ${s}`); } }
  }
  if (typeof st.location === 'string' && st.location.trim() && !same(st.location, a.loc)) { a.loc = st.location.trim().slice(0, 80); fx.loc = a.loc; }
  if (Array.isArray(st.present)) a.present = st.present.map(x => String(x || '').trim().slice(0, 60)).filter(x => x && !same(x, c.name)).slice(0, 10);
  for (const l of arr(st.learned).slice(0, 5)) { if (!l || !l.name || !l.fact) continue; const r = a.rel.find(x => same(x.name, l.name)) || (upsertRel(a, {name: l.name}) && a.rel.find(x => same(x.name, l.name))); if (r) { r.knows = r.knows || []; r.knows.push(String(l.fact).slice(0, 140)); r.knows = r.knows.slice(-8); } }
  fx.revealed = [];
  for (const r of arr(st.revealed).slice(0, 4)) { const f = r && c.fields.find(x => x.secret && same(x.label, r.secret)), to = String((r && r.to) || '').trim().slice(0, 60); if (f && to && !same(to, c.name) && !f.known.some(y => same(y, to))) { f.known.push(to); fx.revealed.push(`${to} learned your ${f.label.toLowerCase()}`); } }
  fx.quests = [];
  for (const q of arr(st.quests).slice(0, 4)) {
    const title = String((q && q.title) || '').trim().slice(0, 100); if (!title) continue;
    const s = /done|complete|success/i.test(q.status) ? 'done' : /fail|abandon/i.test(q.status) ? 'failed' : 'active';
    let x = a.quests.find(y => same(y.title, title));
    if (!x) { if (s !== 'active') continue; x = {id: uid(), title, status: 'active', note: ''}; a.quests.push(x); fx.quests.push(`New: ${title}`); }
    else if (x.status !== s) { x.status = s; fx.quests.push(`${s === 'done' ? 'Done' : s === 'failed' ? 'Failed' : 'Reopened'}: ${title}`); }
    if (q.note) x.note = String(q.note).slice(0, 200);
  }
  fx.cards = [];
  for (const x of arr(st.cards).slice(0, 2)) { const t = String((x && x.title) || '').trim().slice(0, 80); if (t && x.entry && !a.cards.some(y => same(y.title, t))) { a.cards.push({id: uid(), title: t, keys: Array.isArray(x.keys) ? x.keys.join(',') : String(x.keys || ''), entry: String(x.entry).slice(0, 700), voice: String(x.voice || '').slice(0, 160), on: true, always: false, auto: true}); fx.cards.push(t); } }
  if (typeof st.chapter === 'string' && st.chapter.trim() && a.entries.filter(e => e.k === 'narr').length > 1) entry.chapter = st.chapter.trim().slice(0, 80);
  a.opts = a.set.opts ? arr(st.options).map(x => String(x || '').trim().slice(0, 120)).filter(Boolean).slice(0, 3) : [];
  for (const k of Object.keys(fx)) if (Array.isArray(fx[k]) && !fx[k].length) delete fx[k];
}

/* ---------- turns ---------- */
const cleanStream = t => { const i = t.indexOf('<<<'); return (i >= 0 ? t.slice(0, i) : t).trimEnd(); };
function splitCheck(t) {
  const m = t.match(/<<<\s*CHECK\s*(\{[\s\S]*?\})\s*>*/i);
  let check = null;
  if (m) { try { check = JSON.parse(m[1]); } catch (_) {} }
  return {body: cleanStream(t).replace(/\n{3,}/g, '\n\n').trim(), check};
}
function resolveRoll(a, d, check) {
  const stat = a.world.stats.find(s => same(s, check.stat)) || a.world.stats[0], mod = a.char.stats[stat] || 0, dc = clamp(Math.round(num(check.dc)) || 12, 4, 30), total = d + mod;
  return {d, stat, mod, dc, total, out: d === 20 ? 'Triumph' : d === 1 ? 'Disaster' : total >= dc ? 'Success' : total >= dc - 3 ? 'Success at a cost' : 'Failure'};
}
async function runTurn(kind, o = {}) {
  const a = Game.adv;
  if (!a || Game.busy) return;
  Game.busy = true; Game.lastErr = null; Game.ctl = new AbortController();
  UI.busy(true);
  let text = '';
  try {
    const {messages} = buildMessages(a, kind, o);
    const r = await chatStream({messages, model: a.set.model || CFG.model, signal: Game.ctl.signal, onText: (t, thinking) => UI.stream(cleanStream(t), thinking)});
    text = r.text;
  } catch (e) {
    if (e.code === 'cancelled' && e.text && words(e.text) > 25) text = e.text;
    else { Game.busy = false; Game.lastErr = {kind, o, msg: e.code === 'cancelled' ? 'Stopped before the passage was written.' : errMsg(e)}; UI.streamEnd(); UI.busy(false); UI.error(Game.lastErr.msg); UI.refresh(); return; }
  }
  const {body, check} = splitCheck(text), entry = {id: uid(), k: 'narr', text: body, fx: {}};
  if (!body) { Game.busy = false; Game.lastErr = {kind, o, msg: 'The model returned an empty reply.'}; UI.streamEnd(); UI.busy(false); UI.error(Game.lastErr.msg); UI.refresh(); return; }
  if (o.roll && check) entry.roll = resolveRoll(a, o.roll, check);
  a.entries.push(entry); a.turns++;
  UI.streamEnd(); UI.refresh();
  UI.busy(true, 'Updating the records…');
  try { applyBook(a, entry, await chatJSON({messages: bookPrompt(a, entry, o), signal: Game.ctl.signal})); }
  catch (e) { entry.fx = {failed: true}; }
  entry.st = snapState(a); trimSnaps(a);
  await saveAdv(a);
  Game.busy = false; UI.busy(false); UI.refresh();
  maybeSummarize(a);
}
async function rebook(entryId) {
  const a = Game.adv, entry = a && a.entries.find(e => e.id === entryId);
  if (!entry || Game.busy || entry !== a.entries[a.entries.length - 1]) return;
  Game.busy = true; Game.ctl = new AbortController(); UI.busy(true, 'Updating the records…');
  const i = a.entries.indexOf(entry), prev = a.entries[i - 1];
  try { applyBook(a, entry, await chatJSON({messages: bookPrompt(a, entry, prev && prev.k === 'act' ? {entry: prev} : {}), signal: Game.ctl.signal})); entry.st = snapState(a); await saveAdv(a); }
  catch (e) { entry.fx = {failed: true}; UI.note(errMsg(e)); }
  Game.busy = false; UI.busy(false); UI.refresh();
}
function act(mode, text, pick) {
  const a = Game.adv; text = String(text || '').trim();
  if (!a || Game.busy || (!text && mode !== 'cont')) return;
  Game.redo = [];
  const c = a.char, third = a.set.pov === 'third';
  let shown = text;
  if (mode === 'say') shown = `${third ? c.name + ' says' : 'You say'}: "${text.replace(/^["“]|["”]$/g, '')}"`;
  const entry = {id: uid(), k: 'act', mode, text: mode === 'cont' ? 'Continue' : shown, raw: text};
  if (pick) entry.pick = true;
  if (a.set.dice && (mode === 'do' || mode === 'say')) entry.d = d20();
  a.entries.push(entry); a.opts = [];
  UI.refresh();
  return runTurn(mode === 'cont' ? 'cont' : 'act', {entry, roll: entry.d});
}
function lastState(a, beforeIdx) { for (let i = beforeIdx - 1; i >= 0; i--) if (a.entries[i].k === 'narr' && a.entries[i].st) return a.entries[i].st; return beforeIdx <= 0 || !a.entries.slice(0, beforeIdx).some(e => e.k === 'narr') ? a.st0 : null; }
function canUndo(a) { const n = a.entries.map(e => e.k).lastIndexOf('act'); return n >= 0 && !!lastState(a, n); }
function undo() {
  const a = Game.adv; if (!a || Game.busy || !canUndo(a)) return;
  const n = a.entries.map(e => e.k).lastIndexOf('act'), st = lastState(a, n);
  Game.redo.push({entries: a.entries.splice(n), st: snapState(a)});
  restoreState(a, st); Game.lastErr = null;
  saveAdv(a); UI.refresh();
}
function redo() {
  const a = Game.adv, r = Game.redo.pop(); if (!a || Game.busy || !r) return;
  a.entries.push(...r.entries); restoreState(a, r.st);
  saveAdv(a); UI.refresh();
}
function retry() {
  const a = Game.adv; if (!a || Game.busy) return;
  if (Game.lastErr) { const {kind, o} = Game.lastErr; return runTurn(kind, o); }
  const E = a.entries, n = E.length - 1;
  if (n < 0 || E[n].k !== 'narr') return;
  const st = lastState(a, n); if (!st) return UI.note('This passage is too old to rewrite.');
  E.pop(); restoreState(a, st);
  const prev = E[E.length - 1];
  if (!prev || prev.k !== 'act') return runTurn(E.some(e => e.k === 'narr') ? 'cont' : 'open');
  if (prev.d) prev.d = d20();
  UI.refresh();
  return runTurn(prev.mode === 'cont' ? 'cont' : prev.mode === 'skip' ? 'skip' : prev.mode === 'advance' ? 'advance' : 'act', {entry: prev, roll: prev.d, skip: prev.skip, adv: prev.adv});
}
function rewindTo(id) {
  const a = Game.adv, i = a ? a.entries.findIndex(e => e.id === id) : -1;
  if (i < 0 || Game.busy || !a.entries[i].st) return false;
  a.entries.splice(i + 1); restoreState(a, a.entries[i].st); Game.redo = []; Game.lastErr = null;
  saveAdv(a); UI.refresh();
  return true;
}
function skipTime(days, focus) {
  const a = Game.adv; if (!a || Game.busy) return;
  const c = a.char, p = a.world.progression, R = [];
  let gain = 0;
  if (focus === 'train' && p && !atMax(a)) { gain = Math.round(Math.min(100 - c.prog, days * 3 * c.speed * slowOf(a))); }
  a.day += days; c.en = c.maxEn;
  c.hp = Math.min(c.maxHp, c.hp + (focus === 'rest' ? days * 4 : days));
  if (focus === 'rest') { const healed = c.conds.filter(x => /wound|injur|hurt|bruis|strain|poison|exhaust|sick|fever|broken|burn/i.test(x)); if (days >= 3 && healed.length) { c.conds = c.conds.filter(x => !healed.includes(x)); R.push(`recovered from ${healed.join(', ')}`); } }
  const fxs = {};
  if (gain > 0) { addProgress(a, gain, fxs); R.push(`${p.label} progress +${gain}%${fxs.stage ? `, reaching ${fxs.stage}` : ` (now ${Math.round(c.prog)}%)`}`); }
  R.push(`HP ${c.hp}/${c.maxHp}`, `it is now day ${a.day}`);
  const what = focus === 'train' && p ? `${p.verb.toLowerCase()}` : focus === 'rest' ? 'rest and recover' : 'let time pass';
  const third = a.set.pov === 'third';
  const entry = {id: uid(), k: 'act', mode: 'skip', text: `${third ? c.name + ' spends' : 'You spend'} ${days} day${days > 1 ? 's' : ''} to ${what}.`, skip: {text: `${c.name} spent ${days} day${days > 1 ? 's' : ''} to ${what}.`, results: R.join('; '), gain, days}};
  a.entries.push(entry); a.opts = []; Game.redo = [];
  UI.refresh();
  return runTurn('skip', {entry, skip: entry.skip});
}
function advanceDC(a) { return clamp(9 + Math.ceil(a.char.stage * 0.8), 9, 26); }
function tryAdvance() {
  const a = Game.adv; if (!a || Game.busy) return;
  const c = a.char, p = a.world.progression;
  if (!p || atMax(a) || c.prog < 100) return;
  const d = d20(), stat = p.stat || a.world.stats[a.world.stats.length - 1], mod = c.stats[stat] || 0, dc = advanceDC(a), total = d + mod, ok = d === 20 || (d !== 1 && total >= dc), from = stageName(a);
  if (ok) stageUp(a); else { c.prog = 60; c.hp = Math.max(1, c.hp - 3); }
  const third = a.set.pov === 'third';
  const entry = {id: uid(), k: 'act', mode: 'advance', text: `${third ? c.name + ' attempts' : 'You attempt'} to reach ${p.stages[Math.min(c.stage + (ok ? 0 : 1), p.stages.length - 1)]}.`, roll: {d, stat, mod, dc, total, out: ok ? 'Success' : 'Failure'}, adv: {ok, from, to: stageName(a), total, dc}};
  a.entries.push(entry); a.opts = []; Game.redo = [];
  UI.refresh();
  return runTurn('advance', {entry, adv: entry.adv});
}
async function maybeSummarize(a) {
  if (a.summing) return;
  const {windowStart} = buildMessages(a, 'cont');
  if (windowStart - a.sumUpTo < 6) return;
  const chunk = a.entries.slice(a.sumUpTo, windowStart).filter(e => e.k !== 'sys').map(e => e.k === 'narr' ? e.text : actLine(e)).join('\n\n');
  a.summing = true;
  try {
    const t = await chatText({messages: [{role: 'system', content: 'You keep the running memory of an interactive story.'}, {role: 'user', content: `<memory_so_far>\n${a.summary || '(nothing yet)'}\n</memory_so_far>\n<new_events>\n${chunk.slice(0, 60000)}\n</new_events>\n\nRewrite the memory to include the new events, in at most 400 words of plain past-tense prose: what happened, promises and debts, grudges and bonds, secrets and who knows them, unresolved threads. Keep names exact. Drop detail that no longer matters.`}], temp: 0.3});
    if (t && Game.adv === a) { a.summary = t; a.sumUpTo = windowStart; await saveAdv(a); UI.refresh(); }
  } catch (_) {} finally { delete a.summing; }
}
async function askNarrator(q) {
  const a = Game.adv; q = String(q || '').trim();
  if (!a || Game.busy || !q) return;
  Game.busy = true; Game.ctl = new AbortController(); UI.busy(true, 'The narrator is thinking…');
  const recent = a.entries.filter(e => e.k !== 'sys').slice(-6).map(e => e.k === 'narr' ? e.text : actLine(e)).join('\n\n');
  try {
    const t = await chatText({model: a.set.model || CFG.model, signal: Game.ctl.signal, messages: [{role: 'system', content: `You are the narrator and game master of an interactive novel, answering the player out of character. Be brief and concrete. Only reveal what the player's character could know, perceive or reasonably recall; keep hidden plots hidden.\n\nThe world: ${a.world.name}\n${a.world.lore}`},
      {role: 'user', content: `${situation(a, q)}\n<recent_story>\n${recent}\n</recent_story>\n\nThe player's question, out of character: ${q}`}]});
    a.entries.push({id: uid(), k: 'sys', q, text: t || 'No answer.'});
    await saveAdv(a);
  } catch (e) { if (e.code !== 'cancelled') UI.note(errMsg(e)); }
  Game.busy = false; UI.busy(false); UI.refresh();
}
async function writeLook(world, f, signal) {
  return chatText({signal, temp: 0.9, messages: [{role: 'system', content: 'You write short character descriptions for a novel.'}, {role: 'user', content: `Write a physical description of a character in 40 to 60 words, in the second person ("You have..."), for this world: ${world.name} (${world.genre}).\nGender: ${f.sex === 'f' ? 'female' : 'male'}. Age: ${f.age}. Looks: ${(LOOKS[f.looks] || LOOKS.average).label.toLowerCase()}. ${f.detail || ''}\nConcrete features only (face, hair, build, bearing, one telling detail), no clothing catalogue, no personality, no backstory.`}]});
}
async function worldReply(messages, format, signal) {
  const body = {model: CFG.model, messages, stream: false, temperature: 0.9};
  if (format) body.response_format = format;
  const r = await apiFetch('/chat/completions', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)}, signal);
  const j = await r.json(), ch = (j.choices && j.choices[0]) || {}, m = ch.message || {};
  countUsage(j.usage);
  return {text: String(m.content || ''), notes: String(m.reasoning_content || ''), finish: ch.finish_reason || ''};
}
function worldFrom(res) {
  for (const t of [res.text, res.notes]) for (const raw of jsonCandidates(t)) {
    const j = coerceWorld(raw);
    if (j.lore || (j.cards && j.cards.length) || (j.creator && j.creator.length)) return j;
  }
  return null;
}
const WORLD_FIX = 'That reply was not the complete world. Reply again with the whole world as one JSON object that starts with { and contains every key listed in my request: name, genre, blurb, lore, narrator, note, opening, secrets, currency, energy, stats, progression, trackers, names, age, creator, cards and events. Write nothing else.';
async function buildWorld(idea, signal, step = () => {}) {
  const msgs = worldBuilderPrompt(idea), m = CFG.model;
  let res = null, j = null;
  if (!quirk(m, 'noSchema')) {
    step('Asking Grok for the world…');
    try { res = await worldReply(msgs, {type: 'json_schema', json_schema: {name: 'world', strict: true, schema: WORLD_SCHEMA}}, signal); j = worldFrom(res); }
    catch (e) { if (e.status !== 400 || e.code === 'auth') throw e; quirk(m, 'noSchema', true); }
  }
  if (!j) {
    step(res ? 'The reply was incomplete. Asking again…' : 'Asking Grok for the world…');
    res = await worldReply(msgs, null, signal); j = worldFrom(res);
  }
  if (!j) {
    step('Asking Grok to finish the world…');
    const again = await worldReply([...msgs, {role: 'assistant', content: res.text.slice(0, 6000) || '(no reply)'}, {role: 'user', content: WORLD_FIX}], null, signal);
    j = worldFrom(again); res = again;
  }
  if (!j) {
    const t = res.text.replace(/\s+/g, ' ').trim();
    throw new LLMError(`${res.finish === 'length' ? 'Grok\'s reply was cut off before the world was finished.' : 'Grok answered, but the reply did not contain a world the app could read.'} ${t ? `It began: "${t.slice(0, 220)}${t.length > 220 ? '…' : ''}"` : 'The reply was empty.'} (${t.length} characters${res.finish ? `, stop reason: ${res.finish}` : ''})`, 'bad_world');
  }
  const hay = `${j.genre || ''} ${j.name || ''} ${idea}`;
  const w = normWorld(Object.assign(j, {id: 'w' + uid(), builtin: false, art: /xian|cultiv|wuxia|sect|murim|immortal/i.test(hay) ? 'sect' : /city|urban|court|academy|school/i.test(hay) ? 'city' : 'frontier'}));
  w.idea = idea; w.gaps = worldGaps(w);
  return w;
}
function storyText(a) {
  const out = [`# ${a.title}`, ''];
  for (const e of a.entries) {
    if (e.k === 'sys') continue;
    if (e.chapter) out.push(`## ${e.chapter}`, '');
    out.push(e.k === 'narr' ? e.text : `> ${e.text}`, '');
  }
  return out.join('\n');
}
