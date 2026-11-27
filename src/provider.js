// Provider tool: pick slots, set link expiry, send the Offer by WhatsApp / email / share sheet.
import { loadConfig, initShell, esc, msgTemplate, safeGet, safeSet, safeDel, copyText } from './common.js';
import { generateSlots, groupByDate } from './slots.js';
import { encodeOffer } from './offer.js';
import { formatDay, formatTime, formatSlotList, fillTemplate } from './messages.js';
import { whatsappLink, mailtoLink, looksLikeEmail, isValidPhone, normalizePhone } from './links.js';

const $ = (id) => document.getElementById(id);
const SEL_KEY = 'prov:unticked';
const ATTEMPT_KEY = 'prov:attempt';

async function main() {
  const config = await loadConfig();
  const { lang, t } = initShell(config);
  const tz = config.locale?.timeZone || 'UTC';
  const cc = config.locale?.defaultCountryCode || '';
  const providerName = config.provider?.name || '';
  $('tzNote').textContent = t('tz', { tz });
  $('main').hidden = false;

  const all = generateSlots(config.schedule || {}, new Date(), tz);
  // Remember what was UNticked, so newly appearing days start ticked (everything offered by default).
  let unticked = [];
  try { unticked = JSON.parse(safeGet(SEL_KEY) || '[]'); } catch { /* ignore */ }
  const selected = new Set(all.filter((s) => !unticked.includes(s)));
  let lastLink = '';
  let dirty = false; // true once the Provider hand-edits the message
  let channel = null;

  const base = new URL('./', location.href).href;

  function expiryDate() {
    const v = $('expiry').value;
    let hours = 0;
    if (v === 'custom') {
      const n = Math.max(1, Number($('customN').value) || 0);
      hours = $('customUnit').value === 'd' ? n * 24 : n;
    } else if (v) hours = parseInt(v, 10);
    return hours ? new Date(Date.now() + hours * 3600000) : null;
  }

  function currentSlots() { return all.filter((s) => selected.has(s)); }

  function buildLink() {
    const expiresAt = expiryDate();
    return base + '#o=' + encodeOffer(currentSlots(), expiresAt ? { expiresAt } : {});
  }

  function buildText(link) {
    return fillTemplate(msgTemplate(config, lang, 'offer'), {
      provider: providerName, slots: formatSlotList(currentSlots(), lang), link,
    });
  }

  function recipient() {
    const r = $('recipient').value.trim();
    if (looksLikeEmail(r)) return { email: r, phone: '' };
    if (r && isValidPhone(r, cc)) return { email: '', phone: normalizePhone(r, cc) };
    return { email: '', phone: '' };
  }

  function hrefs(text) {
    const r = recipient();
    const subj = fillTemplate(msgTemplate(config, lang, 'offerSubject'), { provider: providerName });
    return { wa: whatsappLink(r.phone, text), mail: mailtoLink(r.email, subj, text) };
  }

  /** Rebuilds the link and message. If the text was hand-edited, only the link inside it is replaced. */
  function refresh() {
    const link = buildLink();
    if (!dirty || !$('msg').value) {
      $('msg').value = buildText(link);
      dirty = false;
    } else if (lastLink && $('msg').value.includes(lastLink)) {
      $('msg').value = $('msg').value.replace(lastLink, link);
    }
    lastLink = link;
    const h = hrefs($('msg').value);
    $('sendWa').href = h.wa;
    $('sendMail').href = h.mail;
    $('count').textContent = t('selectedCount', { n: selected.size });
    const exp = expiryDate();
    $('expiryInfo').textContent = exp
      ? t('expiresAt', { when: new Intl.DateTimeFormat(lang === 'ar' ? 'ar-u-nu-latn' : lang, { timeZone: tz, weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(exp) })
      : '';
    safeSet(SEL_KEY, JSON.stringify(all.filter((s) => !selected.has(s))));
  }

  // --- slot grid
  $('days').innerHTML = groupByDate(all).map(({ date, times }) =>
    `<div class="day">${esc(formatDay(date, lang))}</div><div class="times">` +
    times.map((tm) => {
      const s = `${date}T${tm}`;
      return `<button type="button" class="slot${selected.has(s) ? ' on' : ''}" data-slot="${s}" aria-pressed="${selected.has(s)}">${esc(formatTime(tm, lang))}</button>`;
    }).join('') + '</div>').join('');
  if (!all.length) $('days').innerHTML = `<p class="muted">${esc(t('noSlots'))}</p>`;

  function paint() {
    document.querySelectorAll('.slot').forEach((b) => {
      const on = selected.has(b.dataset.slot);
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
  }
  $('days').addEventListener('click', (e) => {
    const b = e.target.closest('.slot');
    if (!b) return;
    const s = b.dataset.slot;
    if (selected.has(s)) selected.delete(s); else selected.add(s);
    paint(); refresh();
  });
  $('allBtn').addEventListener('click', () => { all.forEach((s) => selected.add(s)); paint(); refresh(); });
  $('noneBtn').addEventListener('click', () => { selected.clear(); paint(); refresh(); });

  $('recipient').addEventListener('input', refresh);
  $('expiry').addEventListener('change', () => { $('customWrap').hidden = $('expiry').value !== 'custom'; refresh(); });
  $('customN').addEventListener('input', refresh);
  $('customUnit').addEventListener('change', refresh);
  $('msg').addEventListener('input', () => { dirty = true; const h = hrefs($('msg').value); $('sendWa').href = h.wa; $('sendMail').href = h.mail; });

  // --- sending
  function guard(e) {
    if (!selected.size) { e.preventDefault(); $('error').textContent = t('noneSelected'); return false; }
    $('error').textContent = '';
    refresh(); // fresh expiry timestamp at the moment of sending
    return true;
  }
  function afterSend(ch) {
    channel = ch;
    safeSet(ATTEMPT_KEY, ch); // survives a reload when the phone switches apps
    setTimeout(() => { prepareCheck(); $('check').hidden = false; $('check').scrollIntoView({ behavior: 'smooth' }); }, 400);
  }
  $('sendWa').addEventListener('click', (e) => { if (guard(e)) afterSend('wa'); });
  $('sendMail').addEventListener('click', (e) => { if (guard(e)) afterSend('mail'); });

  function prepareCheck() {
    const other = channel === 'wa' ? 'mail' : 'wa';
    const b = $('otherBtn');
    b.textContent = t('otherChannel', { channel: t(other === 'wa' ? 'whatsapp' : 'email') });
    b.href = hrefs($('msg').value)[other];
    b.onclick = () => { channel = other; setTimeout(prepareCheck, 0); };
  }

  $('yesBtn').addEventListener('click', () => { safeDel(ATTEMPT_KEY); $('sentNote').hidden = false; $('anotherBtn').hidden = false; });
  $('editBtn').addEventListener('click', () => { safeDel(ATTEMPT_KEY); $('check').hidden = true; $('msg').focus(); });
  $('anotherBtn').addEventListener('click', () => {
    safeDel(ATTEMPT_KEY);
    $('recipient').value = ''; $('sentNote').hidden = true; $('anotherBtn').hidden = true; $('check').hidden = true;
    refresh(); window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  const flash = (btn, label) => async () => {
    const ok = await copyText(label());
    if (ok) { const old = btn.textContent; btn.textContent = t('copied'); setTimeout(() => { btn.textContent = old; }, 1500); }
  };
  $('copyLinkBtn').addEventListener('click', (e) => { refresh(); flash($('copyLinkBtn'), () => lastLink)(e); });
  $('copyMsgBtn').addEventListener('click', flash($('copyMsgBtn'), () => $('msg').value));

  if (navigator.share) {
    $('shareBtn').hidden = false;
    $('shareBtn').addEventListener('click', async () => {
      if (!selected.size) { $('error').textContent = t('noneSelected'); return; }
      refresh();
      try { await navigator.share({ text: $('msg').value }); channel = 'wa'; prepareCheck(); $('check').hidden = false; } catch { /* cancelled */ }
    });
  }

  refresh();
  const pending = safeGet(ATTEMPT_KEY);
  if (pending === 'wa' || pending === 'mail') { channel = pending; prepareCheck(); $('check').hidden = false; }
}

main().catch((err) => {
  console.error(err);
  const el = $('fatal');
  el.textContent = 'Could not load this page: ' + err.message;
  el.hidden = false;
});
