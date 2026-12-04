/* BLOOM: tracker, secret entry, PIN lock, bloom animation, quick exit. */
'use strict';

/* =====================================================
   SETTINGS YOU MAY WANT TO CHANGE
   ===================================================== */
const DEMO_MODE = true;              // false = hide the demo guide
const DEFAULT_REAL_PIN = '1234';     // opens the safe space
const DEFAULT_DURESS_PIN = '0000';   // opens the harmless decoy journal
const HOLD_MS = 1000;                // how long to press the flower
const IDLE_MS = 120000;              // auto-exit after 2 minutes of no activity

/* =====================================================
   SMALL HELPERS
   ===================================================== */
const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const pad2 = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
const parseISO = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const startOfToday = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
const daysBetween = (a, b) => Math.round((b - a) / 86400000);
const fmtShort = d => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const mean = arr => arr.reduce((a, b) => a + b, 0) / arr.length;

const store = {
  get(key) { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } },
  set(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* storage blocked: app still works for this session */ } },
  del(key) { try { localStorage.removeItem(key); } catch (e) {} }
};

let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
}

/* =====================================================
   SCREENS
   ===================================================== */
let current = 'screen-tracker';
function showScreen(id) {
  $$('.screen').forEach(s => s.classList.toggle('active', s.id === id));
  current = id;
  if (inSafe()) resetIdle(); else clearTimeout(idleTimer);
}
const inSafe = () => current === 'screen-safe' || current === 'screen-settings' || current.startsWith('screen-p-');

/* =====================================================
   PART 1: THE DISGUISE – a working period tracker
   ===================================================== */
const TRACKER_KEY = 'bloom_tracker_v1';
let state = store.get(TRACKER_KEY);

function seedState() {
  // A few past periods so the tracker looks lived in.
  const t = startOfToday();
  const logged = {};
  [62, 34, 6].forEach(back => {
    for (let i = 0; i < 5; i++) {
      const d = addDays(t, -back + i);
      if (d <= t) logged[iso(d)] = true;
    }
  });
  return { logged, symptoms: {} };
}
if (!state || !state.logged) { state = seedState(); store.set(TRACKER_KEY, state); }
const saveState = () => store.set(TRACKER_KEY, state);

function getRuns() {
  const days = Object.keys(state.logged).filter(k => state.logged[k]).sort();
  const runs = [];
  let cur = null;
  for (const s of days) {
    const d = parseISO(s);
    if (cur && daysBetween(cur.last, d) === 1) { cur.last = d; cur.len++; }
    else { if (cur) runs.push(cur); cur = { start: d, last: d, len: 1 }; }
  }
  if (cur) runs.push(cur);
  return runs;
}
function cycleLengths(runs) {
  const out = [];
  for (let i = 1; i < runs.length; i++) {
    const n = daysBetween(runs[i - 1].start, runs[i].start);
    if (n >= 15 && n <= 60) out.push(n);
  }
  return out;
}
function summary() {
  const runs = getRuns();
  const lens = cycleLengths(runs);
  const avgCycle = lens.length ? Math.round(mean(lens.slice(-6))) : 28;
  const periodLens = runs.map(r => r.len).filter(n => n >= 1 && n <= 10);
  const avgLen = periodLens.length ? Math.round(mean(periodLens)) : 5;
  const last = runs.length ? runs[runs.length - 1] : null;
  const next = last ? addDays(last.start, avgCycle) : null;
  return { runs, lens, avgCycle, avgLen, last, next };
}
function predictedSet(s) {
  const set = new Set();
  if (!s.next) return set;
  const t = startOfToday();
  for (let i = 0; i < s.avgLen; i++) {
    const d = addDays(s.next, i);
    if (d >= t) set.add(iso(d));
  }
  return set;
}

const SYMPTOMS = ['Cramps', 'Headache', 'Tired', 'Bloating', 'Mood swings', 'Feeling fine'];
const TIPS = [
  'Drinking enough water can ease bloating and headaches.',
  'Gentle stretching or a short walk often helps with cramps.',
  'Tracking for a few months makes predictions more accurate.',
  'Iron-rich foods like lentils and leafy greens can help you feel less tired.'
];

