import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import './styles/shop-empire.css';

type CameraMode = 'third' | 'first';
type Vec2 = { x: number; z: number };
type SaveData = { day: number; position: Vec2; camera: CameraMode };

const SAVE_KEY = 'playora-shop-empire-save-v1';
const START: Vec2 = { x: 0, z: 8 };

function readSave(): SaveData {
  try {
    const value = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null') as Partial<SaveData> | null;
    if (value && typeof value.day === 'number' && value.position && typeof value.position.x === 'number' && typeof value.position.z === 'number') {
      return { day: Math.max(1, value.day), position: value.position, camera: value.camera === 'first' ? 'first' : 'third' };
    }
  } catch { /* A fresh game is safer than a broken save. */ }
  return { day: 1, position: START, camera: 'third' };
}

function Building({ position, size, color, windows = true }: { position: [number, number, number]; size: [number, number, number]; color: string; windows?: boolean }) {
  const rows = Math.max(1, Math.floor(size[1] / 1.8));
  const cols = Math.max(1, Math.floor(size[0] / 1.8));
  return <group position={position}>
    <mesh position={[0, size[1] / 2, 0]} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={0.88} />
    </mesh>
    {windows && Array.from({ length: rows * cols }, (_, i) => {
      const x = (i % cols - (cols - 1) / 2) * 1.45;
      const y = 1.1 + Math.floor(i / cols) * 1.55;
      return <mesh key={i} position={[x, y, size[2] / 2 + 0.012]}>
        <boxGeometry args={[0.82, 0.92, 0.035]} />
        <meshStandardMaterial color="#9fc2d0" metalness={0.22} roughness={0.28} />
      </mesh>;
    })}
  </group>;
}

function ShopBuilding() {
  return <group>
    <mesh position={[0, 2.1, -7.1]} castShadow receiveShadow>
      <boxGeometry args={[10, 4.2, 5.8]} />
      <meshStandardMaterial color="#d7d2c8" roughness={0.78} />
    </mesh>
    <mesh position={[0, 1.25, -4.16]}>
      <boxGeometry args={[9.2, 2.25, 0.08]} />
      <meshStandardMaterial color="#182d35" metalness={0.35} roughness={0.24} />
    </mesh>
    <mesh position={[0, 3.55, -4.08]}>
      <boxGeometry args={[9.7, 0.7, 0.24]} />
      <meshStandardMaterial color="#243f43" roughness={0.5} />
    </mesh>
    <mesh position={[0, 3.58, -3.94]}>
      <boxGeometry args={[8.8, 0.38, 0.04]} />
      <meshStandardMaterial color="#f3eee3" emissive="#d9b878" emissiveIntensity={0.12} />
    </mesh>
    <mesh position={[-3.05, 1.25, -4.08]}>
      <boxGeometry args={[2.1, 2.25, 0.14]} />
      <meshStandardMaterial color="#83a9ae" metalness={0.25} roughness={0.2} />
    </mesh>
    <mesh position={[3.05, 1.25, -4.08]}>
      <boxGeometry args={[2.1, 2.25, 0.14]} />
      <meshStandardMaterial color="#83a9ae" metalness={0.25} roughness={0.2} />
    </mesh>
    <mesh position={[0, 1.12, -4.0]}>
      <boxGeometry args={[1.55, 2.1, 0.22]} />
      <meshStandardMaterial color="#6b4935" roughness={0.42} />
    </mesh>
    <mesh position={[0, 4.35, -7.1]}>
      <boxGeometry args={[10.25, 0.22, 6.05]} />
      <meshStandardMaterial color="#465b5b" roughness={0.8} />
    </mesh>
  </group>;
}

