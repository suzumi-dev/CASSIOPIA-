/* BLOOM pieces 2-6: vault, case, urgent care timer, emergency, find help, AI guide.
   Loaded by index.html. Talks to the Bloom backend (see API below). If the backend is not
   reachable, every piece falls back to demo data that stays in this browser. */
(function () {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const phone = $('#phone');
const enc = new TextEncoder(), dec = new TextDecoder();
const hex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('');
const b64 = b => { let s = ''; new Uint8Array(b).forEach(x => s += String.fromCharCode(x)); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = t => new Date(t).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

/* ---------- Backend connection ---------- */
const DEV_PORTS = new Set(['3000', '5173', '5500']);
const API = (location.protocol === 'file:' || DEV_PORTS.has(location.port))
  ? 'http://localhost:8000'
  : '';
async function api(path, opts) {
  const res = await fetch(API + path, opts);
  if (!res.ok) { const e = new Error('http ' + res.status); e.status = res.status; throw e; }
  return res.json();
}
const jpost = (path, body, headers) => api(path, {
  method: 'POST',
  headers: Object.assign({ 'Content-Type': 'application/json' }, headers || {}),
  body: JSON.stringify(body)
});
// One secret random id per vault. The server only ever stores its hash.
function vaultId() {
  let v = get('bloom_vault_id');
  if (!v) { v = hex(crypto.getRandomValues(new Uint8Array(24))); put('bloom_vault_id', v); }
  return v;
}

const st = document.createElement('style');
st.textContent = '.p-in{width:100%;padding:12px 14px;border-radius:12px;border:1px solid rgba(245,184,208,.35);background:var(--night-card);color:var(--night-ink);font:inherit;font-size:15px}textarea.p-in{min-height:110px;resize:vertical}.p-lab{display:block;margin:14px 0 6px;font-size:14px}.p-btn{padding:12px 16px;border-radius:12px;background:var(--petal);color:#3A1230;font-weight:700;font-size:15px}.p-btn.alt{background:var(--night-card);color:var(--night-ink);border:1px solid rgba(245,184,208,.35)}.p-btn.red{background:var(--alert);color:#2A0F0A}.p-row{display:flex;gap:10px;flex-wrap:wrap;margin-top:12px}.item{background:var(--night-card);border-radius:14px;padding:12px 14px;margin-top:10px;font-size:14px}.item small{display:block;color:var(--night-muted);font-size:12.5px;margin-top:2px;word-break:break-all}.note{font-size:13px;color:var(--night-muted);margin-top:12px;line-height:1.4}.bar2{height:12px;border-radius:8px;background:var(--night-card);overflow:hidden;margin:8px 0 4px}.bar2 i{display:block;height:100%;background:var(--leaf)}.hold{position:relative;width:100%;height:150px;border-radius:24px;background:#4A1F2C;border:2px solid var(--alert);overflow:hidden;color:#fff;font-size:20px;font-weight:700;touch-action:none;-webkit-user-select:none;user-select:none}.hold i{position:absolute;inset:0;width:0;background:var(--alert);opacity:.55}.hold b{position:relative}.pill{display:inline-block;padding:2px 9px;border-radius:99px;font-size:12px;background:rgba(140,199,168,.2);color:var(--leaf)}.pill.no{background:rgba(255,122,107,.2);color:var(--alert)}.step{display:flex;gap:10px;align-items:center;margin-top:10px;color:var(--night-muted)}.step.on{color:var(--night-ink)}.step u{width:14px;height:14px;border-radius:50%;border:2px solid var(--night-muted);flex-shrink:0}.step.on u{background:var(--leaf);border-color:var(--leaf)}.modal{position:absolute;inset:0;z-index:40;background:rgba(10,4,18,.82);display:flex;align-items:center;justify-content:center;padding:22px}.modal>div{background:var(--night2);color:var(--night-ink);border-radius:18px;padding:20px;width:100%;max-height:90%;overflow:auto}.modal img{max-width:100%;border-radius:10px;margin:10px 0}.chk{display:flex;gap:10px;align-items:center;margin-top:8px;font-size:14.5px}.msg-you{margin-left:24px;background:rgba(245,184,208,.16)}.msg-bot{margin-right:24px;white-space:pre-wrap}';
document.head.appendChild(st);

/* Screen builder: every piece is a screen with Back and Exit now */
function mk(id, title, html) {
  let s = $('#screen-p-' + id);
  if (!s) { s = document.createElement('section'); s.className = 'screen safe'; s.id = 'screen-p-' + id; phone.insertBefore(s, $('#bloom')); }
  s.innerHTML = '<div class="s-head"><div><button class="back" data-back><svg width="18" height="18"><use href="#i-left"/></svg>Back</button><h1>' + title + '</h1></div><button class="exit" data-exit><svg><use href="#i-x"/></svg>Exit now</button></div><div class="s-body">' + html + '</div>';
  s.querySelector('[data-back]').onclick = () => showScreen('screen-safe');
  s.querySelector('[data-exit]').onclick = quickExit;
  showScreen(s.id);
  return s.querySelector('.s-body');
}
function modal(html) {
  const m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = '<div>' + html + '</div>'; phone.appendChild(m);
  return m;
}
function askPin(text, ok) {
  const m = modal('<p>' + text + '</p><input class="p-in" id="m-pin" inputmode="numeric" maxlength="4" type="password" placeholder="PIN"><div class="p-row"><button class="p-btn red" id="m-ok">Confirm</button><button class="p-btn alt" id="m-no">Cancel</button></div>');
  $('#m-no', m).onclick = () => m.remove();
  $('#m-ok', m).onclick = () => { if ($('#m-pin', m).value === window.bloomPin) { m.remove(); ok(); } else toast('That PIN is not right.'); };
}

/* Encryption: AES-GCM, key made from her PIN. Only ciphertext is saved or sent. */
async function key(salt) {
  const km = await crypto.subtle.importKey('raw', enc.encode(window.bloomPin || ''), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function seal(str) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(salt), enc.encode(str));
  return { salt: b64(salt), iv: b64(iv), ct: b64(ct) };
}
async function unseal(o) {
  return dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(o.iv) }, await key(unb64(o.salt)), unb64(o.ct)));
}
const sha = async str => hex(await crypto.subtle.digest('SHA-256', enc.encode(str)));

