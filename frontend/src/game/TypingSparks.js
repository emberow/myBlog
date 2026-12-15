import { useEffect, useRef } from 'react';

// 打字時在游標位置噴出像素火花。COMBO 越高，火花越多、顏色越熱。
const PALETTES = [
  ['#ffffff', '#e8e4ff'], // ×0 白
  ['#fff3a3', '#ffe066'], // ×1–2 黃
  ['#ffd23f', '#f2b134'],
  ['#ffb347', '#ff8c2e'], // ×3–4 橘
  ['#ff8c2e', '#ff6a1a'],
  ['#ff5a3c', '#ff3b30'], // ×5+ 紅
  ['#ff3b30', '#d7263d', '#ffe066'],
  ['#ff3b30', '#ff1f5a', '#ffe066', '#ffffff'],
];

const MIRROR_PROPS = [
  'boxSizing', 'width', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
  'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth',
  'fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'letterSpacing', 'lineHeight',
  'textTransform', 'wordSpacing', 'textIndent', 'tabSize', 'whiteSpace', 'wordBreak', 'overflowWrap',
];

let mirror = null;

// 用一個隱藏的「鏡像 div」量出 textarea 裡游標的畫面座標
function caretPoint(ta) {
  if (!mirror) {
    mirror = document.createElement('div');
    mirror.setAttribute('aria-hidden', 'true');
    document.body.appendChild(mirror);
  }
  const cs = getComputedStyle(ta);
  const style = mirror.style;
  MIRROR_PROPS.forEach((p) => { style[p] = cs[p]; });
  style.position = 'absolute';
  style.visibility = 'hidden';
  style.top = '0';
  style.left = '-9999px';
  style.overflow = 'hidden';
  style.whiteSpace = 'pre-wrap';
  style.overflowWrap = 'break-word';

  const pos = ta.selectionEnd ?? ta.value.length;
  mirror.textContent = ta.value.slice(0, pos);
  const marker = document.createElement('span');
  marker.textContent = ta.value.slice(pos, pos + 1) || '.';
  mirror.appendChild(marker);

  const rect = ta.getBoundingClientRect();
  const lineHeight = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.5;
  const x = rect.left + marker.offsetLeft - ta.scrollLeft;
  const y = rect.top + marker.offsetTop - ta.scrollTop + lineHeight / 2;

  // 游標被捲出 textarea 可視範圍時就不噴
  if (y < rect.top || y > rect.bottom || x < rect.left || x > rect.right) return null;
  return { x, y };
}

export default function TypingSparks({ level = 0 }) {
  const canvasRef = useRef(null);
  const levelRef = useRef(level);
  levelRef.current = level;

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return undefined;

    const canvas = canvasRef.current;
    const g = canvas.getContext('2d');
    const particles = [];
    let raf = 0;
    let last = 0;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const tick = (t) => {
      const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
      last = t;
      g.clearRect(0, 0, window.innerWidth, window.innerHeight);
      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        p.vy += 520 * dt; // 重力
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        g.globalAlpha = Math.min(1, p.life / 0.25);
        // 對齊整數像素，保持顆粒感；加一圈深色描邊，淺色背景上也看得到白色火花
        const px = Math.round(p.x);
        const py = Math.round(p.y);
        g.fillStyle = 'rgba(20, 16, 32, 0.85)';
        g.fillRect(px - 1, py - 1, p.size + 2, p.size + 2);
        g.fillStyle = p.color;
        g.fillRect(px, py, p.size, p.size);
      }
      g.globalAlpha = 1;
      if (particles.length) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
      }
    };

    const onInput = (e) => {
      const ta = e.target;
      if (!(ta instanceof HTMLTextAreaElement) || !ta.classList.contains('w-md-editor-text-input')) return;
      if (e.inputType && !e.inputType.startsWith('insert')) return;
      const pt = caretPoint(ta);
      if (!pt) return;

      const lv = Math.min(levelRef.current, PALETTES.length - 1);
      const colors = PALETTES[lv];
      const count = 3 + lv * 2;
      const power = 1 + lv * 0.15;
      for (let i = 0; i < count; i += 1) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.1;
        const speed = (70 + Math.random() * 120) * power;
        particles.push({
          x: pt.x,
          y: pt.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: Math.random() < 0.3 + lv * 0.05 ? 4 : 2,
          color: colors[Math.floor(Math.random() * colors.length)],
          life: 0.35 + Math.random() * 0.3,
        });
      }
      if (particles.length > 400) particles.splice(0, particles.length - 400);
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };

    document.addEventListener('input', onInput, true);
    return () => {
      document.removeEventListener('input', onInput, true);
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(raf);
    };
  }, []);

  return <canvas ref={canvasRef} className="typing-sparks" aria-hidden="true" />;
}
