"use client";
import { ResourceOrder } from "./resource-order";
import { PasswordLink } from "../password-link";

import { useEffect, useState, type FormEvent } from 'react';
import { CommunityNav, useContent, type Entry } from '../community';

async function api(url: string, options?: RequestInit) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({ error: '后台暂时不可用，请稍后重试。' }));
  if (!response.ok) throw new Error(data.error || '保存失败');
  return data;
}

export default function Admin() {
  const { content, setContent, error: loadError } = useContent();
  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);
  const [sorting, setSorting] = useState(false);
  const [kind, setKind] = useState<'photos' | 'resources'>('photos');
  const [editing, setEditing] = useState<Entry | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [formKey, setFormKey] = useState(0);
  useEffect(() => { api('/api/session').then(data => setAuthorized(data.authenticated)).catch(() => setError('后台服务暂时不可用。')).finally(() => setChecking(false)); }, []);
  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError('');
    const passphrase = new FormData(event.currentTarget).get('passphrase');
    try { await api('/api/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ passphrase }) }); setAuthorized(true); }
    catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  async function refresh() { setContent(await api('/api/content')); }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    const form = new FormData(event.currentTarget);
    try {
      let savedId = editing?.id;
      if (editing) {
        await api(`/api/${kind}/${editing.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(form)) });
      } else {
        const files = form.getAll('file').filter((f): f is File => f instanceof File && f.size > 0);
        if (kind === 'photos' && !files.length) throw new Error('请选择照片。');
        const uploads = files.length ? files : [null];
        for (const [index, file] of uploads.entries()) {
          const payload = new FormData();
          for (const [key, value] of form) if (!['file', 'preview', 'removePreview'].includes(key)) payload.set(key, value);
          if (file) payload.set('file', file);
          if (uploads.length > 1) payload.set('title', `${form.get('title')} ${index + 1}`);
          setMessage(`正在保存 ${index + 1} / ${uploads.length}，请保持页面打开…`);
          const saved = await api(`/api/${kind}`, { method: 'POST', body: payload }); savedId = saved.id;
          if (kind === 'resources') setEditing(saved);
        }
      }
      if (kind === 'resources' && savedId) {
        const preview = form.get('preview');
        if ((preview instanceof File && preview.size) || form.get('removePreview')) {
          const payload = new FormData();
          if (form.get('removePreview')) payload.set('remove', 'true');
          else if (preview instanceof File) payload.set('preview', preview);
          await api(`/api/resources/${savedId}/preview`, { method: 'POST', body: payload });
        }
      }
      await refresh(); setEditing(null); setFormKey(k => k + 1); setMessage('已保存，公开页面刷新后即可看到。');
    } catch (e) { setError(`${(e as Error).message} 已成功保存的内容会保留。`); await refresh().catch(() => {}); }
    finally { setBusy(false); }
  }
  async function remove(item: Entry) {
    if (!window.confirm(`确定从页面移除「${item.title}」？`)) return;
    setBusy(true); setError('');
    try { await api(`/api/${kind}/${item.id}`, { method: 'DELETE' }); await refresh(); if (editing?.id === item.id) setEditing(null); setMessage('已从页面移除。'); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  return <><PasswordLink endpoint="/api/session" /><CommunityNav current="/admin/" /><main className="community-page admin-page"><section className="community-intro"><p className="handwritten">一起照顾这本纪念册</p><h1>后台</h1><p>添加照片、补充故事，把实用资料分享给大家。</p></section>
    {checking ? <p role="status">正在检查管理权限…</p> : !authorized ? <form className="admin-gate" onSubmit={login}><label>管理口令<input name="passphrase" type="password" required autoComplete="current-password" /></label><button disabled={busy} className="primary-button">{busy ? '正在进入…' : '进入后台'}</button><p>向组家长获取共享口令即可进入，无需注册账号。</p></form> : <>
      <div className="community-toolbar"><div className="album-tabs">{(['photos', 'resources'] as const).map(k => <button key={k} disabled={busy} aria-pressed={kind === k} onClick={() => { setKind(k); setSorting(false); setEditing(null); setMessage(''); setError(''); }}>{k === 'photos' ? '管理照片' : '管理资源'}</button>)}<a className="admin-tab-link" href="/admin/profiles/">管理自我介绍</a></div><button disabled={busy} onClick={async () => { try { await api('/api/session', { method: 'DELETE' }); setAuthorized(false); setMessage(''); } catch (e) { setError((e as Error).message); } }}>退出后台</button></div>
      {kind === 'resources' && !sorting && <button className="resource-order-toggle" disabled={busy} onClick={() => { setSorting(true); setEditing(null); setMessage(''); }}>调整顺序</button>}
      {sorting ? <ResourceOrder resources={content.resources} onCancel={() => setSorting(false)} onSaved={async () => { await refresh(); setSorting(false); setMessage('资源顺序已保存。'); }} /> : <div className="admin-workspace"><form key={`${kind}-${editing?.id || formKey}`} className="admin-editor" onSubmit={submit}><h2>{editing ? '编辑内容' : kind === 'photos' ? '添加照片' : '添加资源'}</h2><fieldset disabled={busy}><label>标题<input name="title" maxLength={120} defaultValue={editing?.title} required placeholder={kind === 'photos' ? '例如：海边的周五傍晚' : '例如：选课指南'} /></label><label>{kind === 'photos' ? '相册' : '分类'}<input name="category" list="existing-categories" maxLength={60} defaultValue={editing?.category || (kind === 'photos' ? '我们的相聚' : '学习与选课')} required /><datalist id="existing-categories">{[...new Set(content[kind].map(x => x.category))].map(x => <option key={x} value={x} />)}</datalist></label><label>{kind === 'photos' ? '拍摄日期（可选）' : '资料日期（可选）'}<input type="date" name="date" defaultValue={editing?.date} /></label><label>{kind === 'photos' ? '照片背后的故事' : '简短说明'}<textarea name="description" maxLength={2000} defaultValue={editing?.description} rows={4} /></label>
        {kind === 'resources' && <label>资源链接<input name="url" defaultValue={editing?.url} placeholder="https://…（也可以上传 PDF）" /></label>}
        {!editing && <label>{kind === 'photos' ? '选择照片（可多选）' : 'PDF 附件（可选）'}<input type="file" name="file" accept={kind === 'photos' ? 'image/jpeg,image/png,image/webp' : 'application/pdf'} multiple={kind === 'photos'} required={kind === 'photos'} /><small>{kind === 'photos' ? '支持 JPG、PNG、WebP，每张最多 25 MB。多张照片将共用相册、日期和故事；上传后可分别修改。' : '附件最多 25 MB；上传 PDF 时将使用附件替代链接。'}</small></label>}
        {kind === 'resources' && <label>预览图（可选）<input type="file" name="preview" accept="image/jpeg,image/png,image/webp" /><small>最多 10 MB。不上传则保持纯文字卡片。</small>{editing?.preview && <><img src={editing.preview} alt="当前预览图" style={{ maxWidth: 180 }} /><span><input style={{ width: 'auto', display: 'inline' }} type="checkbox" name="removePreview" /> 移除预览图</span></>}</label>}
        <button className="primary-button" disabled={busy}>{busy ? '正在保存…' : '保存并发布'}</button>{editing && <button type="button" onClick={() => setEditing(null)}>取消编辑</button>}</fieldset></form>
      <section className="admin-items" aria-label="已发布内容"><h2>已发布内容</h2>{content[kind].map(item => <article className="admin-item" key={item.id}>{item.thumbnail && <img src={item.thumbnail} alt="" loading="lazy" />}<div><h3>{item.title}</h3><p>{item.category}</p><button disabled={busy} onClick={() => { setEditing(item); setMessage(''); setError(''); }}>编辑</button><button className="remove-button" disabled={busy} onClick={() => remove(item)}>移除</button></div></article>)}{!content[kind].length && <p>还没有内容，添加第一条吧。</p>}</section></div>}
    </>}{message && <p className="admin-notice" role="status">{message}</p>}{(error || loadError) && <p className="admin-error" role="alert">{error || loadError}</p>}</main></>;
}
