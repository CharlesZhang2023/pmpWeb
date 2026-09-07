"use client";
import { useRef, useState } from 'react';
import type { Entry } from '../community';

export function ResourceOrder({ resources, onSaved, onCancel }: { resources: Entry[]; onSaved: () => Promise<void>; onCancel: () => void }) {
  const [items, setItems] = useState(resources);
  const [active, setActive] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const list = useRef<HTMLDivElement>(null);
  const pointer = useRef<number | null>(null);
  function move(id: string, target: string) {
    setItems(old => { const from = old.findIndex(x => x.id === id); const to = old.findIndex(x => x.id === target); if (from < 0 || to < 0 || from === to) return old; const next = [...old]; next.splice(to, 0, next.splice(from, 1)[0]); return next; });
  }
  async function save() {
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/resources/order', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids: items.map(x => x.id), baseIds: resources.map(x => x.id) }) });
      if (!response.ok) { const data = await response.json(); throw new Error(data.error || '保存失败'); }
      await onSaved();
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  return <section className="resource-order"><div className="community-toolbar"><div><h2>调整资源顺序</h2><p>拖动左侧手柄排序；键盘聚焦手柄后可按方向键移动。</p></div><div><button disabled={busy || active !== null} onClick={save}>{busy ? '保存中…' : '保存顺序'}</button><button disabled={busy} onClick={onCancel}>取消</button></div></div>
    <div ref={list} className="resource-order-list">{items.map((item, index) => <article key={item.id} data-resource-id={item.id} className={`resource-order-row ${active === item.id ? 'is-moving' : ''}`}><button className="resource-drag-handle" disabled={busy} aria-label={`拖动排序：${item.title}，第 ${index + 1} 项`} onPointerDown={e => { if (!e.isPrimary || e.button !== 0 || pointer.current !== null) return; pointer.current = e.pointerId; setActive(item.id); e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={e => {
      if (pointer.current !== e.pointerId || active !== item.id) return;
      const rect = list.current?.getBoundingClientRect();
      if (rect && e.clientY < rect.top + 40) list.current?.scrollBy(0, -18);
      if (rect && e.clientY > rect.bottom - 40) list.current?.scrollBy(0, 18);
      const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-resource-id]');
      if (hit && list.current?.contains(hit) && hit.dataset.resourceId) move(item.id, hit.dataset.resourceId);
    }} onPointerUp={e => { if (pointer.current !== e.pointerId) return; pointer.current = null; setActive(null); e.currentTarget.releasePointerCapture(e.pointerId); }} onPointerCancel={() => { pointer.current = null; setActive(null); }} onLostPointerCapture={() => { pointer.current = null; setActive(null); }} onKeyDown={e => { const offset = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0; if (!offset) return; e.preventDefault(); const target = items[index + offset]; if (target) move(item.id, target.id); }}>⠿</button><span className="resource-order-number">{index + 1}</span>{item.preview && <img src={item.preview} alt="" />}<div><h3>{item.title}</h3><p>{item.category}</p></div></article>)}</div><p role="status">{active ? '正在调整，松开后点击保存顺序。' : '顺序尚未发布，保存后才会更新资源页。'}</p>{error && <p role="alert">{error}</p>}</section>;
}
