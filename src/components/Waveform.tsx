// Canvas waveform renderer. Three styles (bars/hairline/silhouette).
import { useEffect, useRef, useState } from 'react';

export type WaveStyle = 'bars' | 'hairline' | 'silhouette';

export function Waveform({
  peaks,
  progress = 1,
  playhead = null,
  active = false,
  style = 'bars',
  height = 64,
}: {
  peaks: Float32Array;
  progress?: number;
  playhead?: number | null;
  active?: boolean;
  style?: WaveStyle;
  height?: number;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [w, setW] = useState(800);

  useEffect(() => {
    const node = wrapRef.current;
    if (!node) return;
    const ro = new ResizeObserver((ents) => setW(ents[0].contentRect.width));
    ro.observe(node);
    setW(node.clientWidth);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const cvs = ref.current;
    if (!cvs) return;
    const dpr = window.devicePixelRatio || 1;
    const H = height;
    cvs.width = w * dpr;
    cvs.height = H * dpr;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, H);

    const css = getComputedStyle(document.documentElement);
    const accent = css.getPropertyValue('--accent').trim() || '#CC7C5E';
    const neutral = css.getPropertyValue('--fg-faint').trim() || '#595650';
    const neutralBright = css.getPropertyValue('--fg-muted').trim() || '#8C887F';

    const mid = H / 2;
    const n = peaks.length;
    if (n === 0) return;
    const revealN = Math.floor(n * progress);

    if (style === 'silhouette') {
      ctx.beginPath();
      ctx.moveTo(0, mid);
      for (let i = 0; i < n; i++) {
        const x = (i / (n - 1)) * w;
        const a = peaks[i] * (mid - 2);
        ctx.lineTo(x, mid - a);
      }
      for (let i = n - 1; i >= 0; i--) {
        const x = (i / (n - 1)) * w;
        const a = peaks[i] * (mid - 2);
        ctx.lineTo(x, mid + a);
      }
      ctx.closePath();
      ctx.fillStyle = active ? accent : neutral;
      ctx.globalAlpha = active ? 0.9 : 0.55;
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (style === 'hairline') {
      ctx.lineWidth = 1.25;
      ctx.lineJoin = 'round';
      const drawHalf = (sign: number) => {
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const x = (i / (n - 1)) * w;
          const a = peaks[i] * (mid - 2);
          if (i === 0) ctx.moveTo(x, mid + sign * a);
          else ctx.lineTo(x, mid + sign * a);
        }
        ctx.strokeStyle = active ? accent : neutralBright;
        ctx.stroke();
      };
      drawHalf(-1);
      drawHalf(1);
    } else {
      const gap = 1;
      const barW = Math.max(1, w / n - gap);
      for (let i = 0; i < n; i++) {
        const x = (i / n) * w;
        const a = Math.max(0.5, peaks[i] * (mid - 2));
        const played = i <= revealN;
        ctx.fillStyle = played ? (active ? accent : neutralBright) : neutral;
        ctx.globalAlpha = played ? 1 : 0.35;
        ctx.fillRect(x, mid - a, barW, a * 2);
      }
      ctx.globalAlpha = 1;
    }

    if (playhead != null && playhead >= 0) {
      const px = playhead * w;
      ctx.fillStyle = accent;
      ctx.fillRect(px, 0, 1.5, H);
    }
  }, [peaks, w, progress, playhead, active, style, height]);

  return (
    <div ref={wrapRef} style={{ width: '100%' }}>
      <canvas ref={ref} style={{ width: '100%', height: `${height}px`, display: 'block' }} />
    </div>
  );
}