/* ---------- Piece 2: Evidence vault (with encrypted backup) ---------- */
function vault() {
  const b = mk('vault', 'My vault',
    '<p class="note" style="margin-top:0">Everything is locked with your PIN before it is saved. Each item gets a time and a digital fingerprint, which helps show it was not changed later.</p>' +
    '<label class="p-lab" for="v-note">Write a note</label><textarea class="p-in" id="v-note"></textarea>' +
    '<div class="p-row"><button class="p-btn" id="v-save">Save note</button><button class="p-btn alt" id="v-photo">Add photo</button><input type="file" id="v-file" accept="image/*" hidden></div>' +
    '<div class="p-row"><button class="p-btn alt" id="v-backup">Back up</button><button class="p-btn alt" id="v-restore">Restore</button><button class="p-btn alt" id="v-code">Recovery code</button></div>' +
    '<p class="note">A backup keeps a locked copy online. The server cannot read it, only your PIN opens it.</p><div id="v-list"></div>');
  const list = () => get('bloom_vault') || [];
  async function add(kind, name, data) {
    try {
      const o = await seal(data);
      const items = list();
      items.unshift({ id: Date.now().toString(36), ts: Date.now(), kind, name, hash: await sha(data), ...o });
      if (!put('bloom_vault', items)) { toast('Storage is full. Try a smaller photo.'); return; }
      render(); toast('Saved and locked.');
    } catch (e) { toast('Could not save. Open the app again with your PIN.'); }
  }
  function render() {
    const items = list();
    $('#v-list', b).innerHTML = items.length ? items.map(i =>
      '<div class="item"><b>' + esc(i.name) + '</b><small>' + fmt(i.ts) + '</small><small>Fingerprint: ' + i.hash.slice(0, 20) + '…</small>' +
      '<div class="p-row"><button class="p-btn alt" data-v="' + i.id + '">Open</button><button class="p-btn alt" data-d="' + i.id + '">Delete</button></div></div>').join('')
      : '<p class="note">Nothing saved yet. Notes and photos you add stay locked here.</p>';
  }
  async function backup() {
    const items = list().map(i => ({
      client_id: i.id, kind: i.kind, name: i.kind === 'photo' ? 'Photo' : i.name,   // file names are not sent
      content_hash: i.hash, client_ts: i.ts, salt: i.salt, iv: i.iv, ct: i.ct
    }));
    if (!items.length) return toast('Nothing to back up yet.');
    try {
      const r = await jpost('/vault/backup', { vault_id: vaultId(), items });
      toast('Backed up ' + r.saved_count + ' item(s).');
    } catch (e) { toast('Could not reach the server. Your items are still saved here.'); }
  }
  async function restore() {
    try {
      const remote = await api('/vault/backup', { headers: { 'X-Vault-Id': vaultId() } });
      const local = list(), have = new Set(local.map(i => i.id));
      const fresh = remote.filter(r => !have.has(r.client_id));
      fresh.forEach(r => local.push({ id: r.client_id, ts: r.client_ts, kind: r.kind, name: r.name, hash: r.content_hash, salt: r.salt, iv: r.iv, ct: r.ct }));
      local.sort((a, c) => c.ts - a.ts);
      put('bloom_vault', local); render();
      toast(fresh.length ? 'Restored ' + fresh.length + ' item(s).' : 'Nothing new to restore.');
} catch (e) { toast(e.status ? 'Server answered ' + e.status : 'Could not reach the server.'); }   
  }
  $('#v-save', b).onclick = () => { const t = $('#v-note', b).value.trim(); if (!t) return toast('Write something first.'); add('note', 'Note, ' + fmt(Date.now()), t); $('#v-note', b).value = ''; };
  $('#v-photo', b).onclick = () => $('#v-file', b).click();
  $('#v-file', b).onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    if (f.size > 1500000) return toast('Photo is too large for this demo (1.5 MB max).');
    const r = new FileReader(); r.onload = () => add('photo', f.name, r.result); r.readAsDataURL(f); e.target.value = '';
  };
  $('#v-backup', b).onclick = backup;
  $('#v-restore', b).onclick = restore;
  $('#v-code', b).onclick = () => {
    const m = modal('<b>Recovery code</b><p class="note">Write this down and keep it safe. On a new phone, enter it here and press Restore. Use the same PIN you used when you saved the items.</p>' +
      '<div class="item" style="word-break:break-all"><b>' + esc(vaultId()) + '</b></div>' +
      '<label class="p-lab" for="m-code">Use a different code (new phone)</label><input class="p-in" id="m-code" placeholder="Paste your recovery code">' +
      '<div class="p-row"><button class="p-btn" id="m-use">Use this code</button><button class="p-btn alt" id="m-x">Close</button></div>');
    $('#m-x', m).onclick = () => m.remove();
    $('#m-use', m).onclick = () => {
      const c = $('#m-code', m).value.trim();
      if (!/^[0-9a-f]{32,}$/i.test(c)) return toast('That code does not look right.');
      put('bloom_vault_id', c); m.remove(); toast('Code saved. Now press Restore.');
    };
  };
  $('#v-list', b).onclick = async e => {
    const v = e.target.dataset.v, d = e.target.dataset.d;
    if (v) {
      const it = list().find(x => x.id === v);
      try {
        const data = await unseal(it);
        const m = modal('<b>' + esc(it.name) + '</b><small class="note" style="display:block">Saved ' + fmt(it.ts) + '. Fingerprint (SHA-256): ' + it.hash + '</small>' +
          (it.kind === 'photo' ? '<img src="' + data + '" alt="Saved photo">' : '<p style="margin:12px 0;white-space:pre-wrap">' + esc(data) + '</p>') + '<button class="p-btn alt" id="m-x">Close</button>');
        $('#m-x', m).onclick = () => m.remove();
      } catch (err) { toast('Could not unlock this item.'); }
    }
    if (d) askPin('Enter your PIN to delete this item. This cannot be undone.', () => { put('bloom_vault', list().filter(x => x.id !== d)); render(); toast('Deleted.'); });
  };
  render();
}

