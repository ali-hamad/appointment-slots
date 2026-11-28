import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { needsSetup } from '../src/common.js';
import { verifyPin } from '../src/pin.js';

const read = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));

test('the shipped config.json is a blank template that tells people to run setup', () => {
  const config = read('config.json');
  assert.equal(needsSetup(config), true); // a new copy opens on "not set up yet"
  assert.match(config._note, /setup/i);
  assert.equal(config.provider.name, '');
  assert.equal(config.provider.whatsapp, '');
  assert.equal(config.provider.email, '');
  assert.equal(config.publicPage, false);
  assert.notEqual(config.telemetry, false); // telemetry is documented as on by default
});

test('a blank copy can never send requests to a placeholder number', () => {
  const text = JSON.stringify(read('config.json'));
  assert.ok(!text.includes('555'), 'no fictional phone number');
  assert.ok(!text.includes('example.com'), 'no placeholder email');
});

test('the example clinic config is a complete, set-up site with the default PIN', async () => {
  const config = read('examples/clinic.config.json');
  assert.equal(needsSetup(config), false);
  assert.equal(await verifyPin('1234', config.provider.pin), true);
  assert.equal(typeof config.provider.name, 'object'); // bilingual
});

test('the release version is 1.0.0 and the package cannot be published by accident', () => {
  const pkg = read('package.json');
  assert.equal(pkg.version, '1.0.0');
  assert.equal(pkg.private, true);
  assert.match(readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8'), /## \[1\.0\.0\]/);
});
