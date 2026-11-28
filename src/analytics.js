// Optional usage counts through GoatCounter (https://www.goatcounter.com): no cookies, no personal data.
// Nothing loads unless the Provider enters a GoatCounter site code in Setup (config.analytics.goatcounter).
// Only event NAMES are sent (e.g. "offer-opened"), never names, phone numbers, notes or chosen times.

const CODE_RE = /^[a-z0-9][a-z0-9-]{0,40}$/i;
let enabled = false;
const queue = [];

export const isValidCode = (code) => CODE_RE.test(String(code || '').trim());

/** The Provider's GoatCounter dashboard address, or '' when analytics is off. */
export function analyticsUrl(config) {
  const code = String(config?.analytics?.goatcounter || '').trim();
  return isValidCode(code) ? `https://${code.toLowerCase()}.goatcounter.com` : '';
}

function flush() {
  const gc = window.goatcounter;
  if (!gc || typeof gc.count !== 'function') return;
  while (queue.length) gc.count(queue.shift());
}

/** pageview: count this page load (client pages). Provider pages pass false so the Provider's own visits are not counted. */
export function initAnalytics(config, { pageview = true } = {}) {
  const base = analyticsUrl(config);
  if (!base) return;
  if (new URLSearchParams(location.search).get('preview')) return; // previewing in setup is not real usage
  if (['localhost', '127.0.0.1'].includes(location.hostname)) return;
  enabled = true;
  window.goatcounter = { no_onload: true, endpoint: `${base}/count` };
  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://gc.zgo.at/count.js';
  s.dataset.goatcounter = `${base}/count`;
  s.dataset.goatcounterSettings = JSON.stringify({ no_onload: true });
  s.onload = () => { if (pageview) queue.unshift({ path: location.pathname }); flush(); };
  document.head.appendChild(s);
}

export function track(name) {
  if (!enabled) return;
  queue.push({ path: `event/${name}`, title: name, event: true });
  flush();
}