/* ---------- Piece 3: My case (tell it once) ---------- */
const STEPS = ['Report received', 'Adviser assigned', 'Service booked'];
const SERVICES = ['Legal adviser', 'Health clinic', 'Counselor', 'Shelter'];
const CASE_ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const localId = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), x => CASE_ALPHA[x % CASE_ALPHA.length]).join('');

// Ask the server where the case stands (needs the secret token saved on this phone).
async function syncCase(c) {
  try {
    const s = await api('/cases/' + c.id + '/status', { headers: { 'X-Case-Token': c.token } });
    const changed = s.step !== c.step || !!s.funded !== !!c.funded || JSON.stringify(s.messages) !== JSON.stringify(c.msgs || []);
    if (changed) {
      c.step = s.step; c.funded = s.funded; c.msgs = s.messages; put('bloom_case', c);
      if (current === 'screen-p-case') caseScreen(true);
    }
    return true;
  } catch (e) {
    if (e.status === 404) toast('The server does not know this case (it may have restarted).');
    return false;
  }
}

function caseScreen(noSync) {
  const c = get('bloom_case');
  if (!c) {
    const b = mk('case', 'My case',
      '<p class="note" style="margin-top:0">Tell your story once. You get a case number, and only the services you choose can see it. No name needed.</p>' +
      '<label class="p-lab" for="c-story">What happened, in your words</label><textarea class="p-in" id="c-story"></textarea>' +
      '<label class="p-lab">Who may see your case?</label>' + SERVICES.map((s, i) => '<label class="chk"><input type="checkbox" class="c-svc" value="' + s + '"' + (i < 2 ? ' checked' : '') + '>' + s + '</label>').join('') +
      '<p class="note">Advisers reach you the way you set under "How we contact you".</p>' +
      '<div class="p-row"><button class="p-btn" id="c-go">Create my case</button></div>');
    $('#c-go', b).onclick = async () => {
      const story = $('#c-story', b).value.trim(); if (!story) return toast('Write a few words first.');
      const svc = Array.from(b.querySelectorAll('.c-svc:checked'), x => x.value); if (!svc.length) return toast('Choose at least one service.');
      const how = window.contactText ? window.contactText() : 'In the app only';
      let sealed;
      try { sealed = await seal(story); } catch (e) { return toast('Could not lock your story. Open the app again with your PIN.'); }
      try {
        const r = await jpost('/cases', { encrypted_story: sealed, services: svc, contact_preference: how });
        // r.access_token is shown by the server only once, so it must be kept here.
        put('bloom_case', { id: r.id, ts: r.created_at, svc, how, step: r.step, token: r.access_token, story: sealed });
        toast('Case created.');
      } catch (e) {
        put('bloom_case', { id: 'BL-' + localId(4) + '-' + localId(4), ts: Date.now(), svc, how, step: 0, story: sealed });
        toast('Server not reachable. Saved on this phone only.');
      }
      caseScreen();
    };
    return;
  }
  const b = mk('case', 'My case',
    '<div class="item"><small style="margin:0">Case number</small><b style="font-size:24px;letter-spacing:.06em">' + esc(c.id) + '</b><small>Created ' + fmt(c.ts) + (c.token ? '' : '. Saved on this phone only.') + '</small></div>' +
    '<div class="item"><small style="margin:0">Can see your case</small>' + c.svc.map(esc).join(', ') + '<small>Contact: ' + esc(c.how) + '</small></div>' +
    '<label class="p-lab">Where it stands</label>' + STEPS.map((s, i) => '<div class="step' + (i <= c.step ? ' on' : '') + '"><u></u>' + s + '</div>').join('') +
    (c.funded ? '<div class="item"><span class="pill">Costs covered</span><small>A donor fund pays for your services.</small></div>' : '') + (c.msgs && c.msgs.length ? '<label class="p-lab">Messages from your case manager</label>' + c.msgs.map(m => '<div class="item">' + esc(m.t || m.text || '') + '<small>' + (m.ts ? fmt(m.ts) : '') + '</small></div>').join('') : '') + '<p class="note">Your story is locked with your PIN. Advisers only see it through the services you chose, and you never retell it.</p>' +
    '<div class="p-row">' + (c.token ? '<button class="p-btn alt" id="c-refresh">Refresh status</button>' : '<button class="p-btn alt" id="c-demo">Demo: staff updates the case</button>') + '<button class="p-btn alt" id="c-reset">Start over</button></div>');
  if (c.token) {
    $('#c-refresh', b).onclick = async () => { if (await syncCase(c)) toast('Up to date.'); };
    if (!noSync) syncCase(c);
  } else {
    $('#c-demo', b).onclick = () => { if (c.step < STEPS.length - 1) { c.step++; put('bloom_case', c); caseScreen(true); toast('Demo: ' + STEPS[c.step]); } else toast('Every step is complete.'); };
  }
  $('#c-reset', b).onclick = () => askPin('Enter your PIN to remove this case from this phone.', () => { localStorage.removeItem('bloom_case'); caseScreen(true); });
}

