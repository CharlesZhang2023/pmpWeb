import { readFile } from 'node:fs/promises';
const base = process.env.COMMUNITY_URL;
if (!base || !process.env.ADMIN_PASSPHRASE) throw new Error('Set COMMUNITY_URL and ADMIN_PASSPHRASE');
const seed = JSON.parse(await readFile('public/community-seed/content.json', 'utf8'));
let cookie = '';
async function request(route, options = {}) {
  const res = await fetch(base + route, { ...options, headers: { Origin: base, Cookie: cookie, ...options.headers } });
  if (!res.ok) throw new Error(`${route}: ${res.status} ${await res.text()}`);
  if (route === '/api/session') cookie = res.headers.get('set-cookie')?.split(';')[0] || '';
  return res.json();
}
await request('/api/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ passphrase: process.env.ADMIN_PASSPHRASE }) });
const existing = await request('/api/content');
for (const target of seed.photos) {
  const current = existing.photos.find(x => x.id === target.id);
  if (current) await request(`/api/photos/${current.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...current, title: target.title }) });
}
let added = 0;
for (const resource of seed.resources.filter(x => x.id.startsWith('guide-site-'))) {
  if (existing.resources.some(x => x.title === resource.title && x.url === resource.url)) continue;
  const form = new FormData();
  for (const key of ['title', 'description', 'category', 'date', 'url']) form.set(key, resource[key]);
  await request('/api/resources', { method: 'POST', body: form }); added++;
}
const result = await request('/api/content');
console.log(JSON.stringify({ photos: result.photos.length, resources: result.resources.length, added }));
