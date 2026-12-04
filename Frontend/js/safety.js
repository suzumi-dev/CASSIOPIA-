/* BLOOM: safety controls.
   - "How Bloom protects you": plain-language page about privacy and limits.
   - "Erase everything now": removes all Bloom data from this device (needs her PIN).
   Both live inside Security settings. */
(function () {
'use strict';
const { mk, askPin } = window.bloomUI;
const $ = (s, r = document) => r.querySelector(s);

const POINTS = [
  ['Hidden by design', 'Bloom looks and works like a period tracker. The safe space opens only with a secret press and your PIN. A second PIN opens a harmless journal if someone forces you.'],
  ['Locked by you', 'Notes and photos in your vault are locked with your PIN before they are saved. Without your PIN they cannot be read.'],
  ['Your case, your rules', 'No name is needed. You choose which services can see your case, you can change that any time, and you can pause all contact.'],
  ['Leaves no trace', 'Nothing is saved to your photo gallery. Exit now, pressing Esc twice, switching tabs, or two quiet minutes locks the safe space again.'],
  ['You can erase everything', 'In Security settings, "Erase everything now" removes your tracker, vault, case and settings from this device.'],
  ['What no app can promise', 'Someone who knows your PIN or watches your screen can see more. Printing or saving a proof sheet puts a file on the device, so use a safe device. If you are in danger, use Emergency or call your local emergency number.']
];

function protect() {
  mk('protect', 'How Bloom protects you', POINTS.map(p => '<div class="item"><b>' + p[0] + '</b><small style="color:var(--night-ink);font-size:14px;margin-top:5px">' + p[1] + '</small></div>').join('') +
    '<p class="note">This is a prototype. In a real service, a server would store only locked text it cannot read, and every promise here would be reviewed by security experts.</p>');
}

function erase() {
  askPin('Erase everything from this app? Your vault, case, settings and tracker will be removed from this device. This cannot be undone.', () => {
    Object.keys(localStorage).filter(k => k.indexOf('bloom_') === 0).forEach(k => localStorage.removeItem(k));
    window.bloomPin = null;
    toast('Everything erased.');
    setTimeout(() => location.reload(), 900);
  });
}

const form = $('#screen-settings .form');
if (form) {
  form.insertAdjacentHTML('beforeend',
    '<button class="p-btn alt" id="s-protect">How Bloom protects you</button><button class="p-btn red" id="s-erase">Erase everything now</button>');
  $('#s-protect').onclick = protect;
  $('#s-erase').onclick = erase;
}
window.openPiece.protect = protect;
})();
