/* BLOOM: "How we contact you" screen.
   She decides how and when advisers may reach her, and who her trusted contacts are.
   Loaded after pieces.js (it uses the helpers pieces.js shares). */
(function () {
'use strict';
const { mk, esc, get, put } = window.bloomUI;
const $ = (s, r = document) => r.querySelector(s);

const CHANNELS = ['In the app only', 'In the app, plus a text that looks like a tracker reminder'];
const HOURS = ['Anytime', 'Weekdays 9:00 to 11:00', 'Evenings 18:00 to 20:00', 'Only after I write first'];
const read = () => Object.assign({ channel: CHANNELS[0], hours: HOURS[0], pause: false, contacts: [] }, get('bloom_contact') || {});

// Other screens read these two (the case, the staff view and the emergency alert).
window.contactText = () => { const c = read(); return c.pause ? 'Paused. Nobody contacts her.' : c.channel + '. ' + c.hours + '.'; };
window.contactNames = () => { const n = read().contacts.map(x => x.name).filter(Boolean); return n.length ? n.join(', ') : 'Mother, Sara'; };

const options = (list, chosen) => list.map(o => '<option' + (o === chosen ? ' selected' : '') + '>' + esc(o) + '</option>').join('');

function contactScreen() {
  const c = read();
  const rows = [0, 1, 2].map(i => {
    const t = c.contacts[i] || {};
    return '<div class="p-row" style="margin-top:8px"><input class="p-in" id="tc-n' + i + '" placeholder="Name" value="' + esc(t.name || '') + '" style="flex:1 1 120px;width:auto">' +
      '<input class="p-in" id="tc-p' + i + '" placeholder="Phone" inputmode="tel" value="' + esc(t.phone || '') + '" style="flex:1 1 120px;width:auto"></div>';
  }).join('');
  const b = mk('contact', 'How we contact you',
    '<p class="note" style="margin-top:0">You are in control. Advisers can only reach you the way you choose here, and you can pause everything at any time.</p>' +
    '<label class="p-lab" for="k-ch">How may advisers reach you?</label><select class="p-in" id="k-ch">' + options(CHANNELS, c.channel) + '</select>' +
    '<label class="p-lab" for="k-hr">When may they reach you?</label><select class="p-in" id="k-hr">' + options(HOURS, c.hours) + '</select>' +
    '<label class="chk"><input type="checkbox" id="k-pause"' + (c.pause ? ' checked' : '') + '>Pause all contact for now</label>' +
    '<p class="note">Messages never mention Bloom, violence, or your case. A text, if you allow one, looks like an ordinary reminder.</p>' +
    '<label class="p-lab">People you trust (they get your emergency alert)</label>' + rows +
    '<div class="p-row"><button class="p-btn" id="k-save">Save</button></div>');
  $('#k-save', b).onclick = () => {
    const contacts = [0, 1, 2].map(i => ({ name: $('#tc-n' + i, b).value.trim(), phone: $('#tc-p' + i, b).value.trim() })).filter(x => x.name || x.phone);
    put('bloom_contact', { channel: $('#k-ch', b).value, hours: $('#k-hr', b).value, pause: $('#k-pause', b).checked, contacts });
    toast('Saved.');
  };
}

window.openPiece.contact = contactScreen;
})();
