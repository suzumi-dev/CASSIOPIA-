/* BLOOM: proof sheet. A printable page listing every vault item with its time and SHA-256 fingerprint.
   It shows no note text and no photos. A lawyer can recompute a fingerprint from the original
   to check that nothing changed. Timestamps come from the device clock. */
(function () {
'use strict';
const { esc, get, fmt } = window.bloomUI;

const st = document.createElement('style');
st.textContent = '.proof{position:fixed;inset:0;z-index:100;background:#fff;color:#222;overflow:auto;padding:28px;font-family:var(--sans);line-height:1.5}.proof h1{font-family:var(--serif);font-size:26px;margin-bottom:4px}.proof table{width:100%;border-collapse:collapse;margin:16px 0;font-size:13px}.proof th,.proof td{border:1px solid #ccc;padding:8px;text-align:left;vertical-align:top;word-break:break-all}.proof .tools{display:flex;gap:10px;margin-bottom:18px}.proof .tools button{padding:10px 16px;border-radius:10px;background:#B83B74;color:#fff;font-weight:600}.proof .tools button.alt{background:#eee;color:#222}.proof p{font-size:13.5px;margin-top:10px}@media print{.stage{display:none !important}.proof{position:static;padding:0}.proof .tools{display:none}}';
document.head.appendChild(st);

window.exportProof = function () {
  const items = (get('bloom_vault') || []).slice().reverse();
  const c = get('bloom_case');
  if (!items.length) { toast('Your vault is empty. Save something first.'); return; }
  const d = document.createElement('div');
  d.className = 'proof';
  d.innerHTML =
    '<div class="tools"><button id="pf-print">Print or save as PDF</button><button class="alt" id="pf-close">Close</button></div>' +
    '<h1>Evidence proof sheet</h1><p>Prepared ' + fmt(Date.now()) + (c ? '. Case number ' + esc(c.id) : '') + '. No names are stored in this sheet.</p>' +
    '<table><tr><th>No.</th><th>Item</th><th>Type</th><th>Saved (device clock)</th><th>SHA-256 fingerprint</th></tr>' +
    items.map((it, n) => '<tr><td>' + (n + 1) + '</td><td>' + esc(it.name) + '</td><td>' + esc(it.kind) + '</td><td>' + new Date(it.ts).toISOString() + '</td><td>' + it.hash + '</td></tr>').join('') + '</table>' +
    '<p><b>What this shows.</b> Each fingerprint is computed from the original content at the moment it was saved. If the content is changed even slightly, its fingerprint changes. Keep the original items. A lawyer or court can compute the fingerprint again and compare.</p>' +
    '<p><b>Limits.</b> Times come from the phone\'s own clock, which can be changed. This sheet supports a report but is not a legal ruling. The notes and photos are not printed here.</p>' +
    '<p><b>Safety.</b> Printing or saving this page leaves a file or printout. Do it only on a device and in a place that is safe.</p>';
  document.body.appendChild(d);
  d.querySelector('#pf-close').onclick = () => d.remove();
  d.querySelector('#pf-print').onclick = () => window.print();
};
})();
