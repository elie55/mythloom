'use strict';
/* Interface, part 1: library, settings, character creation, world editor and the AI world builder. */
const ic = n => `<i class="ic ic-${n}" aria-hidden="true"></i>`;
const COVERS = {sect: 'assets/cover-sect.jpg', city: 'assets/cover-city.jpg', frontier: 'assets/cover-frontier.jpg', night: 'assets/bg-night.jpg'};
const ART_NAMES = {sect: 'Sect among the peaks', city: 'Moonlit city', frontier: 'Frontier keep', night: 'Night mountains'};
const artUrl = k => String(k || '').startsWith('data:') ? k : COVERS[k] || COVERS.night;
let WORLDS = [], toastT = 0, CR = null, WE = null, buildCtl = null;
function setBg(k, veil) { const b = $('#bg'); b.style.backgroundImage = `url("${artUrl(k)}")`; b.style.setProperty('--veil', veil); }
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3600); }
UI.note = toast;
function openDlg(html, cls = '') { const d = $('#dlg'); d.className = 'dlg framed ' + cls; d.innerHTML = html; $('#modal').hidden = false; d.scrollTop = 0; }
function closeDlg() { if (buildCtl) { buildCtl.abort(); buildCtl = null; } $('#modal').hidden = true; $('#dlg').innerHTML = ''; CR = WE = null; }
function confirmDlg(title, text, yes = 'Delete') {
  return new Promise(res => {
    openDlg(`<header><h2 class="goldtext">${esc(title)}</h2></header><div class="dlgbody"><p>${esc(text)}</p></div><footer><button class="gbtn" id="cNo">Cancel</button><button class="pbtn" id="cYes">${esc(yes)}</button></footer>`, 'narrow');
    $('#cNo').onclick = () => { closeDlg(); res(false); };
    $('#cYes').onclick = () => { closeDlg(); res(true); };
  });
}
function show(id) { for (const s of ['library', 'play']) $('#' + s).hidden = s !== id; }
function pickImage(maxW, maxH) {
  return new Promise(res => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*';
    i.onchange = () => {
      const f = i.files[0]; if (!f) return res(null);
      const img = new Image();
      img.onload = () => { const s = Math.min(1, maxW / img.width, maxH / img.height), c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(img.src); res(c.toDataURL('image/jpeg', 0.85)); };
      img.onerror = () => res(null);
      img.src = URL.createObjectURL(f);
    };
    i.click();
  });
}
const fxLabel = (fx, w) => String(fx || '').split(';').map(s => s.trim()).filter(Boolean).map(t => {
  let m;
  if ((m = t.match(/^money\s+(-?\d+)/i))) return `${m[1]} ${w.currency}`;
  if ((m = t.match(/^speed\s+([\d.]+)/i))) return `growth ×${m[1]}`;
  if ((m = t.match(/^stage\s+(\d+)/i))) return w.progression ? `starts at ${w.progression.stages[+m[1] - 1] || 'a higher stage'}` : '';
  if ((m = t.match(/^(?:item|skill)\s+([^|]+)/i))) return m[1].trim();
  if (/^set\s/i.test(t)) return t.replace(/^set\s+/i, '').replace(/\s*=\s*/, ': ');
  return t;
}).filter(Boolean).join(' · ');

