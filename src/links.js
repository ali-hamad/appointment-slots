// Builders for WhatsApp and email deep links. Pure functions.

/** Digits only, international format. A leading 0 is replaced by the default country code; 00 is dropped. */
export function normalizePhone(input, defaultCountryCode = '') {
  const raw = String(input || '').trim();
  const hadPlus = raw.startsWith('+');
  let d = raw.replace(/\D/g, '');
  if (!hadPlus) {
    if (d.startsWith('00')) d = d.slice(2);
    else if (d.startsWith('0')) d = String(defaultCountryCode).replace(/\D/g, '') + d.replace(/^0+/, '');
  }
  return d;
}

export function isValidPhone(input, defaultCountryCode = '') {
  const d = normalizePhone(input, defaultCountryCode);
  return d.length >= 7 && d.length <= 15;
}

/** With no phone, WhatsApp opens its own contact picker. */
export function whatsappLink(phone, text) {
  const d = phone ? String(phone).replace(/\D/g, '') : '';
  return `https://wa.me/${d}?text=${encodeURIComponent(text)}`;
}

export function mailtoLink(to, subject, body) {
  return `mailto:${to ? encodeURIComponent(to).replace('%40', '@') : ''}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function looksLikeEmail(s) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s || '').trim());
}
