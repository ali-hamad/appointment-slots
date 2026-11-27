// Setup form: edits a copy of config.json in the browser and lets the Provider save it to the repo.
import { loadConfig, initShell, LOCALES, copyText } from './common.js';
import { DAY_KEYS, generateSlots } from './slots.js';

const $ = (id) => document.getElementById(id);

function githubEditUrl() {
  // https://<owner>.github.io/<repo>/setup.html -> https://github.com/<owner>/<repo>/edit/main/config.json
  const m = /^([^.]+)\.github\.io$/.exec(location.hostname);
  const repo = location.pathname.split('/').filter(Boolean)[0];
  return m && repo ? `https://github.com/${m[1]}/${repo}/edit/main/config.json` : 'https://github.com/';
}

async function main() {
  const config = await loadConfig();
  const { t } = initShell(config);

  // time zones
  let zones = [];
  try { zones = Intl.supportedValuesOf('timeZone'); } catch { /* older browsers */ }
  $('tzlist').innerHTML = zones.map((z) => `<option value="${z}">`).join('');
  $('lLang').innerHTML = Object.entries(LOCALES).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join('');

  // schedule rows: open, from, to, break from, break to
  const week = config.schedule?.week || {};
  $('sched').innerHTML = DAY_KEYS.map((k) => `
    <div class="d" data-day="${k}">
      <label style="margin:0"><input type="checkbox" class="on"> ${t('day_' + k)}</label>
      <input type="time" class="a" aria-label="${t('from')}"><input type="time" class="b" aria-label="${t('to')}">
      <input type="time" class="c" aria-label="${t('breakFrom')}"><input type="time" class="e" aria-label="${t('breakTo')}">
    </div>`).join('');

  // fill from config
  $('pName').value = config.provider?.name || '';
  $('pWa').value = config.provider?.whatsapp || '';
  $('pEmail').value = config.provider?.email || '';
  $('bTitle').value = config.brand?.title || '';
  $('bTagline').value = config.brand?.tagline || '';
  $('bLogo').value = config.brand?.logo || '';
  $('bThumb').value = config.brand?.thumbnail || '';
  $('bAccent').value = config.brand?.accent || '#0f766e';
  $('lTz').value = config.locale?.timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone;
  $('lCc').value = config.locale?.defaultCountryCode || '';
  $('lLang').value = config.locale?.defaultLanguage || 'en';
  $('sSlot').value = config.schedule?.slotMinutes || 30;
  $('sDays').value = config.schedule?.daysAhead || 7;
  $('sNotice').value = config.schedule?.minNoticeMinutes ?? 120;
  $('sOff').value = (config.schedule?.daysOff || []).join(', ');
  document.querySelectorAll('#sched .d').forEach((row) => {
    const ranges = week[row.dataset.day] || [];
    row.querySelector('.on').checked = ranges.length > 0;
    if (ranges[0]) { row.querySelector('.a').value = ranges[0][0]; row.querySelector('.b').value = ranges[ranges.length - 1][1]; }
    if (ranges.length > 1) { row.querySelector('.c').value = ranges[0][1]; row.querySelector('.e').value = ranges[1][0]; }
  });

  function build() {
    const wk = {};
    document.querySelectorAll('#sched .d').forEach((row) => {
      const q = (c) => row.querySelector('.' + c).value;
      if (!row.querySelector('.on').checked || !q('a') || !q('b')) { wk[row.dataset.day] = []; return; }
      wk[row.dataset.day] = q('c') && q('e') ? [[q('a'), q('c')], [q('e'), q('b')]] : [[q('a'), q('b')]];
    });
    return {
      provider: { name: $('pName').value.trim(), whatsapp: $('pWa').value.trim(), email: $('pEmail').value.trim() },
      brand: {
        title: $('bTitle').value.trim(), tagline: $('bTagline').value.trim(),
        description: config.brand?.description || '', logo: $('bLogo').value.trim(),
        thumbnail: $('bThumb').value.trim(), accent: $('bAccent').value,
      },
      locale: {
        defaultLanguage: $('lLang').value, languages: config.locale?.languages || ['en', 'ar'],
        timeZone: $('lTz').value.trim() || 'UTC', defaultCountryCode: $('lCc').value.replace(/\D/g, ''),
      },
      schedule: {
        slotMinutes: Number($('sSlot').value) || 30, daysAhead: Number($('sDays').value) || 7,
        minNoticeMinutes: Number($('sNotice').value) || 0, daysOff: $('sOff').value.split(/[\s,;]+/).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)), week: wk,
      },
      messages: config.messages || {},
    };
  }

  function update() {
    const cfg = build();
    $('out').value = JSON.stringify(cfg, null, 2) + '\n';
    try {
      const n = generateSlots(cfg.schedule, new Date(), cfg.locale.timeZone).length;
      $('preview').textContent = t('previewSlots', { n, d: cfg.schedule.daysAhead });
    } catch { $('preview').textContent = ''; }
  }
  $('form').addEventListener('input', update);
  $('form').addEventListener('change', update);

  $('dl').addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([$('out').value], { type: 'application/json' }));
    a.download = 'config.json';
    a.click();
    URL.revokeObjectURL(a.href);
  });
  $('cp').addEventListener('click', async () => {
    if (await copyText($('out').value)) { $('cp').textContent = t('copied'); setTimeout(() => { $('cp').textContent = t('copyConfig'); }, 1500); }
  });
  $('gh').href = githubEditUrl();
  update();
}

main().catch((err) => {
  console.error(err);
  const el = $('fatal');
  el.textContent = 'Could not load this page: ' + err.message;
  el.hidden = false;
});
