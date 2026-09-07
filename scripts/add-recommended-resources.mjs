import { readFile } from 'node:fs/promises';
const base = process.env.COMMUNITY_URL;
if (!base || !process.env.ADMIN_PASSPHRASE) throw new Error('Set COMMUNITY_URL and ADMIN_PASSPHRASE');
let cookie = '';
async function api(route, options = {}) {
  const response = await fetch(base + route, { ...options, headers: { Origin: base, Cookie: cookie, ...options.headers } });
  if (!response.ok) throw new Error(`Request failed: ${response.status}`);
  if (route === '/api/session') cookie = response.headers.get('set-cookie').split(';')[0];
  return response.json();
}
await api('/api/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ passphrase: process.env.ADMIN_PASSPHRASE }) });
const seed = JSON.parse(await readFile('public/community-seed/content.json', 'utf8'));
const content = await api('/api/content');
let added = 0;
for (const item of seed.resources.filter(r => ['resource-cc-tracker', 'resource-ust-rankings', 'resource-words-hk', 'resource-cantonese-workshop'].includes(r.id))) {
  if (content.resources.some(r => r.url === item.url || r.title === item.title)) continue;
  const form = new FormData();
  for (const key of ['title', 'description', 'category', 'url', 'date']) form.set(key, item[key] || '');
  if (item.file) form.set('file', new Blob([await readFile('public/community-seed/cantonese-workshop.pdf')], { type: 'application/pdf' }), 'cantonese-workshop.pdf');
  await api('/api/resources', { method: 'POST', body: form }); added++;
}
console.log(JSON.stringify({ added, resources: (await api('/api/content')).resources.length }));