/* ---------- library ---------- */
function advCard(a) {
  const last = [...a.entries].reverse().find(e => e.k === 'narr');
  return `<article class="card framed small"><div class="cover" style="background-image:url('${artUrl(a.world.art)}')"><span class="tag">${esc(a.world.name)}</span></div><div class="body"><h3>${esc(a.title)}</h3>
<div class="meta">${esc(a.char.name)}${a.world.progression ? ' · ' + esc(stageName(a)) : ''} · Day ${a.day} · ${ago(a.updated)}</div><p>${esc(last ? last.text.slice(0, 140).trim() + '…' : 'Not begun yet.')}</p>
<div class="row"><button class="pbtn" data-open="${a.id}">${ic('play')}Continue</button><span class="grow"></span><button class="gbtn sm" data-expadv="${a.id}">Export</button><button class="gbtn sm danger" data-deladv="${a.id}">Delete</button></div></div></article>`;
}
function worldCard(w) {
  return `<article class="card framed small"><div class="cover" style="background-image:url('${artUrl(w.art)}')"><span class="tag">${esc(w.genre)}</span></div><div class="body"><h3>${esc(w.name)}</h3><p>${esc(w.blurb || 'A world of your own.')}</p>
<div class="row"><button class="pbtn" data-new="${w.id}">${ic('quill')}New story</button><span class="grow"></span><button class="gbtn sm" data-editw="${w.id}">${w.builtin ? 'Customize' : 'Edit'}</button>${w.builtin ? '' : `<button class="gbtn sm" data-expw="${w.id}">Export</button><button class="gbtn sm danger" data-delw="${w.id}">Delete</button>`}</div></div></article>`;
}
async function renderLibrary() {
  const [advs, custom] = await Promise.all([DB.all('adventures'), DB.all('worlds')]);
  WORLDS = [...BUILTIN(), ...(custom || [])].map(normWorld);
  $('#keyBanner').hidden = !!CFG.key;
  const A = (advs || []).sort((x, y) => y.updated - x.updated);
  $('#advList').innerHTML = (A.length ? A.map(advCard).join('') : '<p class="empty">No stories yet. Choose a world below, create your character and begin.</p>');
  $('#worldList').innerHTML = WORLDS.map(worldCard).join('') + `<article class="card new framed small">${ic('quill')}<h3>Build a world with AI</h3><p class="hint">Describe the novel you want in a few lines. Grok designs the world, its powers, people and character options, and you can edit everything.</p><button class="pbtn" data-do="build">Describe your world</button><div class="row" style="justify-content:center"><button class="gbtn sm" data-do="blank">Start from a blank world</button><button class="gbtn sm" data-do="importw">Import a world</button><button class="gbtn sm" data-do="importadv">Import a story</button></div></article>`;
}
$('#library').addEventListener('click', async ev => {
  const b = ev.target.closest('button'); if (!b) return;
  const d = b.dataset, W = id => WORLDS.find(w => w.id === id);
  if (d.do === 'settings' || b.id === 'bSettings') openSettings();
  else if (d.do === 'build') openBuilder();
  else if (d.do === 'blank') openWorldEditor(normWorld({}), true);
  else if (d.do === 'importw') {
    const f = await pickFile(); if (!f) return;
    try { const j = JSON.parse(f.text), w = normWorld(Object.assign(j.world || j, {id: 'w' + uid(), builtin: false})); if (!w.lore && !w.cards.length) throw 0; await DB.put('worlds', w); toast(`Imported ${w.name}.`); renderLibrary(); } catch (_) { toast('That file is not a world.'); }
  } else if (d.do === 'importadv') {
    const f = await pickFile(); if (!f) return;
    try { const a = JSON.parse(f.text); if (!a.world || !a.char || !Array.isArray(a.entries)) throw 0; a.id = 'a' + uid(); a.updated = Date.now(); await DB.put('adventures', a); toast('Story imported.'); renderLibrary(); } catch (_) { toast('That file is not a story.'); }
  } else if (d.open) { const a = await DB.get('adventures', d.open); if (a) openAdventure(a); }
  else if (d.expadv) { const a = await DB.get('adventures', d.expadv); if (a) download(`${a.title}.story.json`, JSON.stringify(a)); }
  else if (d.deladv) { if (await confirmDlg('Delete this story?', 'The whole story and its character will be removed from this computer.')) { await DB.del('adventures', d.deladv); renderLibrary(); } }
  else if (d.new) { if (!CFG.key) { toast('Add your Grok API key first.'); return openSettings(); } openCreator(W(d.new)); }
  else if (d.editw) { const w = clone(W(d.editw)); if (w.builtin) { w.id = 'w' + uid(); w.builtin = false; w.name += ' (my version)'; openWorldEditor(w, true); } else openWorldEditor(w, false); }
  else if (d.expw) download(`${W(d.expw).name}.world.json`, JSON.stringify(W(d.expw), null, 1));
  else if (d.delw) { if (await confirmDlg('Delete this world?', 'Stories already begun in it keep working.')) { await DB.del('worlds', d.delw); renderLibrary(); } }
});
$('#modal').addEventListener('click', ev => { if (ev.target.closest('[data-close]')) closeDlg(); });
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && !$('#modal').hidden && !CR && !WE) closeDlg(); });

