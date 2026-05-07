import { createContext, useContext, useRef, useState, useCallback } from 'react';
import { MOVEMENTS, DIFFICULTIES, PHASE } from './data';

const Ctx = createContext(null);

export function useStore() {
  return useContext(Ctx);
}

export function StoreProvider({ children }) {
  const [movementIdx, setMovementIdx] = useState(0);
  const [difficultyIdx, setDifficultyIdx] = useState(1);
  const [running, setRunning] = useState(false);
  const [repCount, setRepCount] = useState(0);
  const [scores, setScores] = useState([]);
  const [matchLabel, setMatchLabel] = useState(null);

  // Shared refs for 3D (written by useFrame, read by UI via polling)
  const leadT = useRef(0);      // 0..1 normalised position
  const userT = useRef(0);
  const phase = useRef(PHASE.HOLD_START);
  const phaseTimer = useRef(0);
  const emgValues = useRef([0, 0, 0]); // pec, trap, delt
  const accuracy = useRef(0);

  const sessionStart = useRef(null);
  const [sessionTime, setSessionTime] = useState(0);

  // Timer tick - called externally
  const tickTimer = useCallback(() => {
    if (!sessionStart.current) return;
    setSessionTime(Math.floor((Date.now() - sessionStart.current) / 1000));
  }, []);

  const startSession = useCallback(() => {
    sessionStart.current = Date.now();
    setRunning(true);
  }, []);

  const pauseSession = useCallback(() => {
    setRunning(false);
  }, []);

  const resetSession = useCallback(() => {
    setRunning(false);
    setRepCount(0);
    setScores([]);
    setMatchLabel(null);
    sessionStart.current = null;
    setSessionTime(0);
    leadT.current = 0;
    userT.current = 0;
    phase.current = PHASE.HOLD_START;
    phaseTimer.current = 0;
    accuracy.current = 0;
  }, []);

  const recordRep = useCallback((acc) => {
    setRepCount(r => r + 1);
    setScores(s => [...s.slice(-7), Math.round(acc)]);
    accuracy.current = acc;

    if (acc >= 80) {
      const label = acc >= 92 ? 'Excellent!' : acc >= 85 ? 'Great match!' : 'Match!';
      setMatchLabel(label);
      setTimeout(() => setMatchLabel(null), 1100);
    }
  }, []);

  const nextMovement = useCallback(() => {
    setMovementIdx(i => (i + 1) % MOVEMENTS.length);
    leadT.current = 0;
    userT.current = 0;
    phase.current = PHASE.HOLD_START;
    phaseTimer.current = 0;
  }, []);

  const value = {
    movementIdx, setMovementIdx,
    difficultyIdx, setDifficultyIdx,
    running,
    repCount,
    scores,
    matchLabel,
    leadT, userT, phase, phaseTimer, emgValues, accuracy,
    sessionTime,
    tickTimer,
    startSession, pauseSession, resetSession, recordRep, nextMovement,
    movement: MOVEMENTS[movementIdx],
    difficulty: DIFFICULTIES[difficultyIdx],
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
