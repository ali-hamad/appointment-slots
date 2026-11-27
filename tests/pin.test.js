import test from 'node:test';
import assert from 'node:assert/strict';
import { hashPin, verifyPin, isValidPin, hasPin } from '../src/pin.js';

test('a PIN verifies, a wrong one does not', async () => {
  const rec = await hashPin('4821');
  assert.equal(await verifyPin('4821', rec), true);
  assert.equal(await verifyPin('4822', rec), false);
  assert.equal(await verifyPin('', rec), false);
  assert.equal(await verifyPin('48210', rec), false);
});

test('the stored record never contains the PIN and is salted', async () => {
  const a = await hashPin('1234');
  const b = await hashPin('1234');
  assert.notEqual(a.salt, b.salt);
  assert.notEqual(a.hash, b.hash);
  assert.ok(!JSON.stringify(a).includes('1234'));
  assert.equal(await verifyPin('1234', a), true);
  assert.equal(await verifyPin('1234', b), true);
});

test('broken or missing records fail closed', async () => {
  assert.equal(await verifyPin('1234', null), false);
  assert.equal(await verifyPin('1234', {}), false);
  assert.equal(await verifyPin('1234', { salt: '!!!', hash: 'x' }), false);
  const rec = await hashPin('1234');
  assert.equal(await verifyPin('1234', { ...rec, hash: rec.hash.slice(0, -2) + 'AA' }), false);
  assert.equal(hasPin(rec), true);
  assert.equal(hasPin({}), false);
  assert.equal(hasPin(undefined), false);
});

test('PINs are 4 to 8 digits', () => {
  for (const ok of ['1234', '12345678', '0000']) assert.equal(isValidPin(ok), true, ok);
  for (const bad of ['123', '123456789', 'abcd', '12 34', '', '12.4']) assert.equal(isValidPin(bad), false, bad);
});
