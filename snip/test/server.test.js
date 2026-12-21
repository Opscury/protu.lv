import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'snip-'));
const PORT = 18016, B = `http://127.0.0.1:${PORT}`;
let child;
const up = async (day) => {
  child = spawn(process.execPath, ['server/server.js'], { env: { ...process.env, SNIP_DATA: dir, SNIP_PORT: PORT, SNIP_DAY: day, SNIP_PER_NETWORK: 3 }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((ok) => child.stdout.once('data', ok));
};
const down = () => new Promise((ok) => { child.once('exit', ok); child.kill('SIGTERM'); });
const visitor = async (ip) => {
  const r = await fetch(B + '/api/state', { headers: { 'x-real-ip': ip } });
  return { ip, cookie: r.headers.get('set-cookie').split(';')[0], state: await r.json() };
};
const cut = (v, y, day = '2026-12-22') => fetch(B + '/api/snip', { method: 'POST', headers: { 'content-type': 'application/json', cookie: v.cookie, 'x-real-ip': v.ip }, body: JSON.stringify({ day, x1: 200, y1: y, x2: 350, y2: y }) });

test('one snip each, kept through a restart, on the wall the next day', async () => {
  await up('2026-12-22');
  try {
    const a = await visitor('1.1.1.1');
    assert.equal(a.state.id, 'gunars'); assert.equal(a.state.n, 0); assert.equal(a.state.you, 0);
    assert.equal((await cut(a, 800)).status, 200);
    assert.equal((await cut(a, 600)).status, 403);
    assert.equal((await cut(await visitor('2.2.2.2'), 20)).status, 422);
    assert.equal((await cut(await visitor('2.2.2.2'), 700, '2026-12-21')).status, 409);
    for (const y of [760, 720]) assert.equal((await cut(await visitor('1.1.1.1'), y)).status, 200);
    assert.equal((await (await cut(await visitor('1.1.1.1'), 690)).json()).error, 'busy');
    const before = (await visitor('9.9.9.9')).state;
    await down(); await up('2026-12-22');
    const after = await (await fetch(B + '/api/state', { headers: { cookie: a.cookie } })).json();
    assert.equal(after.n, 3); assert.equal(after.you, 1); assert.equal(after.cut, before.cut);
    assert.equal((await (await fetch(B + '/api/day/2026-12-22')).status), 404); // not before it is over
    await down(); await up('2026-12-23');
    assert.deepEqual(await (await fetch(B + '/api/wall')).json(), [{ day: '2026-12-22', id: 'gunars', n: 3 }]);
    assert.equal((await (await fetch(B + '/api/day/2026-12-22')).json()).snips.length, 3);
    assert.equal((await fetch(B + '/wall/2026-12-22.png')).headers.get('content-type'), 'image/png');
    await new Promise((r) => setTimeout(r, 200));
    assert.ok(!/"[ci]"|salt/.test(fs.readFileSync(path.join(dir, '2026-12-22.jsonl'), 'utf8')));
  } finally { await down(); }
});
test('pages, link previews and files', async () => {
  await up('2026-12-24');
  try {
    assert.match(await (await fetch(B + '/')).text(), /<html lang="en">/);
    const lv = await fetch(B + '/', { headers: { 'accept-language': 'lv-LV,lv;q=0.9' }, redirect: 'manual' });
    assert.equal(lv.headers.get('location'), '/lv/');
    const page = await (await fetch(B + '/lv/')).text();
    assert.match(page, /<html lang="lv">/); assert.doesNotMatch(page, /\{\{/);
    for (const m of page.matchAll(/(?:src|href)="(\/(?:v|fonts|icon)[^"]*)"/g)) assert.equal((await fetch(B + m[1])).status, 200, m[1]);
    assert.equal((await fetch(B + '/card-lv.png')).headers.get('content-type'), 'image/png');
    for (const p of ['/v/abc/server/server.js', '/v/abc/site/%2e%2e/package.json', '/..%2fpackage.json', '/index.html', '/nope']) assert.equal((await fetch(B + p)).status, 404, p);
  } finally { await down(); }
});
