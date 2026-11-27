// Pure slot logic. A Slot is a wall-clock string in the Provider's timezone: "YYYY-MM-DDTHH:MM".
// Nothing here reads the system clock or the browser timezone: `now` and `timeZone` are arguments.

export const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

export function zonedNow(now, timeZone) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(now);
  const g = (t) => parts.find((p) => p.type === t).value;
  return { date: `${g('year')}-${g('month')}-${g('day')}`, minutes: Number(g('hour')) * 60 + Number(g('minute')) };
}

export function dayNumber(date) {
  const [y, m, d] = date.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86400000);
}

export function addDays(date, n) {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

export function weekdayOf(date) {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function toMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function fromMinutes(min) {
  return `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
}

export function parseSlot(slot) {
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/.exec(slot);
  return m ? { date: m[1], time: m[2] } : null;
}

/** Minutes since a fixed wall-clock epoch, for comparing wall-clock instants in one timezone. */
function absMinutes(date, minutes) {
  return dayNumber(date) * 1440 + minutes;
}

export function isFuture(slot, now, timeZone, minNoticeMinutes = 0) {
  const p = parseSlot(slot);
  if (!p) return false;
  const z = zonedNow(now, timeZone);
  return absMinutes(p.date, toMinutes(p.time)) >= absMinutes(z.date, z.minutes) + minNoticeMinutes;
}

/**
 * schedule: { slotMinutes, daysAhead, minNoticeMinutes, daysOff: ['YYYY-MM-DD'],
 *             week: { mon: [['09:00','13:00'], ['16:00','20:00']], ... } }
 * Gaps between ranges are breaks. Returns Slot strings, sorted.
 */
export function generateSlots(schedule, now, timeZone) {
  const { slotMinutes = 30, daysAhead = 7, minNoticeMinutes = 120, week = {}, daysOff = [] } = schedule;
  const z = zonedNow(now, timeZone);
  const nowAbs = absMinutes(z.date, z.minutes);
  const out = [];
  for (let i = 0; i < daysAhead; i++) {
    const date = addDays(z.date, i);
    if (daysOff.includes(date)) continue;
    const ranges = week[DAY_KEYS[weekdayOf(date)]] || [];
    for (const [start, end] of ranges) {
      const e = toMinutes(end);
      for (let t = toMinutes(start); t + slotMinutes <= e; t += slotMinutes) {
        if (absMinutes(date, t) >= nowAbs + minNoticeMinutes) out.push(`${date}T${fromMinutes(t)}`);
      }
    }
  }
  return out.sort();
}

/** Group Slots by date: [{ date, times: ['09:00', ...] }] */
export function groupByDate(slots) {
  const map = new Map();
  for (const s of slots) {
    const p = parseSlot(s);
    if (!p) continue;
    if (!map.has(p.date)) map.set(p.date, []);
    map.get(p.date).push(p.time);
  }
  return [...map].map(([date, times]) => ({ date, times }));
}