function renderToday() {
  const s = summary();
  const t = startOfToday();
  const todayKey = iso(t);
  const fg = $('#ring-fg');
  const circ = 464.96;

  if (!s.next) {
    $('#ring-num').textContent = '–';
    $('#ring-label').textContent = 'Log a period to start';
    $('#today-sub').textContent = 'Predictions appear after your first log.';
    fg.style.strokeDashoffset = circ;
  } else {
    const diff = daysBetween(t, s.next);
    const cycleDay = daysBetween(s.last.start, t) + 1;
    let num, label;
    if (diff > 0) { num = diff; label = diff === 1 ? 'day until next period' : 'days until next period'; }
    else if (diff === 0) { num = 'Today'; label = 'Your period is expected'; }
    else { num = Math.abs(diff); label = Math.abs(diff) === 1 ? 'day late' : 'days late'; }
    $('#ring-num').textContent = num;
    $('#ring-num').style.fontSize = num === 'Today' ? '40px' : '';
    $('#ring-label').textContent = label;
    $('#today-sub').textContent = 'Expected ' + fmtShort(s.next) + '. Cycle day ' + cycleDay + '.';
    const progress = Math.max(0, Math.min(1, cycleDay / s.avgCycle));
    fg.style.strokeDashoffset = circ * (1 - progress);
  }

  $('#log-today').textContent = state.logged[todayKey] ? 'Remove today’s log' : 'Log period today';
  $('#log-today').classList.toggle('ghost', !!state.logged[todayKey]);

  const chosen = state.symptoms[todayKey] || [];
  const chips = $('#chips');
  chips.innerHTML = '';
  SYMPTOMS.forEach(name => {
    const b = document.createElement('button');
    b.className = 'chip';
    b.textContent = name;
    b.setAttribute('aria-pressed', chosen.includes(name));
    b.addEventListener('click', () => {
      const list = state.symptoms[todayKey] || [];
      const i = list.indexOf(name);
      if (i >= 0) list.splice(i, 1); else list.push(name);
      state.symptoms[todayKey] = list;
      saveState();
      renderToday();
    });
    chips.appendChild(b);
  });
  $('#tip').textContent = TIPS[t.getDate() % TIPS.length];
}

let viewMonth = new Date(startOfToday().getFullYear(), startOfToday().getMonth(), 1);
function renderCalendar() {
  const s = summary();
  const pred = predictedSet(s);
  const y = viewMonth.getFullYear(), m = viewMonth.getMonth();
  $('#cal-title').textContent = viewMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const grid = $('#cal-grid');
  grid.innerHTML = '';
  const offset = (new Date(y, m, 1).getDay() + 6) % 7;     // week starts on Monday
  const dim = new Date(y, m + 1, 0).getDate();
  const todayKey = iso(startOfToday());
  for (let i = 0; i < offset; i++) { const e = document.createElement('div'); e.className = 'day empty'; grid.appendChild(e); }
  for (let d = 1; d <= dim; d++) {
    const date = new Date(y, m, d);
    const k = iso(date);
    const b = document.createElement('button');
    const isLogged = !!state.logged[k];
    b.className = 'day' + (isLogged ? ' logged' : pred.has(k) ? ' predicted' : '') + (k === todayKey ? ' today' : '');
    b.textContent = d;
    b.setAttribute('aria-pressed', isLogged);
    b.setAttribute('aria-label', date.toDateString() + (isLogged ? ', period logged' : pred.has(k) ? ', period expected' : ''));
    b.addEventListener('click', () => toggleDay(date));
    grid.appendChild(b);
  }
}