/* ---------- settings ---------- */
function openSettings() {
  const dl = () => `<datalist id="modelList">${CFG.models.map(m => `<option value="${esc(m)}">`).join('')}</datalist>`;
  openDlg(`<header><h2 class="goldtext">Settings</h2></header><div class="dlgbody">
<fieldset><legend>Grok API</legend>
<label>API key<span class="row"><input id="sKey" type="password" class="grow" value="${esc(CFG.key)}" placeholder="xai-…" autocomplete="off" spellcheck="false"><button type="button" class="gbtn sm" id="sShow">Show</button></span></label>
<p class="hint">Create a key at console.x.ai. It is saved only in this app's storage on this computer and sent only to the API address below.</p>
<div class="row"><button type="button" class="gbtn" id="sTest">Check key and load models</button><span id="sOut" class="hint" aria-live="polite"></span></div>
<div class="row2"><label>Story model<input id="sModel" type="text" list="modelList" value="${esc(CFG.model)}"></label><label>Records model (bookkeeping, summaries)<input id="sUtil" type="text" list="modelList" value="${esc(CFG.util)}" placeholder="Same as the story model"></label></div>
<span id="sDl">${dl()}</span>
<div class="row2"><label>Reasoning effort<select id="sEffort">${[['', 'Model default'], ['low', 'Low (faster)'], ['medium', 'Medium'], ['high', 'High (slower, more careful)']].map(([v, l]) => `<option value="${v}"${CFG.effort === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
<label><span>Creativity: <b id="sTempV">${CFG.temp}</b></span><input type="range" id="sTemp" min="0.3" max="1" step="0.05" value="${CFG.temp}"></label></div>
<details><summary>Advanced</summary><label>API address<input id="sBase" type="text" value="${esc(CFG.base)}"></label><p class="hint">Any OpenAI-compatible address works, such as a local model server.</p></details></fieldset>
<fieldset><legend>Reading</legend><div class="row2"><div class="field"><span>Story text</span><div class="seg" id="sWeight">${[['regular', 'Regular'], ['medium', 'Medium'], ['bold', 'Bold']].map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${CFG.read.weight === v}">${l}</button>`).join('')}</div></div>
<label><span>Text size: <b id="sSizeV">${CFG.read.size}</b></span><input type="range" id="sSize" min="16" max="26" step="1" value="${CFG.read.size}"></label></div></fieldset>
<fieldset><legend>Your data</legend><p class="hint">Stories and worlds are saved in this app's own storage on this computer. Export a backup now and then, or before moving to another browser or computer.</p>
<div class="row"><button type="button" class="gbtn" id="sBackup">Export backup</button><button type="button" class="gbtn" id="sRestore">Import backup</button></div>
<p class="hint">Tokens used so far: ${CFG.tokens.inp.toLocaleString()} in, ${CFG.tokens.out.toLocaleString()} out${CFG.lastUsage ? ` (last call: ${CFG.lastUsage.inp.toLocaleString()} in, ${CFG.lastUsage.out.toLocaleString()} out)` : ''}.</p></fieldset>
</div><footer><button class="gbtn" data-close>Cancel</button><button class="pbtn" id="sSave">Save</button></footer>`, 'narrow');
  $('#sShow').onclick = () => { const k = $('#sKey'); k.type = k.type === 'password' ? 'text' : 'password'; $('#sShow').textContent = k.type === 'password' ? 'Show' : 'Hide'; };
  $('#sTemp').oninput = () => { $('#sTempV').textContent = $('#sTemp').value; };
  $('#sWeight').onclick = ev => { const b = ev.target.closest('[data-v]'); if (!b) return; CFG.read.weight = b.dataset.v; $$('#sWeight button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); applyReading(); saveCfg(); };
  $('#sSize').oninput = () => { CFG.read.size = +$('#sSize').value; $('#sSizeV').textContent = CFG.read.size; applyReading(); saveCfg(); };
  const read = () => { CFG.key = $('#sKey').value.trim(); CFG.base = $('#sBase').value.trim() || 'https://api.x.ai/v1'; };
  $('#sTest').onclick = async () => {
    const old = {key: CFG.key, base: CFG.base}; read();
    $('#sOut').textContent = 'Checking…';
    try { const m = await listModels(); $('#sOut').textContent = `The key works. ${m.length} models available.`; $('#sDl').innerHTML = dl(); if (m.length && !m.includes($('#sModel').value.trim())) $('#sOut').textContent += ` "${$('#sModel').value.trim()}" is not among them: choose one from the list.`; }
    catch (e) { $('#sOut').textContent = errMsg(e); Object.assign(CFG, old); }
  };
  $('#sSave').onclick = () => { read(); CFG.model = $('#sModel').value.trim() || 'grok-4.7'; CFG.util = $('#sUtil').value.trim(); CFG.effort = $('#sEffort').value; CFG.temp = clamp(num($('#sTemp').value) || 0.9, 0, 2); saveCfg(); closeDlg(); toast('Settings saved.'); if (!$('#library').hidden) renderLibrary(); };
  $('#sBackup').onclick = async () => download(`mythloom-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({app: 'mythloom', version: 1, adventures: await DB.all('adventures'), worlds: await DB.all('worlds')}));
  $('#sRestore').onclick = async () => {
    const f = await pickFile(); if (!f) return;
    try { const j = JSON.parse(f.text); if (j.app !== 'mythloom') throw 0; for (const a of j.adventures || []) await DB.put('adventures', a); for (const w of j.worlds || []) await DB.put('worlds', w); toast(`Restored ${(j.adventures || []).length} stories and ${(j.worlds || []).length} worlds.`); closeDlg(); renderLibrary(); }
    catch (_) { toast('That file is not a Mythloom backup.'); }
  };
}
$('#bSettings2').onclick = openSettings;

/* ---------- character creation ---------- */
function defaultOpt(f) {
  if (f.secret || !f.options.length) return 0;
  const sp = f.options.map(o => { const m = String(o.fx).match(/speed\s+([\d.]+)/i); return m ? parseFloat(m[1]) : null; });
  if (sp.some(x => x != null)) { let best = 0; sp.forEach((x, i) => { if (x != null && Math.abs(x - 1) < Math.abs((sp[best] ?? 9) - 1)) best = i; }); return best; }
  return 0;
}
function openCreator(world) {
  let sex = 'f'; try { sex = localStorage.getItem('mythloom.sex') === 'm' ? 'm' : 'f'; } catch (_) {}
  const [amin, amax, adef] = world.age;
  CR = {world, sex, age: adef, looks: 'average', nameAuto: true, pov: 'second', vars: rollVars(world), sel: Object.fromEntries(world.creator.map(f => [f.id, defaultOpt(f)]))};
  const V = t => fillVars(t, CR.vars);
  const fld = f => !f.options.length ? `<label>${esc(f.label)}<input type="text" data-free="${f.id}" placeholder="${esc(f.hint)}"></label>` :
    `<fieldset data-fld="${f.id}"><legend>${esc(f.label)}${f.secret ? ' · secret' : ''}</legend>${f.hint ? `<span class="hint">${esc(f.hint)}</span>` : ''}<div class="optgrid">${f.options.map((o, i) => `<button type="button" class="opt" data-o="${i}" aria-pressed="${CR.sel[f.id] === i}"><b>${esc(o.label)}</b>${o.desc ? `<span>${esc(V(o.desc).length > 150 ? V(o.desc).slice(0, 148) + '…' : V(o.desc))}</span>` : ''}${o.fx ? `<em>${esc(fxLabel(V(o.fx), world))}</em>` : ''}</button>`).join('')}${f.custom ? `<button type="button" class="opt" data-o="custom" aria-pressed="false"><b>Write your own</b><span>Describe it in your own words.</span></button>` : ''}</div>${f.custom ? `<textarea data-custom="${f.id}" rows="3" hidden placeholder="What is it, what can it do, and what are its limits?"></textarea>` : ''}</fieldset>`;
  openDlg(`<div class="dlgart" style="background-image:url('${artUrl(world.art)}')"></div><header><h2 class="goldtext">Create your character</h2><span class="pill">${esc(world.name)}${CR.vars.sect ? ' · ' + esc(CR.vars.sect) : ''}</span></header><div class="dlgbody">
<div class="row2"><div class="field"><span>Gender</span><div class="seg" id="crSex"><button type="button" data-v="m">Male</button><button type="button" data-v="f">Female</button></div></div>
<label><span>Age: <b id="crAgeV">${adef}</b></span><input type="range" id="crAge" min="${amin}" max="${amax}" value="${adef}"></label></div>
<div class="field"><span>Name</span><div class="row"><input id="crName" type="text" class="grow"><button type="button" class="gbtn" id="crRand">${ic('dice')}Random</button></div></div>
<div class="field"><span>Appearance</span><div class="seg" id="crLooks">${Object.entries(LOOKS).map(([k, v]) => `<button type="button" data-v="${k}">${v.label}</button>`).join('')}</div><span class="hint" id="crLooksH"></span></div>
<div class="field"><span>How you look</span><textarea id="crLook" rows="2" placeholder="Describe your character, or let Grok write it. Left empty, the narrator imagines it."></textarea><div class="row"><button type="button" class="gbtn sm" id="crLookGen">${ic('quill')}Write it for me</button><span class="hint" id="crLookN"></span></div></div>
${world.creator.map(fld).join('')}
<label>Your past (optional)<textarea id="crBio" rows="2" placeholder="A few lines about who you were before the story begins."></textarea></label>
<label>Notes for this story (optional)<textarea id="crPremise" rows="2" placeholder="A goal, a grudge, someone you are looking for, the tone you want…"></textarea></label>
<fieldset><legend>Story options</legend><div class="row"><div class="seg" id="crPov"><button type="button" data-v="second">“You walk in…”</button><button type="button" data-v="third">“She walks in…”</button></div>
<label class="tog"><input type="checkbox" id="crDice" checked>Dice checks</label><label class="tog"><input type="checkbox" id="crOpts" checked>Suggested actions</label></div>
<label>Story title (optional)<input id="crTitle" type="text" placeholder="Named after your character and world"></label></fieldset>
</div><footer><button class="gbtn" data-close>Cancel</button><button class="pbtn" id="crGo">Begin the story</button></footer>`);
  const paint = () => {
    $$('#crSex button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === CR.sex)));
    $$('#crLooks button').forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.v === CR.looks)); if (b.dataset.v === 'beautiful') b.textContent = CR.sex === 'm' ? 'Handsome' : 'Beautiful'; });
    $$('#crPov button').forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.v === CR.pov)); if (b.dataset.v === 'third') b.textContent = CR.sex === 'm' ? '“He walks in…”' : '“She walks in…”'; });
    $('#crLooksH').textContent = cap1(LOOKS[CR.looks].seen.split(':').slice(1).join(':').trim() || LOOKS[CR.looks].seen);
  };
  $('#crName').value = genName(world, CR.sex); paint();
  $('#crSex').onclick = ev => { const b = ev.target.closest('[data-v]'); if (!b) return; CR.sex = b.dataset.v; if (CR.nameAuto) $('#crName').value = genName(world, CR.sex); paint(); };
  $('#crLooks').onclick = ev => { const b = ev.target.closest('[data-v]'); if (b) { CR.looks = b.dataset.v; paint(); } };
  $('#crPov').onclick = ev => { const b = ev.target.closest('[data-v]'); if (b) { CR.pov = b.dataset.v; paint(); } };
  $('#crAge').oninput = () => { CR.age = +$('#crAge').value; $('#crAgeV').textContent = CR.age; };
  $('#crName').oninput = () => { CR.nameAuto = false; };
  $('#crRand').onclick = () => { $('#crName').value = genName(world, CR.sex); CR.nameAuto = true; };
  $('#crLookGen').onclick = async () => {
    const b = $('#crLookGen'); b.disabled = true; $('#crLookN').textContent = 'Writing…';
    try { $('#crLook').value = await writeLook(world, {sex: CR.sex, age: CR.age, looks: CR.looks, detail: $('#crBio').value.trim()}); $('#crLookN').textContent = ''; }
    catch (e) { if ($('#crLookN')) $('#crLookN').textContent = errMsg(e); }
    if ($('#crLookGen')) b.disabled = false;
  };
  $('#dlg').onclick = ev => {
    const o = ev.target.closest('.opt'); if (!o || !CR) return;
    const fs = o.closest('[data-fld]'), id = fs.dataset.fld, v = o.dataset.o === 'custom' ? 'custom' : +o.dataset.o;
    CR.sel[id] = v;
    $$('.opt', fs).forEach(x => x.setAttribute('aria-pressed', String(x === o)));
    const ta = fs.querySelector('[data-custom]'); if (ta) { ta.hidden = v !== 'custom'; if (v === 'custom') ta.focus(); }
  };
  $('#crGo').onclick = async () => {
    const answers = {};
    for (const f of world.creator) {
      if (!f.options.length) { const t = $(`[data-free="${f.id}"]`).value.trim(); if (t) answers[f.id] = {label: t, custom: true, desc: ''}; continue; }
      const s = CR.sel[f.id];
      if (s === 'custom') { const t = $(`[data-custom="${f.id}"]`).value.trim(); if (t) answers[f.id] = {label: 'Custom', custom: true, desc: t}; }
      else answers[f.id] = {label: f.options[s].label};
    }
    const a = newAdventure(world, {name: $('#crName').value.trim() || genName(world, CR.sex), sex: CR.sex, age: CR.age, looks: CR.looks, look: $('#crLook').value.trim(), bio: $('#crBio').value.trim(), premise: $('#crPremise').value.trim(), title: $('#crTitle').value.trim(), pov: CR.pov, dice: $('#crDice').checked, opts: $('#crOpts').checked, answers, vars: CR.vars});
    try { localStorage.setItem('mythloom.sex', CR.sex); } catch (_) {}
    $('#dlg').onclick = null; closeDlg();
    await saveAdv(a);
    openAdventure(a);
    runTurn('open');
  };
}

