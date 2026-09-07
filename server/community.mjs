import { authRateLimiter } from './auth-rate-limit.mjs';
import http from 'node:http';
import { promises as fs, createReadStream } from 'node:fs';
import path from 'node:path';
import { randomBytes, randomUUID, createHmac, timingSafeEqual } from 'node:crypto';
import sharp from 'sharp';
import { profilesAPI } from './profiles.mjs';

const root = path.resolve(process.env.STATIC_DIR || 'dist/client');
const dataDir = path.resolve(process.env.DATA_DIR || 'data/community');
const password = process.env.ADMIN_PASSPHRASE;
if (!password) throw new Error('Set ADMIN_PASSPHRASE before starting the community server.');
await fs.mkdir(path.join(dataDir, 'media'), { recursive: true });
const dbPath = path.join(dataDir, 'content.json');
try { await fs.access(dbPath); } catch {
  await fs.copyFile(path.join(root, 'community-seed/content.json'), dbPath);
}
const secret = randomBytes(32);
let content = JSON.parse(await fs.readFile(dbPath, 'utf8'));
let writing = Promise.resolve();
const limitAuth = authRateLimiter();
const secure = process.env.COOKIE_SECURE === 'true';
const sign = (s) => createHmac('sha256', secret).update(s).digest('hex');
const equal = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };
const authenticated = (req) => {
  const token = /(?:^|;\s*)pmp_session=([^;]+)/.exec(req.headers.cookie || '')?.[1] || '';
  const [expires, signature = ''] = token.split('.');
  return Number(expires) > Date.now() && equal(sign(expires || ''), signature);
};
const json = (res, status, body) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(body)); };
const fail = (status, message) => Object.assign(new Error(message), { status });
async function body(req, limit = 26 * 1024 * 1024) {
  const parts = []; let length = 0;
  for await (const chunk of req) { length += chunk.length; if (length > limit) throw fail(413, '文件过大，单个文件请控制在 25 MB 内。'); parts.push(chunk); }
  return Buffer.concat(parts);
}
async function form(req) {
  return new Request('http://localhost', { method: 'POST', headers: { 'Content-Type': req.headers['content-type'] || '' }, body: await body(req) }).formData();
}
function fields(input, kind) {
  const text = (key, max, fallback = '') => String(input[key] ?? fallback).trim().slice(0, max);
  const result = { title: text('title', 120), description: text('description', 2000), category: text('category', 60, kind === 'photos' ? '我们的相聚' : '实用工具'), date: text('date', 10) };
  if (!result.title) throw fail(400, '请填写标题。');
  if (result.date && !/^\d{4}-\d{2}-\d{2}$/.test(result.date)) throw fail(400, '日期格式不正确。');
  if (kind === 'resources') {
    result.url = text('url', 2048);
    if (result.url && !/^https?:\/\//i.test(result.url) && !/^\/(media|community-seed)\/[a-zA-Z0-9._-]+$/.test(result.url)) throw fail(400, '链接须以 https:// 或 http:// 开头。');
  }
  return result;
}
async function save(change) {
  const operation = writing.then(async () => {
    const draft = structuredClone(content);
    const result = change(draft);
    draft.updatedAt = new Date().toISOString();
    await fs.copyFile(dbPath, `${dbPath}.backup`);
    await fs.writeFile(`${dbPath}.tmp`, JSON.stringify(draft, null, 2));
    await fs.rename(`${dbPath}.tmp`, dbPath);
    content = draft;
    return result;
  });
  writing = operation.catch(() => {});
  return operation;
}
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.pdf': 'application/pdf', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.svg': 'image/svg+xml' };
async function serve(req, res, pathname) {
  if (pathname !== '/') pathname = pathname.replace(/\/$/, '');
  const media = pathname.startsWith('/media/');
  if (media && !/^\/media\/[a-zA-Z0-9-]+\.(jpg|webp|pdf)$/.test(pathname)) throw fail(404, '文件不存在');
  const base = media ? dataDir : root;
  let file = path.resolve(base, `.${pathname}`);
  if (!file.startsWith(base + path.sep)) { if (pathname === '/') file = path.join(root, 'index.html'); else throw fail(404, '页面不存在'); }
  let stat;
  const requestedFile = file;
  try { stat = await fs.stat(file); if (stat.isDirectory()) { file = path.join(file, 'index.html'); stat = await fs.stat(file); } }
  catch { try { file = requestedFile + '.html'; stat = await fs.stat(file); } catch { throw fail(404, '页面不存在'); } }
  if (!stat.isFile()) throw fail(404, '页面不存在');
  const ext = path.extname(file);
  res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream', 'Content-Length': stat.size, 'Cache-Control': ext === '.html' || ext === '.json' ? 'no-cache' : 'public, max-age=604800', ...(ext === '.pdf' ? { 'Content-Disposition': 'inline' } : {}) });
  if (req.method === 'HEAD') res.end(); else createReadStream(file).pipe(res);
}

