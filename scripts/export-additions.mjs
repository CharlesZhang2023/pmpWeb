// Private transfer bundle; never include this output in Git or a Docker image.
import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import path from 'node:path';
const target = process.argv[2];
if (!target) throw new Error('Provide an output directory');
const data = path.resolve(process.env.DATA_DIR || 'data/community');
const content = JSON.parse(await readFile(path.join(data, 'content.json'), 'utf8'));
const resources = content.resources.filter(r => !['seed-pastpaper', 'seed-guide'].includes(r.id));
const profiles = (content.profiles || []).filter(p => !p.legacy).map(({ ownerHash, ...p }) => { void ownerHash; return p; });
await mkdir(path.join(target, 'media'), { recursive: true, mode: 0o700 });
for (const url of [...resources.flatMap(r => [r.file && r.url, r.preview]), ...profiles.map(p => p.image)].filter(Boolean)) {
  if (!/^\/media\/[a-zA-Z0-9-]+\.(jpg|jpeg|png|webp|pdf)$/.test(url)) throw new Error('Unexpected asset path');
  await copyFile(path.join(data, 'media', path.basename(url)), path.join(target, 'media', path.basename(url)));
}
await writeFile(path.join(target, 'content.json'), JSON.stringify({ resources, profiles }), { mode: 0o600 });
console.log(JSON.stringify({ resources: resources.length, profiles: profiles.length }));
