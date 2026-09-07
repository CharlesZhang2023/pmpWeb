// Add-only release import. Never replace existing records or import owner credentials.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
const base = process.env.COMMUNITY_URL;
const directory = process.env.IMPORT_DIR;
if (!base || !directory || !process.env.ADMIN_PASSPHRASE) throw new Error('Missing import configuration');
const source = JSON.parse(await readFile(path.join(directory, 'content.json'), 'utf8'));
let cookie = '';
async function api(route, options = {}) {
  const response = await fetch(base + route, { ...options, headers: { Origin: base, Cookie: cookie, ...options.headers } });
  if (!response.ok) throw new Error(`${route}: HTTP ${response.status}`);
  if (route === '/api/session') cookie = response.headers.get('set-cookie').split(';')[0];
  return response.json();
}
async function media(url) {
  if (!/^\/media\/[a-zA-Z0-9-]+\.(jpg|jpeg|png|webp|pdf)$/.test(url)) throw new Error('Invalid import asset');
  return new Blob([await readFile(path.join(directory, 'media', path.basename(url)))]);
}
await api('/api/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ passphrase: process.env.ADMIN_PASSPHRASE }) });
const content = await api('/api/content');
const profiles = await api('/api/profiles/manage');
let resourcesAdded = 0, profilesAdded = 0;
for (const resource of source.resources) {
  if (content.resources.some(r => r.id === resource.id || r.title === resource.title || (!resource.file && r.url === resource.url))) continue;
  // Read all input assets before creating the record.
  const file = resource.file ? await media(resource.url) : null;
  const preview = resource.preview ? await media(resource.preview) : null;
  const form = new FormData();
  for (const field of ['title', 'description', 'category', 'date', 'url']) form.set(field, resource[field] || '');
  if (file) form.set('file', file, path.basename(resource.url));
  const created = await api('/api/resources', { method: 'POST', body: form });
  if (preview) {
    const previewForm = new FormData();
    previewForm.set('preview', preview, path.basename(resource.preview));
    await api(`/api/resources/${created.id}/preview`, { method: 'POST', body: previewForm });
  }
  content.resources.push(created); resourcesAdded++;
}
for (const profile of source.profiles) {
  if (profile.legacy || profiles.some(p => p.id === profile.id || p.name === profile.name)) continue;
  const form = new FormData();
  for (const field of ['name', 'identity', 'english', 'line', 'intro', 'region', 'major']) form.set(field, profile[field] || '');
  form.set('tags', profile.tags.join(','));
  for (const category of profile.categories || []) form.append('categories', category);
  form.set('family', String(!!profile.family)); form.set('hidden', String(!!profile.hidden));
  form.set('file', await media(profile.image), path.basename(profile.image));
  profiles.push(await api('/api/profiles', { method: 'POST', body: form })); profilesAdded++;
}
console.log(JSON.stringify({ resourcesAdded, profilesAdded, resources: content.resources.length, profiles: profiles.length }));
