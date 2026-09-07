"use client";
import { PasswordLink } from "../../password-link";
import { useEffect, useState, type FormEvent } from 'react';
import { CommunityNav } from '../../community';
import { ProfileEditor, profileRequest } from '../../introduce/page';
import type { Profile } from '../../profile-card';
export default function ManageProfiles() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [authorized, setAuthorized] = useState(false);
  const [selected, setSelected] = useState<Profile | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function refresh() { setProfiles(await profileRequest('/api/profiles/manage')); setAuthorized(true); }
  useEffect(() => { let active = true; profileRequest('/api/profiles/manage').then(data => { if (active) { setProfiles(data); setAuthorized(true); } }).catch(() => {}); return () => { active = false; }; }, []);
  async function login(event: FormEvent<HTMLFormElement>) { event.preventDefault(); setBusy(true); try { await profileRequest('/api/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ passphrase: new FormData(event.currentTarget).get('passphrase') }) }); await refresh(); setMessage(''); } catch (e) { setMessage((e as Error).message); } finally { setBusy(false); } }
  return <><PasswordLink endpoint="/api/session" /><CommunityNav current="/admin/" /><main className="community-page"><a className="profiles-back-link" href="/admin/">← 返回后台</a><section className="community-intro"><h1>管理自我介绍</h1><p>编辑所有成员卡片；隐藏的卡片不会出现在首页，可以随时恢复。</p></section>{!authorized ? <form className="profile-form profile-gate" onSubmit={login}><label>组家长管理口令<input type="password" name="passphrase" required autoComplete="current-password" /></label><button disabled={busy}>进入管理</button></form> : <>{selected && <><button onClick={() => setSelected(null)}>返回全部卡片</button><ProfileEditor key={selected.id} initial={selected} admin onSaved={async () => { setSelected(null); await refresh(); setMessage('已保存'); }} /></>}<div className="profile-admin-list">{!selected && profiles.map(p => <button key={p.id} onClick={() => { setSelected(p); setMessage(''); }}><img src={p.thumbnail || p.image} alt="" /><strong>{p.name}</strong><p>{p.identity} · {p.hidden ? '已隐藏' : '展示中'}</p></button>)}</div></>}{message && <p role="status">{message}</p>}</main></>;
}
