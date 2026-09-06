import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';

test('password gate, uploads, edits, deletion, and persistent data', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'pmp-community-test-'));
  const port = 19387;
  const base = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, ['server/community.mjs'], { env: { ...process.env, ADMIN_PASSPHRASE: 'test-only', DATA_DIR: dir, PORT: String(port) }, stdio: ['ignore', 'pipe', 'pipe'] });
  try {
    await new Promise((resolve, reject) => { child.stdout.once('data', resolve); child.once('exit', code => reject(new Error(`Server exited ${code}`))); });
    for (const route of ['/', '/gallery/', '/resources/', '/admin/']) assert.equal((await fetch(base + route)).status, 200, route);
    const initial = await (await fetch(base + '/api/content')).json();
    assert.equal(initial.photos.length, 8);
    assert.equal(initial.resources.length, 31);
    assert.equal((await fetch(base + '/api/resources/seed-guide', { method: 'DELETE', headers: { Origin: base } })).status, 401);
    assert.equal((await fetch(base + '/api/session', { method: 'POST', headers: { Origin: base, 'Content-Type': 'application/json' }, body: JSON.stringify({ passphrase: 'wrong' }) })).status, 401);
    const login = await fetch(base + '/api/session', { method: 'POST', headers: { Origin: base, 'Content-Type': 'application/json' }, body: JSON.stringify({ passphrase: 'test-only' }) });
    assert.equal(login.status, 200);
    assert.match(login.headers.get('set-cookie'), /HttpOnly/);
    const cookie = login.headers.get('set-cookie').split(';')[0];
    const headers = { Origin: base, Cookie: cookie };
    assert.equal((await fetch(base + '/api/resources/seed-guide', { method: 'DELETE', headers: { ...headers, Origin: 'https://evil.example' } })).status, 403);
    const image = await sharp({ create: { width: 20, height: 20, channels: 3, background: '#307aa0' } }).png().toBuffer();
    const form = new FormData(); form.set('title', 'Test photo'); form.set('file', new Blob([image], { type: 'image/png' }), 'test.png');
    const upload = await fetch(base + '/api/photos', { method: 'POST', headers, body: form });
    assert.equal(upload.status, 201); const photo = await upload.json();
    assert.equal((await fetch(base + photo.thumbnail)).headers.get('content-type'), 'image/webp');
    assert.equal((await fetch(base + photo.image)).status, 200);
    const edit = await fetch(base + '/api/photos/' + photo.id, { method: 'PATCH', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ title: 'Edited photo', category: 'New album', date: '', description: 'Updated' }) });
    assert.equal(edit.status, 200);
    const persisted = JSON.parse(await readFile(path.join(dir, 'content.json'), 'utf8'));
    assert.equal(persisted.photos.find(x => x.id === photo.id).title, 'Edited photo');
    const invalid = new FormData(); invalid.set('title', 'Bad URL'); invalid.set('url', 'javascript:alert(1)');
    assert.equal((await fetch(base + '/api/resources', { method: 'POST', headers, body: invalid })).status, 400);
    const pdf = new FormData(); pdf.set('title', 'Test PDF'); pdf.set('file', new Blob(['%PDF-1.4\n%%EOF'], { type: 'application/pdf' }), 'test.pdf');
    const resource = await fetch(base + '/api/resources', { method: 'POST', headers, body: pdf }); assert.equal(resource.status, 201);
    const attachment = await resource.json(); assert.equal((await fetch(base + attachment.url)).headers.get('content-type'), 'application/pdf');
    assert.equal((await fetch(base + '/api/photos/' + photo.id, { method: 'DELETE', headers })).status, 200);
    const after = await (await fetch(base + '/api/content')).json(); assert.ok(!after.photos.some(x => x.id === photo.id));
    assert.equal((await fetch(base + '/api/session', { method: 'DELETE', headers })).status, 200);
    assert.equal((await fetch(base + '/media/..%2fcontent.json')).status, 404);
  } finally { child.kill(); }
});