/* ---------- Piece 4: Urgent care timer ---------- */
function timer() {
  const nowLocal = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  const b = mk('timer', 'Urgent care timer',
    '<p class="note" style="margin-top:0">Medicine to prevent HIV works best within 72 hours. Emergency contraception works within 120 hours (5 days). Earlier is better, and care is still worth seeking after these times.</p>' +
    '<label class="p-lab" for="t-when">When did it happen? (best guess)</label><input class="p-in" id="t-when" type="datetime-local" value="' + nowLocal + '">' +
    '<div id="t-out"></div>' +
    '<label class="p-lab">Nearby One-Stop Centers (sample, verify before real use)</label>' +
    ['Gandhi Memorial Hospital', 'Menelik II Hospital', 'Tirunesh Beijing Hospital'].map(n => '<div class="item">' + n + '</div>').join('') +
    '<div class="p-row"><button class="p-btn" id="t-tok">Get my anonymous code</button></div><div id="t-code"></div>');
  const bar = (label, total, h) => {
    const left = total - h, pct = Math.max(0, Math.min(100, left / total * 100));
    return '<div class="item"><b>' + label + '</b><div class="bar2"><i style="width:' + pct + '%"></i></div><small>' + (left > 0 ? Math.floor(left) + ' hours ' + Math.round((left % 1) * 60) + ' min left' : 'This window has passed. Please still go to a clinic.') + '</small></div>';
  };
  const calc = () => { const h = (Date.now() - new Date($('#t-when', b).value).getTime()) / 3.6e6; $('#t-out', b).innerHTML = isNaN(h) || h < 0 ? '' : bar('Medicine to prevent HIV (72 hours)', 72, h) + bar('Emergency contraception (120 hours)', 120, h); };
  $('#t-when', b).oninput = calc; calc();
  $('#t-tok', b).onclick = () => {
    const n = crypto.getRandomValues(new Uint8Array(3)), code = '#GZ-' + (100 + n[0] * 3 % 900) + '-' + String.fromCharCode(65 + n[1] % 26) + String.fromCharCode(65 + n[2] % 26);
    $('#t-code', b).innerHTML = '<div class="item"><small style="margin:0">Show this code at the center</small><b style="font-size:26px">' + code + '</b><small>It has no name in it. Staff can prepare before you arrive. (Simulated in this demo.)</small></div>';
  };
}

