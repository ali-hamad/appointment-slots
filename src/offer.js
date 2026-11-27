// An Offer is the set of Slots (and an optional expiry) encoded into a URL-safe string.
// Format: v1[.e<base36 epoch minutes>].<YYYYMMDD>-<minuteOfDay>_<start>~<end>~<step>_...[.<YYYYMMDD>-...]
// No localized text is ever stored in it.
import { parseSlot, toMinutes, fromMinutes, isFuture } from './slots.js';

export function encodeOffer(slots, { expiresAt } = {}) {
  const groups = new Map();
  for (const s of [...new Set(slots)].sort()) {
    const p = parseSlot(s);
    if (!p) continue;
    const key = p.date.replaceAll('-', '');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(toMinutes(p.time));
  }
  // Regular runs (same step, 4+ times) are written as start~end~step to keep links short.
  const pack = (mins) => {
    const out = [];
    for (let i = 0; i < mins.length;) {
      const step = mins[i + 1] - mins[i];
      let j = i + 1;
      while (step > 0 && j + 1 < mins.length && mins[j + 1] - mins[j] === step) j++;
      if (step > 0 && j - i + 1 >= 4) { out.push(`${mins[i]}~${mins[j]}~${step}`); i = j + 1; } else { out.push(String(mins[i])); i++; }
    }
    return out.join('_');
  };
  const parts = ['v1'];
  if (expiresAt instanceof Date && !Number.isNaN(expiresAt.getTime())) {
    parts.push('e' + Math.floor(expiresAt.getTime() / 60000).toString(36));
  }
  for (const [key, mins] of groups) parts.push(`${key}-${pack(mins)}`);
  return parts.join('.');
}

/**
 * Returns { slots, expiresAt: Date|null, expired: boolean } or null if the string is not a valid Offer.
 * Past Slots are dropped. The Offer is expired when its explicit expiry has passed
 * or when no future Slot remains (i.e. the last Slot has passed).
 */
export function decodeOffer(str, now, timeZone) {
  if (typeof str !== 'string' || str.length > 4000) return null;
  const parts = str.split('.');
  if (parts[0] !== 'v1') return null;
  let expiresAt = null;
  const slots = [];
  for (const part of parts.slice(1)) {
    if (part.startsWith('e')) {
      if (!/^e[0-9a-z]{1,10}$/.test(part)) return null;
      expiresAt = new Date(parseInt(part.slice(1), 36) * 60000);
      continue;
    }
    const m = /^(\d{4})(\d{2})(\d{2})-(\d{1,4}(?:~\d{1,4}~\d{1,3})?(?:_\d{1,4}(?:~\d{1,4}~\d{1,3})?)*)$/.exec(part);
    if (!m) return null;
    for (const token of m[4].split('_')) {
      const [a, b, step] = token.split('~').map(Number);
      const last = b === undefined ? a : b;
      if (last >= 1440 || a >= 1440 || (b !== undefined && (step < 1 || b < a || (b - a) / step > 300))) return null;
      for (let min = a; min <= last; min += step || 1) slots.push(`${m[1]}-${m[2]}-${m[3]}T${fromMinutes(min)}`);
    }
  }
  if (!slots.length) return null;
  const future = slots.filter((s) => isFuture(s, now, timeZone));
  const expired = future.length === 0 || (expiresAt !== null && expiresAt.getTime() <= now.getTime());
  return { slots: expired ? [] : future, expiresAt, expired };
}