/* ---------- world editor ---------- */
const creatorToText = w => w.creator.map(f => `# ${f.label}${f.secret || f.custom ? ` (${[f.secret && 'secret', f.custom && 'custom'].filter(Boolean).join(', ')})` : ''}${f.hint ? ' | ' + f.hint : ''}\n` + f.options.map(o => `- ${o.label}${o.desc || o.fx ? ' | ' + o.desc : ''}${o.fx ? ' | ' + o.fx : ''}`).join('\n')).join('\n\n');
function textToCreator(t) {
  const out = []; let cur = null;
  for (const raw of String(t).split('\n')) {
    const l = raw.trim(); if (!l) continue;
    if (l.startsWith('#')) {
      const parts = l.replace(/^#+\s*/, '').split('|'); let label = parts[0].trim(), flags = '';
      const m = label.match(/^(.*?)\s*\(([^)]*)\)$/); if (m && /secret|custom/i.test(m[2])) { label = m[1].trim(); flags = m[2].toLowerCase(); }
      cur = {id: 'f' + out.length + label.toLowerCase().replace(/\W+/g, ''), label, hint: parts.slice(1).join('|').trim(), secret: flags.includes('secret'), custom: flags.includes('custom'), options: []}; out.push(cur);
    } else if (cur) { const p = l.replace(/^[-*]\s*/, '').split('|'); cur.options.push({label: p[0].trim(), desc: (p[1] || '').trim(), fx: p.slice(2).join('|').trim()}); }
  }
  return out;
}
const cardsToText = cards => cards.map(c => `## ${c.title}${c.keys ? ' | ' + c.keys : ''}\n${c.entry}${c.voice ? '\n~ ' + c.voice : ''}`).join('\n\n');
function textToCards(t) {
  return String(t).split(/^##\s*/m).map(s => s.trim()).filter(Boolean).map(b => {
    const L = b.split('\n'), [title, ...k] = L[0].split('|'), body = L.slice(1).map(x => x.trim()).filter(Boolean), vi = body.findIndex(x => x.startsWith('~'));
    return {title: title.trim(), keys: k.join('|').trim(), entry: (vi >= 0 ? body.slice(0, vi) : body).join(' '), voice: vi >= 0 ? body[vi].replace(/^~\s*(talks like:)?\s*/i, '') : ''};
  }).filter(c => c.title && c.entry);
}
function openWorldEditor(w, isNew) {
  WE = {w, isNew};
  const p = w.progression || {label: 'Level', verb: 'Train', mode: 'auto', stat: '', stages: []}, N = w.names || {style: 'given-first', sur: [], m: [], f: []};
  const T = (id, label, val, rows, hint) => `<label>${label}<textarea id="${id}" rows="${rows}">${esc(val)}</textarea>${hint ? `<span class="hint">${hint}</span>` : ''}</label>`;
  const I = (id, label, val, ph = '') => `<label>${label}<input id="${id}" type="text" value="${esc(val)}" placeholder="${esc(ph)}"></label>`;
  openDlg(`<header><h2 class="goldtext">${isNew ? 'New world' : 'Edit world'}</h2></header><div class="dlgbody">
${w.idea ? `<p class="hint">Built from your description. Read it through and change anything you like before saving.${w.gaps && w.gaps.length ? ` Grok left these parts empty: ${esc(w.gaps.join(', '))}. Fill them in, or cancel and build again.` : ''}</p>` : ''}
<fieldset><legend>Basics</legend><div class="row2">${I('wName', 'Name', w.name)}${I('wGenre', 'Genre', w.genre)}</div>${T('wBlurb', 'Pitch shown in the library', w.blurb, 2)}
<div class="row"><label class="grow">Cover and background<select id="wArt">${Object.entries(ART_NAMES).map(([k, v]) => `<option value="${k}"${w.art === k ? ' selected' : ''}>${v}</option>`).join('')}${String(w.art).startsWith('data:') ? '<option value="custom" selected>Your own image</option>' : ''}</select></label><button type="button" class="gbtn" id="wArtUp" style="align-self:flex-end">Use your own image…</button></div></fieldset>
<fieldset><legend>The world</legend>${T('wLore', 'World facts (always in the narrator\'s mind)', w.lore, 9, 'Setting, powers, how magic or cultivation works, ranks, money and prices, social rules.')}
${T('wNarr', 'Narrator notes', w.narrator, 4, 'Tone, how this world treats people, what drives events, and any content boundaries you want.')}${T('wNote', 'Style note', w.note, 2)}${T('wOpen', 'Opening scene', w.opening, 3, 'How the first scene should begin.')}${T('wSecrets', 'Narrator-only secrets', w.secrets, 3, 'Hidden truths to surface slowly. The player\'s character does not know them.')}</fieldset>
<fieldset><legend>Systems</legend><div class="row2">${I('wCur', 'Money (plural)', w.currency, 'gold coins')}${I('wEnergy', 'Energy pool (empty for none)', w.energy, 'Mana, Qi, Stamina…')}</div>
${I('wStats', 'Attributes for dice checks (comma-separated)', w.stats.join(', '))}
<div class="row2">${I('wAge', 'Starting age: minimum, maximum, default', w.age.join(', '))}${I('wPLabel', 'Growth track (empty for none)', w.progression ? p.label : '', 'Cultivation, Level, Rank…')}</div>
<div class="row2">${I('wPVerb', 'Verb for training it', p.verb)}<label>Advancing<select id="wPMode"><option value="auto"${p.mode === 'auto' ? ' selected' : ''}>Happens when progress is full</option><option value="trial"${p.mode === 'trial' ? ' selected' : ''}>A risky breakthrough (dice roll)</option></select></label></div>
${I('wPStat', 'Attribute that governs breakthroughs', p.stat)}${T('wStages', 'Stages, lowest first (one per line)', p.stages.join('\n'), 6)}
${T('wTrackers', 'Extra things to track (one per line: Label = starting value)', w.trackers.map(t => `${t.label} = ${t.value}`).join('\n'), 3, 'A number tracks a score such as fame; text tracks a status such as a rank.')}</fieldset>
<fieldset><legend>Character creation</legend>${T('wCreator', 'Questions and options', creatorToText(w), 12, 'A line starting with # is a question: "# Label (secret, custom) | hint". Lines starting with - are its options: "- Label | how the world treats it | effects". A question without options is a free-text answer. Effects: money 40; Body +1; stage 2; speed 1.3; hp +3; item Name; skill Name | note; set Tracker = value.')}
<details><summary>Name generator</summary><div style="display:grid;gap:10px"><label>Order<select id="wNStyle"><option value="given-first"${N.style !== 'family-first' ? ' selected' : ''}>Given name first</option><option value="family-first"${N.style === 'family-first' ? ' selected' : ''}>Family name first</option></select></label>${T('wNSur', 'Family names (comma-separated)', (N.sur || []).join(', '), 2)}${T('wNM', 'Male given names', (N.m || []).join(', '), 2)}${T('wNF', 'Female given names', (N.f || []).join(', '), 2)}</div></details></fieldset>
<fieldset><legend>Story cards and calendar</legend>${T('wCards', 'Story cards', cardsToText(w.cards), 12, 'Each card starts with "## Title | trigger words", then its text, then optionally "~ how they talk". A card reaches the narrator when its title or a trigger word comes up.')}
${T('wEvents', 'Scheduled events (one per line: day | repeat every N days or 0 | title | description)', w.events.map(e => `${e.day} | ${e.every} | ${e.title} | ${e.desc}`).join('\n'), 5)}
<details><summary>Random names and places (advanced)</summary>${T('wVars', 'Placeholders as JSON', JSON.stringify({vars: w.vars, pools: w.pools}, null, 1), 6, 'Text in {braces} is replaced when a story begins: "#pool" draws from a pool, "@m" or "@f" generates a name.')}</details></fieldset>
</div><footer><button class="gbtn" data-close>Cancel</button><button class="pbtn" id="wSave">Save world</button></footer>`);
  $('#wArtUp').onclick = async () => { const d = await pickImage(1600, 1000); if (d && WE) { WE.art = d; toast('Image set.'); } };
  $('#wSave').onclick = async () => {
    const v = id => $('#' + id).value.trim(), list = id => v(id).split(',').map(s => s.trim()).filter(Boolean);
    let vp = {vars: w.vars, pools: w.pools};
    try { vp = JSON.parse(v('wVars') || '{}'); } catch (_) { return toast('The placeholders are not valid JSON.'); }
    const names = {style: v('wNStyle'), sur: list('wNSur'), m: list('wNM'), f: list('wNF')};
    const nw = normWorld({id: w.id, builtin: false, idea: w.idea, name: v('wName'), genre: v('wGenre'), blurb: v('wBlurb'), art: WE.art || ($('#wArt').value === 'custom' ? w.art : $('#wArt').value), lore: v('wLore'), narrator: v('wNarr'), note: v('wNote'), opening: v('wOpen'), secrets: v('wSecrets'), currency: v('wCur'), energy: v('wEnergy'), stats: list('wStats'), age: list('wAge').map(num),
      progression: v('wPLabel') ? {label: v('wPLabel'), verb: v('wPVerb'), mode: v('wPMode'), stat: v('wPStat'), stages: lines(v('wStages'))} : null,
      trackers: lines(v('wTrackers')).map(l => { const i = l.indexOf('='), label = (i < 0 ? l : l.slice(0, i)).trim(), val = i < 0 ? '' : l.slice(i + 1).trim(); return {label, kind: val !== '' && /^-?\d+(\.\d+)?$/.test(val) ? 'number' : 'text', value: val}; }),
      creator: textToCreator(v('wCreator')), names: names.m.length && names.f.length ? names : null, cards: textToCards(v('wCards')),
      events: lines(v('wEvents')).map(l => { const p = l.split('|').map(s => s.trim()); return {day: num(p[0]), every: num(p[1]), title: p[2] || '', desc: p.slice(3).join(' | ')}; }), vars: vp.vars || {}, pools: vp.pools || {}});
    if (nw.age[0] > nw.age[1]) nw.age = [nw.age[1], nw.age[0], nw.age[2]];
    nw.age[2] = clamp(nw.age[2], nw.age[0], nw.age[1]);
    await DB.put('worlds', nw);
    closeDlg(); toast(`${nw.name} saved.`); renderLibrary();
  };
}