/* ---------- Piece 5: Emergency ---------- */
let alarm = null;
function stopAlarm() { if (alarm) { clearInterval(alarm.t); try { alarm.o.stop(); alarm.c.close(); } catch (e) {} alarm = null; } }
function emergency() {
  const b = mk('emergency', 'Emergency',
    '<p class="note" style="margin-top:0">Hold the button for 3 seconds. This prevents accidental alerts.</p>' +
    '<div class="p-row" style="margin:0 0 14px"><button class="hold" id="e-hold"><i></i><b>Hold for 3 seconds</b></button></div>' +
    '<div id="e-out"></div><div class="p-row"><button class="p-btn alt" id="e-alarm">Sound loud alarm</button></div>' +
    '<p class="note">Demo: the alert goes to the trusted contacts you set under "How we contact you" (or samples Mother, Sara). Alerting police or legal teams needs real partnerships and is simulated.</p>');
  const hold = $('#e-hold', b), fill = $('i', hold); let raf = null, t0 = 0;
  const reset = () => { cancelAnimationFrame(raf); raf = null; fill.style.width = '0'; };
  const tick = () => { const p = Math.min(1, (performance.now() - t0) / 3000); fill.style.width = p * 100 + '%'; if (p < 1) raf = requestAnimationFrame(tick); else { reset(); send(); } };
  hold.addEventListener('pointerdown', e => { e.preventDefault(); t0 = performance.now(); raf = requestAnimationFrame(tick); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => hold.addEventListener(ev, reset));
  hold.addEventListener('contextmenu', e => e.preventDefault());
  function send() {
    const out = $('#e-out', b);
    out.innerHTML = '<div class="item"><span class="pill">Sending</span> Getting your location…</div>';
    const done = async (lat, lng, acc, locText) => {
      let names = window.contactNames ? window.contactNames() : 'Mother, Sara', tag = 'Alert sent (demo)';
      const contacts = ((get('bloom_contact') || {}).contacts || []).filter(c => c.name || c.phone)
        .map(c => ({ name: c.name || 'Contact', phone: c.phone || '' })).slice(0, 3);
      try {
        const r = await jpost('/emergency', { latitude: lat, longitude: lng, accuracy_m: acc, trusted_contacts: contacts });
        names = r.notified_contacts.join(', ');
      } catch (e) { tag = 'Saved here only (server not reachable)'; }
      out.innerHTML = '<div class="item"><span class="pill' + (tag.indexOf('only') > -1 ? ' no' : '') + '">' + tag + '</span><br>To: ' + esc(names) + '<small>Location: ' + locText + '</small><small>Time: ' + fmt(Date.now()) + '</small></div>';
    };
    if (navigator.geolocation) navigator.geolocation.getCurrentPosition(
      p => done(p.coords.latitude, p.coords.longitude, p.coords.accuracy, p.coords.latitude.toFixed(4) + ', ' + p.coords.longitude.toFixed(4) + ' (within ' + Math.round(p.coords.accuracy) + ' m)'),
      () => done(null, null, null, 'not available, last known location would be sent'), { timeout: 6000 });
    else done(null, null, null, 'not available on this device');
  }
  $('#e-alarm', b).onclick = () => {
    if (alarm) { stopAlarm(); $('#e-alarm', b).textContent = 'Sound loud alarm'; return; }
    try {
      const c = new (window.AudioContext || window.webkitAudioContext)(), o = c.createOscillator(), g = c.createGain();
      o.connect(g); g.connect(c.destination); g.gain.value = .5; o.type = 'square'; o.start(); let hi = false;
      alarm = { c, o, t: setInterval(() => { if (!current.startsWith('screen-p-emergency')) { stopAlarm(); return; } hi = !hi; o.frequency.value = hi ? 900 : 600; }, 350) };
      o.frequency.value = 600; $('#e-alarm', b).textContent = 'Stop alarm';
    } catch (e) { toast('Alarm is not available here.'); }
  };
}

/* ---------- Piece 6: Find help nearby (live from the server) ---------- */
const PLACES = [
  ['Gandhi Memorial Hospital', 'Health', 'Addis Ababa', true, 'One-Stop Center'],
  ['Menelik II Hospital', 'Health', 'Addis Ababa', true, 'One-Stop Center'],
  ['Tirunesh Beijing Hospital', 'Health', 'Addis Ababa', false, 'One-Stop Center'],
  ['Ethiopian Women Lawyers Association', 'Legal', 'Addis Ababa', true, 'Free legal aid'],
  ['Sample counseling center', 'Counseling', 'Addis Ababa', true, 'Free sessions'],
  ['Sample safe shelter', 'Shelter', 'Location kept private', false, 'Full this week']
];
const av = p => { const a = get('bloom_avail') || {}; return p[0] in a ? a[p[0]] : p[3]; };
function find() {
  const b = mk('find', 'Find help nearby', '<p class="note" style="margin-top:0">Sample data for the demo. Every real listing must be verified before use. Providers update availability themselves. <span class="pill no" id="f-src">Offline sample</span></p><div class="p-row" id="f-chips"></div><div id="f-list"></div>');
  let sel = 'All';
  let data = PLACES.map(p => ({ name: p[0], category: p[1], area: p[2], open: av(p), note: p[4] }));
  const draw = () => {
    $('#f-chips', b).innerHTML = ['All', 'Health', 'Legal', 'Counseling', 'Shelter'].map(t => '<button class="p-btn' + (t === sel ? '' : ' alt') + '" data-t="' + t + '" style="padding:8px 14px;font-size:14px">' + t + '</button>').join('');
    $('#f-list', b).innerHTML = data.filter(p => sel === 'All' || p.category === sel).map(p =>
      '<div class="item"><b>' + esc(p.name) + '</b> <span class="pill' + (p.open ? '' : ' no') + '">' + (p.open ? 'Open' : 'Full') + '</span><small>' + esc(p.category) + ', ' + esc(p.area) + '. ' + esc(p.note) + '.</small></div>').join('');
  };
  $('#f-chips', b).onclick = e => { if (e.target.dataset.t) { sel = e.target.dataset.t; draw(); } };
  draw();
  api('/services').then(list => {
    data = list.map(x => ({ name: x.name, category: x.category, area: x.area, open: x.available, note: x.note }));
    const tag = $('#f-src', b); tag.textContent = 'Live'; tag.className = 'pill';
    draw();
  }).catch(() => { /* keep the offline sample */ });
}

/* ---------- Piece 7: Talk to the guide (AI) ---------- */
function guide() {
  const b = mk('guide', 'Talk to the guide',
    '<p class="note" style="margin-top:0">A kind guide that explains your options. It is an AI, not a doctor or lawyer. What you write here is not saved.</p>' +
    '<label class="p-lab" for="g-lang">Language</label><select class="p-in" id="g-lang"><option value="en">English</option><option value="am">አማርኛ (Amharic)</option><option value="om">Afaan Oromoo</option><option value="ti">ትግርኛ (Tigrinya)</option></select>' +
    '<div id="g-log"></div>' +
    '<label class="p-lab" for="g-msg">Your question</label><textarea class="p-in" id="g-msg" style="min-height:80px"></textarea>' +
    '<div class="p-row"><button class="p-btn" id="g-send">Send</button></div><p class="note" id="g-note"></p>');
  const hist = [];   // kept in memory only, gone when you leave
  const log = $('#g-log', b);
  const draw = () => { log.innerHTML = hist.map(t => '<div class="item ' + (t.role === 'user' ? 'msg-you' : 'msg-bot') + '">' + esc(t.text) + '</div>').join(''); };
  $('#g-send', b).onclick = async () => {
    const box = $('#g-msg', b), text = box.value.trim().slice(0, 2000);
    if (!text) return toast('Write your question first.');
    const btn = $('#g-send', b); btn.disabled = true;
    const past = hist.slice(-20).map(t => ({ role: t.role, text: t.text.slice(0, 2000) }));
    hist.push({ role: 'user', text }); box.value = ''; draw();
    try {
      const r = await jpost('/ai/chat', { message: text, language: $('#g-lang', b).value, history: past });
      hist.push({ role: 'model', text: r.reply }); draw();
      $('#g-note', b).textContent = r.limits_notice + (r.source === 'fallback' ? ' (Offline guide: a fixed answer for now.)' : '');
    } catch (e) { toast('Could not reach the guide. Try again.'); }
    btn.disabled = false;
  };
}

window.bloomUI = { mk, esc, get, put, fmt }; window.bloomPlaces = PLACES;
window.openPiece = { vault, case: caseScreen, timer, emergency, find, guide };
})();