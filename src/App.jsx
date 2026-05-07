import { useEffect, useRef, useState } from 'react';
import { StoreProvider, useStore } from './store';
import { LeadCanvas, UserCanvas } from './Scene';
import EMGWaveform from './EMGWaveform';
import { MOVEMENTS, DIFFICULTIES } from './data';

function accColor(v) {
  if (v >= 80) return '#00D48A';
  if (v >= 55) return '#F0A500';
  return '#FF4D6A';
}

const CH_COLORS = ['#3B9EFF', '#00D48A', '#F0A500'];
const CH_LABELS = ['Pec Major', 'Trapezius', 'Deltoid'];

function EMGBars() {
  const { emgValues } = useStore();
  const barsRef = useRef([null, null, null]);
  const rafRef = useRef(null);

  useEffect(() => {
    function tick() {
      const vals = emgValues.current;
      barsRef.current.forEach((el, i) => {
        if (el) el.style.width = `${Math.round((vals[i] ?? 0) * 100)}%`;
      });
      rafRef.current = requestAnimationFrame(tick);
    }
    tick();
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  return (
    <div className="flex flex-col gap-1">
      {CH_LABELS.map((label, i) => (
        <div key={label} className="flex items-center gap-2">
          <span className="text-xs w-20 text-right" style={{ color: CH_COLORS[i] }}>{label}</span>
          <div className="flex-1 h-3 rounded overflow-hidden" style={{ background: '#0A0F16', border: '1px solid #1C2333' }}>
            <div
              ref={el => barsRef.current[i] = el}
              className="h-full rounded"
              style={{ width: '0%', background: CH_COLORS[i], boxShadow: `0 0 6px ${CH_COLORS[i]}`, transition: 'none' }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function formatTime(s) {
  const m = Math.floor(s / 60).toString().padStart(2, '0');
  const sec = (s % 60).toString().padStart(2, '0');
  return `${m}:${sec}`;
}

function AccuracyDisplay() {
  const { accuracy } = useStore();
  const [val, setVal] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setVal(Math.round(accuracy.current)), 100);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="text-5xl font-bold tabular-nums" style={{ color: accColor(val), textShadow: `0 0 20px ${accColor(val)}55` }}>
      {val}<span className="text-xl font-normal opacity-60">%</span>
    </div>
  );
}

function MatchOverlay() {
  const { matchLabel } = useStore();
  if (!matchLabel) return null;
  return (
    <div className="match-overlay px-8 py-3 rounded-xl text-2xl font-bold"
      style={{
        background: 'rgba(0,212,138,0.15)',
        border: '2px solid #00D48A',
        color: '#00D48A',
        textShadow: '0 0 20px #00D48A',
        backdropFilter: 'blur(4px)',
      }}
    >
      {matchLabel}
    </div>
  );
}

function ScoreHistory() {
  const { scores } = useStore();
  const slots = Array.from({ length: 8 }, (_, i) => {
    const idx = scores.length - 8 + i;
    return { repNum: idx + 1, val: idx >= 0 ? scores[idx] : null };
  });
  return (
    <div className="flex flex-col gap-1">
      {slots.map(({ repNum, val }, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="text-xs w-6 text-right" style={{ color: '#8B949E' }}>{val != null ? `R${repNum}` : ''}</span>
          <div className="flex-1 h-2 rounded overflow-hidden" style={{ background: '#1C2333' }}>
            {val != null && <div className="h-full rounded" style={{ width: `${val}%`, background: accColor(val) }} />}
          </div>
          {val != null && <span className="text-xs w-8" style={{ color: accColor(val) }}>{val}%</span>}
        </div>
      ))}
    </div>
  );
}

function HarnessStatus() {
  const { emgValues, running } = useStore();
  const [vals, setVals] = useState([0, 0, 0]);
  useEffect(() => {
    const id = setInterval(() => setVals([...emgValues.current]), 200);
    return () => clearInterval(id);
  }, []);
  const tension = running ? (20 + vals[0] * 15).toFixed(1) : '—';
  const thermal = (36.5 + vals[1] * 2).toFixed(1);
  const socketFit = running ? (vals.reduce((a, b) => a + b, 0) > 0.3 ? 'Secure' : 'Idle') : 'Idle';
  const emgClear = running ? 'Active' : 'Standby';
  return (
    <div className="flex flex-col gap-2 text-xs">
      {[['Strap tension', `${tension} N`], ['Socket fit', socketFit], ['EMG clearance', emgClear], ['Thermal', `${thermal} °C`]].map(([k, v]) => (
        <div key={k} className="flex justify-between">
          <span style={{ color: '#8B949E' }}>{k}</span>
          <span style={{ color: '#E6EDF3' }}>{v}</span>
        </div>
      ))}
    </div>
  );
}

function AppInner() {
  const store = useStore();
  const {
    movementIdx, setMovementIdx, difficultyIdx, setDifficultyIdx,
    running, repCount, scores, sessionTime,
    startSession, pauseSession, resetSession, nextMovement,
    tickTimer, movement,
  } = store;

  useEffect(() => {
    const id = setInterval(tickTimer, 1000);
    return () => clearInterval(id);
  }, [tickTimer]);

  const best = scores.length ? Math.max(...scores) : 0;
  const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#070B0F', color: '#E6EDF3' }}>
      {/* Top bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 16px', background: '#0D1117', borderBottom: '1px solid #1C2333', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div className="pulse-dot" style={{ width: 10, height: 10, borderRadius: '50%', background: '#00D48A' }} />
          <span style={{ fontWeight: 600, fontSize: 13, letterSpacing: '0.05em' }}>EMG Mirror Trainer</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 24, fontSize: 13 }}>
          <span style={{ color: '#8B949E' }}>Session: <strong style={{ color: '#E6EDF3' }}>{formatTime(sessionTime)}</strong></span>
          <span style={{ color: '#8B949E' }}>Reps: <strong style={{ color: '#E6EDF3' }}>{repCount}</strong></span>
          <div style={{ padding: '2px 12px', borderRadius: 999, fontSize: 11, fontWeight: 500, background: running ? 'rgba(0,212,138,0.15)' : 'rgba(139,148,158,0.15)', color: running ? '#00D48A' : '#8B949E', border: `1px solid ${running ? '#00D48A55' : '#1C2333'}` }}>
            {running ? 'Recording' : 'Standby'}
          </div>
        </div>
      </div>

      {/* Body */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Left sidebar */}
        <div style={{ width: 168, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 12, padding: 12, background: '#0D1117', borderRight: '1px solid #1C2333', overflowY: 'auto' }}>
          <div>
            <p style={{ fontSize: 10, fontWeight: 600, marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#8B949E' }}>Movement</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              {MOVEMENTS.map((m, i) => (
                <button key={m.id} onClick={() => setMovementIdx(i)} style={{ textAlign: 'left', fontSize: 11, padding: '5px 8px', borderRadius: 6, cursor: 'pointer', background: movementIdx === i ? 'rgba(59,158,255,0.15)' : 'transparent', color: movementIdx === i ? '#3B9EFF' : '#8B949E', border: `1px solid ${movementIdx === i ? '#3B9EFF55' : 'transparent'}` }}>
                  {m.name}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p style={{ fontSize: 10, fontWeight: 600, marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#8B949E' }}>Difficulty</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              {DIFFICULTIES.map((d, i) => (
                <button key={d.id} onClick={() => setDifficultyIdx(i)} style={{ fontSize: 11, padding: '5px 8px', borderRadius: 6, cursor: 'pointer', background: difficultyIdx === i ? 'rgba(240,165,0,0.15)' : 'transparent', color: difficultyIdx === i ? '#F0A500' : '#8B949E', border: `1px solid ${difficultyIdx === i ? '#F0A50055' : 'transparent'}` }}>
                  {d.label} {d.duration / 1000}s
                </button>
              ))}
            </div>
          </div>
          <div>
            <p style={{ fontSize: 10, fontWeight: 600, marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#8B949E' }}>Stats</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 11 }}>
              {[['Best', `${best}%`], ['Avg', `${avg}%`], ['Reps', repCount]].map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#8B949E' }}>{k}</span>
                  <span style={{ color: '#E6EDF3' }}>{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Centre */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {/* Header */}
          <div style={{ padding: '8px 16px', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: 15 }}>{movement.name}</div>
              <div style={{ fontSize: 11, color: '#8B949E' }}>{movement.subtitle}</div>
            </div>
            <AccuracyDisplay />
          </div>

          {/* Viewports — minHeight:0 lets the flex child shrink; position:relative anchors absolute Canvas */}
          <div style={{ flex: 1, display: 'flex', gap: 8, padding: '0 8px', minHeight: 0, position: 'relative', overflow: 'hidden' }}>
            <div style={{ flex: 1, position: 'relative', borderRadius: 8, overflow: 'hidden', border: '1px solid #1C2B4A' }}>
              <LeadCanvas />
              <div style={{ position: 'absolute', bottom: 8, left: 8, fontSize: 11, padding: '2px 8px', borderRadius: 4, background: 'rgba(59,158,255,0.2)', color: '#3B9EFF', border: '1px solid #3B9EFF44', zIndex: 2 }}>Lead</div>
            </div>
            {/* Match overlay centred between the two panels */}
            <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <MatchOverlay />
            </div>
            <div style={{ flex: 1, position: 'relative', borderRadius: 8, overflow: 'hidden', border: '1px solid #0D3A28' }}>
              <UserCanvas />
              <div style={{ position: 'absolute', bottom: 8, left: 8, fontSize: 11, padding: '2px 8px', borderRadius: 4, background: 'rgba(0,212,138,0.2)', color: '#00D48A', border: '1px solid #00D48A44', zIndex: 2 }}>You</div>
            </div>
          </div>

          {/* EMG panel */}
          <div style={{ padding: '6px 8px', flexShrink: 0 }}>
            <div style={{ padding: '10px 12px', borderRadius: 8, background: '#0D1117', border: '1px solid #1C2333' }}>
              <p style={{ fontSize: 10, fontWeight: 600, marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#8B949E' }}>EMG Channels</p>
              <EMGBars />
              <div style={{ marginTop: 8 }}>
                <EMGWaveform />
              </div>
            </div>
          </div>

          {/* Bottom controls */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, padding: '8px 16px', background: '#0D1117', borderTop: '1px solid #1C2333', flexShrink: 0 }}>
            <button onClick={resetSession} style={{ padding: '6px 16px', borderRadius: 6, fontSize: 13, fontWeight: 500, cursor: 'pointer', background: '#1C2333', color: '#8B949E', border: '1px solid #2A3444' }}>Reset</button>
            <button onClick={running ? pauseSession : startSession} style={{ padding: '6px 24px', borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer', background: running ? 'rgba(255,77,106,0.15)' : 'rgba(0,212,138,0.15)', color: running ? '#FF4D6A' : '#00D48A', border: `1px solid ${running ? '#FF4D6A55' : '#00D48A55'}` }}>
              {running ? 'Pause' : 'Start'}
            </button>
            <button onClick={nextMovement} style={{ padding: '6px 16px', borderRadius: 6, fontSize: 13, fontWeight: 500, cursor: 'pointer', background: '#1C2333', color: '#8B949E', border: '1px solid #2A3444' }}>Next →</button>
          </div>
        </div>

        {/* Right sidebar */}
        <div style={{ width: 168, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 16, padding: 12, background: '#0D1117', borderLeft: '1px solid #1C2333', overflowY: 'auto' }}>
          <div>
            <p style={{ fontSize: 10, fontWeight: 600, marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#8B949E' }}>Rep History</p>
            <ScoreHistory />
          </div>
          <div>
            <p style={{ fontSize: 10, fontWeight: 600, marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#8B949E' }}>Movement Cue</p>
            <p style={{ fontSize: 11, color: '#8B949E', lineHeight: 1.6 }} dangerouslySetInnerHTML={{ __html: movement.cue.replace(/<strong>/g, '<span style="color:#E6EDF3;font-weight:600">').replace(/<\/strong>/g, '</span>') }} />
          </div>
          <div>
            <p style={{ fontSize: 10, fontWeight: 600, marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#8B949E' }}>Harness Status</p>
            <HarnessStatus />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppInner />
    </StoreProvider>
  );
}
