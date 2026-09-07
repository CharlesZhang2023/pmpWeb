"use client";

/* Static export uses document navigation; there is no RSC navigation endpoint. */
/* eslint-disable @next/next/no-html-link-for-pages */

import { useEffect, useRef, useState } from 'react';
import './community.css';
import { ScatteredPhotos } from './scattered-photos';

export type Entry = { id: string; title: string; description: string; category: string; date: string; image?: string; thumbnail?: string; url?: string; file?: boolean; preview?: string };
export type Content = { photos: Entry[]; resources: Entry[] };

export function useContent() {
  const [content, setContent] = useState<Content>({ photos: [], resources: [] });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        let response = await fetch('/api/content', { cache: 'no-store' });
        if (!response.ok) response = await fetch('/community-seed/content.json');
        if (!response.ok) throw new Error('内容加载失败，请刷新重试。');
        const data = await response.json();
        if (active) setContent(data);
      } catch { if (active) setError('内容加载失败，请刷新重试。'); }
      finally { if (active) setLoading(false); }
    }
    load();
    return () => { active = false; };
  }, []);
  return { content, setContent, error, loading };
}

export function CommunityNav({ current }: { current: string }) {
  return <header className="site-header community-nav"><a className="brand" href="/">HKUST · GROUP 12</a><nav aria-label="主导航">{[['/', '认识我们'], ['/gallery/', '相片集'], ['/resources/', '扩展资源']].map(([href, title]) => <a href={href} key={href} aria-current={current === href ? 'page' : undefined}>{title}</a>)}</nav></header>;
}

function PhotoViewer({ photos, initial, close }: { photos: Entry[]; initial: number; close: () => void }) {
  const [index, setIndex] = useState(initial);
  const [loaded, setLoaded] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const touch = useRef<number | null>(null);
  const photo = photos[index];
  const move = (step: number) => setIndex(value => (value + step + photos.length) % photos.length);
  useEffect(() => {
    const handle = (e: KeyboardEvent) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); setIndex(i => (i + (e.key === 'ArrowLeft' ? -1 : 1) + photos.length) % photos.length); } };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [photos.length]);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    const original = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { element?.close(); document.body.style.overflow = original; };
  }, []);
  useEffect(() => {
    const next = new Image();
    next.src = photos[(index + 1) % photos.length].image || '';
  }, [index, photos]);
  return <dialog ref={dialog} className="photo-viewer" aria-label="相片浏览" onCancel={close}>
    <button className="viewer-close" onClick={close} aria-label="关闭相片">×</button>
    <div className="viewer-stage" onTouchStart={e => { touch.current = e.changedTouches[0].clientX; }} onTouchEnd={e => { if (touch.current !== null) { const delta = e.changedTouches[0].clientX - touch.current; if (Math.abs(delta) > 55) move(delta > 0 ? -1 : 1); touch.current = null; } }}>
      <img src={photo.thumbnail} alt="" className="viewer-thumb" />
      <img key={photo.id} src={photo.image} alt={photo.title} className={`viewer-full ${loaded === photo.id ? 'is-loaded' : ''}`} onLoad={() => setLoaded(photo.id)} />
    </div>
    <div className="viewer-caption"><button onClick={() => move(-1)} aria-label="上一张">←</button><div><p>{photo.category}{photo.date && ` · ${photo.date}`}</p><h2>{photo.title}</h2>{photo.description && <p>{photo.description}</p>}<small>{index + 1} / {photos.length} · 左右滑动或按方向键翻看</small></div><button onClick={() => move(1)} aria-label="下一张">→</button></div>
  </dialog>;
}