function Player({ position, cameraMode, insideShop, onPosition }: { position: Vec2; cameraMode: CameraMode; insideShop: boolean; onPosition: (p: Vec2) => void }) {
  const group = useRef<THREE.Group>(null);
  const { camera } = useThree();
  const keys = useRef<Record<string, boolean>>({});
  const current = useRef<Vec2>(position);
  const direction = useRef(0);
  const cameraTarget = useRef(new THREE.Vector3());
  const positionPublishClock = useRef(0);
  useEffect(() => { current.current = position; }, [position.x, position.z]);
  useEffect(() => {
    const down = (e: KeyboardEvent) => { if (['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright'].includes(e.key.toLowerCase())) { keys.current[e.key.toLowerCase()] = true; e.preventDefault(); } };
    const up = (e: KeyboardEvent) => { keys.current[e.key.toLowerCase()] = false; };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);
  useFrame((_, delta) => {
    const k = keys.current;
    const forward = Number(k.w || k.arrowup) - Number(k.s || k.arrowdown);
    const sideways = Number(k.d || k.arrowright) - Number(k.a || k.arrowleft);
    const speed = insideShop ? 3.1 : 4.2;
    if (forward || sideways) {
      const length = Math.hypot(forward, sideways) || 1;
      const f = forward / length; const s = sideways / length;
      direction.current = Math.atan2(s, f);
      const next = { x: current.current.x + s * speed * delta, z: current.current.z - f * speed * delta };
      next.x = THREE.MathUtils.clamp(next.x, insideShop ? -4.2 : -19, insideShop ? 4.2 : 19);
      next.z = THREE.MathUtils.clamp(next.z, insideShop ? -10.5 : -25, insideShop ? 4.2 : 19);
      // Keep the player outside the solid shop walls unless they have entered the interior.
      if (!insideShop && next.z < -3.7 && Math.abs(next.x) < 5.15) next.z = -3.7;
      current.current = next;
      positionPublishClock.current += delta;
      if (positionPublishClock.current >= 0.08) { positionPublishClock.current = 0; onPosition(next); }
    }
    if (group.current) {
      group.current.position.set(current.current.x, 0, current.current.z);
      group.current.rotation.y = direction.current;
    }
    if (cameraMode === 'third') {
      const desired = new THREE.Vector3(current.current.x, 4.2, current.current.z + 7.2);
      camera.position.lerp(desired, 1 - Math.pow(0.001, delta));
      cameraTarget.current.set(current.current.x, 1.2, current.current.z - 1.2);
      camera.lookAt(cameraTarget.current);
    } else {
      camera.position.lerp(new THREE.Vector3(current.current.x, 1.62, current.current.z), 1 - Math.pow(0.001, delta));
      cameraTarget.current.set(current.current.x + Math.sin(direction.current), 1.55, current.current.z - Math.cos(direction.current));
      camera.lookAt(cameraTarget.current);
    }
  });
  return <group ref={group}>
    {cameraMode === 'third' && <group position={[0, 0, 0]}>
      <mesh position={[0, 1.02, 0]} castShadow><capsuleGeometry args={[0.34, 0.72, 5, 10]} /><meshStandardMaterial color="#344f68" roughness={0.75} /></mesh>
      <mesh position={[0, 1.72, 0]} castShadow><sphereGeometry args={[0.24, 20, 16]} /><meshStandardMaterial color="#c8916d" roughness={0.8} /></mesh>
      <mesh position={[0, 1.88, 0]}><sphereGeometry args={[0.245, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#342b29" /></mesh>
    </group>}
  </group>;
}

function CityScene({ position, cameraMode, insideShop, onPosition }: { position: Vec2; cameraMode: CameraMode; insideShop: boolean; onPosition: (p: Vec2) => void }) {
  return <>
    <color attach="background" args={['#b9cbd0']} />
    <fog attach="fog" args={['#b9cbd0', 35, 78]} />
    <ambientLight intensity={0.72} />
    <directionalLight position={[-12, 22, 10]} intensity={2.15} castShadow shadow-mapSize={[1024, 1024]} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.08, 0]} receiveShadow>
      <planeGeometry args={[90, 90]} /><meshStandardMaterial color="#84918d" roughness={1} />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.045, 0]}>
      <planeGeometry args={[11, 90]} /><meshStandardMaterial color="#343b40" roughness={0.95} />
    </mesh>
    {Array.from({ length: 18 }, (_, i) => <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.025, -40 + i * 5]}>
      <planeGeometry args={[0.12, 2.4]} /><meshStandardMaterial color="#e7dfc8" />
    </mesh>)}
    <mesh position={[0, 0.08, -3.1]}><boxGeometry args={[10.5, 0.18, 3.4]} /><meshStandardMaterial color="#c7c5bd" /></mesh>
    <mesh position={[0, 0.08, 2.8]}><boxGeometry args={[10.5, 0.18, 3.4]} /><meshStandardMaterial color="#c7c5bd" /></mesh>
    <ShopBuilding />
    <Building position={[-11, 0, -9]} size={[9, 12, 8]} color="#8e9da0" />
    <Building position={[12, 0, -12]} size={[10, 16, 9]} color="#9b9b91" />
    <Building position={[-12, 0, 12]} size={[10, 9, 9]} color="#b0a99c" />
    <Building position={[12, 0, 12]} size={[9, 11, 9]} color="#87999a" />
    <mesh position={[-6.5, 1.15, 1]} castShadow><boxGeometry args={[0.25, 2.3, 0.25]} /><meshStandardMaterial color="#3d4948" /></mesh>
    <mesh position={[-6.5, 2.4, 1]}><sphereGeometry args={[0.42, 16, 12]} /><meshStandardMaterial color="#5d7962" /></mesh>
    <mesh position={[6.5, 1.15, 1]} castShadow><boxGeometry args={[0.25, 2.3, 0.25]} /><meshStandardMaterial color="#3d4948" /></mesh>
    <mesh position={[6.5, 2.4, 1]}><sphereGeometry args={[0.42, 16, 12]} /><meshStandardMaterial color="#5d7962" /></mesh>
    <Player position={position} cameraMode={cameraMode} insideShop={insideShop} onPosition={onPosition} />
    {insideShop && <group>
      <mesh position={[0, 1.7, -7.8]}><boxGeometry args={[9.3, 3.4, 0.2]} /><meshStandardMaterial color="#e9e3d7" /></mesh>
      {[-3, 0, 3].map((x) => <group key={x} position={[x, 0, -7]}>
        <mesh position={[0, 1.2, 0]} castShadow><boxGeometry args={[0.8, 2.4, 3.5]} /><meshStandardMaterial color="#987451" /></mesh>
        {[0.55,1.15,1.75].map((y)=><mesh key={y} position={[0, y, 0.08]}><boxGeometry args={[0.88,0.08,3.58]} /><meshStandardMaterial color="#d8c4a2" /></mesh>)}
      </group>)}
      <mesh position={[2.9, 0.65, -2]} castShadow><boxGeometry args={[1.7, 1.3, 0.8]} /><meshStandardMaterial color="#4b655d" /></mesh>
    </group>}
  </>;
}

