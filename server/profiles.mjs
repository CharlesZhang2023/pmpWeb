import { authRateLimiter } from './auth-rate-limit.mjs';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { randomBytes, randomUUID, createHash, createHmac } from 'node:crypto';
import sharp from 'sharp';

export async function profilesAPI({ dataDir, getContent, save, authenticated, json, fail, body, equal, secure }) {
  const seed = JSON.parse(await fs.readFile(new URL('./profile-seed.json', import.meta.url), 'utf8'));
  const keyPath = path.join(dataDir, 'profile-owner.key');
  try { await fs.writeFile(keyPath, randomBytes(32), { flag: 'wx', mode: 0o600 }); } catch (e) { if (e.code !== 'EEXIST') throw e; }
  const key = await fs.readFile(keyPath);
  const sign = text => createHmac('sha256', key).update(text).digest('hex');
  const owner = req => {
    const raw = /(?:^|;\s*)pmp_profile=([^;]+)/.exec(req.headers.cookie || '')?.[1] || '';
    const [token, signature = ''] = raw.split('.');
    return /^[a-f0-9]{64}$/.test(token || '') && equal(sign(token), signature) ? createHash('sha256').update(token).digest('hex') : null;
  };
  const all = () => getContent().profiles || seed;
  const clean = profile => { const { ownerHash, ...safe } = profile; void ownerHash; return safe; };
  const limitAuth = authRateLimiter();
  return async (req, res, pathname) => {
    if (!pathname.startsWith('/api/profiles')) return false;
    const admin = authenticated(req);
    const hash = owner(req);
    if (req.method === 'GET') {
      if (pathname === '/api/profiles') { json(res, 200, all().filter(p => !p.hidden).map(clean)); return true; }
      if (pathname === '/api/profiles/mine') { json(res, 200, { authorized: !!hash, profile: all().filter(p => hash && p.ownerHash === hash).map(clean)[0] || null }); return true; }
      if (pathname === '/api/profiles/manage') { if (!admin) throw fail(401, '请先输入组家长管理口令。'); json(res, 200, all().map(clean)); return true; }
      throw fail(404, '接口不存在');
    }
    // The caller checks same-origin on every mutation before dispatching here.
    if (pathname === '/api/profiles/session' && req.method === 'POST') {
      limitAuth(req, res);
      const input = JSON.parse((await body(req, 4096)).toString());
      if (!equal(String(input.passphrase || ''), process.env.PROFILE_PASSPHRASE || '12shenxiao')) { throw fail(401, '口令不正确。'); }
      if (!hash) {
        const token = randomBytes(32).toString('hex');
        res.setHeader('Set-Cookie', `pmp_profile=${token}.${sign(token)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=31536000${secure ? '; Secure' : ''}`);
      }
      json(res, 200, { authorized: true }); return true;
    }
    if (!admin && !hash) throw fail(401, '请先输入自我介绍口令。');
    const match = /^\/api\/profiles(?:\/([a-zA-Z0-9-]+))?$/.exec(pathname);
    if (!match || !['POST', 'PATCH'].includes(req.method)) throw fail(405, '不支持的操作');
    const id = match[1];
    if ((req.method === 'POST' && id) || (req.method === 'PATCH' && !id)) throw fail(405, '不支持的操作');
    const existing = id && all().find(p => p.id === id);
    if (id && !existing) throw fail(404, '介绍不存在');
    if (existing && !admin && (existing.ownerHash !== hash || existing.hidden)) throw fail(403, '只能修改自己创建且未被隐藏的介绍。');
    if (!id && !admin && all().some(p => p.ownerHash === hash)) throw fail(409, '本浏览器已有介绍，请编辑原有的一份。');
    const data = await new Request('http://localhost', { method: 'POST', headers: { 'Content-Type': req.headers['content-type'] || '' }, body: await body(req, 11 * 1024 * 1024) }).formData();
    const text = (name, max) => String(data.get(name) || '').trim().slice(0, max);
    const profile = { name: text('name', 60), identity: text('identity', 30), english: text('english', 60), line: text('line', 120), intro: text('intro', 3000), tags: text('tags', 200).split(/[,，、]/).map(s => s.trim()).filter(Boolean).slice(0, 5), categories: data.getAll('categories').filter(s => ['音乐', '运动', '探索', '创作', '游戏'].includes(s)) };
    if (!profile.name || !profile.identity) throw fail(400, '请填写姓名和组身份。');
    if (!profile.intro) throw fail(400, '请填写「说说自己」。');
    if (data.has('major')) {
      profile.region = text('region', 60);
      profile.major = text('major', 120);
      profile.line = [profile.region, profile.major].filter(Boolean).join(' · ');
    }
    if (admin) { profile.family = data.get('family') === 'true'; profile.hidden = data.get('hidden') === 'true'; }
    const upload = data.get('file');
    if (existing?.legacy && upload && typeof upload !== 'string' && upload.size) throw fail(403, '旧 PPT 介绍暂不支持替换图片，请保留原图。');
    if (upload && typeof upload !== 'string' && upload.size) {
      if (upload.size > 10 * 1024 * 1024) throw fail(413, '照片最多 10 MB。');
      const imageId = randomUUID();
      try {
        const image = sharp(Buffer.from(await upload.arrayBuffer()), { limitInputPixels: 40000000 }).rotate();
        await image.clone().resize({ width: 1800, height: 1800, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 86 }).toFile(path.join(dataDir, 'media', `${imageId}.jpg`));
        await image.clone().resize({ width: 600, height: 720, fit: 'inside', withoutEnlargement: true }).webp({ quality: 78 }).toFile(path.join(dataDir, 'media', `${imageId}.webp`));
      } catch { throw fail(400, '图片无法读取，请选择 JPG、PNG 或 WebP。'); }
      profile.image = `/media/${imageId}.jpg`; profile.thumbnail = `/media/${imageId}.webp`; profile.legacy = false;
    }
    if (!existing && !profile.image) throw fail(400, '请上传一张照片。');
    const result = await save(draft => {
      draft.profiles ||= structuredClone(seed);
      if (!id) {
        if (!admin && draft.profiles.some(p => p.ownerHash === hash)) throw fail(409, '本浏览器已有介绍。');
        const item = { id: randomUUID(), family: false, hidden: false, ...profile, ...(hash ? { ownerHash: hash } : {}), createdAt: new Date().toISOString() };
        draft.profiles.push(item); return clean(item);
      }
      const item = draft.profiles.find(p => p.id === id);
      if (!item || (!admin && (item.ownerHash !== hash || item.hidden))) throw fail(403, '没有修改权限。');
      Object.assign(item, profile, { updatedAt: new Date().toISOString() }); return clean(item);
    });
    json(res, id ? 200 : 201, result); return true;
  };
}
