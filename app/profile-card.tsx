"use client";
import { useEffect, useRef } from 'react';
export type Profile = { id?: string; region?: string; major?: string; name: string; english?: string; identity: string; line: string; image: string; thumbnail?: string; intro: string; tags: string[]; categories: string[]; family?: boolean; hidden?: boolean; legacy?: boolean };
export function IntroductionSheet({ profile: p, full = false }: { profile: Profile; full?: boolean }) {
  const sheet = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (full || !sheet.current || !text.current) return;
    const element = sheet.current;
    const paragraph = text.current;
    let active = true;
    const fit = () => {
      if (!active || !paragraph.clientHeight) return;
      let low = 1;
      let high = Math.min(14, element.clientWidth * 0.027);
      for (let i = 0; i < 12; i++) {
        const size = (low + high) / 2;
        paragraph.style.fontSize = `${size}px`;
        if (paragraph.scrollHeight <= paragraph.clientHeight && paragraph.scrollWidth <= paragraph.clientWidth) low = size;
        else high = size;
      }
      paragraph.style.fontSize = `${Math.floor(low * 10) / 10}px`;
    };
    const observer = new ResizeObserver(fit);
    observer.observe(element);
    fit();
    document.fonts.ready.then(fit);
    return () => { active = false; observer.disconnect(); };
  }, [full, p.intro, p.name, p.identity]);
  return <div ref={sheet} className={`introduction-sheet ${full ? 'sheet-full' : ''}`}><div className="sheet-copy"><h3>{p.identity} — {p.name}</h3><p ref={text}>{p.intro || '在这里写下你的故事，让大家认识你。'}</p></div><img className="sheet-portrait" src={full ? p.image : profileThumb(p)} alt={`${p.name}的照片`} decoding="async" /></div>;
}
const badge = (identity: string) => identity === '组女' ? 'identity-girl' : identity === '组仔' ? 'identity-boy' : 'identity-parent';
export const profileThumb = (p: Profile) => p.thumbnail || p.image.replace(/^\/(members|parents)\//, '/thumbs/$1/').replace(/\.(?:jpe?g|png)$/i, '.webp');
export function ProfileCard({ profile: p, index = 0, onOpen }: { profile: Profile; index?: number; onOpen: () => void }) {
  return <button type="button" className={`member-card ${p.family ? 'family-card' : ''}`} onClick={onOpen} aria-label={`查看 ${p.name} 的详细介绍`}><div className="portrait-wrap">{p.legacy ? <img src={profileThumb(p)} alt="" loading={index < 3 ? 'eager' : 'lazy'} decoding="async" /> : <IntroductionSheet profile={p} />}<span className="card-number">{String(index + 1).padStart(2, '0')}</span><span className="open-label">READ MORE ↗</span></div><div className="card-copy"><div><h3>{p.name}{p.english && <small>{p.english}</small>}</h3><p>{p.line}</p></div><div className="tags">{p.tags.map(tag => <span key={tag}>#{tag}</span>)}</div></div><span className={`identity-badge card-identity ${badge(p.identity)}`}>{p.identity}</span></button>;
}
export function ProfileDialog({ profile: p, onClose }: { profile: Profile; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const dialog = ref.current; dialog?.showModal(); const overflow = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { dialog?.close(); document.body.style.overflow = overflow; }; }, []);
  return <dialog ref={ref} className="profile-modal profile-native-dialog" aria-label={`${p.name}的介绍`} onCancel={onClose}><button className="modal-close" onClick={onClose} aria-label="关闭介绍">×</button><div className="modal-image">{p.legacy ? <img src={p.image} alt={`${p.name}的原始自我介绍`} /> : <IntroductionSheet profile={p} full />}</div><div className="modal-copy"><p className="kicker modal-kicker"><span className={`identity-badge ${badge(p.identity)}`}>{p.identity}</span> HELLO, I AM</p><h2>{p.name}<small>{p.english}</small></h2><p className="modal-line">{p.line}</p><p className="modal-intro" style={{ whiteSpace: 'pre-wrap' }}>{p.intro.length > 100 ? `${p.intro.slice(0, 100)}…` : p.intro}</p>{p.intro.length > 100 && <p className="profile-full-note">完整介绍见相纸正文</p>}<div className="modal-tags">{p.tags.map(tag => <span key={tag}>#{tag}</span>)}</div>{p.legacy && <p className="source-note">上方图片保留了成员的原始自我介绍页面。</p>}</div></dialog>;
}