/* ---------- AI world builder ---------- */
const IDEAS = ['A xianxia world where I am a failed alchemist\'s apprentice in a merchant city ruled by three rival sects.', 'A dark fantasy kingdom after the demon king won: I am a tax collector for the new regime.', 'A magic academy on a flying island; nobles duel for rank and commoners are admitted for the first time.', 'A murim world: I wake as the weakest son of a declining sword clan, ten years before its fall.'];
function openBuilder() {
  if (!CFG.key) { toast('Add your Grok API key first.'); return openSettings(); }
  openDlg(`<header><h2 class="goldtext">Build a world with AI</h2></header><div class="dlgbody">
<label>Describe the novel you want<textarea id="bIdea" rows="6" placeholder="The setting, who you want to be, the kind of story, anything it must include: power system, factions, tone…"></textarea></label>
<div class="field"><span>Or start from an idea</span><div class="list">${IDEAS.map((t, i) => `<button type="button" class="opt" data-idea="${i}"><span>${esc(t)}</span></button>`).join('')}</div></div>
<div id="bWait" class="row" hidden><div class="spin"></div><span>Designing your world: places, powers, people and character options. This can take a minute or two.</span></div><p id="bErr" class="hint" aria-live="polite"></p>
</div><footer><button class="gbtn" data-close>Cancel</button><button class="pbtn" id="bGo">${ic('quill')}Build the world</button></footer>`, 'narrow');
  $('#dlg').querySelectorAll('[data-idea]').forEach(b => b.onclick = () => { $('#bIdea').value = IDEAS[+b.dataset.idea]; });
  $('#bGo').onclick = async () => {
    const idea = $('#bIdea').value.trim(); if (idea.length < 12) return toast('Describe your world in a sentence or two first.');
    $('#bGo').disabled = true; $('#bWait').hidden = false; $('#bErr').textContent = '';
    const ctl = buildCtl = new AbortController();
    try { const w = await buildWorld(idea, ctl.signal, t => { const sp = $('#bWait span'); if (sp && !ctl.signal.aborted) sp.textContent = t; }); buildCtl = null; if (ctl.signal.aborted) return; openWorldEditor(w, true); }
    catch (e) { if (ctl.signal.aborted || !$('#bGo')) return; buildCtl = null; $('#bGo').disabled = false; $('#bWait').hidden = true; $('#bErr').textContent = errMsg(e) + ' Try again.'; }
  };
}