function renderInsights() {
  const s = summary();
  const stats = $('#stats');
  const lastTxt = s.last ? fmtShort(s.last.start) : '–';
  stats.innerHTML =
    '<div class="stat"><b>' + s.avgCycle + '</b><span>days, average cycle</span></div>' +
    '<div class="stat"><b>' + s.avgLen + '</b><span>days, average period</span></div>' +
    '<div class="stat"><b>' + lastTxt + '</b><span>last period started</span></div>' +
    '<div class="stat"><b>' + s.runs.length + '</b><span>periods logged</span></div>';
  const bars = $('#bars');
  const last6 = s.lens.slice(-6);
  if (!last6.length) { bars.innerHTML = '<p class="empty-note">Log at least two periods to see your cycle history.</p>'; return; }
  const max = Math.max(...last6, 35);
  bars.className = 'bars';
  bars.innerHTML = last6.map(n => '<div class="bar"><em>' + n + '</em><i style="height:' + Math.round(n / max * 100) + '%"></i></div>').join('');
}

function renderAll() { renderToday(); renderCalendar(); renderInsights(); }

function toggleDay(date) {
  if (date > startOfToday()) { toast('You can only log days up to today.'); return; }
  const k = iso(date);
  if (state.logged[k]) delete state.logged[k]; else state.logged[k] = true;
  saveState();
  renderAll();
}

function setView(name) {
  $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + name));
  $$('.nav button').forEach(b => b.toggleAttribute('aria-current', b.dataset.view === name));
  $$('.nav button').forEach(b => { if (b.dataset.view === name) b.setAttribute('aria-current', 'page'); });
  $('.views').scrollTop = 0;
}

$('#log-today').addEventListener('click', () => toggleDay(startOfToday()));
$$('.nav button').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
$('#cal-prev').addEventListener('click', () => { viewMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1); renderCalendar(); });
$('#cal-next').addEventListener('click', () => { viewMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1); renderCalendar(); });

/* =====================================================
   PART 2: THE SECRET ENTRY – press and hold the flower
   ===================================================== */
const logo = $('#logo');
let pressTimer = null, justOpened = false;
logo.addEventListener('pointerdown', () => {
  pressTimer = setTimeout(() => { pressTimer = null; justOpened = true; openLock(); }, HOLD_MS);
});
['pointerup', 'pointerleave', 'pointercancel'].forEach(ev =>
  logo.addEventListener(ev, () => { clearTimeout(pressTimer); pressTimer = null; })
);
logo.addEventListener('contextmenu', e => e.preventDefault());
logo.addEventListener('click', () => {
  if (justOpened) { justOpened = false; return; }
  setView('today');                         // an ordinary tap just goes to the Today view
});

/* =====================================================
   PART 3: PINs (stored as salted hashes, never as plain text)
   ===================================================== */
const PIN_KEY = 'bloom_pins_v1';
const enc = new TextEncoder();
const toHex = bytes => Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');

function randomSalt() {
  const a = new Uint8Array(12);
  if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(a);
  else for (let i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 256);
  return toHex(a);
}
// Fallback for browsers without Web Crypto. Demo only.
function weakHash(str) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}
async function hashPin(pin, salt) {
  if (window.crypto && crypto.subtle) {
    try {
      const key = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']);
      const bits = await crypto.subtle.deriveBits(
        { name: 'PBKDF2', salt: enc.encode(salt), iterations: 100000, hash: 'SHA-256' }, key, 256);
      return toHex(new Uint8Array(bits));
    } catch (e) { /* fall through */ }
  }
  return weakHash(salt + ':' + pin);
}
async function makeEntry(pin) { const salt = randomSalt(); return { salt, hash: await hashPin(pin, salt) }; }
async function loadPins() {
  let pins = store.get(PIN_KEY);
  if (!pins || !pins.real || !pins.duress) {
    pins = { real: await makeEntry(DEFAULT_REAL_PIN), duress: await makeEntry(DEFAULT_DURESS_PIN) };
    store.set(PIN_KEY, pins);
  }
  return pins;
}
async function matches(pin, entry) { return (await hashPin(pin, entry.salt)) === entry.hash; }