const handleProfiles = await profilesAPI({ dataDir, getContent: () => content, save, authenticated, json, fail, body, equal, secure });
const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (pathname === '/api/content' && req.method === 'GET') { const { profiles, ...publicContent } = content; void profiles; return json(res, 200, publicContent); }
    if (req.method === 'GET' && await handleProfiles(req, res, pathname)) return;
    if (pathname === '/api/session' && req.method === 'GET') return json(res, 200, { authenticated: authenticated(req) });
    if (!pathname.startsWith('/api/')) {
      if (!['GET', 'HEAD'].includes(req.method)) throw fail(405, '不支持的请求');
      return await serve(req, res, pathname);
    }
    // Browser mutations must originate from this host; no cross-origin API access.
    const origin = req.headers.origin;
    if (!origin || new URL(origin).host !== req.headers.host || req.headers['sec-fetch-site'] === 'cross-site') throw fail(403, '请从本站管理页操作。');
    if (await handleProfiles(req, res, pathname)) return;
    if (pathname === '/api/session' && req.method === 'POST') {
      limitAuth(req, res);
      const now = Date.now();
      const input = JSON.parse((await body(req, 4096)).toString());
      if (!equal(String(input.passphrase || ''), password)) { throw fail(401, '口令不正确。'); }
      const expires = String(now + 12 * 60 * 60_000);
      res.setHeader('Set-Cookie', `pmp_session=${expires}.${sign(expires)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=43200${secure ? '; Secure' : ''}`);
      return json(res, 200, { authenticated: true });
    }
    if (!authenticated(req)) throw fail(401, '请先输入管理口令。');
    if (pathname === '/api/roster' && req.method === 'PATCH') {
      const input = JSON.parse((await body(req, 4096)).toString());
      if (typeof input.name !== 'string' || !input.name.trim() || input.name.length > 120 || !['已收集', '已展示', '未找到介绍', '待核对', '名单外已有介绍'].includes(input.status)) throw fail(400, '名单状态不正确。');
      await save(draft => { draft.rosterStatuses = { ...draft.rosterStatuses, [input.name]: input.status }; });
      return json(res, 200, { name: input.name, status: input.status });
    }
    if (pathname === '/api/session' && req.method === 'DELETE') { res.setHeader('Set-Cookie', 'pmp_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'); return json(res, 200, { ok: true }); }
    if (pathname === '/api/resources/order' && req.method === 'PATCH') {
      const { id, direction, ids, baseIds } = JSON.parse((await body(req, 128 * 1024)).toString());
      if (Array.isArray(ids)) {
        await save(draft => {
          const current = draft.resources.map(item => item.id);
          if (ids.length !== current.length || new Set(ids).size !== ids.length || ids.some(id => typeof id !== 'string' || !current.includes(id))) throw fail(409, '资源列表已变化，请取消后重新进入排序模式。');
          if (!Array.isArray(baseIds) || JSON.stringify(baseIds) !== JSON.stringify(current)) throw fail(409, '其他管理员已更新顺序，请取消后刷新重试。');
          const byId = new Map(draft.resources.map(item => [item.id, item]));
          draft.resources = ids.map(id => byId.get(id));
        });
        return json(res, 200, { ok: true });
      }
      if (!['up', 'down'].includes(direction)) throw fail(400, '排序方向不正确');
      await save(draft => { const index = draft.resources.findIndex(item => item.id === id); if (index < 0) throw fail(404, '资源不存在'); const next = index + (direction === 'up' ? -1 : 1); if (next >= 0 && next < draft.resources.length) [draft.resources[index], draft.resources[next]] = [draft.resources[next], draft.resources[index]]; });
      return json(res, 200, { ok: true });
    }
    const previewMatch = /^\/api\/resources\/([a-zA-Z0-9-]+)\/preview$/.exec(pathname);
    if (previewMatch && req.method === 'POST') {
      const id = previewMatch[1];
      if (!content.resources.some(item => item.id === id)) throw fail(404, '资源不存在');
      const data = await form(req);
      let preview = '';
      if (data.get('remove') !== 'true') {
        const file = data.get('preview');
        if (!file || typeof file === 'string' || !file.size || file.size > 10 * 1024 * 1024) throw fail(400, '请选择不超过 10 MB 的预览图');
        const imageId = randomUUID();
        try { await sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 40000000 }).rotate().resize({ width: 960, height: 720, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toFile(path.join(dataDir, 'media', `${imageId}.webp`)); } catch { throw fail(400, '无法读取预览图'); }
        preview = `/media/${imageId}.webp`;
      }
      await save(draft => { const item = draft.resources.find(item => item.id === id); if (!item) throw fail(404, '资源不存在'); if (preview) item.preview = preview; else delete item.preview; });
      return json(res, 200, { ok: true });
    }
    const match = /^\/api\/(photos|resources)(?:\/([a-zA-Z0-9-]+))?$/.exec(pathname);
    if (!match) throw fail(404, '接口不存在');
    const [, kind, id] = match;
    if (req.method === 'DELETE' && id) {
      await save((draft) => { if (!draft[kind].some(x => x.id === id)) throw fail(404, '内容已不存在'); draft[kind] = draft[kind].filter(x => x.id !== id); });
      return json(res, 200, { ok: true });
    }
    if (req.method === 'PATCH' && id) {
      const input = fields(JSON.parse((await body(req, 8192)).toString()), kind);
      const updated = await save((draft) => { const item = draft[kind].find(x => x.id === id); if (!item) throw fail(404, '内容已不存在'); if (kind === 'resources' && !input.url) throw fail(400, '请填写资源链接'); Object.assign(item, input); return item; });
      return json(res, 200, updated);
    }
    if (req.method !== 'POST' || id) throw fail(405, '不支持的请求');
    const data = await form(req);
    const item = { id: randomUUID(), ...fields(Object.fromEntries(data), kind), createdAt: new Date().toISOString() };
    const upload = data.get('file');
    if (upload && typeof upload !== 'string' && upload.size) {
      if (upload.size > 25 * 1024 * 1024) throw fail(413, '单个文件不能超过 25 MB');
      const bytes = Buffer.from(await upload.arrayBuffer());
      if (kind === 'photos') {
        const pipeline = sharp(bytes, { limitInputPixels: 80_000_000 }).rotate();
        try {
          await pipeline.clone().resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 88 }).toFile(path.join(dataDir, 'media', `${item.id}.jpg`));
          await pipeline.clone().resize({ width: 720, height: 900, fit: 'inside', withoutEnlargement: true }).webp({ quality: 78 }).toFile(path.join(dataDir, 'media', `${item.id}.webp`));
        } catch { throw fail(400, '无法读取照片，请使用 JPG、PNG 或 WebP 格式。'); }
        item.image = `/media/${item.id}.jpg`; item.thumbnail = `/media/${item.id}.webp`;
      } else {
        if (!bytes.subarray(0, 5).equals(Buffer.from('%PDF-'))) throw fail(400, '附件仅支持 PDF 文件。');
        await fs.writeFile(path.join(dataDir, 'media', `${item.id}.pdf`), bytes);
        item.url = `/media/${item.id}.pdf`; item.file = true;
      }
    }
    if (kind === 'photos' && !item.image) throw fail(400, '请选择照片。');
    if (kind === 'resources' && !item.url) throw fail(400, '请填写链接或上传 PDF。');
    await save((draft) => draft[kind].push(item));
    return json(res, 201, item);
  } catch (error) { if (!res.headersSent) json(res, error.status || 500, { error: error.status ? error.message : '操作失败，请稍后重试。' }); else res.end(); }
});
server.requestTimeout = 120_000;
server.listen(Number(process.env.PORT || 3011), process.env.HOST || '127.0.0.1', () => console.log(`Community server listening on ${process.env.PORT || 3011}`));
