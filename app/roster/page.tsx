"use client";
import { useEffect, useState } from 'react';
import { CommunityNav } from '../community';
import data from './data.json';
import './roster.css';
const initialEntries = [...data.rows, ...data.extras];
const statuses = ['全部', '已收集', '已展示', '未找到介绍', '待核对', '名单外已有介绍'];
export default function Roster() {
  const [status, setStatus] = useState('全部');
  const [query, setQuery] = useState('');
  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [showGate, setShowGate] = useState(false);
  const [passphrase, setPassphrase] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;
    Promise.all([fetch('/api/content', { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error(); return r.json(); }), fetch('/api/session').then(r => r.json())]).then(([content, session]) => {
      if (active) { setOverrides(content.rosterStatuses || {}); setAuthenticated(session.authenticated); setReady(true); }
    }).catch(() => { if (active) setNotice('状态加载失败，请刷新后再编辑。'); });
    return () => { active = false; };
  }, []);
  const entries = initialEntries.map(e => ({ ...e, status: overrides[e.name] || e.status }));
  async function unlock() {
    setBusy(true); setNotice('');
    try {
        const auth = await fetch('/api/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ passphrase }) });
        const result = await auth.json();
        if (!auth.ok) throw new Error(result.error);
        setAuthenticated(true); setPassphrase(''); setShowGate(false); setEditMode(true);
    } catch (error) { setNotice(error instanceof Error ? error.message : '验证失败，请重试。'); }
    finally { setBusy(false); }
  }
  async function saveStatus(name: string, current: string) {
    if (!editMode || !authenticated) return;
    setBusy(true); setNotice('');
    try {
      const next = checked ? (['已展示', '名单外已有介绍'].includes(current) ? current : '已收集') : '未找到介绍';
      const response = await fetch('/api/roster', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, status: next }) });
      const result = await response.json();
      if (!response.ok) { if (response.status === 401) { setAuthenticated(false); setEditMode(false); setEditing(null); setShowGate(true); } throw new Error(result.error); }
      setOverrides(old => ({ ...old, [name]: next })); setEditing(null); setNotice(`${name}：已保存`);
    } catch (error) { setNotice(error instanceof Error ? error.message : '保存失败，请重试。'); }
    finally { setBusy(false); }
  }
  const visible = entries.filter(e => (status === '全部' || e.status === status) && `${e.name}${e.role}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <><CommunityNav current="/roster/" /><main className="community-page roster-page">
    <section className="community-intro"><p className="handwritten">把大家的故事收齐</p><h1>成员名单与收集状态</h1><p>微信名单与网站自我介绍核对 · 2026年9月6日</p></section>
    <div className="roster-note"><p>名单正文共 96 条，标题标注 97 人，差异待补充。群内包含组家长与其他成员，不能视作新生人数。</p><p>“未找到介绍”仅指当前网站没有匹配的自我介绍，不代表本人尚未提交。昵称、同名和身份有疑问的条目单列核对，不擅自合并。</p><p>网站已有 43 份介绍：39 条明确匹配、2 条待确认对应（张一、王霖键）、2 份未在名单中找到同名。</p></div>
    <label className="resource-search"><span>找成员</span><input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="搜索姓名或组身份" /></label>
    <div className="album-tabs" aria-label="收集状态">{statuses.map(s => <button key={s} aria-pressed={status === s} onClick={() => setStatus(s)}>{s} · {s === '全部' ? entries.length : entries.filter(e => e.status === s).length}</button>)}</div>
    <p className="roster-result" role="status">当前显示 {visible.length} 条记录{status === '全部' && '（含名单外已有介绍）'}</p>
    <div className="roster-mode"><p className="roster-result">{editMode ? '点击成员状态修改；“已收集”不代表已发布到首页。' : '开启编辑模式后，可修改成员的收集状态。'}</p><button disabled={!ready || busy} aria-pressed={editMode} onClick={() => { if (editMode) { setEditMode(false); setEditing(null); } else if (authenticated) { setEditMode(true); } else { setShowGate(true); } }}>{editMode ? '完成编辑' : '编辑模式'}</button></div>
    {showGate && <form className="roster-editor roster-gate" onSubmit={event => { event.preventDefault(); void unlock(); }}><label>后台口令<input type="password" required value={passphrase} autoComplete="current-password" onChange={event => setPassphrase(event.target.value)} /></label><p>验证一次，本次会话内无需重复输入。</p><button disabled={busy} type="submit">{busy ? '验证中…' : '开启编辑'}</button><button disabled={busy} type="button" onClick={() => { setShowGate(false); setPassphrase(''); }}>取消</button></form>}
    {notice && <p role="status">{notice}</p>}
    <ul className="roster-list">{visible.map(e => <li key={e.name}><div><h2>{e.name}</h2><small>{e.role}</small></div>{editMode ? <button disabled={busy} className={`roster-status ${['已展示', '已收集', '名单外已有介绍'].includes(e.status) ? 'collected' : ''}`} aria-label={`修改${e.name}的收集状态：${e.status}`} aria-expanded={editing === e.name} onClick={() => { setEditing(e.name); setChecked(['已收集', '已展示', '名单外已有介绍'].includes(e.status)); setNotice(''); }}>{e.status}</button> : <span className={`roster-status ${['已展示', '已收集', '名单外已有介绍'].includes(e.status) ? 'collected' : ''}`}>{e.status}</span>}{e.note && <p>{e.note}</p>}
      {editMode && editing === e.name && <form className="roster-editor" onSubmit={event => { event.preventDefault(); void saveStatus(e.name, e.status); }}><label><input type="checkbox" checked={checked} disabled={busy} onChange={event => setChecked(event.target.checked)} /> 已收集自我介绍</label><div><button disabled={busy} type="submit">{busy ? '保存中…' : '保存'}</button><button disabled={busy} type="button" onClick={() => setEditing(null)}>取消</button></div></form>}
    </li>)}</ul>
    {!visible.length && <p className="empty-note">没有匹配的成员，换个名字试试。</p>}
    <p className="page-end">发现遗漏或昵称对应关系？请联系组家长核对更新。</p>
  </main></>;
}