/* =====================================================
   PART 4: THE LOCK SCREEN
   ===================================================== */
let pinBuf = '', attempts = 0, checking = false;

function updateDots() { $$('#dots i').forEach((d, i) => d.classList.toggle('on', i < pinBuf.length)); }
function openLock() {
  pinBuf = ''; attempts = 0; checking = false;
  $('#lock-msg').textContent = '';
  updateDots();
  showScreen('screen-lock');
}
function pressKey(k) {
  if (checking) return;
  if (k === 'cancel') { showScreen('screen-tracker'); return; }
  if (k === 'del') { pinBuf = pinBuf.slice(0, -1); updateDots(); return; }
  if (pinBuf.length >= 4) return;
  pinBuf += k;
  updateDots();
  $('#lock-msg').textContent = '';
  if (pinBuf.length === 4) { checking = true; setTimeout(checkPin, 140); }
}
async function checkPin() {
  const pins = await loadPins();
  const entered = pinBuf;
  if (await matches(entered, pins.real)) { window.bloomPin = entered; checking = false; pinBuf = ''; updateDots(); startBloom(); return; }
  if (await matches(entered, pins.duress)) { checking = false; pinBuf = ''; updateDots(); openJournal(); return; }
  attempts++;
  const dots = $('#dots');
  dots.classList.remove('shake'); void dots.offsetWidth; dots.classList.add('shake');
  pinBuf = ''; updateDots(); checking = false;
  if (attempts >= 3) { showScreen('screen-tracker'); return; }   // looks like a normal journal lock giving up
  $('#lock-msg').textContent = 'Incorrect PIN. Try again.';
}
$$('#pad button').forEach(b => b.addEventListener('click', () => pressKey(b.dataset.k)));

/* =====================================================
   PART 5: DECOY JOURNAL (what a forced unlock shows)
   ===================================================== */
function openJournal() {
  const notes = [
    [1, 'Slept badly. Going to bed early tonight.'],
    [3, 'Try the new stretching routine on Saturday.'],
    [6, 'Drink more water this week. Buy lentils and spinach.'],
    [9, 'Finished the book. Lend it to Sara.']
  ];
  const t = startOfToday();
  $('#entries').innerHTML = notes.map(([back, text]) =>
    '<div class="entry"><small>' + fmtShort(addDays(t, -back)) + '</small><p>' + text + '</p></div>').join('');
  showScreen('screen-journal');
}
$('#journal-lock').addEventListener('click', () => quickExit());

/* =====================================================
   PART 6: THE BLOOM MOMENT
   ===================================================== */
const bloomEl = $('#bloom');
let bloomTimers = [];
(function buildPetals() {
  const g = $('#bloom-petals');
  const NS = 'http://www.w3.org/2000/svg';
  const make = (cls, i, total, rx, ry, cy, fill, delay, extraRot) => {
    const e = document.createElementNS(NS, 'ellipse');
    e.setAttribute('class', cls);
    e.setAttribute('cx', 100); e.setAttribute('cy', cy);
    e.setAttribute('rx', rx); e.setAttribute('ry', ry);
    e.setAttribute('fill', fill);
    e.style.setProperty('--r', (i * 360 / total + extraRot) + 'deg');
    e.style.setProperty('--d', delay + 's');
    g.appendChild(e);
  };
  for (let i = 0; i < 8; i++) make('petal', i, 8, 20, 46, 54, '#E4688F', i * 0.05, 0);
  for (let i = 0; i < 8; i++) make('petal', i, 8, 14, 32, 68, '#F5B8D0', 0.35 + i * 0.04, 22.5);
  const c = document.createElementNS(NS, 'circle');
  c.setAttribute('class', 'core'); c.setAttribute('cx', 100); c.setAttribute('cy', 100); c.setAttribute('r', 15);
  c.setAttribute('fill', '#F4D58D');
  g.appendChild(c);
})();

