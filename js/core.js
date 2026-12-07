'use strict';
/* Mythloom core: helpers, local storage, settings and the Grok (xAI) client. */
const APP_NAME = 'Mythloom';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const num = v => { const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(/[^\d.+-]/g, '')); return Number.isFinite(n) ? n : 0; };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const clone = o => JSON.parse(JSON.stringify(o));
const pick = l => l[Math.floor(Math.random() * l.length)];
const shuffle = l => { const x = [...l]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
const same = (a, b) => String(a ?? '').trim().toLowerCase() === String(b ?? '').trim().toLowerCase();
const cap1 = s => s ? s[0].toUpperCase() + s.slice(1) : '';
const d20 = () => 1 + Math.floor(Math.random() * 20);
const signed = n => (n > 0 ? '+' : '') + n;
const words = s => (String(s || '').match(/\S+/g) || []).length;
const lines = s => String(s || '').split('\n').map(x => x.trim()).filter(Boolean);
const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`; };

/* ---------- storage: IndexedDB for adventures and worlds ---------- */
const DB = (() => {
  const mem = {adventures: new Map(), worlds: new Map()};
  let dbp = null;
  const open = () => dbp || (dbp = new Promise(res => {
    try {
      const r = indexedDB.open('mythloom', 1);
      r.onupgradeneeded = () => { for (const s of Object.keys(mem)) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, {keyPath: 'id'}); };
      r.onsuccess = () => res(r.result);
      r.onerror = r.onblocked = () => res(null);
    } catch (_) { res(null); }
  }));
  const run = async (store, mode, fn) => {
    const d = await open();
    if (!d) return null;
    return new Promise((res, rej) => {
      const t = d.transaction(store, mode), rq = fn(t.objectStore(store));
      t.oncomplete = () => res(rq ? rq.result : undefined);
      t.onerror = t.onabort = () => rej(t.error || new Error('Storage error'));
    });
  };
  return {
    persistent: async () => !!(await open()),
    all: async s => (await open()) ? run(s, 'readonly', st => st.getAll()) : [...mem[s].values()],
    get: async (s, id) => (await open()) ? run(s, 'readonly', st => st.get(id)) : mem[s].get(id),
    put: async (s, o) => (await open()) ? run(s, 'readwrite', st => st.put(o)) : void mem[s].set(o.id, clone(o)),
    del: async (s, id) => (await open()) ? run(s, 'readwrite', st => st.delete(id)) : void mem[s].delete(id)
  };
})();

/* ---------- settings (kept in this browser profile only) ---------- */
const CFG_KEY = 'mythloom.settings';
const CFG = Object.assign({key: '', base: 'https://api.x.ai/v1', model: 'grok-4.7', util: '', effort: '', temp: 0.9, models: [], quirks: {}, tokens: {inp: 0, out: 0}, read: {weight: 'bold', size: 20}}, (() => { try { return JSON.parse(localStorage.getItem(CFG_KEY)) || {}; } catch (_) { return {}; } })());
function saveCfg() { try { localStorage.setItem(CFG_KEY, JSON.stringify(CFG)); } catch (_) {} }
/* Reading preferences: weight and size of the story text, and a matching weight for the interface. */
const READ_W = {regular: [400, 400], medium: [500, 500], bold: [700, 500]};
function applyReading() {
  const r = CFG.read = Object.assign({weight: 'bold', size: 20}, CFG.read), [rw, uw] = READ_W[r.weight] || READ_W.bold, st = document.documentElement.style;
  st.setProperty('--rw', rw); st.setProperty('--uw', uw); st.setProperty('--rs', clamp(num(r.size) || 20, 15, 28) + 'px');
}
applyReading();

/* ---------- Grok client (OpenAI-compatible chat completions) ---------- */
class LLMError extends Error { constructor(msg, code, extra) { super(msg); this.code = code; Object.assign(this, extra || {}); } }
function errMsg(e) {
  if (!e) return 'Something went wrong.';
  if (e.code === 'no_key') return 'Add your Grok API key in Settings to begin.';
  if (e.code === 'auth') return 'The API key was rejected. Check it in Settings.';
  if (e.code === 'rate') return 'Rate limit reached or credits used up. Wait a moment, then try again.';
  if (e.code === 'network') return 'Could not reach the API. Check your internet connection.';
  if (e.code === 'bad_json') return 'The model returned notes that could not be read.';
  return e.message || 'Something went wrong.';
}
const apiUrl = p => CFG.base.replace(/\/+$/, '') + p;
const quirk = (model, k, v) => { CFG.quirks[model] = CFG.quirks[model] || {}; if (v !== undefined) { CFG.quirks[model][k] = v; saveCfg(); } return CFG.quirks[model][k]; };
async function apiFetch(path, init, signal) {
  if (!CFG.key) throw new LLMError('No API key', 'no_key');
  let r;
  try { r = await fetch(apiUrl(path), Object.assign({signal}, init, {headers: Object.assign({Authorization: 'Bearer ' + CFG.key}, init && init.headers)})); }
  catch (e) { throw e && e.name === 'AbortError' ? new LLMError('Stopped.', 'cancelled') : new LLMError('Network error', 'network'); }
  if (r.ok) return r;
  let raw = '', msg = '';
  try { raw = await r.text(); const j = JSON.parse(raw); msg = (j.error && (j.error.message || j.error)) || j.message || raw; } catch (_) { msg = raw; }
  msg = String(msg || `HTTP ${r.status}`).slice(0, 400);
  throw new LLMError(msg, r.status === 401 || r.status === 403 || /api key|credential/i.test(msg) ? 'auth' : r.status === 429 ? 'rate' : 'api', {status: r.status});
}
/* Sends a chat request; drops optional parameters a model rejects and remembers that. */
async function chatSend(body, signal, effort) {
  const m = body.model;
  if (effort && !quirk(m, 'noEffort')) body.reasoning_effort = effort;
  if (body.response_format && body.response_format.type === 'json_schema' && quirk(m, 'noSchema')) body.response_format = {type: 'json_object'};
  if (body.response_format && quirk(m, 'noJson')) delete body.response_format;
  for (let i = 0; i < 5; i++) {
    try { return await apiFetch('/chat/completions', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)}, signal); }
    catch (e) {
      if (e.status !== 400 || e.code === 'auth') throw e;
      /* A 400 usually means an optional parameter this model does not take: drop the one the error names, else one at a time. */
      const says = re => re.test(e.message), fmt = body.response_format;
      const dropFormat = () => {
        if (fmt.type === 'json_schema') { body.response_format = {type: 'json_object'}; if (says(/response_format|json|schema/i)) quirk(m, 'noSchema', true); }
        else { delete body.response_format; if (says(/response_format|json/i)) quirk(m, 'noJson', true); }
      };
      if (fmt && says(/response_format|json|schema/i)) dropFormat();
      else if (body.reasoning_effort) { delete body.reasoning_effort; if (says(/reasoning|effort/i)) quirk(m, 'noEffort', true); }
      else if (fmt) dropFormat();
      else if (body.stream_options) delete body.stream_options;
      else throw e;
    }
  }
  return apiFetch('/chat/completions', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)}, signal);
}
function countUsage(u) { if (!u) return; CFG.tokens.inp += u.prompt_tokens || 0; CFG.tokens.out += u.completion_tokens || 0; CFG.lastUsage = {inp: u.prompt_tokens || 0, out: u.completion_tokens || 0}; saveCfg(); }
/* Streams a story passage. onText(fullTextSoFar, thinking) fires as text arrives. */
async function chatStream({messages, model, effort, temp, signal, onText}) {
  model = model || CFG.model;
  const r = await chatSend({model, messages, stream: true, stream_options: {include_usage: true}, temperature: temp ?? CFG.temp}, signal, effort ?? CFG.effort);
  const reader = r.body.getReader(), dec = new TextDecoder();
  let buf = '', text = '', usage = null;
  const take = line => {
    if (!line.startsWith('data:')) return;
    const d = line.slice(5).trim();
    if (!d || d === '[DONE]') return;
    try {
      const j = JSON.parse(d), c = j.choices && j.choices[0], dl = c && c.delta;
      if (j.usage) usage = j.usage;
      if (dl && dl.content) { text += dl.content; onText && onText(text, false); }
      else if (dl && dl.reasoning_content && !text) onText && onText('', true);
    } catch (_) {}
  };
  try {
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      buf += dec.decode(value, {stream: true});
      let i;
      while ((i = buf.indexOf('\n')) >= 0) { take(buf.slice(0, i).trim()); buf = buf.slice(i + 1); }
    }
    take(buf.trim());
  } catch (e) {
    if (signal && signal.aborted) throw new LLMError('Stopped.', 'cancelled', {text});
    throw new LLMError('The connection dropped mid-reply.', 'network', {text});
  }
  countUsage(usage);
  return {text, usage, model};
}
const isPlainObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
/* Every JSON value that can be read out of a reply: the whole text, fenced blocks, then each complete {...} (largest first). */
function jsonCandidates(t) {
  t = String(t || '').trim();
  const out = [], tryP = s => { try { out.push(JSON.parse(s)); } catch (_) {} };
  const bare = t.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
  if (bare) tryP(bare);
  for (const m of t.matchAll(/```(?:json)?\s*([\s\S]*?)```/gi)) tryP(m[1].trim());
  const spans = [];
  let depth = 0, start = -1, inStr = false, bs = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (inStr) { if (bs) bs = false; else if (c === '\\') bs = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') { if (depth) inStr = true; }
    else if (c === '{') { if (!depth) start = i; depth++; }
    else if (c === '}' && depth) { if (!--depth) spans.push([start, i + 1]); }
  }
  spans.sort((x, y) => (y[1] - y[0]) - (x[1] - x[0])).slice(0, 6).forEach(([a, b]) => tryP(t.slice(a, b)));
  return out;
}
function parseLoose(t) {
  const c = jsonCandidates(t);
  if (!c.length) throw new LLMError('Not valid JSON', 'bad_json');
  return c.find(isPlainObj) ?? c[0];
}
/* One-shot call that must answer with a JSON object. */
const ANY_OBJECT = {type: 'json_schema', json_schema: {name: 'reply', schema: {type: 'object'}}};
async function chatJSON({messages, model, signal, temp}) {
  model = model || CFG.util || CFG.model;
  for (let k = 0; ; k++) {
    const body = {model, messages, stream: false, temperature: temp ?? 0.3};
    if (!k) body.response_format = clone(ANY_OBJECT);
    const r = await chatSend(body, signal, 'low');
    const j = await r.json(), ch = j.choices && j.choices[0];
    countUsage(j.usage);
    chatJSON.last = String((ch && ch.message && ch.message.content) || ''); chatJSON.finish = ch && ch.finish_reason;
    let out = null;
    try { out = parseLoose(chatJSON.last); } catch (e) { if (k || !body.response_format) throw e; }
    if (isPlainObj(out) && Object.keys(out).length) return out;
    if (k || !body.response_format) { if (out !== null) return out; throw new LLMError('Not valid JSON', 'bad_json'); }
    /* JSON mode can return a fragment such as [18, 80, 22]: ask once more as plain text. */
    if (body.response_format.type === 'json_object' && out !== null) quirk(model, 'noJson', true);
  }
}
/* One-shot plain text call (summaries, descriptions, questions to the narrator). */
async function chatText({messages, model, signal, temp}) {
  const r = await chatSend({model: model || CFG.util || CFG.model, messages, stream: false, temperature: temp ?? 0.7}, signal, 'low');
  const j = await r.json();
  countUsage(j.usage);
  return String(j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content || '').trim();
}
async function listModels() {
  const r = await apiFetch('/models', {method: 'GET'});
  const j = await r.json();
  const ids = (j.data || j.models || []).map(m => m.id || m.name).filter(Boolean).filter(id => !/imag|embed|video|vision-only|tts|whisper/i.test(id));
  CFG.models = [...new Set(ids)].sort((a, b) => b.localeCompare(a, undefined, {numeric: true}));
  saveCfg();
  return CFG.models;
}

/* ---------- files ---------- */
function download(name, text, type = 'application/json') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], {type}));
  a.download = name.replace(/[\\/:*?"<>|]+/g, ' ').trim();
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function pickFile(accept = '.json') {
  return new Promise(res => {
    const i = document.createElement('input');
    i.type = 'file'; i.accept = accept;
    i.onchange = () => { const f = i.files[0]; if (!f) return res(null); const rd = new FileReader(); rd.onload = () => res({name: f.name, text: String(rd.result)}); rd.onerror = () => res(null); rd.readAsText(f); };
    i.click();
  });
}
