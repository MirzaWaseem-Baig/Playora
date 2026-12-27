import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import './styles/shop-empire.css';

type CameraMode = 'third' | 'first';
type Vec2 = { x: number; z: number };
type Product = { id:string; name:string; category:string; cost:number; price:number; stock:number; capacity:number; demand:number };
type DailyReport = { day:number; revenue:number; cogs:number; rent:number; profit:number; units:number };
type SaveData = { day:number; position:Vec2; camera:CameraMode; cash?:number; products?:Product[] };

const SAVE_KEY = 'playora-shop-empire-save-v1';
const START: Vec2 = { x: 0, z: 8 };

function readSave(): SaveData {
  try {
    const value = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null') as Partial<SaveData> | null;
    if (value && typeof value.day === 'number' && value.position && typeof value.position.x === 'number' && typeof value.position.z === 'number') {
      return { day:Math.max(1,value.day), position:value.position, camera:value.camera==='first'?'first':'third', cash:typeof value.cash==='number'?Math.max(0,value.cash):250000, products:Array.isArray(value.products)?value.products:undefined };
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
  <mesh position={[-5.7,4.1,-15]}><boxGeometry args={[.45,8.2,22]}/><meshStandardMaterial color="#d5d0c4"/></mesh>
  <mesh position={[5.7,4.1,-15]}><boxGeometry args={[.45,8.2,22]}/><meshStandardMaterial color="#d5d0c4"/></mesh>
  <mesh position={[0,4.1,-26]}><boxGeometry args={[11.8,8.2,.45]}/><meshStandardMaterial color="#d5d0c4"/></mesh>
  <mesh position={[0,0,-15]}><boxGeometry args={[11.5,.22,22]}/><meshStandardMaterial color="#c9c3b5"/></mesh>
  {[-3.1,3.1].map(x=><group key={x}><mesh position={[x,1.6,-4.15]}><boxGeometry args={[4.9,3.2,.22]}/><meshStandardMaterial color="#29464a"/></mesh><mesh position={[x,1.6,-4]}><boxGeometry args={[4.55,2.8,.05]}/><meshStandardMaterial color="#83aeb5" transparent opacity={.4}/></mesh></group>)}
  <mesh position={[0,1.6,-4.1]}><boxGeometry args={[1.05,3.2,.25]}/><meshStandardMaterial color="#263b3d"/></mesh>
  <mesh position={[0,3.65,-3.95]}><boxGeometry args={[11.9,.9,.65]}/><meshStandardMaterial color="#1f4143"/></mesh>
  <mesh position={[0,3.68,-3.59]}><boxGeometry args={[10.7,.48,.08]}/><meshStandardMaterial color="#e8d8b8" emissive="#d9b878" emissiveIntensity={.15}/></mesh>
  <mesh position={[0,6.2,-15]}><boxGeometry args={[11.7,.3,22.2]}/><meshStandardMaterial color="#536967"/></mesh>
  {[-4,0,4].map(x=><group key={x}><mesh position={[x,7.65,-15]}><boxGeometry args={[.18,.08,18]}/><meshStandardMaterial color="#fff0c9" emissive="#fff0c9" emissiveIntensity={1.5}/></mesh><pointLight position={[x,6.8,-14]} intensity={18} distance={17} color="#fff0d9"/></group>)}
 </group>;
}
function SupermarketInterior() {
 const xs=[-4.1,-1.35,1.4,4.15], colors=['#d66b4f','#e4b84f','#6f9b75','#7094b0','#d9d0b7','#9a78a6'];
 return <group>
  <mesh position={[0,.13,-15]}><boxGeometry args={[10.8,.12,20.5]}/><meshStandardMaterial color="#b7b4a8"/></mesh>
  {xs.map((x,k)=><group key={x} position={[x,0,-15]}>
   <mesh position={[0,1.25,0]} castShadow><boxGeometry args={[.16,2.5,13.2]}/><meshStandardMaterial color="#53635e" metalness={.25}/></mesh>
   {[.65,1.25,1.85].map((y,l)=><group key={y}><mesh position={[0,y,0]}><boxGeometry args={[.9,.08,13.3]}/><meshStandardMaterial color="#d6c6a9"/></mesh>{Array.from({length:12},(_,i)=><mesh key={i} position={[.1,y+.2,-5.7+i*1.02]}><boxGeometry args={[.48,.34,.52]}/><meshStandardMaterial color={colors[(i+l+k)%colors.length]}/></mesh>)}</group>)}
  </group>)}
  {[-3.7,-1.25,1.25,3.7].map(x=><group key={x} position={[x,1.55,-24.1]}><mesh><boxGeometry args={[2.15,3.1,1.25]}/><meshStandardMaterial color="#455c60" metalness={.3}/></mesh><mesh position={[0,0,.64]}><boxGeometry args={[1.85,2.75,.035]}/><meshStandardMaterial color="#a9c9c9" transparent opacity={.32}/></mesh></group>)}
  <mesh position={[3.85,.62,-7.2]} castShadow><boxGeometry args={[2.25,1.24,1.1]}/><meshStandardMaterial color="#344e4a"/></mesh>
  <mesh position={[3.85,1.28,-7.2]}><boxGeometry args={[2.3,.12,1.15]}/><meshStandardMaterial color="#d6b77f"/></mesh>
  <mesh position={[4.3,1.48,-7.05]}><boxGeometry args={[.42,.26,.32]}/><meshStandardMaterial color="#202b30" metalness={.45}/></mesh>
  <pointLight position={[0,4.5,-14]} intensity={24} distance={26} color="#fff1d5"/>
 </group>;
}
function Player({position,cameraMode,lookYaw,cameraDistance}:{position:Vec2;cameraMode:CameraMode;lookYaw:number;cameraDistance:number}) {
 const group=useRef<THREE.Group>(null),{camera}=useThree(),current=useRef<Vec2>(position),target=useRef(new THREE.Vector3());
 useEffect(()=>{current.current=position;},[position.x,position.z]);
 useFrame((_,delta)=>{
  if(group.current){group.current.position.set(current.current.x,0,current.current.z);group.current.rotation.y=lookYaw;}
  if(cameraMode==='third'){
   const desired=new THREE.Vector3(current.current.x-Math.sin(lookYaw)*cameraDistance,3.25+cameraDistance*.12,current.current.z+Math.cos(lookYaw)*cameraDistance);
   camera.position.lerp(desired,1-Math.pow(.001,delta));target.current.set(current.current.x+Math.sin(lookYaw)*1.4,1.25,current.current.z-Math.cos(lookYaw)*1.4);camera.lookAt(target.current);
  }else{
   camera.position.lerp(new THREE.Vector3(current.current.x,1.68,current.current.z),1-Math.pow(.001,delta));
   target.current.set(current.current.x+Math.sin(lookYaw),1.62,current.current.z-Math.cos(lookYaw));camera.lookAt(target.current);
  }
 });
 return <group ref={group}>{cameraMode==='third'&&<group>
  <mesh position={[0,1.72,0]} castShadow><capsuleGeometry args={[.34,.72,8,16]}/><meshStandardMaterial color="#315a72"/></mesh>
  <mesh position={[0,2.38,0]} castShadow><sphereGeometry args={[.27,24,20]}/><meshStandardMaterial color="#c98e6b"/></mesh>
  <mesh position={[0,2.56,.025]}><sphereGeometry args={[.275,20,12,0,Math.PI*2,0,Math.PI/2]}/><meshStandardMaterial color="#302a29"/></mesh>
  {[-1,1].map(v=><group key={v} position={[v*.42,1.82,0]}><mesh position={[v*.02,-.35,0]} rotation={[0,0,v*.12]} castShadow><capsuleGeometry args={[.115,.62,5,10]}/><meshStandardMaterial color="#c98e6b"/></mesh></group>)}
  {[-1,1].map(v=><group key={v} position={[v*.19,1.12,0]}><mesh position={[0,-.42,0]} castShadow><capsuleGeometry args={[.14,.62,5,10]}/><meshStandardMaterial color="#263d50"/></mesh><mesh position={[0,-.86,.12]} castShadow><boxGeometry args={[.28,.17,.48]}/><meshStandardMaterial color="#e2dfd5"/></mesh></group>)}
 </group>}</group>;
}
function CityScene({position,cameraMode,insideShop,lookYaw,cameraDistance}:{position:Vec2;cameraMode:CameraMode;insideShop:boolean;lookYaw:number;cameraDistance:number}) {
 return <>
  <color attach="background" args={['#c4d1d0']}/><fog attach="fog" args={['#c4d1d0',42,100]}/>
  <ambientLight intensity={.85}/><directionalLight position={[-15,24,12]} intensity={2.2} castShadow shadow-mapSize={[2048,2048]}/>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.08,0]} receiveShadow><planeGeometry args={[110,110]}/><meshStandardMaterial color="#8e9991"/></mesh>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.045,0]}><planeGeometry args={[12,110]}/><meshStandardMaterial color="#343d42"/></mesh>
  {Array.from({length:22},(_,i)=><mesh key={i} rotation={[-Math.PI/2,0,0]} position={[0,-.025,-50+i*5]}><planeGeometry args={[.12,2.4]}/><meshStandardMaterial color="#e7dfc8"/></mesh>)}
  <mesh position={[0,.02,-3.1]}><boxGeometry args={[12.5,.18,3.8]}/><meshStandardMaterial color="#c7c5bd"/></mesh><mesh position={[0,.02,3.4]}><boxGeometry args={[12.5,.18,3.8]}/><meshStandardMaterial color="#c7c5bd"/></mesh>
  <ShopBuilding/>
  <Building position={[-17,0,-10]} size={[12,17,13]} color="#8e9da0"/><Building position={[17,0,-11]} size={[12,20,13]} color="#9b9b91"/>
  <Building position={[-17,0,10]} size={[12,13,13]} color="#b0a99c"/><Building position={[17,0,10]} size={[12,15,13]} color="#87999a"/>
  <Building position={[-17,0,-21]} size={[12,15,13]} color="#9caaa2"/><Building position={[17,0,-21]} size={[12,18,13]} color="#8e9da0"/><Building position={[-17,0,-32]} size={[12,15,13]} color="#9caaa2"/><Building position={[17,0,-32]} size={[12,18,13]} color="#8e9da0"/>
  {[-7,7].map(x=><group key={x} position={[x,0,2]}><mesh position={[0,1.15,0]}><cylinderGeometry args={[.11,.16,2.3,10]}/><meshStandardMaterial color="#4a5550"/></mesh><mesh position={[0,2.45,0]}><sphereGeometry args={[.68,16,12]}/><meshStandardMaterial color="#67856d"/></mesh></group>)}
  {insideShop&&<SupermarketInterior/>}
  <Player position={position} cameraMode={cameraMode} lookYaw={lookYaw} cameraDistance={cameraDistance}/>
 </>;
}
const STARTER_PRODUCTS: Product[] = [
 {id:'bread',name:'Fresh bread',category:'Bakery',cost:125,price:225,stock:14,capacity:40,demand:7},
 {id:'milk',name:'Whole milk',category:'Dairy',cost:160,price:275,stock:12,capacity:40,demand:6},
 {id:'eggs',name:'Farm eggs',category:'Dairy',cost:210,price:350,stock:10,capacity:36,demand:5},
 {id:'water',name:'Mineral water',category:'Drinks',cost:55,price:125,stock:22,capacity:60,demand:9},
 {id:'soda',name:'Cola',category:'Drinks',cost:85,price:175,stock:18,capacity:50,demand:8},
 {id:'chips',name:'Potato chips',category:'Snacks',cost:95,price:195,stock:16,capacity:45,demand:7},
 {id:'soap',name:'Hand soap',category:'Household',cost:140,price:260,stock:8,capacity:30,demand:3},
 {id:'coffee',name:'Ground coffee',category:'Pantry',cost:320,price:525,stock:6,capacity:24,demand:3},
];
const DAILY_RENT=3500;
const money=(cents:number)=>String.fromCharCode(36)+(cents/100).toFixed(2);

