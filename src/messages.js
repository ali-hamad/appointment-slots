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

/**
 * One line per day. Regular runs of 4+ times collapse to "10:10 AM - 2:50 PM (every 10 min)".
 * `every(n)` supplies the localised "every n min" text.
 */
export function formatSlotList(slots, lang, every = (n) => `every ${n} min`) {
  return groupByDate(slots).map(({ date, times }) => {
    const mins = times.map((tm) => Number(tm.slice(0, 2)) * 60 + Number(tm.slice(3)));
    const parts = [];
    for (let i = 0; i < times.length;) {
      const step = mins[i + 1] - mins[i];
      let j = i + 1;
      while (step > 0 && j + 1 < times.length && mins[j + 1] - mins[j] === step) j++;
      if (step > 0 && j - i + 1 >= 4) {
        parts.push(`${formatTime(times[i], lang)} - ${formatTime(times[j], lang)} (${every(step)})`);
        i = j + 1;
      } else { parts.push(formatTime(times[i], lang)); i++; }
    }
    return `\u2022 ${formatDay(date, lang)}: ${parts.join(', ')}`;
  }).join('\n');
}

export function fillTemplate(template, vars) {
  return String(template).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}
