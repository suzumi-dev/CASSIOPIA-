/* BLOOM: evidence guide. Step cards on what to keep, what to avoid, and how to save it.
   The wording lives in STEPS so the translation teammate can swap it per language
   (window.evidenceSteps). Medical and legal wording must be checked by professionals. */
(function () {
'use strict';
const { mk, esc } = window.bloomUI;
const $ = (s, r = document) => r.querySelector(s);

const STEPS = [
  { t: 'This is your choice', b: 'You decide what to do and when. You can stop at any time. Nothing here is a rule you must follow, and you did nothing wrong.' },
  { t: 'Care comes first', b: 'If you were hurt or assaulted, medical care matters most, and some medicine works best in the first days. Go to a clinic as soon as you can. The timer shows the hours that count.', act: ['Open urgent care timer', 'timer'] },
  { t: 'Before a medical exam', b: 'If you can, try not to shower, change clothes, or clean up first. If you already did, still go. Care matters most, and evidence can often still be found. Keep the clothes you wore in a paper bag, not plastic.' },
  { t: 'Keep messages and calls', b: 'Do not delete messages, call history, voice notes, or photos, even if they are hard to see. Take screenshots that show the date and time, and save them in your vault.', act: ['Open my vault', 'vault'] },
  { t: 'Injuries and papers', b: 'Take photos of injuries and of the place, with the date. Keep medical papers, receipts, and anything with a date on it. The vault gives each item a time and a digital fingerprint.', act: ['Open my vault', 'vault'] },
  { t: 'Write what you remember', b: 'Write down what happened as soon as you feel able: what, when, where, and who. It is fine to be unsure. Save the note in your vault. You can add to it later.', act: ['Write a note in my vault', 'vault'] }
];
window.evidenceSteps = STEPS;

function guide() {
  let i = 0;
  const b = mk('evidence', 'Evidence guide', '<div id="g-box"></div>');
  b.parentElement.querySelector('[data-back]').addEventListener('click', () => { if (window.speechSynthesis) speechSynthesis.cancel(); });
  const draw = () => {
    const s = STEPS[i];
    if (window.speechSynthesis) speechSynthesis.cancel();
    $('#g-box', b).innerHTML =
      '<small class="note" style="display:block;margin:0 0 8px">Step ' + (i + 1) + ' of ' + STEPS.length + '</small>' +
      '<div class="bar2"><i style="width:' + ((i + 1) / STEPS.length * 100) + '%"></i></div>' +
      '<h2 style="font-family:var(--serif);font-size:24px;font-weight:600;margin:20px 0 10px">' + esc(s.t) + '</h2>' +
      '<p style="font-size:17px;line-height:1.55">' + esc(s.b) + '</p>' +
      '<div class="p-row">' + (s.act ? '<button class="p-btn" data-go="' + s.act[1] + '">' + s.act[0] + '</button>' : '') +
      (window.speechSynthesis ? '<button class="p-btn alt" data-say="1">Read aloud</button>' : '') + '</div>' +
      '<div class="p-row" style="margin-top:28px"><button class="p-btn alt" data-nav="-1"' + (i === 0 ? ' disabled style="opacity:.4"' : '') + '>Back</button>' +
      '<button class="p-btn" data-nav="1"' + (i === STEPS.length - 1 ? ' disabled style="opacity:.4"' : '') + '>Next</button></div>';
  };
  b.onclick = e => {
    const t = e.target;
    if (t.dataset.nav) { i = Math.max(0, Math.min(STEPS.length - 1, i + Number(t.dataset.nav))); draw(); }
    if (t.dataset.go) window.openPiece[t.dataset.go]();
    if (t.dataset.say) { const u = new SpeechSynthesisUtterance(STEPS[i].t + '. ' + STEPS[i].b); u.lang = 'en'; speechSynthesis.speak(u); }
  };
  draw();
}

const wide = $('#screen-safe .card.wide');
if (wide) {
  const c = document.createElement('button');
  c.className = 'card';
  c.style.cssText = 'grid-column:1 / -1;min-height:0';
  c.innerHTML = '<svg><use href="#i-case"/></svg><b>Evidence guide</b><span>What to keep and what to avoid, step by step.</span>';
  c.onclick = guide;
  wide.parentNode.insertBefore(c, wide);
}
window.openPiece.evidence = guide;
})();
