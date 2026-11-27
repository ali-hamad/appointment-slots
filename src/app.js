// Client page: shows the Public Page or an Offer, collects details, builds the Booking Request.
import { loadConfig, initShell, esc, msgTemplate, safeGet, safeSet, safeDel, copyText, needsSetup, loadBooked } from './common.js';
import { generateSlots, groupByDate } from './slots.js';
import { decodeOffer } from './offer.js';
import { formatSlot, formatDay, formatTime, fillTemplate } from './messages.js';
import { normalizePhone, isValidPhone, whatsappLink, mailtoLink } from './links.js';

const $ = (id) => document.getElementById(id);
const VIEWS = ['setup', 'pick', 'empty', 'form', 'check', 'done'];
const show = (name) => VIEWS.forEach((v) => { $('view-' + v).hidden = v !== name; });
const DRAFT_KEY = 'draft:booking';

async function main() {
  const config = await loadConfig();
  const { lang, t } = initShell(config);
  if (needsSetup(config)) { show('setup'); return; }
  const tz = config.locale?.timeZone || 'UTC';
  const cc = config.locale?.defaultCountryCode || '';
  const provider = config.provider || {};
  const now = new Date();
  const state = { slot: null, channel: null, attempted: false };

  const hasWa = Boolean(provider.whatsapp);
  const hasMail = Boolean(provider.email);
  $('sendWa').hidden = !hasWa;
  $('sendMail').hidden = !hasMail;
  $('tzNote').textContent = t('tz', { tz });

  // --- which slots? Offer link or Public Page
  const hash = new URLSearchParams(location.hash.slice(1));
  const offer = hash.has('o') ? decodeOffer(hash.get('o'), now, tz) : null;
  let slots;
  if (hash.has('o') && !offer) {
    // A link that cannot be read must never fall back to showing every open time.
    $('emptyTitle').textContent = t('invalidTitle');
    $('emptyBody').textContent = t('invalidBody');
    renderContact();
    show('empty');
    return;
  }
  if (!offer && config.publicPage === false) {
    $('emptyTitle').textContent = t('offersOnlyTitle');
    $('emptyBody').textContent = t('offersOnlyBody');
    renderContact();
    show('empty');
    return;
  }
  if (offer) {
    if (offer.expired) {
      $('emptyTitle').textContent = t('expiredTitle');
      $('emptyBody').textContent = t('expiredBody');
      renderContact();
      show('empty');
      return;
    }
    slots = offer.slots;
    if (offer.expiresAt) {
      const when = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-u-nu-latn' : lang, {
        timeZone: tz, weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
      }).format(offer.expiresAt);
      $('expiryNote').textContent = t('expiresAt', { when });
      $('expiryNote').hidden = false;
    }
  } else {
    slots = generateSlots(config.schedule || {}, now, tz);
  }

  // Admin mode: times the Provider marked as booked are no longer offered.
  const bookedSet = new Set(await loadBooked());
  if (bookedSet.size) slots = slots.filter((s) => !bookedSet.has(s));

  function renderContact() {
    const row = $('contactRow');
    row.innerHTML = '';
    if (hasWa) row.insertAdjacentHTML('beforeend', `<a class="btn wa" target="_blank" rel="noopener" href="${esc(whatsappLink(provider.whatsapp, ''))}">${esc(t('whatsapp'))}</a>`);
    if (hasMail) row.insertAdjacentHTML('beforeend', `<a class="btn" href="${esc(mailtoLink(provider.email, '', ''))}">${esc(t('email'))}</a>`);
  }

  if (!slots.length) {
    $('emptyTitle').textContent = t('contactUs');
    $('emptyBody').textContent = t('noSlots');
    renderContact();
    show('empty');
    return;
  }

  // --- render day groups
  $('days').innerHTML = groupByDate(slots).map(({ date, times }) =>
    `<div class="day">${esc(formatDay(date, lang))}</div><div class="times">` +
    times.map((tm) => `<button type="button" class="slot" data-slot="${date}T${tm}" aria-pressed="false">${esc(formatTime(tm, lang))}</button>`).join('') +
    '</div>').join('');
  $('days').addEventListener('click', (e) => {
    const b = e.target.closest('.slot');
    if (b) selectSlot(b.dataset.slot);
  });

  // --- message building
  const val = () => ({ name: $('fName').value.trim(), phone: $('fPhone').value.trim(), note: $('fNote').value.trim() });

  function bookingText() {
    const v = val();
    const tpl = msgTemplate(config, lang, 'booking');
    let text = fillTemplate(tpl, {
      provider: provider.name || '', slot: formatSlot(state.slot, lang), name: v.name, phone: v.phone, note: v.note,
    });
    if (v.note && !tpl.includes('{note}')) text += `\n${msgTemplate(config, lang, 'noteLabel')}: ${v.note}`;
    return text;
  }
  function subject() {
    return fillTemplate(msgTemplate(config, lang, 'bookingSubject'), { slot: formatSlot(state.slot, lang), provider: provider.name || '' });
  }
  function hrefs() {
    const text = bookingText();
    return {
      wa: hasWa ? whatsappLink(provider.whatsapp, text) : '',
      mail: hasMail ? mailtoLink(provider.email, subject(), text) : '',
    };
  }
  function refreshLinks() {
    const h = hrefs();
    if (hasWa) $('sendWa').href = h.wa;
    if (hasMail) $('sendMail').href = h.mail;
  }

  // Draft also records whether a send was attempted, so a reload (phones often reload on return
  // from WhatsApp) lands on "Did it send?" instead of silently on the form.
  function saveDraft() {
    safeSet(DRAFT_KEY, JSON.stringify({ slot: state.slot, ...val(), status: state.attempted ? 'attempted' : 'composed', channel: state.channel }));
  }

  // --- selection
  function selectSlot(slot) {
    state.slot = slot;
    document.querySelectorAll('.slot').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.slot === slot)));
    $('selSlot').textContent = formatSlot(slot, lang);
    $('formError').textContent = '';
    refreshLinks();
    show('form');
  }

  ['fName', 'fPhone', 'fNote'].forEach((id) => $(id).addEventListener('input', () => { refreshLinks(); saveDraft(); }));
  $('changeBtn').addEventListener('click', () => show('pick'));

  // --- send: validate, save Draft before the app opens, then ask "did it send?"
  function validate() {
    const v = val();
    if (!v.name) { $('formError').textContent = t('errName'); $('fName').focus(); return false; }
    if (!isValidPhone(v.phone, cc)) { $('formError').textContent = t('errPhone'); $('fPhone').focus(); return false; }
    $('formError').textContent = '';
    return true;
  }
  function onSend(channel) {
    return (e) => {
      if (!validate()) { e.preventDefault(); return; }
      // Use the normalised phone in the message so the Provider can tap-to-call or WhatsApp it.
      const v = val();
      $('fPhone').value = '+' + normalizePhone(v.phone, cc);
      refreshLinks();
      state.channel = channel;
      state.attempted = true;
      saveDraft();
      setTimeout(() => { prepareCheck(); show('check'); }, 400);
    };
  }
  $('sendWa').addEventListener('click', onSend('wa'));
  $('sendMail').addEventListener('click', onSend('mail'));

  function prepareCheck() {
    const other = state.channel === 'wa' ? 'mail' : 'wa';
    const available = other === 'wa' ? hasWa : hasMail;
    const b = $('otherBtn');
    b.hidden = !available;
    if (available) {
      b.textContent = t('otherChannel', { channel: t(other === 'wa' ? 'whatsapp' : 'email') });
      b.href = hrefs()[other];
      b.onclick = () => { state.channel = other; setTimeout(prepareCheck, 0); };
    }
  }

  $('yesBtn').addEventListener('click', () => {
    safeDel(DRAFT_KEY);
    state.attempted = false;
    $('doneBody').textContent = t('doneBody', { provider: provider.name || '', slot: formatSlot(state.slot, lang) });
    show('done');
  });
  $('editBtn').addEventListener('click', () => { state.attempted = false; saveDraft(); show('form'); });
  $('copyBtn').addEventListener('click', async () => {
    const ok = await copyText(bookingText());
    if (ok) { $('copyBtn').textContent = t('copied'); setTimeout(() => { $('copyBtn').textContent = t('copyMsg'); }, 1500); }
  });
  $('againBtn').addEventListener('click', () => { $('fNote').value = ''; show('pick'); });

  if (!hasWa && !hasMail) {
    $('formError').textContent = t('errNoChannel');
    $('sendWa').hidden = $('sendMail').hidden = true;
  }

  // --- restore an unsent Draft (only if its slot is still offered)
  try {
    const d = JSON.parse(safeGet(DRAFT_KEY) || 'null');
    if (d && slots.includes(d.slot)) {
      $('fName').value = d.name || ''; $('fPhone').value = d.phone || ''; $('fNote').value = d.note || '';
      selectSlot(d.slot);
      if (d.status === 'attempted' && (d.channel === 'wa' || d.channel === 'mail')) {
        state.attempted = true; state.channel = d.channel;
        prepareCheck(); show('check');
      } else {
        $('draftBanner').hidden = false;
      }
      return;
    }
  } catch { /* ignore a corrupt draft */ }
  show('pick');
}

main().catch((err) => {
  console.error(err);
  const el = $('fatal');
  el.textContent = 'Could not load this page: ' + err.message;
  el.hidden = false;
});