function startBloom() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  bloomTimers.forEach(clearTimeout); bloomTimers = [];
  bloomEl.classList.remove('out', 'play');
  bloomEl.classList.add('show');
  void bloomEl.offsetWidth;
  bloomEl.classList.add('play');
  const swap = reduce ? 500 : 2300;
  bloomTimers.push(setTimeout(() => showScreen('screen-safe'), swap));
  bloomTimers.push(setTimeout(() => bloomEl.classList.add('out'), swap + 150));
  bloomTimers.push(setTimeout(() => bloomEl.classList.remove('show', 'play', 'out'), swap + 750));
}

/* =====================================================
   PART 7: QUICK EXIT AND AUTO-LOCK
   Leaves the safe space immediately and shows only the tracker.
   ===================================================== */
let idleTimer;
function resetIdle() { clearTimeout(idleTimer); if (inSafe()) idleTimer = setTimeout(quickExit, IDLE_MS); }

function quickExit() {
  window.bloomPin = null;
  $$('.modal').forEach(m => m.remove());
  clearTimeout(idleTimer);
  bloomTimers.forEach(clearTimeout); bloomTimers = [];
  bloomEl.classList.remove('show', 'play', 'out');
  $$('input').forEach(i => { i.value = ''; });
  pinBuf = ''; attempts = 0; checking = false; updateDots();
  showScreen('screen-tracker');
  setView('today');
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
}
$('#exit-now').addEventListener('click', quickExit);
$('#exit-now-2').addEventListener('click', quickExit);

let lastEsc = 0;
document.addEventListener('keydown', e => {
  if (current === 'screen-lock') {
    if (/^\d$/.test(e.key)) { pressKey(e.key); e.preventDefault(); }
    else if (e.key === 'Backspace') { pressKey('del'); e.preventDefault(); }
    else if (e.key === 'Escape') { pressKey('cancel'); }
    return;
  }
  if (e.key === 'Escape' && (inSafe() || current === 'screen-journal')) {
    const now = Date.now();
    if (now - lastEsc < 700) quickExit();
    lastEsc = now;
  }
  if (inSafe()) resetIdle();
});
['pointerdown', 'touchstart'].forEach(ev => document.addEventListener(ev, () => { if (inSafe()) resetIdle(); }, { passive: true }));

// Switching apps or tabs leaves the safe space too.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && current !== 'screen-tracker') quickExit();
});

/* =====================================================
   PART 8: SAFE SPACE MENU AND SETTINGS
   ===================================================== */
$$('.card').forEach(c => c.addEventListener('click', () => { const f = window.openPiece && window.openPiece[c.dataset.open]; if (f) f(); else toast(c.dataset.soon + ' is built in the next piece.'); }));
$('#open-settings').addEventListener('click', () => showScreen('screen-settings'));
$('#settings-back').addEventListener('click', () => showScreen('screen-safe'));
$$('#screen-settings input').forEach(i => i.addEventListener('input', () => { i.value = i.value.replace(/\D/g, '').slice(0, 4); }));

$('#save-pins').addEventListener('click', async () => {
  const a = $('#new-real').value, b = $('#new-duress').value;
  if (!/^\d{4}$/.test(a) || !/^\d{4}$/.test(b)) { toast('Both PINs need exactly 4 digits.'); return; }
  if (a === b) { toast('The two PINs must be different.'); return; }
  store.set(PIN_KEY, { real: await makeEntry(a), duress: await makeEntry(b) });
  $('#new-real').value = ''; $('#new-duress').value = '';
  toast('PINs saved.');
});

/* =====================================================
   DEMO GUIDE
   ===================================================== */
if (DEMO_MODE) {
  $('#demoPanel').hidden = false;
  $('#demoHide').addEventListener('click', () => { $('#demoPanel').hidden = true; });
  $('#demoReset').addEventListener('click', () => {
    store.del(TRACKER_KEY); store.del(PIN_KEY);
    location.reload();
  });
}

/* =====================================================
   START
   ===================================================== */
renderAll();
loadPins();   // creates the demo PINs the first time
