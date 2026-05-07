export const MOVEMENTS = [
  {
    id: 'flexion',
    name: 'Shoulder Flexion',
    subtitle: 'Sagittal plane forward elevation',
    target: { rUpperArmX: -1.55 },
    channels: [0.80, 0.20, 0.70],
    cue: 'Contract <strong>pectoralis major</strong> for forward shoulder flexion',
    muscleName: 'Pectoralis Major',
  },
  {
    id: 'abduction',
    name: 'Abduction',
    subtitle: 'Frontal plane lateral raise',
    target: { rUpperArmZ: 1.5 },
    channels: [0.25, 0.85, 0.55],
    cue: 'Activate <strong>trapezius</strong> to raise arm laterally',
    muscleName: 'Trapezius',
  },
  {
    id: 'internal-rotation',
    name: 'Internal Rotation',
    subtitle: 'Transverse plane medial turn',
    target: { rUpperArmY: 0.8 },
    channels: [0.65, 0.40, 0.30],
    cue: 'Co-activate <strong>pec major</strong> and trapezius 2:1',
    muscleName: 'Pec Major + Trapezius',
  },
  {
    id: 'extension',
    name: 'Extension',
    subtitle: 'Sagittal plane posterior elevation',
    target: { rUpperArmX: 0.7 },
    channels: [0.10, 0.88, 0.20],
    cue: 'Primary <strong>trapezius</strong>, relax anterior chain',
    muscleName: 'Trapezius',
  },
  {
    id: 'elbow-flexion',
    name: 'Elbow Flexion',
    subtitle: 'Terminal device elbow bend',
    target: { rForearmX: 1.8 },
    channels: [0.92, 0.10, 0.65],
    cue: 'Sharp <strong>pec major</strong> burst triggers elbow',
    muscleName: 'Pectoralis Major',
  },
];

export const DIFFICULTIES = [
  { id: 'slow', label: 'Slow', duration: 3000 },
  { id: 'medium', label: 'Medium', duration: 2000 },
  { id: 'fast', label: 'Fast', duration: 1000 },
];

export const PHASE = {
  HOLD_START: 'hold_start',
  MOVING: 'moving',
  HOLD_PEAK: 'hold_peak',
  RETURNING: 'returning',
};

export function easeInOut(t) {
  return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
}