export default function ShopEmpire({ onExit }: { onExit: () => void }) {
 const initial=useMemo(readSave,[]);
 const [day,setDay]=useState(initial.day);
 const [position,setPosition]=useState<Vec2>(initial.position);
 const [cameraMode,setCameraMode]=useState<CameraMode>(initial.camera);
 const [cash,setCash]=useState(initial.cash??250000);
 const [products,setProducts]=useState<Product[]>(()=>initial.products?STARTER_PRODUCTS.map(p=>({...p,...(initial.products?.find(x=>x.id===p.id)||{})})):STARTER_PRODUCTS);
 const [insideShop,setInsideShop]=useState(false);
 const [showSummary,setShowSummary]=useState(false);
 const [report,setReport]=useState<DailyReport|null>(null);
 const [showManagement,setShowManagement]=useState(false);
 const [saved,setSaved]=useState(false);
 const [help,setHelp]=useState(true);
 const [lookYaw,setLookYaw]=useState(0);
 const [cameraDistance,setCameraDistance]=useState(8.5);
 const [mouseCaptured,setMouseCaptured]=useState(false);
 const nearDoor=!insideShop&&position.z<0.2&&position.z>-4.8&&Math.abs(position.x)<2.3;
 const totalUnits=products.reduce((n,p)=>n+p.stock,0);
 const inventoryValue=products.reduce((n,p)=>n+p.stock*p.cost,0);

 useEffect(()=>{
  const move=(event:KeyboardEvent)=>{
   if(showManagement||showSummary)return;
   const key=event.key.toLowerCase();
   const directions:Record<string,Vec2>={w:{x:0,z:-1},arrowup:{x:0,z:-1},s:{x:0,z:1},arrowdown:{x:0,z:1},a:{x:-1,z:0},arrowleft:{x:-1,z:0},d:{x:1,z:0},arrowright:{x:1,z:0}};
   const vector=directions[key];if(!vector)return;event.preventDefault();
   const fx=Math.sin(lookYaw),fz=-Math.cos(lookYaw),rx=Math.cos(lookYaw),rz=Math.sin(lookYaw);
   const dx=rx*vector.x+fx*(-vector.z),dz=rz*vector.x+fz*(-vector.z),step=insideShop?0.17:0.2;
   setPosition(previous=>{
    const next={x:THREE.MathUtils.clamp(previous.x+dx*step,insideShop?-5:-19,insideShop?5:19),z:THREE.MathUtils.clamp(previous.z+dz*step,insideShop?-24:-25,insideShop?-5.2:19)};
    if(!insideShop&&next.z< -3.7&&Math.abs(next.x)<5.15)next.z=-3.7;
    return next;
   });
  };
  window.addEventListener('keydown',move);return()=>window.removeEventListener('keydown',move);
 },[insideShop,showManagement,showSummary,lookYaw]);

 useEffect(()=>{
  const canvas=document.querySelector('.se-world canvas') as HTMLCanvasElement|null;
  const world=document.querySelector('.se-world') as HTMLElement|null;
  const capture=()=>{if(canvas&&!document.querySelector('.se-modal-backdrop'))void canvas.requestPointerLock();};
  const look=(event:MouseEvent)=>{if(document.pointerLockElement===canvas)setLookYaw(y=>y-event.movementX*0.0024);};
  const lockChange=()=>setMouseCaptured(Boolean(document.pointerLockElement===canvas));
  const wheel=(event:WheelEvent)=>{event.preventDefault();setCameraDistance(v=>THREE.MathUtils.clamp(v+event.deltaY*.008,4.5,15));};
  canvas?.addEventListener('click',capture);document.addEventListener('mousemove',look);document.addEventListener('pointerlockchange',lockChange);world?.addEventListener('wheel',wheel,{passive:false});
  return()=>{canvas?.removeEventListener('click',capture);document.removeEventListener('mousemove',look);document.removeEventListener('pointerlockchange',lockChange);world?.removeEventListener('wheel',wheel);if(document.pointerLockElement===canvas)document.exitPointerLock();};
 },[]);
 const enterShop=()=>{setInsideShop(true);setPosition({x:0,z:-13.5});setLookYaw(0);};
 const leaveShop=()=>{setInsideShop(false);setPosition({x:0,z:-2.2});setLookYaw(0);};
 useEffect(()=>{
  const interact=(event:KeyboardEvent)=>{
   if(event.key.toLowerCase()!=='e'||showManagement||showSummary)return;
   if(nearDoor)enterShop();else if(insideShop&&position.z>-7)leaveShop();
  };
  window.addEventListener('keydown',interact);return()=>window.removeEventListener('keydown',interact);
 },[nearDoor,insideShop,showManagement,showSummary,position.z]);

 useEffect(()=>{
  try{
   localStorage.setItem(SAVE_KEY,JSON.stringify({day,position,camera:cameraMode,cash,products} satisfies SaveData));
   setSaved(true);const timer=window.setTimeout(()=>setSaved(false),1200);return()=>window.clearTimeout(timer);
  }catch{setSaved(false);}
 },[day,position,cameraMode,cash,products]);

 const orderStock=(id:string)=>{
  const item=products.find(p=>p.id===id);if(!item)return;
  const qty=Math.min(5,item.capacity-item.stock);const cost=qty*item.cost;
  if(qty<=0||cost>cash)return;
  setCash(v=>v-cost);setProducts(v=>v.map(p=>p.id===id?{...p,stock:p.stock+qty}:p));
 };
 const adjustPrice=(id:string,delta:number)=>setProducts(v=>v.map(p=>p.id===id?{...p,price:Math.max(p.cost+10,p.price+delta)}:p));
 const endDay=()=>{
  let revenue=0,cogs=0,units=0;
  const next=products.map(p=>{
   const ratio=p.price/Math.max(1,Math.round(p.cost*1.85));
   const demand=Math.max(0,Math.round(p.demand*Math.max(0.25,1.35-Math.max(0,ratio-1)*0.8)));
   const sold=Math.min(p.stock,demand);revenue+=sold*p.price;cogs+=sold*p.cost;units+=sold;
   return {...p,stock:p.stock-sold};
  });
  const profit=revenue-cogs-DAILY_RENT;
  setProducts(next);setCash(v=>Math.max(0,v+revenue-DAILY_RENT));
  setReport({day,revenue,cogs,rent:DAILY_RENT,profit,units});setDay(v=>v+1);setShowSummary(true);
 };

 return <div className="shop-empire">
  <div className="se-topbar">
   <button className="se-back" onClick={onExit}>← Playora</button>
   <div className="se-brand"><span className="se-brand-mark">S</span><span>SHOP EMPIRE<small>METROVALE BUSINESS SIMULATOR</small></span></div>
   <div className="se-day"><span>BUSINESS DAY</span><b>{String(day).padStart(2,'0')}</b></div>
  </div>
  <div className="se-world">
   <Canvas shadows dpr={[1,1.6]} camera={{position:[0,4.2,15],fov:54}} gl={{antialias:true,powerPreference:'high-performance'}}>
    <CityScene position={position} cameraMode={cameraMode} insideShop={insideShop} lookYaw={lookYaw} cameraDistance={cameraDistance}/>
   </Canvas>
   <aside className="se-map">
    <div className="se-panel-label">METROVALE <span>LIVE MAP</span></div>
    <div className="se-map-art"><div className="se-map-road se-road-a"/><div className="se-map-road se-road-b"/><div className="se-map-block b1"/><div className="se-map-block b2"/><div className="se-map-block b3"/><div className="se-map-block b4"/><span className="se-map-pin se-pin-shop">⌂</span><span className="se-map-pin se-pin-supplier">▦</span><span className="se-map-player" style={{left:(50+position.x*1.5)+'%',top:(54+position.z*1.5)+'%'}}>●</span></div>
    <div className="se-map-legend"><span><i className="shop-dot"/> Your shop</span><span><i className="supplier-dot"/> Supplier</span><span><i className="player-dot"/> You</span></div>
    <div className="se-map-location"><b>{insideShop?'SUPERMARKET':'CENTRAL DISTRICT'}</b><small>{insideShop?'Main store · shopping aisles':'Commercial neighbourhood'}</small></div>
   </aside>
   <div className="se-world-status"><span className="se-status-dot"/> WORLD ACTIVE <span>·</span> {saved?'SAVED':'AUTO-SAVE ON'}</div>
   <div className="se-right-tools"><div className="se-camera-switch"><button className={cameraMode==='third'?'active':''} onClick={()=>setCameraMode('third')}>Third person</button><button className={cameraMode==='first'?'active':''} onClick={()=>setCameraMode('first')}>First person</button></div><button onClick={()=>setHelp(v=>!v)}>⌨ Controls</button><button onClick={()=>{const c=document.querySelector('.se-world canvas') as HTMLCanvasElement|null;if(c)void c.requestPointerLock();}}>🖱 Mouse look {mouseCaptured?'· ACTIVE':''}</button></div>
   {help&&<div className="se-controls"><b>MOVE</b><span>W A S D</span><b>LOOK</b><span>Mouse</span><b>ZOOM</b><span>Wheel</span><b>INTERACT</b><span>E</span><small>Click the 3D world to capture your mouse. Press Esc to release it.</small></div>}
   {nearDoor&&<button className="se-interact" onClick={enterShop}>E&nbsp; Enter your shop</button>}
   {insideShop&&<button className="se-interact" onClick={leaveShop}>E&nbsp; Return to the street</button>}
   <div className="se-bottom-bar"><div><small>OWNER</small><b>New Entrepreneur</b></div><div><small>AVAILABLE CASH</small><b>{money(cash)}</b></div><div><small>IN STOCK</small><b>{totalUnits} units</b></div><button onClick={()=>setShowManagement(true)}>Manage shop <span>↗</span></button><button onClick={endDay}>End business day <span>→</span></button></div>
   {showManagement&&<div className="se-modal-backdrop"><section className="se-management">
    <header><div><span className="se-kicker">FIRST STORE · OPERATIONS</span><h2>Shop management</h2><p>Order stock and set retail prices.</p></div><button className="se-close" onClick={()=>setShowManagement(false)}>×</button></header>
    <div className="se-management-stats"><div><small>AVAILABLE CASH</small><b>{money(cash)}</b></div><div><small>INVENTORY VALUE</small><b>{money(inventoryValue)}</b></div><div><small>UNITS IN STORE</small><b>{totalUnits}</b></div></div>
    <div className="se-product-list">{products.map(p=><article className="se-product-row" key={p.id}>
     <div className="se-product-info"><span>{p.category}</span><b>{p.name}</b><small>Wholesale {money(p.cost)} · Stock {p.stock}/{p.capacity}</small></div>
     <div className="se-price-control"><small>RETAIL PRICE</small><div><button onClick={()=>adjustPrice(p.id,-25)}>−</button><b>{money(p.price)}</b><button onClick={()=>adjustPrice(p.id,25)}>+</button></div></div>
     <div className="se-restock-control"><button disabled={p.stock>=p.capacity||cash<p.cost} onClick={()=>orderStock(p.id)}>Restock +5</button><small>Up to {money(Math.min(5,p.capacity-p.stock)*p.cost)}</small></div>
    </article>)}</div>
    <footer>Wholesale orders are paid immediately. Daily rent: {money(DAILY_RENT)}.<button onClick={()=>setShowManagement(false)}>Done</button></footer>
   </section></div>}
   {showSummary&&report&&<div className="se-modal-backdrop"><section className="se-summary">
    <span className="se-kicker">METROVALE · DAILY CLOSE</span><h2>Day {report.day} complete</h2><p>{report.units} items sold across your convenience shop.</p>
    <div className="se-summary-row"><span>Sales revenue</span><b>{money(report.revenue)}</b></div><div className="se-summary-row"><span>Cost of goods sold</span><b>−{money(report.cogs)}</b></div><div className="se-summary-row"><span>Daily shop rent</span><b>−{money(report.rent)}</b></div><div className="se-summary-row se-profit-row"><span>Net operating profit</span><b>{money(report.profit)}</b></div><div className="se-summary-row"><span>Available cash</span><b>{money(cash)}</b></div>
    <button onClick={()=>setShowSummary(false)}>Continue to day {day} <span>→</span></button>
   </section></div>}
  </div>
  <div className="se-footer-note">MILESTONE 02 · SHOP ECONOMY PROTOTYPE <span>WASD TO MOVE · MANAGE STOCK · SET PRICES · CLOSE DAY</span></div>
 </div>;
}