export default function ShopEmpire({ onExit }: { onExit: () => void }) {
  const initial = useMemo(readSave, []);
  const [day, setDay] = useState(initial.day);
  const [position, setPosition] = useState<Vec2>(initial.position);
  const [cameraMode, setCameraMode] = useState<CameraMode>(initial.camera);
  const [insideShop, setInsideShop] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [saved, setSaved] = useState(false);
  const [help, setHelp] = useState(true);
  const nearDoor = !insideShop && position.z < 0.2 && position.z > -4.8 && Math.abs(position.x) < 2.3;
  const updatePosition = useCallback((p: Vec2) => setPosition(p), []);
  useEffect(() => {
    const handleInteraction = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'e') return;
      if (nearDoor) enterShop();
      else if (insideShop) leaveShop();
    };
    window.addEventListener('keydown', handleInteraction);
    return () => window.removeEventListener('keydown', handleInteraction);
  }, [nearDoor, insideShop]);
  useEffect(() => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({ day, position, camera: cameraMode } satisfies SaveData));
      setSaved(true);
      const timer = window.setTimeout(() => setSaved(false), 1200);
      return () => window.clearTimeout(timer);
    } catch { setSaved(false); }
  }, [day, position, cameraMode]);
  const enterShop = () => { setInsideShop(true); setPosition({ x: 0, z: -5.2 }); };
  const leaveShop = () => { setInsideShop(false); setPosition({ x: 0, z: -2.2 }); };
  const endDay = () => { setDay((d) => d + 1); setShowSummary(true); };
  return <div className="shop-empire">
    <div className="se-topbar">
      <button className="se-back" onClick={onExit}>← Playora</button>
      <div className="se-brand"><span className="se-brand-mark">S</span><span>SHOP EMPIRE<small>METROVALE BUSINESS SIMULATOR</small></span></div>
      <div className="se-day"><span>BUSINESS DAY</span><b>{String(day).padStart(2, '0')}</b></div>
    </div>
    <div className="se-world">
      <Canvas shadows dpr={[1, 1.6]} camera={{ position: [0, 4.2, 15], fov: 54 }} gl={{ antialias: true, powerPreference: 'high-performance' }}>
        <CityScene position={position} cameraMode={cameraMode} insideShop={insideShop} onPosition={updatePosition} />
      </Canvas>
      <aside className="se-map">
        <div className="se-panel-label">METROVALE <span>LIVE MAP</span></div>
        <div className="se-map-art">
          <div className="se-map-road se-road-a"/><div className="se-map-road se-road-b"/>
          <div className="se-map-block b1"/><div className="se-map-block b2"/><div className="se-map-block b3"/><div className="se-map-block b4"/>
          <span className="se-map-pin se-pin-shop" title="Your first shop">⌂</span>
          <span className="se-map-pin se-pin-supplier" title="Wholesale market">▦</span>
          <span className="se-map-player" style={{ left: `${50 + position.x * 1.5}%`, top: `${54 + position.z * 1.5}%` }}>●</span>
        </div>
        <div className="se-map-legend"><span><i className="shop-dot"/> Your shop</span><span><i className="supplier-dot"/> Supplier</span><span><i className="player-dot"/> You</span></div>
        <div className="se-map-location"><b>{insideShop ? 'FIRST STORE' : 'CENTRAL DISTRICT'}</b><small>{insideShop ? 'Inside your convenience shop' : 'Commercial neighbourhood'}</small></div>
      </aside>
      <div className="se-world-status"><span className="se-status-dot"/> WORLD ACTIVE <span>·</span> {saved ? 'SAVED' : 'AUTO-SAVE ON'}</div>
      <div className="se-right-tools">
        <button onClick={() => setCameraMode((m) => m === 'third' ? 'first' : 'third')}><span>◉</span>{cameraMode === 'third' ? 'Third person' : 'First person'}</button>
        <button onClick={() => setHelp((v) => !v)}>⌨ Controls</button>
      </div>
      {help && <div className="se-controls"><b>MOVE</b><span>W A S D</span><b>INTERACT</b><span>E</span><small>Explore the street and visit your first shop.</small></div>}
      {nearDoor && <button className="se-interact" onClick={enterShop}>E&nbsp; Enter your shop</button>}
      {insideShop && <button className="se-interact" onClick={leaveShop}>E&nbsp; Return to the street</button>}
      <div className="se-bottom-bar"><div><small>OWNER</small><b>New Entrepreneur</b></div><div><small>AVAILABLE CASH</small><b>$2,500</b></div><button onClick={endDay}>End business day <span>→</span></button></div>
      {showSummary && <div className="se-modal-backdrop"><section className="se-summary">
        <span className="se-kicker">METROVALE · DAILY CLOSE</span><h2>Day {day - 1} complete</h2><p>Your first business day has been recorded. Your shop is ready for another day.</p>
        <div className="se-summary-row"><span>Opening cash</span><b>$2,500</b></div><div className="se-summary-row"><span>Sales recorded</span><b>$0.00</b></div><div className="se-summary-row"><span>Closing cash</span><b>$2,500</b></div>
        <button onClick={() => setShowSummary(false)}>Continue to day {day} <span>→</span></button>
      </section></div>}
    </div>
    <div className="se-footer-note">MILESTONE 01 · CITY BLOCK PROTOTYPE <span>WASD TO MOVE · CAMERA MODE CAN BE SWITCHED ANYTIME</span></div>
  </div>;
}
