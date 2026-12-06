// node --test --experimental-strip-types lib/qr.test.mjs  (node >= 22.6)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { scanRecord, target, refHost } from './qr.ts';

const hdr = (o) => ({ get: (k) => o[k] ?? null });

test('target reads the file on every call', async () => {
  const f = join(mkdtempSync(join(tmpdir(), 'qr-')), 'links.json');
  writeFileSync(f, JSON.stringify({ _doc: 'x', card: 'https://a.example' }));
  assert.equal(await target('card', f), 'https://a.example');
  writeFileSync(f, JSON.stringify({ card: 'https://b.example' }));
  assert.equal(await target('card', f), 'https://b.example');
  assert.equal(await target('_doc', f), undefined);
  assert.equal(await target('nope', f), undefined);
  assert.equal(await target('card', f + '.missing'), undefined);
});

test('scan record: referrer host only, no ip, no ua, daily visitor hash', () => {
  const h = hdr({
    'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)', 'cf-connecting-ip': '203.0.113.7',
    referer: 'https://l.instagram.com/?u=secret', 'cf-ipcountry': 'NL', 'cf-ipcity': 'Amsterdam',
  });
  const a = scanRecord('card', true, h, new Date('2026-12-06T10:00:00Z'));
  const b = scanRecord('card', true, h, new Date('2026-12-06T22:00:00Z'));
  const c = scanRecord('card', true, h, new Date('2026-12-07T09:00:00Z'));
  assert.deepEqual(Object.keys(a).sort(), ['city', 'country', 'device', 'hit', 'ref', 'slug', 'ts', 'visitor']);
  assert.equal(a.ref, 'l.instagram.com');
  assert.equal(a.device, 'ios');
  assert.match(a.visitor, /^[0-9a-f]{16}$/);
  assert.equal(a.visitor, b.visitor);
  assert.notEqual(b.visitor, c.visitor);
  const s = JSON.stringify(a);
  assert.ok(!s.includes('203.0.113.7') && !s.includes('iPhone') && !s.includes('secret'));
  assert.equal(scanRecord('x', false, hdr({})).visitor, '');
});

test('refHost', () => {
  assert.equal(refHost('not a url'), '');
  assert.equal(refHost(null), '');
});