export function Gallery() {
  const { content, loading, error } = useContent();
  const [album, setAlbum] = useState('全部');
  const [selected, setSelected] = useState<number | null>(null);
  const [view, setView] = useState('手账');
  const photos = content.photos.filter(item => album === '全部' || item.category === album);
  return <><CommunityNav current="/gallery/" /><main className="community-page"><section className="community-intro"><p className="handwritten">把日子留在这里</p><h1>我们的相片集<span className="scribble-star" aria-hidden="true">✳</span></h1><p>海边的风、一起走过的路，还有镜头里笑着的我们。<br />翻翻这些照片，重温相聚的片刻。</p></section>
    <div className="community-toolbar"><div className="album-tabs" aria-label="选择相册">{['全部', ...new Set(content.photos.map(p => p.category))].map(name => <button key={name} aria-pressed={album === name} onClick={() => setAlbum(name)}>{name}</button>)}</div><div className="view-switch" aria-label="照片排列方式">{['手账', '整齐', '随手摊开'].map(name => <button key={name} aria-pressed={view === name} onClick={() => setView(name)}>{name}</button>)}</div></div>
    {loading && <p role="status">正在翻开相册…</p>}{error && <p role="alert">{error}</p>}{!loading && !error && !photos.length && <p className="empty-note">这一页还留着空白，等我们一起填满。</p>}
    {view === '随手摊开' && photos.length > 0 ? <ScatteredPhotos key={album} photos={photos} onOpen={setSelected} /> : <div className={`scrapbook ${view === '整齐' ? 'tidy' : ''}`}>{photos.map((photo, index) => <button className="memory-photo" key={photo.id} onClick={() => setSelected(index)} aria-label={`放大查看：${photo.title}`}><div className="memory-image"><img src={photo.thumbnail} alt={photo.title} loading={index < 3 ? 'eager' : 'lazy'} decoding="async" /></div><div className="memory-caption"><span>{photo.category}</span><h2>{photo.title}</h2>{photo.date && <time>{photo.date}</time>}</div></button>)}</div>}
    <p className="page-end handwritten">故事还在继续，下一张见。</p></main>{selected !== null && photos.length > 0 && <PhotoViewer photos={photos} initial={selected} close={() => setSelected(null)} />}</>;
}

export function Resources() {
  const { content, loading, error } = useContent();
  const shelf = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('全部');
  useEffect(() => {
    const container = shelf.current;
    if (!container || typeof ResizeObserver === 'undefined') return;
    // Measure the natural-height inner cards, not the grid cells themselves.
    const resize = () => {
      for (const cell of Array.from(container.children) as HTMLElement[]) {
        const card = cell.firstElementChild as HTMLElement;
        cell.style.gridRowEnd = `span ${Math.ceil(card.getBoundingClientRect().height) + 24}`;
      }
      container.classList.add('is-masonry');
    };
    const observer = new ResizeObserver(resize);
    for (const cell of Array.from(container.children)) {
      if (cell.firstElementChild) observer.observe(cell.firstElementChild);
    }
    resize();
    return () => observer.disconnect();
  }, [content.resources, query, category]);
  const items = content.resources.filter(r => (category === '全部' || r.category === category) && `${r.title} ${r.description} ${r.category}`.toLowerCase().includes(query.toLowerCase()));
  return <><CommunityNav current="/resources/" /><main className="community-page"><section className="community-intro"><p className="handwritten">组家长的小抽屉</p><h1>科大生活，随手查。</h1><p>把有用的链接和资料收在一起。<br />从准备一门课，到熟悉校园，少一点摸索，多一点从容。</p></section><label className="resource-search"><span>找资料</span><input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="搜索标题、说明或分类" /></label><div className="album-tabs resource-tabs">{['全部', ...new Set(content.resources.map(p => p.category))].map(name => <button key={name} aria-pressed={category === name} onClick={() => setCategory(name)}>{name}</button>)}</div>
    {loading && <p role="status">正在整理资料…</p>}{error && <p role="alert">{error}</p>}{!loading && !error && !items.length && <p className="empty-note">暂时没有找到，换一个关键词试试。</p>}
    <div ref={shelf} className="resource-shelf">{items.map(item => <div key={item.id} className="resource-cell"><article className="resource-note"><div className="resource-type"><span>{item.category}</span><span>{item.file ? 'PDF 资料' : '网站链接'}</span></div>{item.preview && <img className="resource-preview" src={item.preview} alt={`${item.title}预览`} loading="lazy" decoding="async" />}<h2>{item.title}</h2><p>{item.description}</p>{item.date && <small>资料日期：{item.date}</small>}<a href={item.url} target="_blank" rel="noopener noreferrer">{item.file ? '打开 PDF 资料' : '访问网站'} <span aria-hidden="true">↗</span></a></article></div>)}</div><p className="page-end">发现失效链接或有好资料？请联系组家长更新。</p></main></>;
}
