// Adoption report for the project maintainer.
//   GOATCOUNTER_SITE=<code> GOATCOUNTER_TOKEN=<api token> node scripts/adoption-report.mjs [--days 30] [--json] [--names providers.private.json]
// --names: an optional LOCAL file mapping site ids to doctor names, e.g. { "alice.github.io~clinic": "Dr. Alice" }.
//          It is never sent anywhere (name it *.private.json: those files are git-ignored).
// Optional: GITHUB_REPO=owner/name (default ali-hamad/appointment-slots), GITHUB_TOKEN for a higher rate limit.
//
// It answers: how many forks exist, how many sites actually report usage (this also covers sites made with
// "Use this template", which GitHub does not count), and for each site how often it is used and how many
// anonymous visitors open its links. See docs/telemetry.md.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

/** "p/<siteId>/<event>" -> { id, event }, or null for any other path. */
export function parsePath(path) {
  const m = /^\/?p\/([^/]+)\/([a-z0-9-]+)$/.exec(String(path || ''));
  return m ? { id: m[1], event: m[2] } : null;
}

/** GoatCounter hit rows -> per-site totals. `count` is GoatCounter's own (visitor-based) count for that event. */
export function summarize(hits) {
  const sites = new Map();
  for (const h of hits || []) {
    const p = parsePath(h.path);
    if (!p) continue;
    if (!sites.has(p.id)) sites.set(p.id, { id: p.id, events: {} });
    const s = sites.get(p.id);
    s.events[p.event] = (s.events[p.event] || 0) + (Number(h.count) || 0);
  }
  const rows = [...sites.values()].map((s) => {
    const e = s.events;
    const sum = (...names) => names.reduce((n, k) => n + (e[k] || 0), 0);
    return {
      id: s.id,
      // 1. the doctor uses the provider tool and sends offers
      providerSessions: e['provider-opened'] || 0,
      offersSent: sum('offer-sent-whatsapp', 'offer-sent-email'),
      // 2. clients ask for a time ("sent" = Send tapped; "confirmed" = they tapped "Yes, it was sent")
      asksSent: sum('ask-whatsapp', 'ask-email'),
      asksConfirmed: e['ask-confirmed'] || 0,
      // 3. clients pick a slot and send it
      picksSent: sum('booking-whatsapp', 'booking-email'),
      picksConfirmed: e['booking-confirmed'] || 0,
      // provider features
      extraTimesAdded: e['extra-times-added'] || 0,
      expirySet: Object.entries(e).filter(([k]) => k.startsWith('expiry-')).reduce((n, [, v]) => n + v, 0),
      // context
      visitors: e.visit || 0, // anonymous visitors to the client pages
      linksOpened: e['offer-opened'] || 0, // clients who opened an offer link
      requestsConfirmed: sum('ask-confirmed', 'booking-confirmed'),
      setUp: Boolean(e['setup-opened'] || e['provider-opened']),
      events: e,
    };
  });
  rows.sort((a, b) => (b.visitors + b.providerSessions) - (a.visitors + a.providerSessions));
  return rows;
}

/** A GitHub fork "alice/clinic" is hosted at the site id "alice.github.io~clinic". */
export const forkSiteId = (fullName) => {
  const [owner, repo] = String(fullName).toLowerCase().split('/');
  return `${owner}.github.io~${repo}`;
};

export function matchForks(forks, rows) {
  const reporting = new Set(rows.map((r) => r.id));
  return (forks || []).map((f) => ({ ...f, reporting: reporting.has(forkSiteId(f.full_name)) }));
}

async function getJson(url, headers) {
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  return res.json();
}

async function fetchHits(site, token, days) {
  const end = new Date();
  const start = new Date(end.getTime() - days * 86400000);
  const hits = [];
  const seen = [];
  for (let page = 0; page < 20; page++) {
    const q = new URLSearchParams({ start: start.toISOString(), end: end.toISOString(), limit: '100' });
    if (seen.length) q.set('exclude_paths', seen.join(','));
    const data = await getJson(`https://${site}.goatcounter.com/api/v0/stats/hits?${q}`, { Authorization: `Bearer ${token}` });
    for (const h of data.hits || []) { hits.push(h); seen.push(h.path_id); }
    if (!data.more) break;
  }
  return hits;
}

