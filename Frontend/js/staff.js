/* BLOOM: staff view (what a case manager sees).
   Demo version: it reads and writes the same browser storage as the survivor app,
   so you can show both sides in one window. The real version reads from the backend.
   Open it with the "Open staff view" button in the demo guide, or add #staff to the address. */
(function () {
'use strict';
const { esc, get, put, fmt } = window.bloomUI;
const $ = (s, r = document) => r.querySelector(s);

const STEPS = ['Report received', 'Adviser assigned', 'Service booked'];
const JOBS = ['Sample partner: bakery and café chain', 'Sample partner: garment factory', 'Sample partner: women-led cooperative'];

const st = document.createElement('style');
st.textContent = '#staff{width:350px;max-height:min(820px,calc(100dvh - 48px));overflow:auto}#staff h3{font-family:var(--serif);font-size:16px;margin:16px 0 4px}.st-card{background:var(--paper);border-radius:14px;padding:12px 14px;margin:10px 0;font-size:14px}.st-card small{display:block;color:var(--muted);font-size:12.5px}.st-steps{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.st-steps button{padding:8px 11px;border-radius:10px;background:#fff;border:1px solid var(--line);font-size:13px}.st-steps button.on{background:var(--berry);border-color:var(--berry);color:#fff}#staff textarea,#staff select{width:100%;padding:9px;border-radius:10px;border:1px solid var(--line);font:inherit;font-size:14px;margin-top:8px;background:#fff}#staff .st-btn{margin-top:8px;padding:9px 13px;border-radius:10px;background:var(--berry);color:#fff;font-size:13.5px;font-weight:600}#staff .st-btn:disabled{opacity:.45;cursor:not-allowed}#staff label.row{display:flex;gap:8px;align-items:center;margin-top:8px}';
document.head.appendChild(st);

const SAMPLE = [{ step: 1 }, { step: 0 }, { step: 2 }];
function counts(c) {
  const all = SAMPLE.concat(c ? [{ step: c.step }] : []), n = [0, 0, 0];
  all.forEach(x => n[x.step]++);
  return '<div class="st-steps">' + STEPS.map((s, i) => '<span class="st-card" style="margin:0;flex:1;text-align:center"><b>' + n[i] + '</b><small>' + s + '</small></span>').join('') + '</div><small style="color:var(--muted);font-size:12.5px">' + all.length + ' cases in this office. Three are sample cases for the demo.</small>';
}
let box = null, draft = '', last = '';

function render(force) {
  if (!box || box.hidden) return;
  const c = get('bloom_case'), avail = get('bloom_avail') || {}, ct = get('bloom_contact');
  const key = JSON.stringify([c && Object.assign({}, c, { story: 0 }), avail, ct]);
  if (!force && key === last) return;
  last = key;
  const paused = !!(ct && ct.pause);
  let h = '<h2>Staff view</h2><p>What a case manager sees. Demo only. The story stays locked, and no name is stored.</p>' + counts(c);
  if (!c) {
    h += '<div class="st-card">No case yet. In the app, open <b>My case</b> and create one.</div>';
  } else {
    h += '<div class="st-card"><b>' + esc(c.id) + '</b><small>Created ' + fmt(c.ts) + '</small>' +
      '<small>May see this case: ' + (c.svc.length ? c.svc.map(esc).join(', ') : 'nobody (she paused sharing)') + '</small>' +
      '<small>Contact rule (set by her): ' + esc(window.contactText ? window.contactText() : c.how) + '</small></div>' +
      '<h3>Where it stands</h3><div class="st-steps">' + STEPS.map((s, i) => '<button data-step="' + i + '" class="' + (i <= c.step ? 'on' : '') + '">' + s + '</button>').join('') + '</div>' +
      '<h3>Support</h3><label class="row"><input type="checkbox" id="st-fund"' + (c.funded ? ' checked' : '') + '>Costs covered by the donor fund</label>' +
      '<select id="st-job"><option value="">Offer a partner employer introduction</option>' + JOBS.map(j => '<option' + (c.job === j ? ' selected' : '') + '>' + esc(j) + '</option>').join('') + '</select>' +
      '<h3>Message to her</h3><textarea id="st-msg" rows="3" placeholder="Short and plain. It appears inside her app only."' + (paused ? ' disabled' : '') + '>' + esc(draft) + '</textarea>' +
      '<button class="st-btn" data-act="msg"' + (paused ? ' disabled' : '') + '>Send message</button>' + (paused ? '<small>She paused all contact. Do not message her.</small>' : '') +
      (c.msgs && c.msgs.length ? c.msgs.map(m => '<div class="st-card">' + esc(m.t) + '<small>' + fmt(m.ts) + '</small></div>').join('') : '');
  }
  h += '<h3>Provider availability</h3>' + (window.bloomPlaces || []).map(p => {
    const open = p[0] in avail ? avail[p[0]] : p[3];
    return '<label class="row"><input type="checkbox" data-pl="' + esc(p[0]) + '"' + (open ? ' checked' : '') + '>' + esc(p[0]) + ' (' + (open ? 'open' : 'full') + ')</label>';
  }).join('');
  box.innerHTML = h;
}

function saveCase(fn) { const c = get('bloom_case'); if (!c) return; fn(c); put('bloom_case', c); render(true); }

function openStaff() {
  if (!box) {
    box = document.createElement('aside');
    box.id = 'staff'; box.className = 'demo-panel';
    $('.stage').appendChild(box);
    box.addEventListener('input', e => { if (e.target.id === 'st-msg') draft = e.target.value; });
    box.addEventListener('click', e => {
      const t = e.target;
      if (t.dataset.step) saveCase(c => { c.step = Number(t.dataset.step); });
      if (t.dataset.act === 'msg') {
        const text = draft.trim(); if (!text) return toast('Write a message first.');
        draft = '';
        saveCase(c => { (c.msgs = c.msgs || []).push({ t: text, ts: Date.now() }); });
      }
    });
    box.addEventListener('change', e => {
      const t = e.target;
      if (t.id === 'st-fund') saveCase(c => { c.funded = t.checked; });
      if (t.id === 'st-job') saveCase(c => { c.job = t.value || null; });
      if (t.dataset.pl) { const a = get('bloom_avail') || {}; a[t.dataset.pl] = t.checked; put('bloom_avail', a); render(true); }
    });
    setInterval(() => render(false), 1500);
  }
  box.hidden = false;
  render(true);
}

const actions = $('.demo-actions');
if (actions) {
  const b = document.createElement('button');
  b.textContent = 'Open staff view';
  b.onclick = openStaff;
  actions.appendChild(b);
}
if (location.hash === '#staff') openStaff();
window.openStaff = openStaff;
})();
