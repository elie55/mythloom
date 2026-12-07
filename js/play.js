'use strict';
/* Interface, part 2: the play screen (story page, input, and the character, inventory, people, journal and world panels). */
let TAB = 'char', MODE = 'do', stick = true;
const paras = t => String(t || '').split(/\n+/).map(s => s.trim()).filter(Boolean).map(p => `<p>${esc(p)}</p>`).join('');
const chip = (cls, icon, text) => `<span class="chip ${cls}">${icon ? ic(icon) : ''}${esc(text)}</span>`;
const kv = (k, v) => `<div class="kv"><span>${esc(k)}</span><b>${esc(v)}</b></div>`;
const PH = {do: 'What do you do?', say: 'What do you say?', story: 'Describe what happens next, as the author…', ask: 'Ask the narrator a question (it stays out of the story)…'};

function openAdventure(a) {
  a.set = Object.assign({model: '', len: 'med', pov: 'second', tense: 'present', dice: true, opts: true, mem: 'med', voice: 'free'}, a.set || {});
  Game.adv = a; Game.redo = []; Game.lastErr = null; TAB = 'char'; stick = true;
  show('play'); setBg(a.world.art, .5);
  $$('#tabs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === TAB)));
  UI.refresh(); scrollLog();
}
function backToLibrary() { if (Game.busy && Game.ctl) Game.ctl.abort(); Game.adv = null; $('#side').classList.remove('open'); show('library'); setBg('night', .25); renderLibrary(); }
function scrollLog() { const l = $('#log'); l.scrollTop = l.scrollHeight; }
const commit = () => { saveAdv(Game.adv); UI.refresh(); };

UI.refresh = () => { if (!Game.adv) return; renderTop(); renderLog(); renderOpts(); renderControls(); renderPanel(); };
UI.busy = (on, label) => { if (!Game.adv) return; $('#pStatus').textContent = on ? label || 'The narrator is writing…' : ''; renderControls(); if (on && !label) UI.stream('', false); };
UI.stream = (text, thinking) => { const s = $('#stream'); if (!s) return; s.hidden = false; s.classList.toggle('streaming', !!text); s.innerHTML = text ? paras(text) : `<p class="thinking">${thinking ? 'The narrator is thinking…' : 'The narrator is gathering the threads…'}</p>`; if (stick) scrollLog(); };
UI.streamEnd = () => { const s = $('#stream'); if (s) { s.hidden = true; s.innerHTML = ''; } };

function renderTop() { const a = Game.adv; $('#pTitle').textContent = a.title; $('#pMeta').textContent = `Day ${a.day}${a.loc ? ' · ' + a.loc : ''}`; document.title = `${a.title} · ${APP_NAME}`; }
const rollChip = r => `<span class="chip dice">${ic('dice')}${esc(r.stat)} check: ${r.d} ${r.mod < 0 ? '−' : '+'} ${Math.abs(r.mod)} = ${r.total} against ${r.dc} · ${esc(r.out)}</span>`;
function chipsHtml(e, isLast) {
  const fx = e.fx || {}, w = Game.adv.world, c = [];
  if (e.roll) c.push(rollChip(e.roll));
  if (fx.failed) c.push(`<span class="chip bad">The records were not updated${isLast ? ` · <button data-rebook="${e.id}">Try again</button>` : ''}</span>`);
  if (fx.hp) c.push(chip(fx.hp < 0 ? 'bad' : 'good', 'heart', `HP ${signed(fx.hp)}`));
  if (fx.en) c.push(chip('', 'flame', `${w.energy} ${signed(fx.en)}`));
  if (fx.money) c.push(chip(fx.money < 0 ? 'bad' : 'good', 'coin', `${signed(fx.money)} ${w.currency}`));
  if (fx.days) c.push(chip('', 'hourglass', `${fx.days} day${fx.days > 1 ? 's' : ''} pass`));
  if (fx.prog) c.push(chip('good', 'mountain', `${w.progression.label} +${fx.prog}%`));
  if (fx.stage) c.push(chip('good', 'star', `Reached ${fx.stage}`));
  (fx.gain || []).forEach(x => c.push(chip('good', 'pouch', `+ ${x}`)));
  (fx.lose || []).forEach(x => c.push(chip('', 'pouch', `− ${x}`)));
  (fx.skills || []).forEach(x => c.push(chip('good', 'scroll', `Learned ${x}`)));
  (fx.add || []).forEach(x => c.push(chip('bad', '', x)));
  (fx.remove || []).forEach(x => c.push(chip('good', '', `No longer: ${x}`)));
  (fx.people || []).forEach(p => c.push(chip(p.change < 0 ? 'bad' : p.change > 0 ? 'good' : '', 'people', `${p.isNew ? 'Met ' : ''}${p.name}${p.change ? ' ' + signed(p.change) : ''}${p.bond ? ' · ' + p.bond : ''}`)));
  (fx.trackers || []).forEach(x => c.push(chip('', 'star', x)));
  if (fx.loc) c.push(chip('', 'map', fx.loc));
  (fx.revealed || []).forEach(x => c.push(chip('bad', 'mask', x)));
  (fx.quests || []).forEach(x => c.push(chip('', 'scroll', x)));
  (fx.cards || []).forEach(x => c.push(chip('', 'book', `New card: ${x}`)));
  return c.length ? `<div class="ent chips">${c.join('')}</div>` : '';
}
function renderLog() {
  const a = Game.adv, E = a.entries, lastNarr = E.map(e => e.k).lastIndexOf('narr');
  let first = true;
  $('#log').innerHTML = E.map((e, i) => {
    if (e.k === 'act') return `<div class="ent act ${e.mode === 'skip' || e.mode === 'advance' ? e.mode : ''}">${esc(e.text)}${e.roll ? `<div class="chips" style="justify-content:center;margin:.5em 0 0">${rollChip(e.roll)}</div>` : ''}</div>`;
    if (e.k === 'sys') return `<div class="ent sysnote"><b>${esc(e.q)}</b>${esc(e.text)}<div class="tools"><button data-delent="${e.id}">Remove</button></div></div>`;
    const f = first; first = false;
    return `${e.chapter ? `<div class="ent chapter">${esc(e.chapter)}</div>` : ''}<div class="ent narr${f ? ' first' : ''}">${paras(e.text)}<div class="tools"><button data-edit="${e.id}">Edit</button>${i < E.length - 1 && e.st ? `<button data-rewind="${e.id}">Rewind to here</button>` : ''}</div></div>${chipsHtml(e, i === lastNarr && i === E.length - 1)}`;
  }).join('') + '<div class="ent narr" id="stream" hidden></div>';
  const er = Game.lastErr, box = $('#err');
  box.hidden = !(er && er.msg);
  if (er && er.msg) box.innerHTML = `<span class="grow">${esc(er.msg)}</span><button class="gbtn sm" data-retry="1">Try again</button>${er.o && er.o.entry ? '<button class="gbtn sm" data-undoerr="1">Take back my action</button>' : ''}`;
  if (stick) scrollLog();
}
function renderOpts() { const a = Game.adv; $('#opts').innerHTML = Game.lastErr ? '' : !a.entries.length && !Game.busy ? `<button data-begin="1">${ic('play')}<span>Begin the story</span></button>` : (a.opts || []).map((o, i) => `<button data-opt="${i}">${ic(['sword', 'eye', 'say'][i] || 'play')}<span>${esc(o)}</span></button>`).join(''); }
function renderControls() {
  const a = Game.adv; if (!a) return;
  const b = Game.busy, E = a.entries, has = E.some(e => e.k === 'narr'), p = a.world.progression, c = a.char;
  $('#bSend').hidden = b; $('#bStop').hidden = !b; $('#inText').disabled = false;
  $('#bCont').disabled = b || !has || !!Game.lastErr; $('#bTime').disabled = b || !has || !!Game.lastErr;
  $('#bRetry').disabled = b || !(Game.lastErr || (E.length && E[E.length - 1].k === 'narr'));
  $('#bUndo').disabled = b || !canUndo(a); $('#bRedo').disabled = b || !Game.redo.length;
  $('#bTimeL').textContent = p ? `${p.verb} or pass time` : 'Pass time';
  $$('#opts button').forEach(x => { x.disabled = b; });
  $('#inText').placeholder = PH[MODE];
  const rdy = $('#ready'), can = p && p.mode === 'trial' && !atMax(a) && c.prog >= 100 && !b && !Game.lastErr;
  rdy.hidden = !can;
  if (can) { const st = p.stat || a.world.stats[a.world.stats.length - 1]; rdy.innerHTML = `<span class="grow"><b>You are ready.</b> Attempt ${esc(p.stages[c.stage + 1])}: difficulty ${advanceDC(a)}, you add ${signed(c.stats[st] || 0)} (${esc(st)}).</span><button class="pbtn" data-adv="1">${ic('mountain')}Attempt it</button>`; }
}

/* ---------- side panels ---------- */
function tabChar(a) {
  const c = a.char, w = a.world, p = w.progression, pct = (v, m) => clamp(Math.round(100 * v / Math.max(1, m)), 0, 100), pub = c.fields.filter(f => !f.secret), sec = c.fields.filter(f => f.secret);
  return `<div class="who"><div class="portrait" data-portrait="1" title="Click to set a portrait"${c.portrait ? ` style="background-image:url('${c.portrait}')"` : ''}>${c.portrait ? '' : esc((c.name[0] || '?').toUpperCase())}</div>
<div class="grow" style="display:grid;gap:5px"><h3>${esc(c.name)}</h3><span class="hint">${c.sex === 'f' ? 'Woman' : 'Man'}, ${c.age} · ${esc((LOOKS[c.looks] || LOOKS.average).label.toLowerCase())}</span>
${p ? `<div class="kv"><span>${ic('mountain')} ${esc(stageName(a))}</span><b>${atMax(a) ? 'Peak' : Math.round(c.prog) + '%'}</b></div><div class="bar"><i style="width:${atMax(a) ? 100 : c.prog}%"></i></div>` : ''}</div></div>
<div class="box"><div class="kv"><span>${ic('heart')} HP</span><b>${c.hp} / ${c.maxHp}</b></div><div class="bar hp"><i style="width:${pct(c.hp, c.maxHp)}%"></i></div>
${w.energy ? `<div class="kv"><span>${ic('flame')} ${esc(w.energy)}</span><b>${c.en} / ${c.maxEn}</b></div><div class="bar en"><i style="width:${pct(c.en, c.maxEn)}%"></i></div>` : ''}
<div class="stats">${w.stats.map(s => `<div class="stat"><b>${signed(c.stats[s] || 0)}</b>${esc(s)}</div>`).join('')}</div></div>
${a.trackers.length || pub.length ? `<div class="box"><h4>${ic('star')}Standing</h4>${a.trackers.map(t => kv(t.label, t.value)).join('')}${pub.map(f => kv(f.label, f.value === 'Custom' ? f.desc : f.value)).join('')}</div>` : ''}
${sec.length ? `<div class="box"><h4>${ic('mask')}Secrets</h4>${sec.map(f => `<div style="display:grid;gap:4px">${kv(f.label, f.value === 'Custom' ? 'Your own' : f.value)}<p class="hint">${esc(f.desc)}</p><p class="hint">Known by: ${f.known.length ? f.known.map((n, i) => `<span class="pill r">${esc(n)} <button class="x" data-unknow="${f.id}:${i}" aria-label="${esc(n)} no longer knows">×</button></span>`).join(' ') : 'nobody but you'}</p></div>`).join('')}</div>` : ''}
<div class="box"><h4>${ic('skull')}Conditions</h4><div class="row">${c.conds.map((x, i) => `<span class="pill">${esc(x)} <button class="x" data-delcond="${i}" aria-label="Remove ${esc(x)}">×</button></span>`).join('') || '<span class="hint">None.</span>'}</div><div class="row"><input type="text" id="newCond" class="grow" placeholder="Add a condition"><button class="gbtn sm" data-add="cond">Add</button></div></div>
<div class="box"><h4>${ic('eye')}How you look</h4><textarea data-c="look" rows="3" placeholder="Describe your character.">${esc(c.look)}</textarea></div>
<details class="box"><summary>Adjust by hand</summary><div style="display:grid;gap:9px">
<label>Name<input type="text" data-c="name" value="${esc(c.name)}"></label>
<div class="row2"><label>HP<input type="number" data-c="hp" value="${c.hp}"></label>${w.energy ? `<label>${esc(w.energy)}<input type="number" data-c="en" value="${c.en}"></label>` : ''}</div>
${p ? `<label>${esc(p.label)}<select data-c="stage">${p.stages.map((s, i) => `<option value="${i}"${i === c.stage ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select></label><div class="row2"><label>Progress %<input type="number" data-c="prog" value="${Math.round(c.prog)}"></label><label>Growth speed ×<input type="number" step="0.05" data-c="speed" value="${c.speed}"></label></div>` : ''}
<div class="row2">${w.stats.map(s => `<label>${esc(s)}<input type="number" data-stat="${esc(s)}" value="${c.stats[s] || 0}"></label>`).join('')}</div>
${a.trackers.map((t, i) => `<label>${esc(t.label)}<input type="${t.kind === 'number' ? 'number' : 'text'}" data-trk="${i}" value="${esc(t.value)}"></label>`).join('')}</div></details>`;
}
function tabInv(a) {
  const c = a.char;
  return `<div class="box"><h4>${ic('coin')}Money</h4><div class="row"><input type="number" data-c="money" value="${c.money}" style="width:130px"><span>${esc(a.world.currency)}</span></div></div>
<div class="box"><h4>${ic('pouch')}Belongings</h4><div class="list">${c.items.map((x, i) => `<div class="item"><span class="grow">${esc(x.name)}${x.note ? `<br><small>${esc(x.note)}</small>` : ''}</span><b>×${x.qty || 1}</b><button class="x" data-itm="${i}:-1" aria-label="One less">−</button><button class="x" data-itm="${i}:1" aria-label="One more">+</button></div>`).join('') || '<span class="hint">Nothing yet.</span>'}</div>
<div class="row"><input type="text" id="newItem" class="grow" placeholder="Add an item"><button class="gbtn sm" data-add="item">Add</button></div></div>
<div class="box"><h4>${ic('scroll')}Skills and arts</h4><div class="list">${c.skills.map((s, i) => `<div class="item"><span class="grow">${esc(s.name)}${s.note ? `<br><small>${esc(s.note)}</small>` : ''}</span><button class="x" data-delskill="${i}" aria-label="Remove">×</button></div>`).join('') || '<span class="hint">None yet.</span>'}</div>
<div class="row"><input type="text" id="newSkill" class="grow" placeholder="Add a skill, technique or spell"><button class="gbtn sm" data-add="skill">Add</button></div></div>`;
}
function tabPeople(a) {
  const R = [...a.rel].sort((x, y) => (y.bond ? 4 : 0) + Math.abs(y.att) - (x.bond ? 4 : 0) - Math.abs(x.att));
  return `${R.map(r => `<div class="person"><div class="row"><b class="grow">${esc(r.name)}</b>${r.role ? `<span class="pill">${esc(r.role)}</span>` : ''}${r.bond ? `<span class="pill g">${esc(r.bond)}</span>` : ''}${r.secret ? '<span class="pill r">hidden</span>' : ''}</div>
<div class="kv"><span>${attLabel(r.att)}</span><b>${signed(r.att)}</b></div><div class="attbar"><i style="width:${Math.abs(r.att) * 5}%;left:${r.att >= 0 ? 50 : 50 - Math.abs(r.att) * 5}%;background:${r.att >= 0 ? 'var(--jade)' : 'var(--red)'}"></i></div>
${r.note ? `<p class="hint">${esc(r.note)}</p>` : ''}
<details><summary>Edit</summary><div style="display:grid;gap:8px"><div class="row"><button class="gbtn sm" data-att="${r.id}:-1">− Attitude</button><button class="gbtn sm" data-att="${r.id}:1">+ Attitude</button><span class="grow"></span><button class="gbtn sm danger" data-delrel="${r.id}">Remove</button></div>
<div class="row2"><label>Role<input type="text" data-rel="${r.id}:role" value="${esc(r.role)}" placeholder="Rival, mentor, friend…"></label><label>Bond<input type="text" data-rel="${r.id}:bond" value="${esc(r.bond)}" placeholder="Lover, sworn sibling, master…"></label></div>
<label class="tog"><input type="checkbox" data-rel="${r.id}:secret"${r.secret ? ' checked' : ''}>Kept secret</label><label>Note<textarea data-rel="${r.id}:note" rows="2">${esc(r.note)}</textarea></label>
${r.knows && r.knows.length ? `<p class="hint">Knows: ${esc(r.knows.join('; '))}</p>` : ''}</div></details></div>`).join('') || '<p class="hint">People you meet appear here, with how they feel about you. Attitudes run from sworn enemy to devoted.</p>'}
<div class="row"><input type="text" id="newRel" class="grow" placeholder="Add a person"><button class="gbtn sm" data-add="rel">Add</button></div>`;
}
function tabJournal(a) {
  const up = upcoming(a, 150), Q = s => a.quests.filter(q => q.status === s), ch = a.entries.filter(e => e.chapter);
  return `<div class="box"><h4>${ic('hourglass')}Time and place</h4><div class="row2"><label>Day<input type="number" data-a="day" value="${a.day}"></label><label>Location<input type="text" data-a="loc" value="${esc(a.loc)}"></label></div>${a.present.length ? `<p class="hint">In this scene: ${esc(a.present.join(', '))}</p>` : ''}</div>
<div class="box"><h4>${ic('star')}Calendar</h4>${up.map(e => `<div><div class="kv"><span>${esc(e.title)}</span><b>${e.in === 0 ? 'Today' : `Day ${e.day}, in ${e.in}`}</b></div><p class="hint">${esc(e.desc)}</p></div>`).join('') || '<span class="hint">Nothing scheduled soon.</span>'}</div>
<div class="box"><h4>${ic('scroll')}Open threads</h4><div class="list">${Q('active').map(q => `<div class="item"><span class="grow">${esc(q.title)}${q.note ? `<br><small>${esc(q.note)}</small>` : ''}</span><button class="x" data-quest="${q.id}:done" title="Done">✓</button><button class="x" data-quest="${q.id}:failed" title="Failed">✗</button></div>`).join('') || '<span class="hint">Goals, missions and promises appear here.</span>'}</div>
${Q('done').length + Q('failed').length ? `<details><summary>Closed (${Q('done').length + Q('failed').length})</summary><div class="list">${[...Q('done'), ...Q('failed')].map(q => `<div class="item"><span class="grow">${esc(q.title)}</span><span class="pill ${q.status === 'done' ? 'g' : 'r'}">${q.status}</span><button class="x" data-quest="${q.id}:del">×</button></div>`).join('')}</div></details>` : ''}
<div class="row"><input type="text" id="newQuest" class="grow" placeholder="Add a goal"><button class="gbtn sm" data-add="quest">Add</button></div></div>
<div class="box"><h4>${ic('book')}The story so far</h4><textarea data-a="summary" rows="6" placeholder="The narrator's long-term memory. It writes itself as the story grows; you can edit it.">${esc(a.summary)}</textarea>${ch.length ? `<p class="hint">Chapters: ${esc(ch.map(e => e.chapter).join(' · '))}</p>` : ''}</div>
<div class="box"><h4>${ic('quill')}This story</h4><label>Title<input type="text" data-a="title" value="${esc(a.title)}"></label><div class="row"><button class="gbtn sm" data-exp="md">Export as text</button><button class="gbtn sm" data-exp="json">Export story file</button></div><p class="hint">${a.entries.filter(e => e.k === 'narr').reduce((n, e) => n + words(e.text), 0).toLocaleString()} words so far.</p></div>`;
}
function tabWorld(a) {
  const w = a.world, s = a.set, seg = (k, opts) => `<div class="seg">${opts.map(([v, l]) => `<button type="button" data-seg="${k}:${v}" aria-pressed="${s[k] === v}">${l}</button>`).join('')}</div>`;
  return `<div class="box"><h4>${ic('gear')}Story settings</h4><label>Model for this story<input type="text" data-s="model" list="modelList2" value="${esc(s.model)}" placeholder="Default: ${esc(CFG.model)}"></label><datalist id="modelList2">${CFG.models.map(m => `<option value="${esc(m)}">`).join('')}</datalist>
<div class="field"><span>Passage length</span>${seg('len', [['short', 'Short'], ['med', 'Medium'], ['long', 'Long']])}</div>
<div class="field"><span>Point of view</span>${seg('pov', [['second', 'You'], ['third', 'Third person']])}</div><div class="field"><span>Tense</span>${seg('tense', [['present', 'Present'], ['past', 'Past']])}</div>
<div class="field"><span>Your character in conversations</span>${seg('voice', [['free', 'Speaks naturally'], ['strict', 'Only what I write']])}</div>
<div class="field"><span>How much recent story the narrator rereads</span>${seg('mem', [['low', 'Less'], ['med', 'Normal'], ['high', 'More']])}</div>
<label class="tog"><input type="checkbox" data-s="dice"${s.dice ? ' checked' : ''}>Dice checks for risky actions</label><label class="tog"><input type="checkbox" data-s="opts"${s.opts ? ' checked' : ''}>Suggested actions</label></div>
<div class="box"><h4>${ic('pagoda')}${esc(w.name)}</h4><label>World facts<textarea data-w="lore" rows="8">${esc(w.lore)}</textarea></label><label>Narrator notes (tone, how the world treats people, boundaries)<textarea data-w="narrator" rows="4">${esc(w.narrator)}</textarea></label><label>Style note<textarea data-w="note" rows="2">${esc(w.note)}</textarea></label>
<details><summary>Narrator-only secrets (spoilers)</summary><textarea data-w="secrets" rows="5">${esc(w.secrets)}</textarea></details></div>
<div class="box"><h4>${ic('book')}Story cards (${a.cards.length})</h4><p class="hint">A card reaches the narrator when its title or a trigger word comes up in the story.</p>
${a.cards.map(c => `<details class="cardrow"><summary>${esc(c.title)}${c.on ? '' : ' (off)'}${c.auto ? ' · new' : ''}</summary><div style="display:grid;gap:7px"><label>Title<input type="text" data-card="${c.id}:title" value="${esc(c.title)}"></label><label>Trigger words<input type="text" data-card="${c.id}:keys" value="${esc(c.keys)}"></label><label>Text<textarea data-card="${c.id}:entry" rows="4">${esc(c.entry)}</textarea></label><label>Talks like<input type="text" data-card="${c.id}:voice" value="${esc(c.voice || '')}"></label>
<div class="row"><label class="tog"><input type="checkbox" data-card="${c.id}:on"${c.on ? ' checked' : ''}>Active</label><label class="tog"><input type="checkbox" data-card="${c.id}:always"${c.always ? ' checked' : ''}>Always in mind</label><span class="grow"></span><button class="gbtn sm danger" data-delcard="${c.id}">Delete</button></div></div></details>`).join('')}
<div class="row"><button class="gbtn sm" data-add="card">Add a card</button><button class="gbtn sm" data-impcards="1">Import cards</button><button class="gbtn sm" data-exp="cards">Export cards</button></div><p class="hint">Import accepts AI Dungeon story card files.</p></div>`;
}
function renderPanel() {
  const a = Game.adv, p = $('#panel'), same = p.dataset.tab === TAB, open = same ? $$('details', p).map(d => d.open) : [], top = same ? p.scrollTop : 0;
  p.innerHTML = ({char: tabChar, inv: tabInv, people: tabPeople, journal: tabJournal, world: tabWorld}[TAB] || tabChar)(a);
  p.dataset.tab = TAB;
  $$('details', p).forEach((d, i) => { if (open[i]) d.open = true; });
  p.scrollTop = top;
}

/* ---------- events ---------- */
$('#log').addEventListener('scroll', () => { const l = $('#log'); stick = l.scrollHeight - l.scrollTop - l.clientHeight < 80; });
$('#tabs').onclick = ev => { const b = ev.target.closest('[data-tab]'); if (!b) return; TAB = b.dataset.tab; $$('#tabs button').forEach(x => x.setAttribute('aria-selected', String(x === b))); $('#panel').scrollTop = 0; renderPanel(); };
$('#modes').onclick = ev => { const b = ev.target.closest('[data-mode]'); if (!b) return; MODE = b.dataset.mode; $$('#modes button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); renderControls(); $('#inText').focus(); };
$('#bBack').onclick = backToLibrary;
$('#bPanel').onclick = () => $('#side').classList.toggle('open');
$('#bStop').onclick = () => { if (Game.ctl) Game.ctl.abort(); };
$('#bCont').onclick = () => { stick = true; act('cont'); };
$('#bRetry').onclick = () => { stick = true; retry(); };
$('#bUndo').onclick = undo;
$('#bRedo').onclick = redo;
$('#bTime').onclick = openTimeDlg;
$('#opts').onclick = ev => { if (Game.busy) return; stick = true; if (ev.target.closest('[data-begin]')) return runTurn('open'); const b = ev.target.closest('[data-opt]'); if (b) act('do', Game.adv.opts[+b.dataset.opt], true); };
$('#ready').onclick = ev => { if (ev.target.closest('[data-adv]')) { stick = true; tryAdvance(); } };
$('#err').onclick = ev => { if (ev.target.closest('[data-retry]')) retry(); else if (ev.target.closest('[data-undoerr]')) { const a = Game.adv, e = Game.lastErr.o.entry, i = a.entries.indexOf(e); if (i >= 0) a.entries.splice(i, 1); if (e.mode !== 'skip' && e.mode !== 'advance') $('#inText').value = e.mode === 'cont' || e.pick ? '' : e.raw || e.text; Game.lastErr = null; const st = lastState(a, a.entries.length); if (st && (e.mode === 'skip' || e.mode === 'advance')) restoreState(a, st); commit(); } };
function submitInput() {
  const t = $('#inText'), text = t.value.trim();
  if (Game.busy || !Game.adv) return;
  if (Game.lastErr) { toast('Try the last turn again, or take it back, before going on.'); return; }
  stick = true;
  if (MODE === 'ask') { if (!text) return; askNarrator(text); }
  else if (!text) { if (!Game.adv.entries.some(e => e.k === 'narr')) return; act('cont'); }
  else act(MODE, text);
  t.value = ''; t.style.height = '';
}
$('#inForm').addEventListener('submit', ev => { ev.preventDefault(); submitInput(); });
$('#inText').addEventListener('keydown', ev => { if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing) { ev.preventDefault(); submitInput(); } });
$('#inText').addEventListener('input', () => { const t = $('#inText'); t.style.height = ''; t.style.height = Math.min(150, t.scrollHeight) + 'px'; });
$('#log').addEventListener('click', async ev => {
  const b = ev.target.closest('button'), a = Game.adv; if (!b || !a || Game.busy) return;
  const d = b.dataset;
  if (d.rebook) rebook(d.rebook);
  else if (d.delent) { a.entries = a.entries.filter(e => e.id !== d.delent); commit(); }
  else if (d.rewind) { if (await confirmDlg('Rewind the story?', 'Everything after this passage will be removed, and your character returns to how they were then.', 'Rewind')) rewindTo(d.rewind); }
  else if (d.edit) {
    const e = a.entries.find(x => x.id === d.edit); if (!e) return;
    openDlg(`<header><h2 class="goldtext">Edit this passage</h2></header><div class="dlgbody"><textarea id="eText" rows="14" style="font:17px/1.5 var(--serif)">${esc(e.text)}</textarea><p class="hint">The narrator will treat your version as what happened.</p></div><footer><button class="gbtn" data-close>Cancel</button><button class="pbtn" id="eSave">Save</button></footer>`);
    $('#eSave').onclick = () => { const v = $('#eText').value.trim(); if (v) e.text = v; closeDlg(); commit(); };
  }
});
$('#panel').addEventListener('click', async ev => {
  const a = Game.adv, c = a && a.char, b = ev.target.closest('button, [data-portrait]'); if (!b || !a) return;
  const d = b.dataset, val = id => { const i = $('#' + id), v = i ? i.value.trim() : ''; return v; };
  if (d.portrait) { const img = await pickImage(360, 440); if (img) { c.portrait = img; commit(); } return; }
  if (d.seg) { const [k, v] = d.seg.split(':'); a.set[k] = v; }
  else if (d.unknow) { const [id, i] = d.unknow.split(':'), f = c.fields.find(x => x.id === id); if (f) f.known.splice(+i, 1); }
  else if (d.delcond) c.conds.splice(+d.delcond, 1);
  else if (d.itm) { const [i, n] = d.itm.split(':').map(Number), it = c.items[i]; if (it) { it.qty = (it.qty || 1) + n; if (it.qty <= 0) c.items.splice(i, 1); } }
  else if (d.delskill) c.skills.splice(+d.delskill, 1);
  else if (d.att) { const [id, n] = d.att.split(':'), r = a.rel.find(x => x.id === id); if (r) r.att = clamp(r.att + +n, -10, 10); }
  else if (d.delrel) a.rel = a.rel.filter(x => x.id !== d.delrel);
  else if (d.quest) { const [id, s] = d.quest.split(':'); if (s === 'del') a.quests = a.quests.filter(q => q.id !== id); else { const q = a.quests.find(x => x.id === id); if (q) q.status = s; } }
  else if (d.delcard) a.cards = a.cards.filter(x => x.id !== d.delcard);
  else if (d.add === 'cond') { const v = val('newCond'); if (!v) return; c.conds.push(v); }
  else if (d.add === 'item') { const v = val('newItem'); if (!v) return; addItem(c, v); }
  else if (d.add === 'skill') { const v = val('newSkill'); if (!v) return; c.skills.push({name: v, note: ''}); }
  else if (d.add === 'rel') { const v = val('newRel'); if (!v) return; upsertRel(a, {name: v}); }
  else if (d.add === 'quest') { const v = val('newQuest'); if (!v) return; a.quests.push({id: uid(), title: v, status: 'active', note: ''}); }
  else if (d.add === 'card') a.cards.unshift({id: uid(), title: 'New card', keys: '', entry: 'Describe the person, place or thing here.', voice: '', on: true, always: false});
  else if (d.impcards) { const f = await pickFile(); if (!f) return; try { const cs = cardsFromJson(f.text); if (!cs.length) throw 0; let n = 0; for (const x of cs) if (!a.cards.some(y => same(y.title, x.title))) { a.cards.push(Object.assign({id: uid(), on: true, always: false}, x)); n++; } toast(`${n} card${n === 1 ? '' : 's'} added.`); } catch (_) { return toast('No story cards found in that file.'); } }
  else if (d.exp === 'md') return download(`${a.title}.md`, storyText(a), 'text/markdown');
  else if (d.exp === 'json') return download(`${a.title}.story.json`, JSON.stringify(a));
  else if (d.exp === 'cards') return download(`${a.title} story cards.json`, JSON.stringify(a.cards.map(x => ({keys: x.keys, value: x.entry + (x.voice ? ` Talks like: ${x.voice}.` : ''), type: 'custom', title: x.title, description: '', useForCharacterCreation: false})), null, 1));
  else return;
  commit();
});
$('#panel').addEventListener('change', ev => {
  const t = ev.target, a = Game.adv; if (!a) return;
  const c = a.char, d = t.dataset, n = () => Math.round(num(t.value));
  if (d.c) {
    const k = d.c;
    if (k === 'name') c.name = t.value.trim() || c.name;
    else if (k === 'look') c.look = t.value.trim();
    else if (k === 'speed') c.speed = clamp(num(t.value) || 1, 0.1, 5);
    else if (k === 'stage') { c.stage = +t.value; c.prog = Math.min(c.prog, 99); c.maxHp = maxHpOf(c); c.maxEn = maxEnOf(c); }
    else c[k] = n();
    c.hp = clamp(c.hp, 0, c.maxHp); c.en = clamp(c.en, 0, c.maxEn); c.prog = clamp(c.prog, 0, 100); c.money = Math.max(0, c.money);
  } else if (d.stat) c.stats[d.stat] = clamp(n(), -5, 12);
  else if (d.trk != null) { const tr = a.trackers[+d.trk]; tr.value = tr.kind === 'number' ? num(t.value) : t.value.trim(); }
  else if (d.w) a.world[d.w] = t.value.trim();
  else if (d.s) a.set[d.s] = t.type === 'checkbox' ? t.checked : t.value.trim();
  else if (d.a) { if (d.a === 'day') a.day = Math.max(1, n()); else a[d.a] = t.value.trim() || (d.a === 'title' ? a.title : ''); }
  else if (d.rel) { const [id, k] = d.rel.split(':'), r = a.rel.find(x => x.id === id); if (r) r[k] = t.type === 'checkbox' ? t.checked : t.value.trim(); }
  else if (d.card) { const [id, k] = d.card.split(':'), x = a.cards.find(y => y.id === id); if (x) { x[k] = t.type === 'checkbox' ? t.checked : t.value.trim(); delete x.auto; } }
  else return;
  commit();
});
$('#panel').addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.matches('#newCond,#newItem,#newSkill,#newRel,#newQuest')) { ev.preventDefault(); const b = ev.target.parentElement.querySelector('[data-add]'); if (b) b.click(); } });
function openTimeDlg() {
  const a = Game.adv; if (!a || Game.busy) return;
  const p = a.world.progression, c = a.char;
  let days = 7, focus = p && !atMax(a) ? 'train' : 'rest';
  openDlg(`<header><h2 class="goldtext">${p ? esc(p.verb) + ' or pass time' : 'Pass time'}</h2></header><div class="dlgbody"><p class="hint">Skip ahead. The world keeps moving while you are busy.</p>
<div class="field"><span>How long</span><div class="seg" id="tDays">${[1, 3, 7, 30, 90].map(d => `<button type="button" data-v="${d}">${d} day${d > 1 ? 's' : ''}</button>`).join('')}</div></div>
<div class="field"><span>What you do</span><div class="seg" id="tFocus">${p ? `<button type="button" data-v="train">${esc(p.verb)}</button>` : ''}<button type="button" data-v="rest">Rest and heal</button><button type="button" data-v="wait">Just wait</button></div></div>
<p id="tPrev"></p></div><footer><button class="gbtn" data-close>Cancel</button><button class="pbtn" id="tGo">${ic('hourglass')}Skip ahead</button></footer>`, 'narrow');
  const paint = () => {
    $$('#tDays button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.v === days)));
    $$('#tFocus button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === focus)));
    const gain = focus === 'train' && p && !atMax(a) ? Math.round(Math.min(100 - c.prog, days * 3 * c.speed * slowOf(a))) : 0, ev = upcoming(a, days).filter(e => e.in > 0);
    $('#tPrev').textContent = `${focus === 'train' ? (atMax(a) ? 'You are at the highest stage. ' : `About +${gain}% ${p.label} progress. `) : focus === 'rest' ? 'You recover HP and shake off injuries. ' : ''}You come back on day ${a.day + days}.${ev.length ? ` Meanwhile: ${ev.map(e => e.title).join(', ')}.` : ''}`;
  };
  paint();
  $('#tDays').onclick = ev => { const b = ev.target.closest('[data-v]'); if (b) { days = +b.dataset.v; paint(); } };
  $('#tFocus').onclick = ev => { const b = ev.target.closest('[data-v]'); if (b) { focus = b.dataset.v; paint(); } };
  $('#tGo').onclick = () => { closeDlg(); stick = true; skipTime(days, focus); };
}

/* ---------- start ---------- */
(async () => {
  setBg('night', .25);
  await renderLibrary();
  if (!(await DB.persistent())) toast('This browser is not letting the app save to disk. Stories will be lost when the window closes.');
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
})();
