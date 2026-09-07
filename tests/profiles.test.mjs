import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';

test('profile ownership, admin moderation, persistence and private credentials', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'pmp-profiles-test-'));
  const base = 'http://127.0.0.1:19388';
  let child;
  async function start() {
    child = spawn(process.execPath, ['server/community.mjs'], { env: { ...process.env, ADMIN_PASSPHRASE: 'test-admin', PROFILE_PASSPHRASE: 'test-join', DATA_DIR: dir, PORT: '19388' }, stdio: ['ignore', 'pipe', 'pipe'] });
    await new Promise((resolve, reject) => { child.stdout.once('data', resolve); child.once('exit', code => reject(new Error(`Server exited ${code}`))); });
  }
  async function stop() { const done = new Promise(resolve => child.once('exit', resolve)); child.kill(); await done; }
  const get = async (url, cookie = '') => (await fetch(base + url, { headers: { Cookie: cookie } })).json();
  async function login(route, passphrase) {
    const response = await fetch(base + route, { method: 'POST', headers: { Origin: base, 'Content-Type': 'application/json' }, body: JSON.stringify({ passphrase }) });
    assert.equal(response.status, 200); assert.match(response.headers.get('set-cookie'), /HttpOnly/);
    return response.headers.get('set-cookie').split(';')[0];
  }
  const image = await sharp({ create: { width: 32, height: 32, channels: 3, background: '#3276a6' } }).png().toBuffer();
  function form(name, imageNeeded = false, hidden = false) { const data = new FormData(); data.set('name', name); data.set('identity', '组女'); data.set('intro', 'hello'); data.set('hidden', String(hidden)); if (imageNeeded) data.set('file', new Blob([image], { type: 'image/png' }), 'photo.png'); return data; }
  const write = (route, method, cookie, data, origin = base) => fetch(base + route, { method, headers: { Origin: origin, Cookie: cookie }, body: data });
  try {
    await start();
    assert.equal((await get('/api/profiles')).length, 43);
    assert.equal((await fetch(base + '/api/profiles/manage')).status, 401);
    assert.equal((await write('/api/profiles', 'POST', '', form('test', true))).status, 401);
    const alice = await login('/api/profiles/session', 'test-join');
    const bob = await login('/api/profiles/session', 'test-join');
    assert.notEqual(alice, bob);
    const emptyIntro = form('Empty', true); emptyIntro.set('intro', '   ');
    assert.equal((await write('/api/profiles', 'POST', alice, emptyIntro)).status, 400);
    const created = await write('/api/profiles', 'POST', alice, form('Alice', true)); assert.equal(created.status, 201);
    const item = await created.json(); assert.equal(item.ownerHash, undefined);
    assert.equal((await write('/api/profiles', 'POST', alice, form('Duplicate', true))).status, 409);
    assert.equal((await write('/api/profiles/' + item.id, 'PATCH', bob, form('Hacked'))).status, 403);
    assert.equal((await write('/api/profiles/fan-junkai', 'PATCH', alice, form('Hacked'))).status, 403);
    assert.equal((await write('/api/profiles/' + item.id, 'PATCH', alice, form('Changed'), 'https://evil.test')).status, 403);
    assert.equal((await write('/api/profiles/' + item.id, 'PATCH', alice, form('Alice updated'))).status, 200);
    assert.equal((await get('/api/profiles/mine', bob)).profile, null);
    assert.equal((await get('/api/profiles/mine', alice)).profile.name, 'Alice updated');
    assert.equal((await get('/api/content')).profiles, undefined);
    assert.ok(!(JSON.stringify(await get('/api/profiles'))).includes('ownerHash'));
    await stop(); await start();
    assert.equal((await get('/api/profiles/mine', alice)).profile.id, item.id);
    const admin = await login('/api/session', 'test-admin');
    assert.equal((await get('/api/profiles/manage', admin)).length, 44);
    assert.equal((await write('/api/profiles/' + item.id, 'PATCH', admin, form('Alice hidden', false, true))).status, 200);
    assert.ok(!(await get('/api/profiles')).some(p => p.id === item.id));
    assert.equal((await write('/api/profiles/' + item.id, 'PATCH', alice, form('Unhide'))).status, 403);
    assert.equal((await write('/api/profiles/' + item.id, 'PATCH', admin, form('Alice restored'))).status, 200);
    assert.ok((await get('/api/profiles')).some(p => p.id === item.id));
    assert.equal((await write('/api/profiles/fan-junkai', 'PATCH', admin, form('Original edited'))).status, 200);
    assert.equal((await write('/api/profiles/fan-junkai', 'PATCH', admin, form('Replace legacy', true))).status, 403);
    const location = form('Alice location'); location.set('region', '上海'); location.set('major', 'COMP');
    const locationResponse = await write('/api/profiles/' + item.id, 'PATCH', admin, location);
    assert.equal(locationResponse.status, 200);
    const located = await locationResponse.json();
    assert.equal(located.region, '上海'); assert.equal(located.major, 'COMP'); assert.equal(located.line, '上海 · COMP');
    assert.equal(JSON.parse(await readFile(path.join(dir, 'content.json'), 'utf8')).profiles.length, 44);
  } finally { if (child && child.exitCode === null) await stop(); }
});
