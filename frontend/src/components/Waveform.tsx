import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../hooks/useMediaQuery';

const BARS = 32;
const COLOR = '#1F5F4F';
const IDLE = '#C9D9D3';

interface Props {
  analyser: AnalyserNode | null;
  active: boolean;
}

/**
 * Mic-level visualisation from an AnalyserNode.
 * With prefers-reduced-motion it shows a static level meter refreshed a few times per second.
 */
export function Waveform({ analyser, active }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    let width = 0;
    let height = 0;
    /**
     * Re-measure every frame: the canvas may have zero size when the effect first runs
     * (e.g. before the <dialog> is shown) or change size on rotation/resize.
     * Returns false while there is nothing to draw on.
     */
    const fit = (): boolean => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w <= 0 || h <= 0) return false;
      if (w !== width || h !== height) {
        const dpr = window.devicePixelRatio || 1;
        width = w;
        height = h;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      return true;
    };

    const data = new Uint8Array(analyser?.fftSize ?? 256);
    const history: number[] = Array.from({ length: BARS }, () => 0);

    const level = (): number => {
      if (!analyser || !active) return 0;
      analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (const v of data) {
        const x = (v - 128) / 128;
        sum += x * x;
      }
      return Math.min(1, Math.sqrt(sum / data.length) * 4);
    };

    const drawBars = () => {
      if (!fit()) return;
      ctx.clearRect(0, 0, width, height);
      const gap = Math.min(4, width / BARS / 3);
      const barW = Math.max(1, (width - gap * (BARS - 1)) / BARS);
      history.forEach((v, i) => {
        const h = Math.max(4, v * height);
        ctx.fillStyle = active ? COLOR : IDLE;
        const x = i * (barW + gap);
        ctx.beginPath();
        ctx.roundRect(x, (height - h) / 2, barW, h, barW / 2);
        ctx.fill();
      });
    };

    const drawMeter = (v: number) => {
      if (!fit()) return;
      ctx.clearRect(0, 0, width, height);
      const h = 10;
      const y = (height - h) / 2;
      ctx.fillStyle = IDLE;
      ctx.beginPath();
      ctx.roundRect(0, y, width, h, h / 2);
      ctx.fill();
      ctx.fillStyle = COLOR;
      ctx.beginPath();
      ctx.roundRect(0, y, Math.max(h, v * width), h, h / 2);
      ctx.fill();
    };

    if (reduced) {
      drawMeter(level());
      const id = window.setInterval(() => drawMeter(level()), 300);
      return () => window.clearInterval(id);
    }

    let raf = 0;
    const tick = () => {
      history.shift();
      history.push(level());
      drawBars();
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [analyser, active, reduced]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="waveform"
      className="h-20 w-full max-w-sm"
    />
  );
}
