// An Offer is the set of Slots (and an optional expiry) encoded into a URL-safe string.
// Format: v1[.e<base36 epoch minutes>].<YYYYMMDD>-<minuteOfDay>_<minuteOfDay>.<YYYYMMDD>-...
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
  const parts = ['v1'];
  if (expiresAt instanceof Date && !Number.isNaN(expiresAt.getTime())) {
    parts.push('e' + Math.floor(expiresAt.getTime() / 60000).toString(36));
  }
  for (const [key, mins] of groups) parts.push(`${key}-${mins.join('_')}`);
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
    const m = /^(\d{4})(\d{2})(\d{2})-(\d{1,4}(?:_\d{1,4})*)$/.exec(part);
    if (!m) return null;
    for (const min of m[4].split('_').map(Number)) {
      if (min >= 1440) return null;
      slots.push(`${m[1]}-${m[2]}-${m[3]}T${fromMinutes(min)}`);
    }
  }
  if (!slots.length) return null;
  const future = slots.filter((s) => isFuture(s, now, timeZone));
  const expired = future.length === 0 || (expiresAt !== null && expiresAt.getTime() <= now.getTime());
  return { slots: expired ? [] : future, expiresAt, expired };
}
