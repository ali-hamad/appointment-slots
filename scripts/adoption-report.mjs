// Adoption report for the project maintainer.
//   GOATCOUNTER_SITE=<code> GOATCOUNTER_TOKEN=<api token> node scripts/adoption-report.mjs [--days 30] [--json]
// Optional: GITHUB_REPO=owner/name (default ali-hamad/appointment-slots), GITHUB_TOKEN for a higher rate limit.
//
// It answers: how many forks exist, how many sites actually report usage (this also covers sites made with
// "Use this template", which GitHub does not count), and for each site how often it is used and how many
// anonymous visitors open its links. See docs/telemetry.md.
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
      visitors: e.visit || 0, // anonymous visitors to the client pages
      linksOpened: e['offer-opened'] || 0, // clients who opened an offer link
      requestsConfirmed: sum('ask-confirmed', 'booking-confirmed'),
      providerSessions: e['provider-opened'] || 0, // how often the provider used the tool
      offersSent: sum('offer-sent-whatsapp', 'offer-sent-email'),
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
  const forks = matchForks(gh.forks, rows);
  const report = {
    periodDays: days,
    repo, forkCount: gh.forkCount, stars: gh.stars,
    forksWithPages: forks.filter((f) => f.has_pages).length,
    forksReporting: forks.filter((f) => f.reporting).length,
    sitesReporting: rows.length,
    sitesSetUp: rows.filter((r) => r.setUp).length,
    sites: rows,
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
  console.log(`${pad('site', 44)}${pad('visitors', 10)}${pad('links', 8)}${pad('requests', 10)}${pad('provider', 10)}offers sent`);
  for (const r of rows) console.log(`${pad(r.id, 44)}${pad(r.visitors, 10)}${pad(r.linksOpened, 8)}${pad(r.requestsConfirmed, 10)}${pad(r.providerSessions, 10)}${r.offersSent}`);
  console.log('\nvisitors = anonymous visitors to client pages; links = offer links opened; requests = confirmed "sent";');
  console.log('provider = provider-page opens; offers sent = Send tapped on the provider page. Counts come from GoatCounter.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}
