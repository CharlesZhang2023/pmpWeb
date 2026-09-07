"use client";
import { PasswordLink } from "../password-link";
import { useEffect, useState, type FormEvent } from 'react';
import { CommunityNav } from '../community';
import { ProfileCard, ProfileDialog, type Profile } from '../profile-card';
import './profile-editor.css';

export async function profileRequest(url: string, options?: RequestInit) {
  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || '操作失败，请重试。');
  return data;
}
const blank: Profile = { name: '', identity: '组仔', line: '', image: '', intro: '', tags: [], categories: [] };
export function ProfileEditor({ initial, admin = false, onSaved }: { initial?: Profile | null; admin?: boolean; onSaved: (profile: Profile) => void }) {
  const [draft, setDraft] = useState<Profile>(initial || blank);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);
  const preview = { ...draft, legacy: previewUrl ? false : draft.legacy, line: [draft.region, draft.major ?? draft.line].filter(Boolean).join(' · '), image: previewUrl || draft.image, thumbnail: previewUrl || draft.thumbnail, name: draft.name || '你的名字' };
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const form = new FormData(event.currentTarget);
      if (file) form.set('file', file); else form.delete('file');
      const profile = await profileRequest(`/api/profiles${initial?.id ? '/' + initial.id : ''}`, { method: initial?.id ? 'PATCH' : 'POST', body: form });
      await onSaved(profile);
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  return <div className="profile-editor-grid"><form className="profile-form" onSubmit={submit}><fieldset disabled={busy}><label>姓名<input name="name" required maxLength={60} value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} /></label><label>组身份<input name="identity" required maxLength={30} list="profile-identities" value={draft.identity} onChange={e => setDraft({ ...draft, identity: e.target.value })} /><datalist id="profile-identities">{['组仔', '组女', '组叔', '组姨'].map(value => <option key={value}>{value}</option>)}</datalist></label><label>照片<input name="file" disabled={!!initial?.legacy} type="file" accept="image/jpeg,image/png,image/webp" required={!initial?.image} onChange={e => { const chosen = e.target.files?.[0] || null; if (chosen && chosen.size > 10 * 1024 * 1024) { e.target.value = ''; setError('照片最多 10 MB'); return; } setError(''); setFile(chosen); setPreviewUrl(chosen ? URL.createObjectURL(chosen) : ''); }} /><small>{initial?.legacy ? '旧 PPT 卡片保留原图，暂不支持图片替换或重新渲染；下方文字修改仅影响卡片说明，不会改变原图。' : 'JPG、PNG、WebP，最多 10 MB。图片与姓名会公开展示。'}</small></label><label>说说自己（必填）<textarea name="intro" required rows={6} maxLength={3000} value={draft.intro} onChange={e => setDraft({ ...draft, intro: e.target.value })} /></label><label>英文名（可选）<input name="english" maxLength={60} value={draft.english || ''} onChange={e => setDraft({ ...draft, english: e.target.value })} /></label><label>地区（可选）<input name="region" maxLength={60} placeholder="例如：上海" value={draft.region || ''} onChange={e => setDraft({ ...draft, region: e.target.value })} /></label><label>专业（可选）<input name="major" maxLength={120} placeholder="例如：COMP" value={draft.major ?? draft.line} onChange={e => setDraft({ ...draft, major: e.target.value })} />{initial?.legacy && !initial.major && <small>旧卡片的原有地区 / 专业说明暂保留在这里，可自行拆分到上方地区栏。</small>}</label><label>兴趣标签（逗号分隔，最多五个）<input name="tags" maxLength={200} defaultValue={draft.tags.join('，')} onChange={e => setDraft({ ...draft, tags: e.target.value.split(/[,，、]/).map(v => v.trim()).filter(Boolean).slice(0, 5) })} /></label><div className="profile-categories">{['音乐', '运动', '探索', '创作', '游戏'].map(value => <label key={value}><input type="checkbox" name="categories" value={value} defaultChecked={draft.categories.includes(value)} />{value}</label>)}</div>{admin && <div className="profile-categories"><label><input type="checkbox" name="family" value="true" defaultChecked={draft.family} />放在组家长区</label><label><input type="checkbox" name="hidden" value="true" defaultChecked={draft.hidden} />隐藏卡片（可恢复）</label></div>}<button className="profile-submit">{busy ? '正在保存…' : initial?.id ? '保存修改' : '发布我的介绍'}</button></fieldset>{error && <p role="alert">{error}</p>}</form><section className="profile-preview"><p className="handwritten">你的相纸，长这样</p>{preview.image ? <ProfileCard profile={preview} onOpen={() => setExpanded(true)} /> : <div className="profile-placeholder">选一张喜欢的照片<br />把你放进我们的故事里</div>}<p>点击相纸，预览展开后的介绍。</p></section>{expanded && <ProfileDialog profile={preview} onClose={() => setExpanded(false)} />}</div>;
}
export default function Introduce() {
  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { profileRequest('/api/profiles/mine').then(data => { setAuthorized(data.authorized); setProfile(data.profile); }).catch(() => setMessage('暂时无法读取介绍，请刷新重试。')).finally(() => setChecking(false)); }, []);
  async function enter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage('');
    try { await profileRequest('/api/profiles/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ passphrase: new FormData(event.currentTarget).get('passphrase') }) }); const data = await profileRequest('/api/profiles/mine'); setAuthorized(data.authorized); setProfile(data.profile); }
    catch (e) { setMessage((e as Error).message); } finally { setBusy(false); }
  }
  return <><PasswordLink endpoint="/api/profiles/session" /><CommunityNav current="/introduce/" /><main className="community-page"><section className="community-intro"><p className="handwritten">给你留了一张相纸</p><h1>嗨，介绍一下你吧！</h1><p>写下名字，放上照片，让大家认识你。</p></section><p className="profile-privacy">本浏览器可管理你创建的一份介绍。请勿在公用设备保存；清除 Cookie、换浏览器或换设备后，请联系组家长协助修改。公开内容请勿填写电话、学号等隐私信息。</p>{checking ? <p>正在打开你的相纸…</p> : !authorized ? <form className="profile-form profile-gate" onSubmit={enter}><label>填写口令<input name="passphrase" type="password" required autoComplete="current-password" /></label><button disabled={busy}>{busy ? '正在进入…' : '开始介绍自己'}</button></form> : profile?.hidden ? <p>你的介绍已被组家长隐藏，请联系组家长协助处理。</p> : <ProfileEditor key={profile?.id || 'new'} initial={profile} onSaved={value => { setProfile(value); setMessage('已保存！首页刷新后就能看到你的卡片。'); }} />}{message && <p role="status">{message}</p>}</main></>;
}
