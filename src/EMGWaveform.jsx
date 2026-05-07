import { useRef, useEffect } from 'react';
import { useStore } from './store';

const COLORS = ['#3B9EFF', '#00D48A', '#F0A500'];
const HISTORY = 220;
// Small baseline noise so the waveform is visibly alive even at rest
const NOISE_FLOOR = 0.06;

export default function EMGWaveform() {
  const canvasRef = useRef(null);
  // Each channel stores signed samples that oscillate above/below zero
  const histRef = useRef([[], [], []]);
  const { emgValues } = useStore();
  const rafRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    function draw() {
      const w = canvas.width;
      const h = canvas.height;

      // Sample each channel: EMG-style biphasic noise scaled by activation
      const vals = emgValues.current;
      for (let ch = 0; ch < 3; ch++) {
        const activation = Math.max(NOISE_FLOOR, vals[ch] ?? 0);
        // Biphasic: oscillates both above and below baseline
        const sample = (Math.random() - 0.5) * 2 * activation;
        histRef.current[ch].push(sample);
        if (histRef.current[ch].length > HISTORY) histRef.current[ch].shift();
      }

      // Background
      ctx.fillStyle = '#0A0F16';
      ctx.fillRect(0, 0, w, h);

      // Horizontal centre-line guides (one per track)
      const trackH = h / 3;
      ctx.strokeStyle = '#1C2333';
      ctx.lineWidth = 0.5;
      for (let ch = 0; ch < 3; ch++) {
        const y = ch * trackH + trackH / 2;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Waveform lines
      const step = w / HISTORY;
      const amp = trackH * 0.44; // max deflection = 44% of track height, both directions

      for (let ch = 0; ch < 3; ch++) {
        const hist = histRef.current[ch];
        if (hist.length < 2) continue;

        const yBase = ch * trackH + trackH / 2;

        ctx.beginPath();
        ctx.strokeStyle = COLORS[ch];
        ctx.lineWidth = 1.5;
        ctx.shadowColor = COLORS[ch];
        ctx.shadowBlur = 5;

        for (let i = 0; i < hist.length; i++) {
          const x = i * step;
          const y = yBase - hist[i] * amp; // positive → above baseline, negative → below
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      rafRef.current = requestAnimationFrame(draw);
    }

    rafRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={600}
      height={90}
      style={{ width: '100%', height: '90px', borderRadius: '6px', display: 'block' }}
    />
  );
}
