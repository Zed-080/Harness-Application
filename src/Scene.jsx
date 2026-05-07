import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Grid, OrbitControls } from '@react-three/drei';
import Avatar from './Avatar';
import { useStore } from './store';
import { PHASE, easeInOut } from './data';

const LEAD_ACCENT = '#3B9EFF';
const USER_ACCENT = '#00D48A';
// Camera pulls back far enough to see the full figure; y=0 is the avatar centre of mass
const CAM = { position: [0, 0, 7], fov: 50 };

function PhaseController() {
  const { running, leadT, userT, phase, phaseTimer, emgValues, difficulty, movement, recordRep } = useStore();

  useFrame((_, delta) => {
    if (!running) return;
    const dur = difficulty.duration;
    phaseTimer.current += delta * 1000;

    if (phase.current === PHASE.HOLD_START) {
      leadT.current = 0;
      if (phaseTimer.current >= 900) { phase.current = PHASE.MOVING; phaseTimer.current = 0; }
    } else if (phase.current === PHASE.MOVING) {
      leadT.current = Math.min(1, phaseTimer.current / dur);
      if (leadT.current >= 1) { phase.current = PHASE.HOLD_PEAK; phaseTimer.current = 0; }
    } else if (phase.current === PHASE.HOLD_PEAK) {
      leadT.current = 1;
      if (phaseTimer.current >= 600) {
        // Score at peak — compare how close user got to lead's peak position
        const targetRad = Math.abs(Object.values(movement.target)[0]);
        const leadDeg = 1 * (targetRad * 180 / Math.PI);
        const userDeg = userT.current * (targetRad * 180 / Math.PI);
        const acc = Math.max(0, 100 - Math.abs(leadDeg - userDeg) / 90 * 100);
        recordRep(acc);
        phase.current = PHASE.RETURNING;
        phaseTimer.current = 0;
      }
    } else if (phase.current === PHASE.RETURNING) {
      leadT.current = Math.max(0, 1 - phaseTimer.current / dur);
      if (leadT.current <= 0) {
        phase.current = PHASE.HOLD_START;
        phaseTimer.current = 0;
      }
    }

    const noise = (Math.random() - 0.5) * 0.015;
    userT.current += (leadT.current - userT.current) * 0.13 + noise;
    userT.current = Math.max(0, Math.min(1.05, userT.current));

    const eased = easeInOut(Math.max(0, Math.min(1, leadT.current)));
    emgValues.current = movement.channels.map(w => Math.max(0, w * eased + (Math.random() - 0.5) * 0.04));
  });

  return null;
}

function SceneLighting({ accent }) {
  return (
    <>
      <color attach="background" args={['#070B0F']} />
      <ambientLight intensity={1.8} />
      <directionalLight color="#ffffff" intensity={4.5} position={[3, 6, 4]} castShadow shadow-mapSize={[1024, 1024]} />
      <directionalLight color="#aaccff" intensity={2} position={[-3, 2, -2]} />
      <pointLight color={accent} intensity={1.2} position={[-2, 3, -2]} />
      <Environment preset="night" />
      <ContactShadows position={[0, -1.06, 0]} opacity={0.5} scale={6} blur={2} far={3} />
      <Grid position={[0, -1.07, 0]} args={[12, 12]} cellColor="#1C2333" sectionColor="#1C2333" fadeDistance={16} infiniteGrid />
    </>
  );
}

function LeadScene() {
  const { leadT, movement } = useStore();
  return (
    <>
      <PhaseController />
      <SceneLighting accent={LEAD_ACCENT} />
      <OrbitControls enablePan={false} minDistance={2} maxDistance={14} target={[0, 0, 0]} />
      <Avatar isProsthetic={false} tRef={leadT} accent={LEAD_ACCENT} target={movement.target} lerpFactor={0.25} />
    </>
  );
}

function UserScene() {
  const { userT, movement } = useStore();
  return (
    <>
      <SceneLighting accent={USER_ACCENT} />
      <OrbitControls enablePan={false} minDistance={2} maxDistance={14} target={[0, 0, 0]} />
      <Avatar isProsthetic={true} tRef={userT} accent={USER_ACCENT} target={movement.target} lerpFactor={0.07} />
    </>
  );
}

export function LeadCanvas() {
  return (
    <Canvas shadows camera={CAM} gl={{ antialias: true }} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
      <LeadScene />
    </Canvas>
  );
}

export function UserCanvas() {
  return (
    <Canvas shadows camera={CAM} gl={{ antialias: true }} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
      <UserScene />
    </Canvas>
  );
}
