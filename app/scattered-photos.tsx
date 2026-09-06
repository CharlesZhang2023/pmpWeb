"use client";

import { useEffect, useRef, useState } from 'react';
import type { Entry } from './community';
import './scattered-photos.css';

type Position = { x: number; y: number; angle: number; z: number };
const clamp = (value: number, max: number) => Math.max(24, Math.min(value, Math.max(24, max)));

export function ScatteredPhotos({ photos, onOpen }: { photos: Entry[]; onOpen: (index: number) => void }) {
  const board = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [positions, setPositions] = useState<Record<string, Position>>({});
  const [seed, setSeed] = useState(0);
  const [active, setActive] = useState<string | null>(null);
  const layer = useRef(photos.length);
  const drag = useRef<{ id: string; pointer: number; startX: number; startY: number; position: Position; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const swing = useRef<{ element: HTMLButtonElement; angle: number; velocity: number; target: number; lastX: number; lastTime: number; frameTime: number } | null>(null);
  const animation = useRef(0);
  useEffect(() => () => cancelAnimationFrame(animation.current), []);
  function startSwing(element: HTMLButtonElement, x: number, now: number) {
    cancelAnimationFrame(animation.current);
    swing.current?.element.style.removeProperty('--drag-tilt');
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    swing.current = { element, angle: 0, velocity: 0, target: 0, lastX: x, lastTime: now, frameTime: now };
    function tick(time: number) {
      const motion = swing.current;
      if (!motion) return;
      const dt = Math.min((time - motion.frameTime) / 1000, 0.032);
      motion.frameTime = time;
      // A lightly damped spring: movement tilts the paper, then it settles.
      if (!drag.current || time - motion.lastTime > 70) motion.target = 0;
      motion.velocity += ((motion.target - motion.angle) * 180 - motion.velocity * 19) * dt;
      motion.angle += motion.velocity * dt;
      motion.element.style.setProperty('--drag-tilt', `${motion.angle}deg`);
      if (!drag.current && Math.abs(motion.angle) < 0.015 && Math.abs(motion.velocity) < 0.03) {
        motion.element.style.removeProperty('--drag-tilt');
        swing.current = null;
        return;
      }
      animation.current = requestAnimationFrame(tick);
    }
    animation.current = requestAnimationFrame(tick);
  }
  useEffect(() => {
    const element = board.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      setWidth(entry.contentRect.width);
      setPositions({});
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const cardWidth = Math.min(250, Math.max(120, (width - 58) / 2));
  const cardHeight = cardWidth * 1.22;
  const columns = Math.max(1, Math.floor((width - 38) / (cardWidth + 10)));
  const rows = Math.ceil(photos.length / columns);
  const height = Math.max(360, rows * (cardHeight + 28) + 64);
  function initial(index: number): Position {
    const wave = Math.sin((index + 1) * 17.3 + seed * 9.7);
    const slot = (index + seed) % photos.length;
    return {
      x: clamp(30 + (slot % columns) * ((width - 60) / columns) + wave * 10, width - cardWidth - 24),
      y: clamp(32 + Math.floor(slot / columns) * (cardHeight + 28) + wave * 14, height - cardHeight - 24),
      angle: wave * 7,
      z: index + 1,
    };
  }
  function move(id: string, position: Position, dx: number, dy: number) {
    setPositions(previous => ({ ...previous, [id]: { ...position, x: clamp(position.x + dx, width - cardWidth - 24), y: clamp(position.y + dy, height - cardHeight - 24) } }));
  }
  return <section className="scatter-section" aria-label="随手摊开的相片">
    <div className="scatter-tools"><p id="scatter-help">拖一拖相纸，摆出你的回忆。点击放大，空白处滑动页面。</p><button onClick={() => { setSeed(value => value + 1); setPositions({}); }} disabled={active !== null}>重新撒开 ↻</button></div>
    <div className="scatter-board" ref={board} style={{ height }}>
      {width > 0 && photos.map((photo, index) => {
        const position = positions[photo.id] || initial(index);
        return <button key={photo.id} className={`scatter-photo ${active === photo.id ? 'is-held' : ''}`} style={{ width: cardWidth, height: cardHeight, left: position.x, top: position.y, zIndex: position.z, transform: `rotate(calc(${position.angle}deg + var(--drag-tilt, 0deg)))` }} aria-label={`放大查看：${photo.title}`} aria-describedby="scatter-help" title="拖动相纸；方向键移动；Enter 放大"
          onPointerDown={event => {
            if (!event.isPrimary || event.button !== 0 || drag.current) return;
            suppressClick.current = false;
            const raised = { ...position, z: ++layer.current };
            drag.current = { id: photo.id, pointer: event.pointerId, startX: event.clientX, startY: event.clientY, position: raised, moved: false };
            startSwing(event.currentTarget, event.clientX, event.timeStamp);
            setPositions(previous => ({ ...previous, [photo.id]: raised }));
            setActive(photo.id);
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={event => {
            const current = drag.current;
            if (!current || current.pointer !== event.pointerId) return;
            const dx = event.clientX - current.startX;
            const dy = event.clientY - current.startY;
            if (Math.hypot(dx, dy) > 5) current.moved = true;
            const motion = swing.current;
            if (motion) {
              const now = event.timeStamp;
              const speed = (event.clientX - motion.lastX) / Math.max(8, now - motion.lastTime);
              motion.target = current.moved ? Math.max(-6, Math.min(6, speed * 4)) : 0;
              motion.lastX = event.clientX;
              motion.lastTime = now;
            }
            if (current.moved) move(photo.id, current.position, dx, dy);
          }}
          onPointerUp={event => {
            if (drag.current?.pointer !== event.pointerId) return;
            suppressClick.current = drag.current.moved;
            drag.current = null;
            setActive(null);
            event.currentTarget.releasePointerCapture(event.pointerId);
          }}
          onLostPointerCapture={() => { drag.current = null; setActive(null); }}
          onPointerCancel={() => { suppressClick.current = true; drag.current = null; setActive(null); }}
          onClick={event => { if (event.detail === 0 || !suppressClick.current) onOpen(index); suppressClick.current = false; }}
          onFocus={() => setPositions(previous => ({ ...previous, [photo.id]: { ...position, z: ++layer.current } }))}
          onKeyDown={event => {
            const directions: Record<string, [number, number]> = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] };
            const delta = directions[event.key];
            if (delta) { event.preventDefault(); move(photo.id, position, ...delta); }
          }}>
          <img src={photo.thumbnail || photo.image} alt="" draggable={false} loading={index < 4 ? 'eager' : 'lazy'} decoding="async" />
          <span className="scatter-caption"><small>{photo.category}</small><strong>{photo.title}</strong></span>
        </button>;
      })}
    </div>
  </section>;
}
