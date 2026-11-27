import { parseSlot, groupByDate } from './slots.js';

export function localeFor(lang) {
  return lang === 'ar' ? 'ar-u-nu-latn' : lang;
}

function slotDate(slot) {
  const p = parseSlot(slot);
  const [y, m, d] = p.date.split('-').map(Number);
  const [h, mi] = p.time.split(':').map(Number);
  return new Date(Date.UTC(y, m - 1, d, h, mi));
}

/** Wall-clock formatting: the Slot's own date/time, never shifted by the viewer's timezone. */
export function formatSlot(slot, lang) {
  return new Intl.DateTimeFormat(localeFor(lang), {
    timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit',
  }).format(slotDate(slot));
}

export function formatDay(date, lang) {
  return new Intl.DateTimeFormat(localeFor(lang), {
    timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long',
  }).format(slotDate(`${date}T00:00`));
}

export function formatTime(time, lang) {
  return new Intl.DateTimeFormat(localeFor(lang), {
    timeZone: 'UTC', hour: 'numeric', minute: '2-digit',
  }).format(slotDate(`2000-01-01T${time}`));
}

/** One line per day: "• Saturday, 28 November: 4:00 PM, 5:00 PM" */
export function formatSlotList(slots, lang) {
  return groupByDate(slots)
    .map(({ date, times }) => `• ${formatDay(date, lang)}: ${times.map((t) => formatTime(t, lang)).join(', ')}`)
    .join('\n');
}

export function fillTemplate(template, vars) {
  return String(template).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}