async function fetchForks(repo, token) {
  const headers = { Accept: 'application/vnd.github+json', ...(token ? { Authorization: `Bearer ${token}` } : {}) };
  const info = await getJson(`https://api.github.com/repos/${repo}`, headers);
  const forks = [];
  for (let page = 1; page <= 10; page++) {
    const batch = await getJson(`https://api.github.com/repos/${repo}/forks?per_page=100&page=${page}`, headers);
    forks.push(...batch.map((f) => ({ full_name: f.full_name, pushed_at: f.pushed_at, has_pages: f.has_pages, stars: f.stargazers_count })));
    if (batch.length < 100) break;
  }
  return { forkCount: info.forks_count, stars: info.stargazers_count, forks };
}

async function main() {
  const args = process.argv.slice(2);
  const days = Number(args[args.indexOf('--days') + 1]) || 30;
  const asJson = args.includes('--json');
  const repo = process.env.GITHUB_REPO || 'ali-hamad/appointment-slots';
  const site = process.env.GOATCOUNTER_SITE;
  const token = process.env.GOATCOUNTER_TOKEN;

  const gh = await fetchForks(repo, process.env.GITHUB_TOKEN);
  let rows = [];
  if (site && token) rows = summarize(await fetchHits(site, token, days));
  let names = {};
  const namesFile = args[args.indexOf('--names') + 1];
  if (args.includes('--names') && namesFile) names = JSON.parse(readFileSync(namesFile, 'utf8'));
  const label = (id) => (names[id] ? `${names[id]} (${id})` : id);
  const forks = matchForks(gh.forks, rows);
  const report = {
    periodDays: days,
    repo, forkCount: gh.forkCount, stars: gh.stars,
    forksWithPages: forks.filter((f) => f.has_pages).length,
    forksReporting: forks.filter((f) => f.reporting).length,
    sitesReporting: rows.length,
    sitesSetUp: rows.filter((r) => r.setUp).length,
    sites: rows.map((r) => ({ ...r, name: names[r.id] || null })),
  };
  if (asJson) return console.log(JSON.stringify(report, null, 2));

  console.log(`\nAdoption report for ${repo} (last ${days} days)\n`);
  console.log(`GitHub forks: ${report.forkCount} (${report.forksWithPages} with Pages on, ${report.forksReporting} reporting usage). Stars: ${report.stars}`);
  if (!(site && token)) {
    console.log('\nNo usage data: set GOATCOUNTER_SITE and GOATCOUNTER_TOKEN to include per-site usage.');
    return;
  }
  console.log(`Sites reporting usage (forks + template copies): ${report.sitesReporting}, of which set up: ${report.sitesSetUp}\n`);
  const pad = (v, n) => String(v).padEnd(n);
  console.log(`${pad('provider', 40)}${pad('tool opens', 12)}${pad('offers sent', 13)}${pad('asks sent/conf', 16)}${pad('picks sent/conf', 17)}${pad('extra times', 13)}expiry set`);
  for (const r of rows) console.log(`${pad(label(r.id), 40)}${pad(r.providerSessions, 12)}${pad(r.offersSent, 13)}${pad(`${r.asksSent}/${r.asksConfirmed}`, 16)}${pad(`${r.picksSent}/${r.picksConfirmed}`, 17)}${pad(r.extraTimesAdded, 13)}${r.expirySet}`);
  console.log('\ntool opens = provider page unlocked; offers sent = Send tapped on an offer;');
  console.log('asks = clients asking for a time; picks = clients choosing a slot and sending it.');
  console.log('extra times = the doctor added extra times to an offer; expiry set = the doctor chose a link expiry (which option is in the --json output).');
  console.log('"sent" = Send tapped; "conf" = client tapped "Yes, it was sent". Counts come from GoatCounter (see docs/telemetry.md).');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}
