import { memo, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as THREE from 'three';
import './styles/shop-empire.css';

type CameraMode = 'third' | 'first';
type Vec2 = { x: number; z: number };
type StockBatch = { quantity:number; expiryDay:number };
type Product = { id:string; name:string; category:string; cost:number; price:number; stock:number; capacity:number; demand:number; expiryDays:number; batches:StockBatch[]; shelfStock:number; warehouseStock:number; shelfCapacity:number };
type DailyReport = { day:number; revenue:number; cogs:number; rent:number; payroll:number; utilities:number; marketing:number; interest:number; branchRevenue:number; profit:number; units:number; missed:number; reputation:number; spoiled:number };
type DailySales = { revenue:number; cogs:number; units:number; missed:number };
type SaleEvent = { id:number; customer:string; items:string; total:number; time:string; status:'sale'|'missed'|'browsing' };
type BasketLine = { productId:string; productName:string; quantity:number };
type CustomerBasket = { customer:string; productId:string; productName:string; quantity:number; items:BasketLine[]; budget:number; preference:string; startedAt:number };
type Employee = { id:'cashier'|'stocker'; name:string; dailyWage:number; skill:number; morale:number };
type SupplierOrder = { id:number; supplier:string; productId:string; productName:string; quantity:number; totalCost:number; deliveryDay:number };
type SaveData = { day:number; position:Vec2; camera:CameraMode; cash?:number; products?:Product[]; dailySales?:DailySales; reputation?:number; employees?:Employee[]; pendingOrders?:SupplierOrder[]; loanBalance?:number; marketingLevel?:number; branches?:number };

const SAVE_KEY = 'playora-shop-empire-save-v1';
const START: Vec2 = { x: 0, z: 8 };

function readSave(): SaveData {
  try {
    const value = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null') as Partial<SaveData> | null;
    if (value && typeof value.day === 'number' && value.position && typeof value.position.x === 'number' && typeof value.position.z === 'number') {
      return { day:Math.max(1,value.day), position:value.position, camera:value.camera==='first'?'first':'third', cash:typeof value.cash==='number'?Math.max(0,value.cash):250000, products:Array.isArray(value.products)?value.products:undefined, dailySales:value.dailySales&&typeof value.dailySales.revenue==='number'?{revenue:value.dailySales.revenue,cogs:value.dailySales.cogs??0,units:value.dailySales.units??0,missed:value.dailySales.missed??0}:undefined, reputation:typeof value.reputation==='number'?Math.max(0,Math.min(100,value.reputation)):50, employees:Array.isArray(value.employees)?value.employees:[], pendingOrders:Array.isArray(value.pendingOrders)?value.pendingOrders:[], loanBalance:typeof value.loanBalance==='number'?Math.max(0,value.loanBalance):0, marketingLevel:typeof value.marketingLevel==='number'?Math.max(0,Math.min(3,value.marketingLevel)):0, branches:typeof value.branches==='number'?Math.max(0,value.branches):0 };
    }
  } catch { /* A fresh game is safer than a broken save. */ }
  return { day: 1, position: START, camera: 'third' };
}

function BuildingWindows({rows,cols,facadeZ}:{rows:number;cols:number;facadeZ:number}) {
 const count=rows*cols;
 const frame=useRef<THREE.InstancedMesh>(null);
 const glass=useRef<THREE.InstancedMesh>(null);
 const sill=useRef<THREE.InstancedMesh>(null);
 const mullion=useRef<THREE.InstancedMesh>(null);
 useEffect(()=>{
  const dummy=new THREE.Object3D();
  for(let i=0;i<count;i++){
   const x=(i%cols-(cols-1)/2)*1.45;
   const y=2.05+Math.floor(i/cols)*1.65;
   dummy.position.set(x,y,facadeZ);dummy.scale.set(1,1,1);dummy.updateMatrix();frame.current?.setMatrixAt(i,dummy.matrix);
   dummy.position.set(x,y,facadeZ+.07);dummy.scale.set(1,1,1);dummy.updateMatrix();glass.current?.setMatrixAt(i,dummy.matrix);
   dummy.position.set(x,y-.52,facadeZ+.09);dummy.scale.set(1,1,1);dummy.updateMatrix();sill.current?.setMatrixAt(i,dummy.matrix);
   dummy.position.set(x,y,facadeZ+.095);dummy.scale.set(1,1,1);dummy.updateMatrix();mullion.current?.setMatrixAt(i,dummy.matrix);
  }
  [frame,glass,sill,mullion].forEach(ref=>{if(ref.current)ref.current.instanceMatrix.needsUpdate=true;});
 },[count,cols,facadeZ]);
 return <>
  <instancedMesh ref={frame} args={[undefined,undefined,count]}><boxGeometry args={[.98,1.08,.12]}/><meshStandardMaterial color="#586a6b" roughness={.7}/></instancedMesh>
  <instancedMesh ref={glass} args={[undefined,undefined,count]}><boxGeometry args={[.78,.86,.035]}/><meshStandardMaterial color="#9fc2d0" metalness={.22} roughness={.2} emissive="#182a32" emissiveIntensity={.1}/></instancedMesh>
  <instancedMesh ref={sill} args={[undefined,undefined,count]}><boxGeometry args={[1.02,.09,.2]}/><meshStandardMaterial color="#b8b3a6" roughness={.72}/></instancedMesh>
  <instancedMesh ref={mullion} args={[undefined,undefined,count]}><boxGeometry args={[.035,.88,.025]}/><meshStandardMaterial color="#536365" roughness={.8}/></instancedMesh>
 </>;
}

function Building({ position, size, color, windows = true }: { position: [number, number, number]; size: [number, number, number]; color: string; windows?: boolean }) {
 const rows=Math.max(1,Math.floor((size[1]-2.2)/1.8));
 const cols=Math.max(1,Math.floor(size[0]/1.8));
 const facadeZ=size[2]/2+.025;
 return <group position={position}>
  <mesh position={[0,size[1]/2,0]}><boxGeometry args={size}/><meshStandardMaterial color={color} roughness={.82}/></mesh>
  <mesh position={[0,.28,facadeZ+.015]}><boxGeometry args={[size[0]+.12,.42,.12]}/><meshStandardMaterial color="#6c7772" roughness={.8}/></mesh>
  <mesh position={[0,size[1]+.12,0]}><boxGeometry args={[size[0]+.42,.24,size[2]+.42]}/><meshStandardMaterial color="#596967" roughness={.75}/></mesh>
  <mesh position={[0,size[1]+.29,0]}><boxGeometry args={[size[0]+.3,.12,size[2]+.3]}/><meshStandardMaterial color="#89938a" roughness={.82}/></mesh>
  <group position={[size[0]*.22,size[1]+.48,-size[2]*.18]}>
   <mesh><boxGeometry args={[1.35,.34,1.05]}/><meshStandardMaterial color="#687775" metalness={.25} roughness={.62}/></mesh>
   <mesh position={[0,.19,0]}><boxGeometry args={[1.05,.08,.78]}/><meshStandardMaterial color="#aab2aa" metalness={.38} roughness={.5}/></mesh>
  </group>
  <mesh position={[0,.72,facadeZ+.045]}><boxGeometry args={[size[0]+.08,.12,.12]}/><meshStandardMaterial color="#465653" roughness={.78}/></mesh>
  <mesh position={[0,size[1]*.52,facadeZ+.09]}><boxGeometry args={[.08,size[1]*.78,.08]}/><meshStandardMaterial color="#65716c" roughness={.8}/></mesh>
  {windows&&<BuildingWindows rows={rows} cols={cols} facadeZ={facadeZ}/>}
  <mesh position={[-size[0]*.28,1.2,facadeZ+.09]}><boxGeometry args={[1.05,2.25,.14]}/><meshStandardMaterial color="#354b4d" metalness={.22} roughness={.42}/></mesh>
  <mesh position={[size[0]*.18,1.55,facadeZ+.085]}><boxGeometry args={[size[0]*.43,2.65,.1]}/><meshStandardMaterial color="#6d9295" transparent opacity={.72} roughness={.25}/></mesh>
  <mesh position={[0,3.35,facadeZ+.1]}><boxGeometry args={[size[0]*.76,.48,.18]}/><meshStandardMaterial color="#344e4c" roughness={.55}/></mesh>
  <mesh position={[0,3.35,facadeZ+.205]}><boxGeometry args={[size[0]*.62,.08,.025]}/><meshStandardMaterial color="#d8b77b" emissive="#9d7941" emissiveIntensity={.18}/></mesh>
 </group>;
}

function Pedestrian({index,playerPosition}:{index:number;playerPosition:Vec2}) {
 const group=useRef<THREE.Group>(null);
 const leftLeg=useRef<THREE.Mesh>(null),rightLeg=useRef<THREE.Mesh>(null);
 const leftArm=useRef<THREE.Mesh>(null),rightArm=useRef<THREE.Mesh>(null);
 const reaction=useRef<THREE.Group>(null);
 const lane=index%4<2?-1:1;
 const palette=["#bd795d","#4e7180","#c3a36c","#71866e","#8b718e","#d0d0c7"];
 const routePhase=useRef((index*17)%665),lastElapsed=useRef(0),wasNear=useRef(false);
 useFrame(state=>{
  const speed=1.65+(index%4)*.3;
  const elapsed=state.clock.elapsedTime;
  const delta=Math.min(Math.max(elapsed-lastElapsed.current,0),.05);
  lastElapsed.current=elapsed;
  const getRoute=()=>{
   const phase=routePhase.current;
   let travel=-165,walking=true,forward=true;
   if(phase<2.5){travel=-165;walking=false;}
   else if(phase<332.5){travel=-165+(phase-2.5);forward=true;}
   else if(phase<335){travel=165;walking=false;forward=false;}
   else {travel=165-(phase-335);forward=false;}
   return {travel,walking,forward};
  };
  let route=getRoute();
  const x=lane*8.9,dx=playerPosition.x-x,dz=playerPosition.z-route.travel;
  const near=Math.hypot(dx,dz)<3.6;
  if(!near)routePhase.current=(routePhase.current+speed*delta)%665;
  route=getRoute();
  const travel=route.travel,walking=route.walking&&!near,forward=route.forward;
  if(group.current){
   group.current.position.set(x,0,travel);
   group.current.rotation.y=near?Math.atan2(-dx,-dz):(lane<0?Math.PI:0)+(forward?0:Math.PI);
  }
  if(reaction.current)reaction.current.visible=near;
  const swing=walking?Math.sin(state.clock.elapsedTime*5.4+index)*.48:0;
  if(leftLeg.current)leftLeg.current.rotation.x=swing;
  if(rightLeg.current)rightLeg.current.rotation.x=-swing;
  if(leftArm.current)leftArm.current.rotation.x=-swing*.72;
  if(rightArm.current)rightArm.current.rotation.x=swing*.72;
 });
 return <group ref={group}>
  <mesh position={[0,.88,0]} castShadow><capsuleGeometry args={[.2,.48,5,10]}/><meshStandardMaterial color={palette[index%palette.length]} roughness={.85}/></mesh>
  <mesh position={[0,1.42,0]} castShadow><sphereGeometry args={[.19,16,14]}/><meshStandardMaterial color={index%3===0?"#9b654d":"#bd896b"} roughness={.8}/></mesh>
  <mesh position={[0,1.445,-.177]}><boxGeometry args={[.14,.032,.018]}/><meshStandardMaterial color="#f2e7d8" roughness={.6}/></mesh>
  <mesh position={[0,1.385,-.19]}><sphereGeometry args={[.028,8,6]}/><meshStandardMaterial color="#8b5949" roughness={.8}/></mesh>
  <mesh position={[0,1.075,-.176]}><boxGeometry args={[.22,.065,.018]}/><meshStandardMaterial color="#d9c9aa" roughness={.8}/></mesh>
  <mesh position={[0,1.56,-.015]}><sphereGeometry args={[.19,16,8,0,Math.PI*2,0,Math.PI/2]}/><meshStandardMaterial color={index%2?"#49372d":"#282724"}/></mesh>
  <group ref={reaction} position={[0,1.95,0]} visible={false}><mesh><sphereGeometry args={[.16,14,12]}/><meshStandardMaterial color="#f4df9d" emissive="#7c5d20" emissiveIntensity={.18}/></mesh><mesh position={[0,.23,0]}><sphereGeometry args={[.055,10,8]}/><meshStandardMaterial color="#f4df9d"/></mesh><mesh position={[0,.31,0]}><sphereGeometry args={[.027,8,8]}/><meshStandardMaterial color="#f4df9d"/></mesh></group>
  <mesh ref={leftLeg} position={[-.105,.33,0]}><capsuleGeometry args={[.075,.48,4,8]}/><meshStandardMaterial color="#34434a"/></mesh>
  <mesh ref={rightLeg} position={[.105,.33,0]}><capsuleGeometry args={[.075,.48,4,8]}/><meshStandardMaterial color="#34434a"/></mesh>
  <mesh ref={leftArm} position={[-.26,.82,0]} rotation={[0,0,-.12]}><capsuleGeometry args={[.065,.38,4,8]}/><meshStandardMaterial color={palette[(index+1)%palette.length]}/></mesh>
  <mesh ref={rightArm} position={[.26,.82,0]} rotation={[0,0,.12]}><capsuleGeometry args={[.065,.38,4,8]}/><meshStandardMaterial color={palette[(index+1)%palette.length]}/></mesh>
 </group>;
}

function TrafficVehicle({index}:{index:number}) {
 const group=useRef<THREE.Group>(null);
 const direction=index%2===0?1:-1;
 const lane=direction===1?-3.15:3.15;
 const speed=4.2+(index%3)*1.15;
 const offset=(index*37)%340;
 const progress=useRef(offset);
 const paint=['#b65c4c','#d0ad70','#547b88','#d8d8ce','#66816b'][index%5];
 useFrame((state,delta)=>{
  const signalPhase=state.clock.elapsedTime%12;
  const stopAt=direction===1?159.5:139.5;
  const waiting=progress.current>=stopAt-.001&&signalPhase>=6;
  if(!waiting){
   const next=progress.current+speed*delta;
   if(signalPhase>=6&&progress.current<stopAt&&next>=stopAt)progress.current=stopAt;
   else progress.current=next%340;
  }
  const distance=progress.current;
  if(group.current){
   group.current.position.set(lane,.04,direction===1?-170+distance:170-distance);
   group.current.rotation.y=direction===1?0:Math.PI;
  }
 });
 return <group ref={group}>
  <Suspense fallback={<group>
   <mesh position={[0,.61,0]} castShadow receiveShadow><boxGeometry args={[1.72,.68,3.25]}/><meshStandardMaterial color={paint} metalness={.32} roughness={.42}/></mesh>
   <mesh position={[0,1.08,-.12]} castShadow><boxGeometry args={[1.42,.48,1.68]}/><meshStandardMaterial color="#91b4b8" metalness={.42} roughness={.22}/></mesh>
   {[-1,1].map(side=><mesh key={side} position={[side*.88,.35,0]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.25,.25,.13,14]}/><meshStandardMaterial color="#202426" roughness={.95}/></mesh>)}
  </group>}>
   <MemoAssetModel src="/assets/games/shop-empire/models/city-car.glb" position={[0,0,0]} scale={[4.1,2.7,3.8]} animated/>
  </Suspense>
 </group>;
}

function TrafficSignal({position}:{position:[number,number,number]}) {
 const red=useRef<THREE.Mesh>(null),amber=useRef<THREE.Mesh>(null),green=useRef<THREE.Mesh>(null);
 useFrame(state=>{
  const phase=state.clock.elapsedTime%12;
  const setLamp=(lamp:THREE.Mesh|null,on:boolean)=>{
   if(lamp){const material=lamp.material as THREE.MeshStandardMaterial;material.emissiveIntensity=on?1.8:.04;}
  };
  setLamp(red.current,phase>=8);
  setLamp(amber.current,phase>=6&&phase<8);
  setLamp(green.current,phase<6);
 });
 return <group position={position}>
  <mesh position={[0,1.8,0]}><cylinderGeometry args={[.07,.09,3.6,8]}/><meshStandardMaterial color="#354347" metalness={.55}/></mesh>
  <mesh position={[0,3.55,0]}><boxGeometry args={[.48,1.18,.38]}/><meshStandardMaterial color="#253338"/></mesh>
  <mesh ref={red} position={[0,3.9,.205]}><sphereGeometry args={[.105,14,12]}/><meshStandardMaterial color="#d84f48" emissive="#d84f48" emissiveIntensity={.04}/></mesh>
  <mesh ref={amber} position={[0,3.55,.205]}><sphereGeometry args={[.105,14,12]}/><meshStandardMaterial color="#e7b84f" emissive="#e7b84f" emissiveIntensity={.04}/></mesh>
  <mesh ref={green} position={[0,3.2,.205]}><sphereGeometry args={[.105,14,12]}/><meshStandardMaterial color="#69bd7d" emissive="#69bd7d" emissiveIntensity={1.8}/></mesh>
 </group>;
}

function AssetAnimator({scene,clip}:{scene:THREE.Object3D;clip:THREE.AnimationClip}) {
 const mixer=useMemo(()=>new THREE.AnimationMixer(scene),[scene]);
 useEffect(()=>{
  mixer.clipAction(clip).play();
  return ()=>{mixer.stopAllAction();mixer.uncacheRoot(scene);};
 },[mixer,clip,scene]);
 useFrame((_,delta)=>mixer.update(Math.min(delta,.05)));
 return null;
}
function AssetModel({src,position,scale,rotation=0,animated=false}:{src:string;position:[number,number,number];scale:[number,number,number];rotation?:number;animated?:boolean}) {
 const gltf=useLoader(GLTFLoader,src);
 const scene=useMemo(()=>{
  const clone=gltf.scene.clone(true);
  clone.traverse(object=>{
   if((object as THREE.Mesh).isMesh){
    const mesh=object as THREE.Mesh;
    mesh.castShadow=false;
    mesh.receiveShadow=false;
   }
  });
  return clone;
 },[gltf.scene]);
 return <><primitive object={scene} position={position} scale={scale} rotation={[0,rotation,0]}/>{animated&&gltf.animations.length>0&&<AssetAnimator scene={scene} clip={gltf.animations[0]}/>}</>;
}


const MemoBuilding=memo(Building,(a,b)=>a.color===b.color&&a.windows===b.windows&&a.position.every((v,i)=>v===b.position[i])&&a.size.every((v,i)=>v===b.size[i]));
const MemoAssetModel=memo(AssetModel,(a,b)=>a.src===b.src&&a.rotation===b.rotation&&a.animated===b.animated&&a.position.every((v,i)=>v===b.position[i])&&a.scale.every((v,i)=>v===b.scale[i]));

function DistrictLandmarks() {
 return <>
  <group position={[-13,0,-42]}>
   <mesh position={[0,2.2,0]}><boxGeometry args={[9,4.4,7]}/><meshStandardMaterial color="#778b83"/></mesh>
   <mesh position={[0,4.55,0]}><boxGeometry args={[9.3,.3,7.3]}/><meshStandardMaterial color="#3d5552"/></mesh>
   <mesh position={[0,2.5,3.56]}><boxGeometry args={[5.6,2.7,.12]}/><meshStandardMaterial color="#263d3c"/></mesh>
   <mesh position={[0,3.55,3.64]}><boxGeometry args={[6.8,.65,.16]}/><meshStandardMaterial color="#d7b579"/></mesh>
  </group>
  <group position={[13,0,52]}>
   <mesh position={[0,2.1,0]}><boxGeometry args={[9,4.2,7]}/><meshStandardMaterial color="#b7b9ad"/></mesh>
   <mesh position={[0,2.05,3.56]}><boxGeometry args={[7.5,3.2,.12]}/><meshStandardMaterial color="#7fa4a5" metalness={.2} roughness={.25}/></mesh>
   <mesh position={[0,4.3,0]}><boxGeometry args={[9.4,.28,7.4]}/><meshStandardMaterial color="#4d6563"/></mesh>
   <mesh position={[0,3.65,3.68]}><boxGeometry args={[5.8,.48,.15]}/><meshStandardMaterial color="#d6b579"/></mesh>
  </group>
  <group position={[13,0,-70]}>
   <mesh position={[0,2.1,0]}><boxGeometry args={[8.5,4.2,7]}/><meshStandardMaterial color="#a88770"/></mesh>
   <mesh position={[0,4.3,0]}><boxGeometry args={[8.8,.28,7.3]}/><meshStandardMaterial color="#4c5750"/></mesh>
   <mesh position={[0,3.15,3.58]}><boxGeometry args={[6.4,.75,.2]}/><meshStandardMaterial color="#b66d52"/></mesh>
   <mesh position={[0,1.65,3.62]}><boxGeometry args={[6.8,2.5,.12]}/><meshStandardMaterial color="#8db0ae" transparent opacity={.68}/></mesh>
  </group>
 </>;
}

function StoreSign() {
 const texture=useMemo(()=>{
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=160;
  const ctx=canvas.getContext('2d');
  if(ctx){
   ctx.fillStyle='#183d3e';ctx.fillRect(0,0,1024,160);
   ctx.fillStyle='#d9b878';ctx.fillRect(24,18,8,124);ctx.fillRect(992,18,8,124);
   ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.font='900 76px Arial, sans-serif';ctx.fillStyle='#f3e8d2';ctx.fillText('METRO MART',512,70);
   ctx.font='700 19px Arial, sans-serif';ctx.fillStyle='#d9b878';ctx.fillText('FRESH  •  DAILY  •  LOCAL',512,128);
  }
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;return map;
 },[]);
 useEffect(()=>()=>texture.dispose(),[texture]);
 return <mesh position={[0,5.15,-3.565]}><planeGeometry args={[7.8,.66]}/><meshBasicMaterial map={texture} toneMapped={false}/></mesh>;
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
  {/* Distinctive convenience-store frontage: canopy, illuminated fascia, framed glazing and entry details. */}
  <mesh position={[0,4.55,-3.72]} castShadow><boxGeometry args={[12.15,.22,1.05]}/><meshStandardMaterial color="#173c3e" roughness={.55}/></mesh>
  <StoreSign/>
  <mesh position={[0,5.15,-3.78]}><boxGeometry args={[10.8,.88,.18]}/><meshStandardMaterial color="#e3c58e" emissive="#d4a95d" emissiveIntensity={.28} roughness={.5}/></mesh>
  <mesh position={[0,5.15,-3.66]}><boxGeometry args={[10.45,.11,.04]}/><meshStandardMaterial color="#2b5552" roughness={.6}/></mesh>
  {Array.from({length:13},(_,i)=><mesh key={'fascia-light-'+i} position={[-4.8+i*.8,4.62,-3.17]}><sphereGeometry args={[.045,8,8]}/><meshBasicMaterial color="#ffe7b7" toneMapped={false}/></mesh>)}
  {[-5.3,5.3].map(x=><mesh key={'store-column-'+x} position={[x,2.35,-3.78]}><boxGeometry args={[.2,3.5,.3]}/><meshStandardMaterial color="#c5b99e" roughness={.8}/></mesh>)}
  {[-1.55,1.55].map(x=><mesh key={'door-mullion-'+x} position={[x,1.6,-3.92]}><boxGeometry args={[.075,2.7,.07]}/><meshStandardMaterial color="#d9e1dc" metalness={.25} roughness={.35}/></mesh>)}
  <mesh position={[.58,1.55,-3.83]}><boxGeometry args={[.055,.38,.055]}/><meshStandardMaterial color="#d8bd82" metalness={.65} roughness={.3}/></mesh>
  <mesh position={[0,6.2,-15]}><boxGeometry args={[11.7,.3,22.2]}/><meshStandardMaterial color="#536967"/></mesh>
  {[-4,0,4].map(x=><group key={x}><mesh position={[x,7.65,-15]}><boxGeometry args={[.18,.08,18]}/><meshStandardMaterial color="#fff0c9" emissive="#fff0c9" emissiveIntensity={1.5}/></mesh></group>)}
 </group>;
}
function StoreCustomer({index,activeBasket,isActive}:{index:number;activeBasket:CustomerBasket|null;isActive:boolean}) {
 const group=useRef<THREE.Group>(null),carriedBasket=useRef<THREE.Group>(null);
 const leftLeg=useRef<THREE.Mesh>(null),rightLeg=useRef<THREE.Mesh>(null);
 const leftArm=useRef<THREE.Group>(null),rightArm=useRef<THREE.Group>(null);
 const colors=["#bd795d","#54798a","#8b765f","#71866e"];
 const route=[
  new THREE.Vector3(0,0,-4.9),
  new THREE.Vector3(-2.65,0,-11.5),
  new THREE.Vector3(-2.65,0,-16.5),
  new THREE.Vector3(.05,0,-18.2),
  new THREE.Vector3(2.45,0,-8.2-index*1.05),
  new THREE.Vector3(0,0,-4.9)
 ];
 const stages=[
  {from:0,to:1,walk:true},{from:1,to:2,walk:true},{from:2,to:2,walk:false},
  {from:2,to:3,walk:true},{from:3,to:3,walk:false},{from:3,to:4,walk:true},
  {from:4,to:4,walk:false},{from:4,to:5,walk:true}
 ];
 const stops=[0,4,11,16,21,26,32,37,42];
 const productColors:Record<string,string>={bread:"#d6a05e",milk:"#e9eee8",eggs:"#d9c48c",water:"#6ca9c8",soda:"#b85d48",chips:"#e4b84f",soap:"#8eabc2",coffee:"#80614c"};
 useFrame(state=>{
  const cycle=(state.clock.elapsedTime+index*7)%42;
  let stage=0;
  while(stage<stages.length-1&&cycle>=stops[stage+1])stage++;
  const segment=stages[stage];
  const progress=THREE.MathUtils.clamp((cycle-stops[stage])/(stops[stage+1]-stops[stage]),0,1);
  const from=route[segment.from],to=route[segment.to];
  const ambientMoving=segment.walk&&segment.from!==segment.to;
  let target=from,moving=ambientMoving,rotation=0,elapsed=0,pickup=0,carrying=false;
  if(isActive&&activeBasket){
   // One shared customer now walks to the selected shelf, reaches for stock,
   // collects the products into a hand basket, then carries it to the till.
   elapsed=Math.max(0,(Date.now()-activeBasket.startedAt)/1000);
   const aisleX=activeBasket.productId==='milk'||activeBasket.productId==='eggs'?-4.1:
    activeBasket.productId==='bread'?-4.1:activeBasket.productId==='soap'?4.15:
    activeBasket.productId==='water'||activeBasket.productId==='soda'?-1.35:1.4;
   const entrance=new THREE.Vector3(0,0,-4.9);
   const aisleEntry=new THREE.Vector3(aisleX,0,-13.2);
   const shelf=new THREE.Vector3(aisleX,0,-15.45);
   const queue=new THREE.Vector3(2.45,0,-8.2-index*1.05);
   if(elapsed<1.25){
    const p=THREE.MathUtils.clamp(elapsed/1.25,0,1);target=entrance.clone().lerp(aisleEntry,p);moving=true;
    rotation=Math.atan2(aisleEntry.x-entrance.x,aisleEntry.z-entrance.z);
   }else if(elapsed<2.1){
    const p=THREE.MathUtils.clamp((elapsed-1.25)/.85,0,1);target=aisleEntry.clone().lerp(shelf,p);moving=true;
    rotation=Math.atan2(shelf.x-aisleEntry.x,shelf.z-aisleEntry.z);
   }else if(elapsed<2.85){
    target=shelf;moving=false;rotation=Math.PI;
    pickup=THREE.MathUtils.clamp((elapsed-2.1)/.75,0,1);
   }else if(elapsed<4.35){
    const p=THREE.MathUtils.clamp((elapsed-2.85)/1.5,0,1);target=shelf.clone().lerp(queue,p);moving=true;carrying=true;
    rotation=Math.atan2(queue.x-shelf.x,queue.z-shelf.z);
   }else{
    target=queue;moving=false;carrying=true;rotation=Math.atan2(queue.x-shelf.x,queue.z-shelf.z);
   }
  }else{
   target=from.clone().lerp(to,ambientMoving?progress:0);
   if(ambientMoving)rotation=Math.atan2(to.x-from.x,to.z-from.z);
   else if(stage===6)rotation=Math.PI/2;
  }
  if(group.current){group.current.position.copy(target);group.current.rotation.y=rotation;}
  if(carriedBasket.current)carriedBasket.current.visible=carrying;
  const swing=moving?Math.sin(state.clock.elapsedTime*5+index)*.42:0;
  if(leftLeg.current)leftLeg.current.rotation.x=swing;
  if(rightLeg.current)rightLeg.current.rotation.x=-swing;
  if(leftArm.current){leftArm.current.rotation.x=pickup>0?pickup*1.05:carrying?-.18:-swing*.65;leftArm.current.rotation.z=pickup>0?-.18:carrying?-.12:0;}
  if(rightArm.current){rightArm.current.rotation.x=pickup>0?pickup*.82:carrying?-.16:swing*.65;rightArm.current.rotation.z=pickup>0?.18:carrying?.12:0;}
 });
 return <group ref={group}>
  <mesh position={[0,.88,0]} castShadow><capsuleGeometry args={[.19,.48,5,10]}/><meshStandardMaterial color={colors[index%colors.length]} roughness={.86}/></mesh>
  <mesh position={[0,1.43,0]} castShadow><sphereGeometry args={[.18,16,14]}/><meshStandardMaterial color={index%2?"#bd896b":"#98664f"}/></mesh>
  <mesh position={[0,1.45,-.169]}><boxGeometry args={[.135,.03,.018]}/><meshStandardMaterial color="#f1e5d3" roughness={.6}/></mesh>
  <mesh position={[0,1.39,-.18]}><sphereGeometry args={[.026,8,6]}/><meshStandardMaterial color="#855543" roughness={.8}/></mesh>
  <mesh position={[0,1.04,-.17]}><boxGeometry args={[.2,.06,.018]}/><meshStandardMaterial color="#d8c5a3" roughness={.8}/></mesh>
  <mesh position={[0,1.56,-.015]}><sphereGeometry args={[.18,16,8,0,Math.PI*2,0,Math.PI/2]}/><meshStandardMaterial color={index%2?"#49372d":"#282724"}/></mesh>
  <mesh position={[0,.34,-.18]}><boxGeometry args={[.32,.28,.22]}/><meshStandardMaterial color="#a98556" roughness={.85}/></mesh>
  <mesh ref={leftLeg} position={[-.1,.33,0]}><capsuleGeometry args={[.07,.46,4,8]}/><meshStandardMaterial color="#34434a"/></mesh>
  <mesh ref={rightLeg} position={[.1,.33,0]}><capsuleGeometry args={[.07,.46,4,8]}/><meshStandardMaterial color="#34434a"/></mesh>
  <group ref={leftArm} position={[-.25,.82,0]}><mesh position={[0,-.18,0]}><capsuleGeometry args={[.06,.38,4,8]}/><meshStandardMaterial color={colors[index%colors.length]}/></mesh><mesh position={[0,-.4,-.015]}><sphereGeometry args={[.065,10,8]}/><meshStandardMaterial color="#b97959"/></mesh></group>
  <group ref={rightArm} position={[.25,.82,0]}><mesh position={[0,-.18,0]}><capsuleGeometry args={[.06,.38,4,8]}/><meshStandardMaterial color={colors[index%colors.length]}/></mesh><mesh position={[0,-.4,-.015]}><sphereGeometry args={[.065,10,8]}/><meshStandardMaterial color="#b97959"/></mesh></group>
  <group ref={carriedBasket} position={[.34,.57,-.24]} visible={false}>
   <mesh position={[0,0,0]}><boxGeometry args={[.42,.12,.32]}/><meshStandardMaterial color="#a77c4c" roughness={.82}/></mesh>
   {[-.19,.19].map(x=><mesh key={x} position={[x,.12,0]}><boxGeometry args={[.035,.24,.32]}/><meshStandardMaterial color="#b78d59"/></mesh>)}
   {[-.13,.13].map(z=><mesh key={z} position={[0,.12,z]}><boxGeometry args={[.38,.24,.035]}/><meshStandardMaterial color="#b78d59"/></mesh>)}
   {activeBasket?.items.flatMap((line,lineIndex)=>Array.from({length:Math.min(2,line.quantity)},(_,unit)=><mesh key={line.productId+'-'+unit} position={[-.1+(lineIndex%2)*.2,.2+Math.floor(unit/2)*.1,-.08+(lineIndex%2)*.1]}><boxGeometry args={[.13,.2,.13]}/><meshStandardMaterial color={productColors[line.productId]??"#9a9b8d"}/></mesh>))}
  </group>
 </group>;
}

function PickupProduct({startedAt,from,to,color,index}:{startedAt:number;from:[number,number,number];to:[number,number,number];color:string;index:number}) {
 const group=useRef<THREE.Group>(null);
 const start=new THREE.Vector3(...from),finish=new THREE.Vector3(...to);
 useFrame(()=>{
  if(!group.current)return;
  const elapsed=(Date.now()-startedAt)/1000;
  const progress=THREE.MathUtils.clamp((elapsed-2.1-index*.08)/.72,0,1);
  const eased=progress*progress*(3-2*progress);
  group.current.position.lerpVectors(start,finish,eased);
  group.current.rotation.z=Math.sin(progress*Math.PI)*.28;
  group.current.visible=elapsed>=2.1+index*.08&&elapsed<=2.88+index*.08;
 });
 return <group ref={group} position={from} visible={false}>
  <mesh castShadow><boxGeometry args={[.2,.3,.2]}/><meshStandardMaterial color={color} roughness={.66}/></mesh>
  <mesh position={[0,.17,0]}><boxGeometry args={[.11,.035,.11]}/><meshStandardMaterial color="#e9dfc7"/></mesh>
 </group>;
}

function Cashier({active}:{active:boolean}) {
 const scanArm=useRef<THREE.Group>(null);
 useFrame(state=>{
  if(scanArm.current){
   const pulse=active?Math.sin(state.clock.elapsedTime*12)*.28:Math.sin(state.clock.elapsedTime*1.2)*.025;
   scanArm.current.rotation.x=-.18+pulse;
   scanArm.current.rotation.z=active?-.22+Math.sin(state.clock.elapsedTime*12)*.12:-.12;
  }
 });
 return <group position={[2.45,0,-6.35]}>
  <mesh position={[0,1.08,0]} castShadow><capsuleGeometry args={[.28,.62,6,12]}/><meshStandardMaterial color="#315d70" roughness={.82}/></mesh>
  <mesh position={[0,1.82,-.015]} castShadow><sphereGeometry args={[.22,20,16]}/><meshStandardMaterial color="#b97959" roughness={.8}/></mesh>
  <mesh position={[0,1.98,.012]}><sphereGeometry args={[.225,20,12,0,Math.PI*2,0,Math.PI/2]}/><meshStandardMaterial color="#292321" roughness={.9}/></mesh>
  <mesh position={[0,1.55,-.16]}><boxGeometry args={[.24,.11,.035]}/><meshStandardMaterial color="#e7e0d1"/></mesh>
  <mesh position={[-.16,.5,0]}><capsuleGeometry args={[.1,.62,5,10]}/><meshStandardMaterial color="#263d50"/></mesh>
  <mesh position={[.16,.5,0]}><capsuleGeometry args={[.1,.62,5,10]}/><meshStandardMaterial color="#263d50"/></mesh>
  <group ref={scanArm} position={[.32,1.35,-.08]}>
   <mesh position={[.02,-.22,-.05]} rotation={[.1,0,-.15]} castShadow><capsuleGeometry args={[.075,.42,5,10]}/><meshStandardMaterial color="#315d70"/></mesh>
   <mesh position={[.03,-.45,-.13]}><sphereGeometry args={[.075,12,10]}/><meshStandardMaterial color="#b97959"/></mesh>
  </group>
  <group position={[-.34,1.35,-.08]}>
   <mesh position={[-.02,-.22,-.02]} rotation={[.12,0,.18]}><capsuleGeometry args={[.075,.42,5,10]}/><meshStandardMaterial color="#315d70"/></mesh>
   <mesh position={[-.03,-.45,-.1]}><sphereGeometry args={[.075,12,10]}/><meshStandardMaterial color="#b97959"/></mesh>
  </group>
 </group>;
}
function ShelfProduct({product,color,position,index}:{product:Product;color:string;position:[number,number,number];index:number}) {
 return <group position={position}>
  {product.id==='milk'?<>
   <mesh castShadow><boxGeometry args={[.19,.28,.18]}/><meshStandardMaterial color="#e8e9dd" roughness={.42}/></mesh>
   <mesh position={[0,.16,0]} rotation={[0,Math.PI/4,0]}><coneGeometry args={[.135,.12,4]}/><meshStandardMaterial color="#d7e3dc" roughness={.48}/></mesh>
   <mesh position={[0,-.015,.094]}><boxGeometry args={[.13,.12,.012]}/><meshStandardMaterial color="#6c9db0"/></mesh>
  </>:product.id==='eggs'?<>
   <mesh position={[0,-.035,0]} castShadow><boxGeometry args={[.22,.1,.18]}/><meshStandardMaterial color="#b99b70" roughness={.9}/></mesh>
   {Array.from({length:6},(_,i)=><mesh key={i} position={[-.07+(i%3)*.07,.035,-.045+Math.floor(i/3)*.09]} scale={[.72,1,.8]}><sphereGeometry args={[.045,10,8]}/><meshStandardMaterial color="#eee3cb" roughness={.75}/></mesh>)}
  </>:product.id==='bread'?<>
   <mesh castShadow scale={[1,.72,1.25]}><sphereGeometry args={[.14,16,12]}/><meshStandardMaterial color="#d8a15e" roughness={.92}/></mesh>
   <mesh position={[0,.06,0]} scale={[.75,.35,.8]}><sphereGeometry args={[.14,12,8]}/><meshStandardMaterial color="#edc889" roughness={.94}/></mesh>
  </>:product.id==='water'||product.id==='soda'?<>
   <mesh position={[0,-.025,0]} castShadow><cylinderGeometry args={[.075,.08,.25,14]}/><meshStandardMaterial color={product.id==='water'?'#75b8d1':'#b75c49'} roughness={.24} metalness={.12}/></mesh>
   <mesh position={[0,.12,0]}><cylinderGeometry args={[.04,.055,.07,12]}/><meshStandardMaterial color={product.id==='water'?'#75b8d1':'#b75c49'}/></mesh>
   <mesh position={[0,.165,0]}><cylinderGeometry args={[.045,.045,.025,12]}/><meshStandardMaterial color="#d6c6a4" roughness={.4}/></mesh>
   <mesh position={[0,-.025,.078]}><boxGeometry args={[.11,.09,.009]}/><meshStandardMaterial color={product.id==='water'?'#d7e7e8':'#e5c27c'}/></mesh>
  </>:product.id==='chips'?<>
   <mesh castShadow scale={[.82,1,.52]}><sphereGeometry args={[.15,14,12]}/><meshStandardMaterial color="#e3b84f" roughness={.55}/></mesh>
   <mesh position={[0,.145,0]}><boxGeometry args={[.12,.025,.06]}/><meshStandardMaterial color="#d76a48"/></mesh>
   <mesh position={[0,0,.08]}><boxGeometry args={[.1,.08,.012]}/><meshStandardMaterial color="#f1e1b8"/></mesh>
  </>:<>
   <mesh castShadow><boxGeometry args={[.18,.26,.13]}/><meshStandardMaterial color={color} roughness={.52}/></mesh>
   <mesh position={[0,0,.069]}><boxGeometry args={[.12,.1,.009]}/><meshStandardMaterial color="#e8dfc8" roughness={.72}/></mesh>
   <mesh position={[0,.15,0]}><cylinderGeometry args={[.075,.075,.025,12]}/><meshStandardMaterial color="#d2b87f" metalness={.35}/></mesh>
  </>}
  <mesh position={[.065,.14,.055]}><boxGeometry args={[.018,.018,.012]}/><meshStandardMaterial color="#fff2d1" emissive="#fff2d1" emissiveIntensity={.18}/></mesh>
 </group>;
}
type ShelfKind='milk'|'eggs'|'bread'|'bottle'|'chips'|'generic';
type ShelfInstance={position:[number,number,number];scale:[number,number,number];color:string};
function ShelfStockInstances({products,xs}:{products:Product[];xs:number[]}) {
 const refs=useRef<Record<ShelfKind,THREE.InstancedMesh|null>>({milk:null,eggs:null,bread:null,bottle:null,chips:null,generic:null});
 const batches=useMemo(()=>{
  const result:Record<ShelfKind,ShelfInstance[]>={milk:[],eggs:[],bread:[],bottle:[],chips:[],generic:[]};
  const shades=['#d66b4f','#e4b84f','#6f9b75','#7094b0','#d9d0b7','#9a78a6'];
  products.forEach((product,index)=>{
   const rack=product.category==='Bakery'||product.category==='Dairy'?0:product.category==='Drinks'?1:product.category==='Snacks'||product.category==='Pantry'?2:3;
   const level=[.65,1.25,1.85][index%3],facings=Math.min(8,Math.ceil(product.shelfStock/2));
   const kind:ShelfKind=product.id==='milk'?'milk':product.id==='eggs'?'eggs':product.id==='bread'?'bread':product.id==='water'||product.id==='soda'?'bottle':product.id==='chips'?'chips':'generic';
   for(let f=0;f<facings;f++){
    const scale:[number,number,number]=kind==='bread'?[.14,.1,.18]:kind==='bottle'?[.075,.14,.075]:kind==='chips'?[.12,.15,.075]:kind==='eggs'?[.22,.1,.18]:kind==='milk'?[.19,.28,.18]:[.18,.26,.13];
    result[kind].push({position:[xs[rack]-.31+(f%4)*.2,level+.2,-20.55+Math.floor(f/4)*.42+Math.floor(index/4)*1.15],scale,color:shades[index%shades.length]});
   }
  });
  return result;
 },[products,xs]);
 useEffect(()=>{
  const dummy=new THREE.Object3D();
  (Object.keys(batches) as ShelfKind[]).forEach(kind=>{
   const mesh=refs.current[kind],items=batches[kind];if(!mesh)return;
   items.forEach((item,index)=>{dummy.position.set(...item.position);dummy.scale.set(...item.scale);dummy.rotation.set(0,0,0);dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);mesh.setColorAt(index,new THREE.Color(item.color));});
   mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  });
 },[batches]);
 return <>
  <instancedMesh ref={node=>{refs.current.milk=node;}} args={[new THREE.BoxGeometry(1,1,1),undefined,batches.milk.length]}><meshStandardMaterial color="#ffffff" roughness={.48}/></instancedMesh>
  <instancedMesh ref={node=>{refs.current.eggs=node;}} args={[new THREE.BoxGeometry(1,1,1),undefined,batches.eggs.length]}><meshStandardMaterial color="#ffffff" roughness={.78}/></instancedMesh>
  <instancedMesh ref={node=>{refs.current.bread=node;}} args={[new THREE.SphereGeometry(1,12,8),undefined,batches.bread.length]}><meshStandardMaterial color="#ffffff" roughness={.9}/></instancedMesh>
  <instancedMesh ref={node=>{refs.current.bottle=node;}} args={[new THREE.CylinderGeometry(.72,.8,1,10),undefined,batches.bottle.length]}><meshStandardMaterial color="#ffffff" roughness={.3} metalness={.08}/></instancedMesh>
  <instancedMesh ref={node=>{refs.current.chips=node;}} args={[new THREE.SphereGeometry(1,10,8),undefined,batches.chips.length]}><meshStandardMaterial color="#ffffff" roughness={.58}/></instancedMesh>
  <instancedMesh ref={node=>{refs.current.generic=node;}} args={[new THREE.BoxGeometry(1,1,1),undefined,batches.generic.length]}><meshStandardMaterial color="#ffffff" roughness={.55}/></instancedMesh>
 </>;
}

function StoreFixtureDetails() {
 const rails=useRef<THREE.InstancedMesh>(null),fridgeDoors=useRef<THREE.InstancedMesh>(null),signs=useRef<THREE.InstancedMesh>(null);
 useEffect(()=>{
  const dummy=new THREE.Object3D();let n=0;
  for(const x of [-4.1,-1.35,1.4,4.15])for(const y of [.65,1.25,1.85]){dummy.position.set(x+.48,y-.08,-15);dummy.updateMatrix();rails.current?.setMatrixAt(n++,dummy.matrix);}
  if(rails.current){rails.current.count=n;rails.current.instanceMatrix.needsUpdate=true;}
  for(let i=0;i<4;i++){
   dummy.position.set(-3.7+i*2.47,1.55,-23.42);dummy.updateMatrix();fridgeDoors.current?.setMatrixAt(i,dummy.matrix);
   dummy.position.set(-4.1+i*2.73,3.1,-14.4);dummy.updateMatrix();signs.current?.setMatrixAt(i,dummy.matrix);
  }
  [fridgeDoors.current,signs.current].forEach(mesh=>{if(mesh)mesh.instanceMatrix.needsUpdate=true;});
 },[]);
 return <>
  <instancedMesh ref={rails} args={[new THREE.BoxGeometry(.045,.055,13.3),undefined,12]}><meshStandardMaterial color="#d7bd8e" metalness={.18} roughness={.52}/></instancedMesh>
  <instancedMesh ref={fridgeDoors} args={[new THREE.BoxGeometry(1.82,2.68,.035),undefined,4]}><meshStandardMaterial color="#a9d1d6" transparent opacity={.28} roughness={.2} metalness={.12}/></instancedMesh>
  <instancedMesh ref={signs} args={[new THREE.BoxGeometry(1.05,.32,.07),undefined,4]}><meshStandardMaterial color="#244d49" roughness={.68}/></instancedMesh>
 </>;
}

function FloorTileBatch() {
 const mesh=useRef<THREE.InstancedMesh>(null);
 useEffect(()=>{
  const dummy=new THREE.Object3D();let index=0;
  for(let row=0;row<9;row++)for(let col=0;col<5;col++){
   dummy.position.set(-4.8+col*2.4,.196,-24.5+row*2.35);dummy.rotation.set(-Math.PI/2,0,0);dummy.updateMatrix();
   mesh.current?.setMatrixAt(index,dummy.matrix);mesh.current?.setColorAt(index,new THREE.Color((row+col)%2?'#c9c6bb':'#d2cec2'));index++;
  }
  if(mesh.current){mesh.current.count=index;mesh.current.instanceMatrix.needsUpdate=true;if(mesh.current.instanceColor)mesh.current.instanceColor.needsUpdate=true;}
 },[]);
 return <instancedMesh ref={mesh} args={[new THREE.PlaneGeometry(2.35,2.3),undefined,45]}><meshStandardMaterial color="#ffffff" roughness={.92}/></instancedMesh>;
}
function AisleSignBatch() {
 const panels=useRef<THREE.InstancedMesh>(null),accents=useRef<THREE.InstancedMesh>(null);
 useEffect(()=>{
  const dummy=new THREE.Object3D();
  [-4.1,-1.35,1.4,4.15].forEach((x,i)=>{dummy.position.set(x,2.85,-8.5);dummy.updateMatrix();panels.current?.setMatrixAt(i,dummy.matrix);dummy.position.set(x,2.85,-8.445);dummy.updateMatrix();accents.current?.setMatrixAt(i,dummy.matrix);});
  [panels.current,accents.current].forEach(mesh=>{if(mesh)mesh.instanceMatrix.needsUpdate=true;});
 },[]);
 return <><instancedMesh ref={panels} args={[new THREE.BoxGeometry(.86,.36,.08),undefined,4]}><meshStandardMaterial color="#254b49" roughness={.65}/></instancedMesh><instancedMesh ref={accents} args={[new THREE.BoxGeometry(.62,.045,.018),undefined,4]}><meshStandardMaterial color="#e8c58d" emissive="#9b7542" emissiveIntensity={.2}/></instancedMesh></>;
}

function SupermarketInterior({activeBasket,products}:{activeBasket:CustomerBasket|null;products:Product[]}) {
 const xs=[-4.1,-1.35,1.4,4.15];
 return <group>
  <mesh position={[0,.13,-15]} receiveShadow><boxGeometry args={[10.8,.12,20.5]}/><meshStandardMaterial color="#c6c2b7" roughness={.88}/></mesh>
  <FloorTileBatch/>
  {[-21,-15,-9].map(z=><mesh key={'ceiling-light-'+z} position={[0,5.9,z]}><boxGeometry args={[8.9,.12,.32]}/><meshStandardMaterial color="#fff0cf" emissive="#fff0cf" emissiveIntensity={1.35}/></mesh>)}
  <AisleSignBatch/>
  {xs.map((x,k)=><group key={x} position={[x,0,-15]}>
   <mesh position={[0,1.25,0]} castShadow><boxGeometry args={[.16,2.5,13.2]}/><meshStandardMaterial color="#53635e" metalness={.25}/></mesh>
   {[.65,1.25,1.85].map((y,l)=><group key={y}><mesh position={[0,y,0]}><boxGeometry args={[.9,.08,13.3]}/><meshStandardMaterial color="#d6c6a9"/></mesh></group>)}
  </group>)}
  <ShelfStockInstances products={products} xs={xs}/>
  <StoreFixtureDetails/>
  {activeBasket?.items.map((line,lineIndex)=>{
   const productIndex=products.findIndex(product=>product.id===line.productId);
   const product=products[productIndex];
   if(!product||productIndex<0)return null;
   const rack=product.category==='Bakery'||product.category==='Dairy'?0:product.category==='Drinks'?1:product.category==='Snacks'||product.category==='Pantry'?2:3;
   const aisleX=activeBasket.productId==='milk'||activeBasket.productId==='eggs'||activeBasket.productId==='bread'?-4.1:
    activeBasket.productId==='soap'?4.15:activeBasket.productId==='water'||activeBasket.productId==='soda'?-1.35:1.4;
   return Array.from({length:Math.min(2,line.quantity)},(_,unit)=><PickupProduct key={'pickup-'+line.productId+'-'+unit} startedAt={activeBasket.startedAt} from={[xs[rack],([.65,1.25,1.85][productIndex%3])+.42,-20.55+Math.floor(productIndex/4)*1.15]} to={[aisleX+.34+lineIndex*.12,1.12,-15.62]} color={['#d66b4f','#e4b84f','#6f9b75','#7094b0','#d9d0b7','#9a78a6'][productIndex%6]} index={lineIndex*2+unit}/>);
  })}
  {[-3.7,-1.25,1.25,3.7].map(x=><group key={x} position={[x,1.55,-24.1]}><mesh><boxGeometry args={[2.15,3.1,1.25]}/><meshStandardMaterial color="#455c60" metalness={.3}/></mesh><mesh position={[0,0,.64]}><boxGeometry args={[1.85,2.75,.035]}/><meshStandardMaterial color="#a9c9c9" transparent opacity={.32}/></mesh></group>)}
  {/* Physical checkout lane, conveyor belt, scanner and point-of-sale display. */}
  <mesh position={[2.45,.62,-7.45]} castShadow><boxGeometry args={[2.25,1.24,1.12]}/><meshStandardMaterial color="#344e4a"/></mesh>
  <mesh position={[2.45,1.28,-7.45]} castShadow><boxGeometry args={[2.3,.12,1.18]}/><meshStandardMaterial color="#d6b77f" roughness={.55}/></mesh>
  <mesh position={[2.15,1.36,-7.45]}><boxGeometry args={[1.05,.035,.72]}/><meshStandardMaterial color="#313c3e" metalness={.32} roughness={.45}/></mesh>
  <mesh position={[1.85,1.42,-7.35]}><boxGeometry args={[.24,.1,.22]}/><meshStandardMaterial color="#242d30" emissive="#a52e26" emissiveIntensity={.35}/></mesh>
  <mesh position={[3.2,1.55,-7.22]} rotation={[-.18,0,0]}><boxGeometry args={[.48,.34,.08]}/><meshStandardMaterial color="#202b30" metalness={.35}/></mesh>
  <mesh position={[3.2,1.56,-7.17]} rotation={[-.18,0,0]}><planeGeometry args={[.38,.23]}/><meshStandardMaterial color="#9ac4b0" emissive="#294b3d" emissiveIntensity={.55}/></mesh>
  <mesh position={[2.45,.205,-7.48]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.22,.3,24]}/><meshStandardMaterial color="#d8b579" emissive="#d8b579" emissiveIntensity={activeBasket?1.1:.15}/></mesh>
  {[-8.2,-9.25,-10.3].map((z,index)=><mesh key={'queue-marker-'+index} position={[2.45,.025,z]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.2,.235,20]}/><meshStandardMaterial color={activeBasket?'#c7a66d':'#84938b'} emissive={activeBasket?'#c7a66d':'#84938b'} emissiveIntensity={.18}/></mesh>)}
  <Cashier active={Boolean(activeBasket)}/>
  {Array.from({length:3},(_,i)=><StoreCustomer key={'store-customer-'+i} index={i} activeBasket={activeBasket} isActive={Boolean(activeBasket&&((Number(activeBasket.customer.match(/\d+$/)?.[0]??'1')-1)%3===i))}/>)}
  <pointLight position={[0,5.05,-15]} intensity={31} distance={34} decay={1.7} color="#fff1d5"/>
 </group>;
}
function Player({position,cameraMode,lookYaw,cameraDistance,isMoving}:{position:Vec2;cameraMode:CameraMode;lookYaw:number;cameraDistance:number;isMoving:boolean}) {
 const group=useRef<THREE.Group>(null),{camera}=useThree(),current=useRef<Vec2>(position),groupTarget=useRef(new THREE.Vector3()),target=useRef(new THREE.Vector3()),desired=useRef(new THREE.Vector3()),torso=useRef<THREE.Group>(null),head=useRef<THREE.Group>(null);
 const leftArm=useRef<THREE.Group>(null),rightArm=useRef<THREE.Group>(null),leftLeg=useRef<THREE.Group>(null),rightLeg=useRef<THREE.Group>(null);
 useEffect(()=>{current.current=position;},[position.x,position.z]);
 useFrame((state,delta)=>{
  if(group.current){groupTarget.current.set(current.current.x,0,current.current.z);group.current.position.lerp(groupTarget.current,1-Math.pow(.0001,delta));group.current.rotation.y=lookYaw;}
  const stride=isMoving?Math.sin(state.clock.elapsedTime*10)*0.58:0;
  if(torso.current)torso.current.rotation.z=isMoving?Math.sin(state.clock.elapsedTime*5)*.025:Math.sin(state.clock.elapsedTime*1.2)*.006;
  if(head.current)head.current.rotation.x=isMoving?Math.sin(state.clock.elapsedTime*10)*.015:Math.sin(state.clock.elapsedTime*1.5)*.01;
  const armSwing=isMoving?Math.sin(state.clock.elapsedTime*10+Math.PI)*0.42:0;
  if(leftLeg.current)leftLeg.current.rotation.x=stride;
  if(rightLeg.current)rightLeg.current.rotation.x=-stride;
  if(leftArm.current)leftArm.current.rotation.x=armSwing;
  if(rightArm.current)rightArm.current.rotation.x=-armSwing;
  if(group.current)group.current.position.y=isMoving?Math.abs(Math.sin(state.clock.elapsedTime*10))*.035:0;
  if(cameraMode==='third'){
   desired.current.set(current.current.x-Math.sin(lookYaw)*cameraDistance,3.25+cameraDistance*.12,current.current.z+Math.cos(lookYaw)*cameraDistance);
   camera.position.lerp(desired.current,1-Math.pow(.001,delta));target.current.set(current.current.x+Math.sin(lookYaw)*1.4,1.25,current.current.z-Math.cos(lookYaw)*1.4);camera.lookAt(target.current);
  }else{
   desired.current.set(current.current.x,1.68,current.current.z);
    camera.position.lerp(desired.current,1-Math.pow(.001,delta));
   target.current.set(current.current.x+Math.sin(lookYaw),1.62,current.current.z-Math.cos(lookYaw));camera.lookAt(target.current);
  }
 });
 const skin='#b97959',dark='#292321',shirt='#315a72';
 return <group ref={group}>{cameraMode==='third'&&<group ref={torso}>
  {/* Detailed stylised human character: layered clothing, articulated limbs and a readable face. */}
  <mesh position={[0,1.57,0]} castShadow><capsuleGeometry args={[.34,.7,8,18]}/><meshStandardMaterial color={shirt} roughness={.82}/></mesh>
  <mesh position={[0,1.87,-.012]} castShadow><boxGeometry args={[.57,.34,.37]}/><meshStandardMaterial color="#426f83" roughness={.85}/></mesh>
  <mesh position={[0,1.16,0]}><cylinderGeometry args={[.2,.22,.18,16]}/><meshStandardMaterial color="#252e34" roughness={.65}/></mesh>
  {/* Neck and head */}
  <mesh position={[0,2.04,0]}><cylinderGeometry args={[.105,.12,.22,16]}/><meshStandardMaterial color={skin}/></mesh>
  <group ref={head} position={[0,2.38,0]}>
   <mesh castShadow><sphereGeometry args={[.285,32,28]}/><meshStandardMaterial color={skin} roughness={.78}/></mesh>
   {/* ears */}
   {[-1,1].map(v=><group key={v} position={[v*.276,-.005,0]}><mesh><sphereGeometry args={[.075,16,12]}/><meshStandardMaterial color={skin}/></mesh><mesh position={[0,0,-.035]}><sphereGeometry args={[.034,12,10]}/><meshStandardMaterial color="#8f5546"/></mesh></group>)}
   {/* eyes, irises, highlights and eyebrows face toward -Z */}
   {[-1,1].map(v=><group key={v} position={[v*.105,.045,-.246]}><mesh><sphereGeometry args={[.052,18,14]}/><meshStandardMaterial color="#fff8e9"/></mesh><mesh position={[0,0,-.041]}><sphereGeometry args={[.027,16,12]}/><meshStandardMaterial color="#4b3428"/></mesh><mesh position={[.006,.006,-.062]}><sphereGeometry args={[.011,10,8]}/><meshStandardMaterial color="#17191a"/></mesh><mesh position={[0,.092,.004]} rotation={[0,0,-v*.12]}><boxGeometry args={[.105,.025,.035]}/><meshStandardMaterial color={dark}/></mesh></group>)}
   {/* nose bridge and tip */}
   <mesh position={[0,-.025,-.292]} rotation={[Math.PI/2,0,0]}><coneGeometry args={[.045,.105,12]}/><meshStandardMaterial color="#a96850"/></mesh>
   <mesh position={[0,-.105,-.274]} rotation={[0,0,0]}><capsuleGeometry args={[.012,.07,3,8]}/><meshStandardMaterial color="#754236"/></mesh>
   {/* mouth */}
   <mesh position={[0,-.166,-.255]}><boxGeometry args={[.095,.018,.018]}/><meshStandardMaterial color="#713d38"/></mesh>
   {/* hair cap and fringe */}
   <mesh position={[0,.19,.015]} scale={[1.02,.55,1.02]}><sphereGeometry args={[.282,24,16,0,Math.PI*2,0,Math.PI/2]}/><meshStandardMaterial color="#292321" roughness={.92}/></mesh>
   <mesh position={[0,.115,-.238]} rotation={[.18,0,0]}><boxGeometry args={[.32,.09,.09]}/><meshStandardMaterial color="#292321"/></mesh>
   {[-1,1].map(v=><mesh key={v} position={[v*.22,.08,-.12]} rotation={[0,0,-v*.16]}><boxGeometry args={[.09,.2,.12]}/><meshStandardMaterial color="#292321"/></mesh>)}
  </group>
  {/* Compact commuter backpack with stitched front pocket and shoulder straps. */}
  <group position={[0,1.55,.235]}>
   <mesh castShadow><boxGeometry args={[.43,.58,.2]}/><meshStandardMaterial color="#8a6a4d" roughness={.9}/></mesh>
   <mesh position={[0,-.11,.108]}><boxGeometry args={[.3,.22,.025]}/><meshStandardMaterial color="#6c5541" roughness={.92}/></mesh>
   <mesh position={[0,.19,.11]}><boxGeometry args={[.2,.045,.03]}/><meshStandardMaterial color="#c5a36e" metalness={.35}/></mesh>
   {[-1,1].map(side=><mesh key={side} position={[side*.205,.015,-.005]} rotation={[0,0,-side*.12]}><boxGeometry args={[.055,.58,.075]}/><meshStandardMaterial color="#574b3d" roughness={.9}/></mesh>)}
  </group>
  {/* jacket seams, collar, belt and pockets */}
  <mesh position={[0,1.95,-.194]} rotation={[.2,0,0]}><boxGeometry args={[.12,.22,.035]}/><meshStandardMaterial color="#d8d4c8"/></mesh>
  <mesh position={[-.19,1.46,-.29]}><boxGeometry args={[.16,.22,.025]}/><meshStandardMaterial color="#274657"/></mesh>
  <mesh position={[.19,1.46,-.29]}><boxGeometry args={[.16,.22,.025]}/><meshStandardMaterial color="#274657"/></mesh>
  <mesh position={[0,1.2,-.01]}><torusGeometry args={[.22,.025,8,24]}/><meshStandardMaterial color="#b28b56" metalness={.4}/></mesh>
  {/* articulated arms with hands */}
  {[-1,1].map(v=><group key={v} ref={v<0?leftArm:rightArm} position={[v*.39,1.82,0]}>
   <mesh position={[v*.035,-.31,0]} rotation={[0,0,-v*.08]} castShadow><capsuleGeometry args={[.105,.48,6,12]}/><meshStandardMaterial color={shirt}/></mesh>
   <mesh position={[v*.045,-.62,-.005]} castShadow><capsuleGeometry args={[.075,.16,5,10]}/><meshStandardMaterial color={skin}/></mesh>
   {[-1,0,1].map(f=><mesh key={f} position={[v*.045+f*.025,-.69,-.035]}><capsuleGeometry args={[.014,.065,3,6]}/><meshStandardMaterial color={skin}/></mesh>)}
  </group>)}
  {/* articulated trousers, knees, shoes and soles */}
  {[-1,1].map(v=><group key={v} ref={v<0?leftLeg:rightLeg} position={[v*.18,1.13,0]}>
   <mesh position={[0,-.48,0]} castShadow><capsuleGeometry args={[.14,.72,6,12]}/><meshStandardMaterial color="#263d50" roughness={.9}/></mesh>
   <mesh position={[0,-.67,-.035]}><sphereGeometry args={[.115,14,10]}/><meshStandardMaterial color="#263d50"/></mesh>
   <mesh position={[0,-1.06,-.095]} castShadow><boxGeometry args={[.28,.16,.43]}/><meshStandardMaterial color="#e2dfd5" roughness={.78}/></mesh>
   <mesh position={[0,-1.143,-.09]}><boxGeometry args={[.285,.035,.44]}/><meshStandardMaterial color="#25292b"/></mesh>
  </group>)}
 </group>}</group>;
}
function SkyDome() {
 return <mesh frustumCulled={false}>
  <sphereGeometry args={[220,48,24]}/>
  <shaderMaterial side={THREE.BackSide} depthWrite={false} uniforms={{
   topColor:{value:new THREE.Color('#5484a5')},
   horizonColor:{value:new THREE.Color('#d7cbb3')},
   sunDirection:{value:new THREE.Vector3(-.42,.78,.46).normalize()}
  }} vertexShader={`varying vec3 vWorldPosition;
   void main(){vec4 worldPosition=modelMatrix*vec4(position,1.0);vWorldPosition=worldPosition.xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`}
  fragmentShader={`uniform vec3 topColor;uniform vec3 horizonColor;uniform vec3 sunDirection;varying vec3 vWorldPosition;
   void main(){vec3 direction=normalize(vWorldPosition);float h=max(direction.y,0.0);vec3 sky=mix(horizonColor,topColor,pow(h,.72));float sun=max(dot(direction,normalize(sunDirection)),0.0);float glow=pow(sun,24.0)*.13+pow(sun,420.0)*1.15;sky+=vec3(1.0,.76,.49)*glow;gl_FragColor=vec4(sky,1.0);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>}`}/>
 </mesh>;
}
function RoadDetails() {
 const sidewalk=useRef<THREE.InstancedMesh>(null),crosswalk=useRef<THREE.InstancedMesh>(null),centerLine=useRef<THREE.InstancedMesh>(null),streetPosts=useRef<THREE.InstancedMesh>(null),streetArms=useRef<THREE.InstancedMesh>(null);
 useEffect(()=>{
  const dummy=new THREE.Object3D();
  for(let i=0;i<140;i++){const side=i%2===0?-1:1,index=Math.floor(i/2);dummy.position.set(side*9,-.012,-174+index*5);dummy.rotation.set(-Math.PI/2,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();sidewalk.current?.setMatrixAt(i,dummy.matrix);}
  for(let i=0;i<108;i++){const stripe=i%12,z=[-160,-120,-80,-40,0,40,80,120,160][Math.floor(i/12)];dummy.position.set(-5.5+stripe,-.018,z-4.1);dummy.rotation.set(-Math.PI/2,0,0);dummy.updateMatrix();crosswalk.current?.setMatrixAt(i,dummy.matrix);}
  for(let i=0;i<70;i++){dummy.position.set(0,-.025,-174+i*5);dummy.rotation.set(-Math.PI/2,0,0);dummy.updateMatrix();centerLine.current?.setMatrixAt(i,dummy.matrix);}
  for(let i=0;i<40;i++){const side=i%2===0?-1:1,index=Math.floor(i/2);dummy.position.set(side*10.8,2.3,-160+index*16);dummy.rotation.set(0,0,0);dummy.updateMatrix();streetPosts.current?.setMatrixAt(i,dummy.matrix);dummy.position.set(side*10.8+side*.28,4.45,-160+index*16);dummy.rotation.set(0,0,-side*.35);dummy.updateMatrix();streetArms.current?.setMatrixAt(i,dummy.matrix);}
  [sidewalk,crosswalk,centerLine,streetPosts,streetArms].forEach(ref=>{if(ref.current)ref.current.instanceMatrix.needsUpdate=true;});
 },[]);
 return <>
  <instancedMesh ref={sidewalk} args={[undefined,undefined,140]}><planeGeometry args={[3.85,.035]}/><meshStandardMaterial color="#a6a398" roughness={1}/></instancedMesh>
  <instancedMesh ref={crosswalk} args={[undefined,undefined,108]}><planeGeometry args={[.55,2.4]}/><meshStandardMaterial color="#e7e2d4" roughness={.9}/></instancedMesh>
  <instancedMesh ref={centerLine} args={[undefined,undefined,70]}><planeGeometry args={[.14,2.5]}/><meshStandardMaterial color="#e7dfc8"/></instancedMesh>
  <instancedMesh ref={streetPosts} args={[undefined,undefined,40]}><cylinderGeometry args={[.07,.11,4.6,8]}/><meshStandardMaterial color="#39464a" metalness={.55}/></instancedMesh>
  <instancedMesh ref={streetArms} args={[undefined,undefined,40]}><boxGeometry args={[.75,.12,.2]}/><meshStandardMaterial color="#e8d7ae" emissive="#f5dcae" emissiveIntensity={.75}/></instancedMesh>
 </>;
}

function RoadMarkings() {
 const transverse=useRef<THREE.InstancedMesh>(null),curbs=useRef<THREE.InstancedMesh>(null),crosswalkEdges=useRef<THREE.InstancedMesh>(null),dash=useRef<THREE.InstancedMesh>(null);
 useEffect(()=>{
  const dummy=new THREE.Object3D();
  if(transverse.current)for(let i=0;i<9;i++){dummy.position.set(0,-.035,[-160,-120,-80,-40,0,40,80,120,160][i]);dummy.rotation.set(-Math.PI/2,0,0);dummy.updateMatrix();transverse.current.setMatrixAt(i,dummy.matrix);}
  if(curbs.current)for(let i=0;i<9;i++){dummy.position.set(0,-.02,[-155.8,-115.8,-75.8,-35.8,4.2,44.2,84.2,124.2,164.2][i]);dummy.rotation.set(-Math.PI/2,0,0);dummy.updateMatrix();curbs.current.setMatrixAt(i,dummy.matrix);}
  if(crosswalkEdges.current)for(let i=0;i<18;i++){dummy.position.set(i%2===0?-7.1:7.1,-.025,[-160,-120,-80,-40,0,40,80,120,160][Math.floor(i/2)]);dummy.rotation.set(-Math.PI/2,0,0);dummy.updateMatrix();crosswalkEdges.current.setMatrixAt(i,dummy.matrix);}
  if(dash.current)for(let i=0;i<117;i++){const street=Math.floor(i/13),n=i%13;dummy.position.set(-91+n*15.2,-.025,[-160,-120,-80,-40,0,40,80,120,160][street]);dummy.rotation.set(-Math.PI/2,0,0);dummy.updateMatrix();dash.current.setMatrixAt(i,dummy.matrix);}
  [transverse,curbs,crosswalkEdges,dash].forEach(ref=>{if(ref.current)ref.current.instanceMatrix.needsUpdate=true;});
 },[]);
 return <>
  <instancedMesh ref={transverse} args={[undefined,undefined,9]}><planeGeometry args={[200,.22]}/><meshStandardMaterial color="#e8dfc8" roughness={.9}/></instancedMesh>
  <instancedMesh ref={curbs} args={[undefined,undefined,9]}><planeGeometry args={[14,.16]}/><meshStandardMaterial color="#d0c8b4" roughness={.9}/></instancedMesh>
  <instancedMesh ref={crosswalkEdges} args={[undefined,undefined,18]}><planeGeometry args={[.22,2.2]}/><meshStandardMaterial color="#e8dfc8" roughness={.9}/></instancedMesh>
  <instancedMesh ref={dash} args={[undefined,undefined,117]}><planeGeometry args={[3,.12]}/><meshStandardMaterial color="#e8dfc8" roughness={.9}/></instancedMesh>
 </>;
}

function PerformanceMeter({target}:{target:{current:HTMLSpanElement|null}}) {
 const {gl}=useThree();
 const elapsed=useRef(0),frames=useRef(0);
 useEffect(()=>{const previous=gl.info.autoReset;gl.info.autoReset=false;gl.info.reset();return()=>{gl.info.autoReset=previous;gl.info.reset();};},[gl]);
 useFrame((_,delta)=>{
  elapsed.current+=delta;frames.current++;
  if(elapsed.current<1)return;
  const fps=Math.round(frames.current/elapsed.current);
  const calls=Math.round(gl.info.render.calls/Math.max(1,frames.current));
  if(target.current)target.current.textContent=fps+' FPS · '+calls+' draws';
  gl.info.reset();elapsed.current=0;frames.current=0;
 });
 return null;
}

function AdaptiveResolution() {
 const setDpr=useThree(state=>state.setDpr),gl=useThree(state=>state.gl);
 const base=useRef(1.25),level=useRef(1.25),elapsed=useRef(0),frames=useRef(0),total=useRef(0);
 useEffect(()=>{
  const mobile=window.matchMedia('(max-width: 760px)').matches;
  const hardware=navigator as Navigator&{deviceMemory?:number};
  const constrained=mobile||(hardware.deviceMemory!==undefined&&hardware.deviceMemory<=4)||navigator.hardwareConcurrency<=4;
  base.current=Math.min(window.devicePixelRatio||1,constrained ? 0.9 : 1.25);
  // Real-time shadow maps are expensive on integrated/mobile GPUs; keep them
  // enabled on capable desktop hardware and trade them for smoother play on constrained devices.
  gl.shadowMap.enabled=!constrained;
  level.current=base.current;setDpr(level.current);
 },[setDpr,gl]);
 useFrame((_,delta)=>{
  elapsed.current+=delta;frames.current++;total.current+=delta;
  if(elapsed.current<2.5)return;
  const average=total.current/Math.max(1,frames.current);
  let next=level.current;
  if(average>.028)next=Math.max(.75,level.current-.1);
  else if(average<.019)next=Math.min(base.current,level.current+.05);
  if(Math.abs(next-level.current)>.001){level.current=next;setDpr(next);}
  elapsed.current=0;frames.current=0;total.current=0;
 });
 return null;
}


const StaticSkyDome=memo(SkyDome);
const StaticRoadDetails=memo(RoadDetails);
const StaticDistrictLandmarks=memo(DistrictLandmarks);
const StaticShopBuilding=memo(ShopBuilding);

function DistrictFacadeDetails() {
 const balcony=useRef<THREE.InstancedMesh>(null),rail=useRef<THREE.InstancedMesh>(null),posts=useRef<THREE.InstancedMesh>(null);
 useEffect(()=>{
  const dummy=new THREE.Object3D();let n=0;
  for(let i=0;i<24;i++)if(i%3===0||i%3===1){
   const z=-160+i*14;
   for(const side of [-1,1])for(const y of [4.1,7.4]){
    const x=side*27;
    dummy.position.set(x,y,z+4.85);dummy.scale.set(1,1,1);dummy.updateMatrix();balcony.current?.setMatrixAt(n,dummy.matrix);
    dummy.position.set(x,y+.53,z+5.28);dummy.updateMatrix();rail.current?.setMatrixAt(n,dummy.matrix);n++;
   }
  }
  if(balcony.current)balcony.current.count=n;
  if(rail.current)rail.current.count=n;
  let p=0;
  for(let i=0;i<24;i++)if(i%3===0||i%3===1){
   const z=-160+i*14;
   for(const side of [-1,1])for(const y of [4.1,7.4])for(let bar=-2;bar<=2;bar++){
    dummy.position.set(side*27+bar*.82,y+.26,z+5.28);dummy.updateMatrix();posts.current?.setMatrixAt(p++,dummy.matrix);
   }
  }
  if(posts.current)posts.current.count=p;
  [balcony.current,rail.current,posts.current].forEach(mesh=>{if(mesh)mesh.instanceMatrix.needsUpdate=true;});
 },[]);
 return <>
  <instancedMesh ref={balcony} args={[new THREE.BoxGeometry(4.4,.14,.9),undefined,64]}><meshStandardMaterial color="#9b9b8e" roughness={.78}/></instancedMesh>
  <instancedMesh ref={rail} args={[new THREE.BoxGeometry(4.4,.07,.07),undefined,64]}><meshStandardMaterial color="#3d5150" metalness={.45} roughness={.48}/></instancedMesh>
  <instancedMesh ref={posts} args={[new THREE.BoxGeometry(.065,.52,.065),undefined,320]}><meshStandardMaterial color="#536461" metalness={.35} roughness={.52}/></instancedMesh>
 </>;
}

function OuterDistrictBlocks() {
 const buildings=useRef<THREE.InstancedMesh>(null),roofs=useRef<THREE.InstancedMesh>(null),windows=useRef<THREE.InstancedMesh>(null);
 useEffect(()=>{
  const dummy=new THREE.Object3D();
  const palette=['#9baca7','#b4a998','#879b9e','#b8b4a7','#8d9c91','#a68e7e'];
  let n=0;
  for(let i=0;i<14;i++)for(const side of [-1,1]){
   const x=side*77,z=-156+i*24,height=14+((i*3+(side>0?2:0))%5)*5;
   dummy.position.set(x,height/2,z);dummy.scale.set(1,height,1);dummy.updateMatrix();buildings.current?.setMatrixAt(n,dummy.matrix);
   dummy.position.set(x,height+.24,z);dummy.scale.set(1,1,1);dummy.updateMatrix();roofs.current?.setMatrixAt(n,dummy.matrix);
   dummy.position.set(x-side*7.08,height*.54,z);dummy.scale.set(1,height*.72,1);dummy.updateMatrix();windows.current?.setMatrixAt(n,dummy.matrix);
   buildings.current?.setColorAt(n,new THREE.Color(palette[(i+(side>0?2:0))%palette.length]));
   n++;
  }
  [buildings,roofs,windows].forEach(ref=>{if(ref.current)ref.current.instanceMatrix.needsUpdate=true;});
  if(buildings.current?.instanceColor)buildings.current.instanceColor.needsUpdate=true;
 },[]);
 return <>
  <instancedMesh ref={buildings} args={[new THREE.BoxGeometry(14,1,12),undefined,28]}><meshStandardMaterial roughness={.84}/></instancedMesh>
  <instancedMesh ref={roofs} args={[new THREE.BoxGeometry(14.6,.42,12.6),undefined,28]}><meshStandardMaterial color="#596a66" roughness={.78}/></instancedMesh>
  <instancedMesh ref={windows} args={[new THREE.BoxGeometry(.1,1,8.8),undefined,28]}><meshStandardMaterial color="#a9c8ca" metalness={.18} roughness={.3}/></instancedMesh>
 </>;
}

function OuterStreetTrees() {
 const trunks=useRef<THREE.InstancedMesh>(null),canopies=useRef<THREE.InstancedMesh>(null);
 useEffect(()=>{
  const dummy=new THREE.Object3D();let n=0;
  for(let i=0;i<14;i++)for(const side of [-1,1]){
   const x=side*66,z=-156+i*24;
   dummy.position.set(x,1.25,z);dummy.scale.set(1,1,1);dummy.updateMatrix();trunks.current?.setMatrixAt(n,dummy.matrix);
   dummy.position.set(x,3.25,z);dummy.scale.set(1,1,1);dummy.updateMatrix();canopies.current?.setMatrixAt(n,dummy.matrix);
   canopies.current?.setColorAt(n,new THREE.Color(['#63836b','#77916d','#557b68','#84966e'][i%4]));n++;
  }
  [trunks,canopies].forEach(ref=>{if(ref.current)ref.current.instanceMatrix.needsUpdate=true;});
  if(canopies.current?.instanceColor)canopies.current.instanceColor.needsUpdate=true;
 },[]);
 return <>
  <instancedMesh ref={trunks} args={[new THREE.CylinderGeometry(.18,.28,2.5,7),undefined,28]}><meshStandardMaterial color="#665647" roughness={1}/></instancedMesh>
  <instancedMesh ref={canopies} args={[new THREE.IcosahedronGeometry(1.7,1),undefined,28]}><meshStandardMaterial roughness={.92}/></instancedMesh>
 </>;
}

function CityScene({position,cameraMode,insideShop,lookYaw,cameraDistance,isMoving,activeBasket,products,fpsNode}:{position:Vec2;cameraMode:CameraMode;insideShop:boolean;lookYaw:number;cameraDistance:number;isMoving:boolean;activeBasket:CustomerBasket|null;products:Product[];fpsNode:{current:HTMLSpanElement|null}}) {
 return <>
  <AdaptiveResolution/><PerformanceMeter target={fpsNode}/>
  <StaticSkyDome/>
  <color attach="background" args={['#b9cbd0']}/><fog attach="fog" args={['#b9cbd0',92,285]}/>
  <hemisphereLight args={['#d9e9f3','#69715f',1.12]}/>
  <ambientLight intensity={.34}/>
  <directionalLight position={[-40,74,46]} intensity={3.05} castShadow shadow-mapSize={[1024,1024]} shadow-camera-left={-42} shadow-camera-right={42} shadow-camera-top={58} shadow-camera-bottom={-58} shadow-camera-near={1} shadow-camera-far={150} shadow-bias={-0.00018} shadow-normalBias={0.025} shadow-radius={4}/>
  <directionalLight position={[35,22,-40]} intensity={.62} color="#a9c8df"/>
  <mesh position={[-40,55,44]}><sphereGeometry args={[7,24,16]}/><meshBasicMaterial color="#fff0cb" toneMapped={false}/></mesh>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.08,0]} receiveShadow><planeGeometry args={[220,360]}/><meshStandardMaterial color="#858f85" roughness={1} metalness={0}/></mesh>
  <StaticRoadDetails/>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.045,0]}><planeGeometry args={[14,360]}/><meshStandardMaterial color="#343d42"/></mesh>
  {[-1,1].map(side=><group key={'sidewalk-'+side}>
   <mesh rotation={[-Math.PI/2,0,0]} position={[side*9,.005,0]}><planeGeometry args={[4,360]}/><meshStandardMaterial color="#c2bfb3"/></mesh>
   <mesh rotation={[-Math.PI/2,0,0]} position={[side*11.2,-.025,0]}><planeGeometry args={[.22,360]}/><meshStandardMaterial color="#e9e2cf"/></mesh>
  </group>)}
  <RoadMarkings/>
  <mesh position={[0,.02,-3.1]}><boxGeometry args={[12.5,.18,3.8]}/><meshStandardMaterial color="#c7c5bd"/></mesh><mesh position={[0,.02,3.4]}><boxGeometry args={[12.5,.18,3.8]}/><meshStandardMaterial color="#c7c5bd"/></mesh>
  <StaticShopBuilding/>
  <StaticDistrictLandmarks/>
  <DistrictFacadeDetails/>
  {Array.from({length:24},(_,i)=><group key={'district-'+i}>
   {i%3===0?<Suspense fallback={<MemoBuilding position={[-27,0,-160+i*14]} size={[15,12+(i%4)*3,9]} color="#8e9da0"/>}><MemoAssetModel src="/assets/games/shop-empire/models/apartment-building.glb" position={[-27,.86,-160+i*14]} scale={[7.5,5,4.7]} rotation={i%2?Math.PI:0}/></Suspense>:<MemoBuilding position={[-27,0,-160+i*14]} size={[15,12+(i%4)*3,9]} color={['#8e9da0','#9b9b91','#b0a99c','#87999a'][i%4]}/> }
   {i%3===1?<Suspense fallback={<MemoBuilding position={[27,0,-160+i*14]} size={[15,13+((i+2)%4)*3,9]} color="#9caaa2"/>}><MemoAssetModel src="/assets/games/shop-empire/models/store-corner.glb" position={[27,.92,-160+i*14]} scale={[6.8,4.8,4.7]} rotation={i%2?Math.PI:0}/></Suspense>:<MemoBuilding position={[27,0,-160+i*14]} size={[15,13+((i+2)%4)*3,9]} color={['#9caaa2','#8e9da0','#a99d8d','#87999a'][i%4]}/> }
  </group>)}
  <OuterDistrictBlocks/><OuterStreetTrees/>
  {[-160,-120,-80,-40,0,40,80,120,160].map((z)=><mesh key={'cross-street-'+z} rotation={[-Math.PI/2,0,0]} position={[0,-.055,z]}><planeGeometry args={[200,8]}/><meshStandardMaterial color="#3b4448"/></mesh>)}
  {[-1,1].map(side=><group key={'outer-avenue-'+side}>
   <mesh rotation={[-Math.PI/2,0,0]} position={[side*52,-.05,0]}><planeGeometry args={[10,360]}/><meshStandardMaterial color="#3b4448"/></mesh>
   <mesh rotation={[-Math.PI/2,0,0]} position={[side*62,.005,0]}><planeGeometry args={[4,360]}/><meshStandardMaterial color="#c2bfb3"/></mesh>
  </group>)}
  {Array.from({length:9},(_,i)=><Suspense key={'parked-car-'+i} fallback={null}><MemoAssetModel src="/assets/games/shop-empire/models/city-car.glb" position={[i%2?7.6:-7.6,.23,-88+Math.floor(i/2)*39]} scale={[4.1,2.7,3.8]} rotation={i%2?Math.PI:0}/></Suspense>)}

  {[-7,7].map(x=><group key={x} position={[x,0,2]}><mesh position={[0,1.15,0]}><cylinderGeometry args={[.11,.16,2.3,10]}/><meshStandardMaterial color="#4a5550"/></mesh><mesh position={[0,2.45,0]}><sphereGeometry args={[.68,16,12]}/><meshStandardMaterial color="#67856d"/></mesh></group>)}
  {Array.from({length:8},(_,i)=><Pedestrian key={'pedestrian-'+i} index={i} playerPosition={insideShop?{x:1000,z:1000}:position}/>)}
  {Array.from({length:6},(_,i)=><TrafficVehicle key={'traffic-'+i} index={i}/>)}
  <TrafficSignal position={[-8.8,0,-10]}/>
  <TrafficSignal position={[8.8,0,30]}/>
  {insideShop&&<SupermarketInterior activeBasket={activeBasket} products={products}/>}
  <Player position={position} cameraMode={cameraMode} lookYaw={lookYaw} cameraDistance={cameraDistance} isMoving={isMoving}/>
 </>;
}
const STARTER_PRODUCTS: Product[] = [
 {id:'bread',name:'Fresh bread',category:'Bakery',cost:125,price:225,stock:14,capacity:40,demand:7,expiryDays:3,batches:[{quantity:14,expiryDay:4}],shelfStock:8,warehouseStock:6,shelfCapacity:12},
 {id:'milk',name:'Whole milk',category:'Dairy',cost:160,price:275,stock:12,capacity:40,demand:6,expiryDays:5,batches:[{quantity:12,expiryDay:6}],shelfStock:8,warehouseStock:4,shelfCapacity:12},
 {id:'eggs',name:'Farm eggs',category:'Dairy',cost:210,price:350,stock:10,capacity:36,demand:5,expiryDays:7,batches:[{quantity:10,expiryDay:8}],shelfStock:8,warehouseStock:2,shelfCapacity:12},
 {id:'water',name:'Mineral water',category:'Drinks',cost:55,price:125,stock:22,capacity:60,demand:9,expiryDays:45,batches:[{quantity:22,expiryDay:46}],shelfStock:8,warehouseStock:14,shelfCapacity:12},
 {id:'soda',name:'Cola',category:'Drinks',cost:85,price:175,stock:18,capacity:50,demand:8,expiryDays:90,batches:[{quantity:18,expiryDay:91}],shelfStock:8,warehouseStock:10,shelfCapacity:12},
 {id:'chips',name:'Potato chips',category:'Snacks',cost:95,price:195,stock:16,capacity:45,demand:7,expiryDays:60,batches:[{quantity:16,expiryDay:61}],shelfStock:8,warehouseStock:8,shelfCapacity:12},
 {id:'soap',name:'Hand soap',category:'Household',cost:140,price:260,stock:8,capacity:30,demand:3,expiryDays:365,batches:[{quantity:8,expiryDay:366}],shelfStock:8,warehouseStock:0,shelfCapacity:12},
 {id:'coffee',name:'Ground coffee',category:'Pantry',cost:320,price:525,stock:6,capacity:24,demand:3,expiryDays:180,batches:[{quantity:6,expiryDay:181}],shelfStock:6,warehouseStock:0,shelfCapacity:12},
];
const DAILY_RENT=3500;
const STAFF_OPTIONS:Employee[]=[{id:'cashier',name:'Cashier',dailyWage:1800,skill:1,morale:80},{id:'stocker',name:'Stockroom assistant',dailyWage:1400,skill:1,morale:80}];
const money=(cents:number)=>String.fromCharCode(36)+(cents/100).toFixed(2);

function isWorldBlocked(x:number,z:number,insideShop:boolean) {
 if(x < (insideShop?-5:-100) || x > (insideShop?5:100) || z < (insideShop?-24:-178) || z > (insideShop?-5.2:178)) return true;
 if(insideShop) return false;
 if(z < -3.7 && z > -26.5 && Math.abs(x) < 5.15) return true;
 for(const p of [{x:-13,z:-42,w:5.1,d:4.2},{x:13,z:52,w:5.1,d:4.2},{x:13,z:-70,w:4.9,d:4.2}]) if(Math.abs(x-p.x)<p.w&&Math.abs(z-p.z)<p.d)return true;
 for(let i=0;i<24;i++) {
  const buildingZ=-160+i*14;
  if(Math.abs(z-buildingZ)<6.7 && (Math.abs(x-27)<8.15 || Math.abs(x+27)<8.15)) return true;
 }
 for(let i=0;i<14;i++) {
  const buildingZ=-156+i*24;
  if(Math.abs(z-buildingZ)<7.2 && (Math.abs(x-77)<8.2 || Math.abs(x+77)<8.2)) return true;
 }
 for(let i=0;i<9;i++) {
  const carZ=-88+Math.floor(i/2)*39,carX=i%2?7.6:-7.6;
  if(Math.abs(x-carX)<1.35 && Math.abs(z-carZ)<2.15) return true;
 }
 for(let i=0;i<14;i++) {
  const treeZ=-156+i*24;
  if((Math.abs(x-66)<1.65 || Math.abs(x+66)<1.65) && Math.abs(z-treeZ)<1.65) return true;
 }
 return false;
}

export default function ShopEmpire({ onExit }: { onExit: () => void }) {
 const fpsNode=useRef<HTMLSpanElement>(null);
 const initial=useMemo(readSave,[]);
 const [day,setDay]=useState(initial.day);
 const [position,setPosition]=useState<Vec2>(initial.position);
 const positionRef=useRef<Vec2>(initial.position);
 const lastPositionUiUpdate=useRef(0);
 const [cameraMode,setCameraMode]=useState<CameraMode>(initial.camera);
 const [cash,setCash]=useState(initial.cash??250000);
 const [dailySales,setDailySales]=useState<DailySales>(initial.dailySales??{revenue:0,cogs:0,units:0,missed:0});
 const [reputation,setReputation]=useState(initial.reputation??50);
 const [employees,setEmployees]=useState<Employee[]>(()=> (initial.employees??[]).map(employee=>({...employee,skill:employee.skill??1,morale:employee.morale??75})));
 const [pendingOrders,setPendingOrders]=useState<SupplierOrder[]>(initial.pendingOrders??[]);
 const orderSequence=useRef(0);
 const [loanBalance,setLoanBalance]=useState(initial.loanBalance??0);
 const [marketingLevel,setMarketingLevel]=useState(initial.marketingLevel??0);
 const [branches,setBranches]=useState(initial.branches??0);
 const [saleEvents,setSaleEvents]=useState<SaleEvent[]>([]);
 const saleSequence=useRef(0);
 const pendingBasket=useRef<CustomerBasket|null>(null);
 const [activeBasket,setActiveBasket]=useState<CustomerBasket|null>(null);
 const [products,setProducts]=useState<Product[]>(()=>STARTER_PRODUCTS.map(p=>{const saved=initial.products?.find(x=>x.id===p.id);const merged={...p,...(saved||{})};const batches=Array.isArray((saved as Product|undefined)?.batches)?(saved as Product).batches:[{quantity:merged.stock,expiryDay:initial.day+(merged.expiryDays||p.expiryDays)}];const shelfCapacity=typeof (saved as Product|undefined)?.shelfCapacity==='number'?(saved as Product).shelfCapacity:12;const shelfStock=typeof (saved as Product|undefined)?.shelfStock==='number'?(saved as Product).shelfStock:Math.min(merged.stock,8,shelfCapacity);const warehouseStock=typeof (saved as Product|undefined)?.warehouseStock==='number'?(saved as Product).warehouseStock:Math.max(0,merged.stock-shelfStock);return {...merged,expiryDays:merged.expiryDays||p.expiryDays,batches,shelfCapacity,shelfStock,warehouseStock,stock:shelfStock+warehouseStock};}));
 const [insideShop,setInsideShop]=useState(false);
 const [showSummary,setShowSummary]=useState(false);
 const [report,setReport]=useState<DailyReport|null>(null);
 const [showManagement,setShowManagement]=useState(false);
 const [selectedLandmark,setSelectedLandmark]=useState<'wholesale'|'property'|'cafe'|null>(null);
 const [saved,setSaved]=useState(false);
 const [help,setHelp]=useState(true);
 const [lookYaw,setLookYaw]=useState(0);
 const lookYawRef=useRef(lookYaw);
 lookYawRef.current=lookYaw;
 const [cameraDistance,setCameraDistance]=useState(13.5);
 const [mouseCaptured,setMouseCaptured]=useState(false);
 const [isMoving,setIsMoving]=useState(false);
 const pressedKeys=useRef<Set<string>>(new Set());
 const nearDoor=!insideShop&&position.z<0.2&&position.z>-4.8&&Math.abs(position.x)<2.3;
 const nearbyLandmark=!insideShop?([{id:'wholesale' as const,x:-13,z:-42},{id:'property' as const,x:13,z:52},{id:'cafe' as const,x:13,z:-70}].find(p=>Math.hypot(position.x-p.x,position.z-p.z)<7)?.id??null):null;
 const totalUnits=products.reduce((n,p)=>n+p.stock,0);
 const shelfUnits=products.reduce((n,p)=>n+p.shelfStock,0);
 const backroomUnits=products.reduce((n,p)=>n+p.warehouseStock,0);
 const inventoryValue=products.reduce((n,p)=>n+p.stock*p.cost,0);

 useEffect(()=>{
  const movementKeys=new Set(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright']);
  const move=(forward:number,sideways:number,delta:number)=>{
   const length=Math.hypot(forward,sideways);
   if(length===0)return;
   const yaw=lookYawRef.current;
   const f=Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw),rz=Math.sin(yaw);
   const scale=(insideShop?3.5:5.2)*delta/length;
   const dx=(rx*sideways+f*forward)*scale,dz=(rz*sideways+fz*forward)*scale;
   const previous=positionRef.current;
   const nextX=previous.x+dx,nextZ=previous.z+dz;
   const xBlocked=isWorldBlocked(nextX,previous.z,insideShop);
   const zBlocked=isWorldBlocked(previous.x,nextZ,insideShop);
   const next={x:xBlocked?previous.x:nextX,z:zBlocked?previous.z:nextZ};
   positionRef.current=next;
   // Keep the simulation/camera at frame cadence, but avoid reconciling the
   // complete React/R3F tree on every 16 ms movement tick.
   const now=performance.now();
   if(now-lastPositionUiUpdate.current>=50||length===0){
    lastPositionUiUpdate.current=now;
    setPosition(next);
   }
   setIsMoving(true);
  };
  const down=(event:KeyboardEvent)=>{
   const key=event.key.toLowerCase();
   if(!movementKeys.has(key))return;
   event.preventDefault();
   if(!showManagement&&!showSummary&&!pressedKeys.current.has(key)){
    const forward=key==='w'||key==='arrowup'?1:key==='s'||key==='arrowdown'?-1:0;
    const sideways=key==='d'||key==='arrowright'?1:key==='a'||key==='arrowleft'?-1:0;
    move(forward,sideways,.06);
   }
   pressedKeys.current.add(key);
  };
  const up=(event:KeyboardEvent)=>pressedKeys.current.delete(event.key.toLowerCase());
  const clear=()=>{pressedKeys.current.clear();setIsMoving(false);};
  window.addEventListener('keydown',down);
  window.addEventListener('keyup',up);
  window.addEventListener('blur',clear);
  let last=performance.now();
  const timer=window.setInterval(()=>{
   const now=performance.now();
   const delta=Math.min((now-last)/1000,.05);last=now;
   const keys=pressedKeys.current;
   if(!showManagement&&!showSummary&&keys.size){
    const forward=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0);
    const sideways=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0);
    move(forward,sideways,delta);
   }else setIsMoving(false);
  },16);
  return()=>{
   window.clearInterval(timer);
   window.removeEventListener('keydown',down);
   window.removeEventListener('keyup',up);
   window.removeEventListener('blur',clear);
   pressedKeys.current.clear();
  };
 },[insideShop,showManagement,showSummary]);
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
 const enterShop=()=>{const next={x:0,z:-9.4};positionRef.current=next;setPosition(next);setInsideShop(true);setLookYaw(0);};
 const leaveShop=()=>{const next={x:0,z:-2.2};positionRef.current=next;setPosition(next);setInsideShop(false);setLookYaw(0);};
 useEffect(()=>{
  const interact=(event:KeyboardEvent)=>{
   if(event.key.toLowerCase()!=='e'||showManagement||showSummary||selectedLandmark)return;
   if(nearDoor)enterShop();else if(insideShop&&position.z>-7)leaveShop();else if(nearbyLandmark)setSelectedLandmark(nearbyLandmark);
  };
  window.addEventListener('keydown',interact);return()=>window.removeEventListener('keydown',interact);
 },[nearDoor,nearbyLandmark,insideShop,showManagement,showSummary,selectedLandmark,position.z]);

 useEffect(()=>{
  const timer=window.setTimeout(()=>{
   try{
    localStorage.setItem(SAVE_KEY,JSON.stringify({day,position,camera:cameraMode,cash,products,dailySales,reputation,employees,pendingOrders,loanBalance,marketingLevel,branches} satisfies SaveData));
    setSaved(true);window.setTimeout(()=>setSaved(false),1200);
   }catch{setSaved(false);}
  },250);
  return()=>window.clearTimeout(timer);
 },[day,position,cameraMode,cash,products,dailySales,reputation,employees,pendingOrders,loanBalance,marketingLevel,branches]);

 useEffect(()=>{
  if(!insideShop||showManagement||showSummary)return;
  const shopInterval=window.setInterval(()=>{
   // Shoppers browse first and only change inventory/cash when they reach checkout.
   if(!pendingBasket.current){
    const availableProducts=products.filter(product=>product.shelfStock>0);
    if(availableProducts.length===0)return;
    const weighted=availableProducts.map(product=>{
     const priceRatio=product.price/Math.max(1,product.cost*1.85);
     const priceFactor=Math.max(.2,Math.min(1.35,1.45-Math.max(0,priceRatio-1)*.9));
     return {product,weight:Math.max(1,product.demand)*priceFactor};
    });
    const weightTotal=weighted.reduce((sum,entry)=>sum+entry.weight,0);
    let roll=Math.random()*weightTotal;
    let item=weighted[weighted.length-1].product;
    for(const entry of weighted){roll-=entry.weight;if(roll<=0){item=entry.product;break;}}
    const id=saleSequence.current+1;
    const preferencePool=['Bakery','Dairy','Drinks','Snacks','Household','Pantry'];
    const preference=preferencePool[Math.floor(Math.random()*preferencePool.length)];
    const budget=1800+Math.floor(Math.random()*2701);
    const chosen:BasketLine[]=[{productId:item.id,productName:item.name,quantity:1+(Math.random()<.32?1:0)}];
    let remainingBudget=budget-chosen[0].quantity*item.price;
    const alternatives=products.filter(product=>product.id!==item.id&&product.shelfStock>0&&product.price<=remainingBudget).sort((a,b)=>(b.category===preference?1:0)-(a.category===preference?1:0));
    for(const candidate of alternatives){
     if(chosen.length>=3||remainingBudget<candidate.price)break;
     if(Math.random()<(candidate.category===preference?.78:.34)){
      const quantity=Math.min(candidate.shelfStock,remainingBudget>=candidate.price*2&&Math.random()<.25?2:1);
      chosen.push({productId:candidate.id,productName:candidate.name,quantity});
      remainingBudget-=candidate.price*quantity;
     }
    }
    const basket:CustomerBasket={customer:'Customer '+String((id%12)+1).padStart(2,'0'),productId:item.id,productName:item.name,quantity:chosen[0].quantity,items:chosen,budget,preference,startedAt:Date.now()};
    pendingBasket.current=basket;setActiveBasket(basket);
    const basketLabel=chosen.map(line=>line.quantity+' × '+line.productName).join(', ');
    setSaleEvents(events=>[{id,customer:basket.customer,items:'Shopping list · '+basketLabel,total:0,time:new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}),status:'browsing' as const},...events].slice(0,5));
    return;
   }
   const basket=pendingBasket.current;pendingBasket.current=null;setActiveBasket(null);
   saleSequence.current+=1;const id=saleSequence.current;
   let budgetLeft=basket.budget,revenue=0,cogs=0,units=0,missedLines=0;
   const fulfilled:string[]=[];
   const soldById=new Map<string,number>();
   for(const line of basket.items){
    const product=products.find(candidate=>candidate.id===line.productId);
    if(!product||product.shelfStock<=0){missedLines++;continue;}
    const affordable=Math.floor(budgetLeft/Math.max(1,product.price));
    const quantity=Math.min(line.quantity,product.shelfStock,affordable);
    if(quantity<=0){missedLines++;continue;}
    const lineRevenue=quantity*product.price,lineCogs=quantity*product.cost;
    revenue+=lineRevenue;cogs+=lineCogs;units+=quantity;budgetLeft-=lineRevenue;
    soldById.set(product.id,quantity);fulfilled.push(quantity+' × '+product.name);
    const priceRatio=product.price/Math.max(1,product.cost*1.85);
    setReputation(value=>Math.min(100,Math.max(0,value+(priceRatio<=2.1?.12:-.3))));
   }
   if(units===0){
    setReputation(value=>Math.max(0,value-1.1));
    setSaleEvents(events=>[{id,customer:basket.customer,items:'Shopping list unavailable or over budget',total:0,time:new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}),status:'missed' as const},...events].slice(0,5));
    setDailySales(current=>({...current,missed:current.missed+1}));return;
   }
   setProducts(current=>current.map(product=>{
    const quantity=soldById.get(product.id)??0;if(!quantity)return product;
    let remaining=quantity;
    const batches=[...product.batches].sort((a,b)=>a.expiryDay-b.expiryDay).map(batch=>{const used=Math.min(batch.quantity,remaining);remaining-=used;return {...batch,quantity:batch.quantity-used};}).filter(batch=>batch.quantity>0);
    return {...product,stock:Math.max(0,product.stock-quantity),shelfStock:Math.max(0,product.shelfStock-quantity),batches};
   }));
   setCash(current=>current+revenue);
   setDailySales(current=>({revenue:current.revenue+revenue,cogs:current.cogs+cogs,units:current.units+units,missed:current.missed+(missedLines>0?1:0)}));
   const event:SaleEvent={id,customer:basket.customer,items:fulfilled.join(' · ')+(missedLines?' · '+missedLines+' unavailable':'')+' · within budget',total:revenue,time:new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}),status:'sale'};
   setSaleEvents(events=>[event,...events].slice(0,5));
  },Math.max(2200,5000-(employees.some(employee=>employee.id==='cashier')?Math.min(1550,650+(employees.find(employee=>employee.id==='cashier')?.skill??1)*160+Math.max(0,(employees.find(employee=>employee.id==='cashier')?.morale??75)-60)*5):0)-marketingLevel*350));
  return()=>window.clearInterval(shopInterval);
 },[insideShop,showManagement,showSummary,products,employees,marketingLevel]);
 const hireStaff=(id:Employee['id'])=>{
  const option=STAFF_OPTIONS.find(employee=>employee.id===id);
  const fee=id==='cashier'?4500:3500;
  if(!option||employees.some(employee=>employee.id===id)||cash<fee)return;
  setCash(value=>value-fee);
  setEmployees(current=>[...current,{...option,skill:1,morale:80}]);
 };
 const releaseStaff=(id:Employee['id'])=>setEmployees(current=>current.filter(employee=>employee.id!==id));
 const trainEmployee=(id:Employee['id'])=>{const employee=employees.find(person=>person.id===id);if(!employee||employee.skill>=5||cash<2500)return;setCash(value=>value-2500);setEmployees(current=>current.map(person=>person.id===id?{...person,skill:Math.min(5,person.skill+1),morale:Math.min(100,person.morale+5)}:person));};
 const improveMorale=(id:Employee['id'])=>{if(cash<600)return;setCash(value=>value-600);setEmployees(current=>current.map(person=>person.id===id?{...person,morale:Math.min(100,person.morale+15)}:person));};
 const orderStock=(id:string)=>{
  const item=products.find(p=>p.id===id);if(!item)return;
  const alreadyOrdered=pendingOrders.filter(order=>order.productId===id).reduce((sum,order)=>sum+order.quantity,0);
  const stocker=employees.find(employee=>employee.id==='stocker');
  const qty=Math.min(stocker?Math.max(5,Math.round(5+stocker.skill*2+(stocker.morale-70)/20)):5,item.capacity-item.stock-alreadyOrdered);
  const supplierOptions=[{name:'Central Wholesale',factor:1},{name:'FreshRoute Distributors',factor:item.category==='Bakery'||item.category==='Dairy'?.96:1.06},{name:'Metro Bulk Supply',factor:item.category==='Drinks'||item.category==='Snacks'?.94:1.04}];
  const supplier=supplierOptions.reduce((best,current)=>current.factor<best.factor?current:best,supplierOptions[0]);
  const cost=qty*Math.round(item.cost*supplier.factor);
  if(qty<=0||cost>cash)return;
  orderSequence.current+=1;setCash(v=>v-cost);
  setPendingOrders(current=>[...current,{id:orderSequence.current,supplier:supplier.name,productId:id,productName:item.name,quantity:qty,totalCost:cost,deliveryDay:day+1}]);
 };
 const replenishShelf=(id:string)=>{
  const item=products.find(product=>product.id===id);if(!item)return;
  const moved=Math.min(item.warehouseStock,item.shelfCapacity-item.shelfStock);
  if(moved<=0)return;
  setProducts(current=>current.map(product=>product.id===id?{...product,shelfStock:product.shelfStock+moved,warehouseStock:product.warehouseStock-moved}:product));
 };
 const adjustPrice=(id:string,delta:number)=>setProducts(v=>v.map(p=>p.id===id?{...p,price:Math.max(p.cost+10,p.price+delta)}:p));
 const endDay=()=>{
  const {revenue,cogs,units,missed}=dailySales;
  const payroll=employees.reduce((sum,employee)=>sum+employee.dailyWage,0);
  const utilities=850,marketing=marketingLevel*500,interest=Math.round(loanBalance*.005);
  const branchRevenue=branches*4200,branchCogs=Math.round(branchRevenue*.55),branchOperating=branches*900;
  const totalRevenue=revenue+branchRevenue,totalCogs=cogs+branchCogs;
  const profit=totalRevenue-totalCogs-DAILY_RENT-payroll-utilities-marketing-interest-branchOperating;
  setCash(v=>Math.max(0,v+branchRevenue-branchCogs-DAILY_RENT-payroll-utilities-marketing-interest-branchOperating));
  setLoanBalance(v=>v+interest);
  const nextDay=day+1;
  const spoiled=products.reduce((sum,product)=>sum+product.batches.filter(batch=>batch.expiryDay<=nextDay).reduce((n,batch)=>n+batch.quantity,0),0);
  setEmployees(current=>current.map(employee=>({...employee,morale:Math.max(10,Math.min(100,employee.morale+(profit>=0?2:-3)))})));
  setReport({day,revenue:totalRevenue,cogs:totalCogs,rent:DAILY_RENT,payroll,utilities,marketing,interest,branchRevenue,profit,units,missed,reputation,spoiled});
  setDailySales({revenue:0,cogs:0,units:0,missed:0});setSaleEvents([]);pendingBasket.current=null;setActiveBasket(null);
  if(spoiled>0)setReputation(value=>Math.max(0,value-Math.min(8,spoiled*.08)));
  const arriving=pendingOrders.filter(order=>order.deliveryDay<=nextDay);
  if(arriving.length||spoiled>0){
   setProducts(current=>current.map(product=>{const freshBatches=product.batches.filter(batch=>batch.expiryDay>nextDay);const freshStock=freshBatches.reduce((sum,batch)=>sum+batch.quantity,0);const delivered=arriving.filter(order=>order.productId===product.id).reduce((sum,order)=>sum+order.quantity,0);const accepted=Math.min(delivered,Math.max(0,product.capacity-freshStock));const batches=accepted?[...freshBatches,{quantity:accepted,expiryDay:nextDay+product.expiryDays}]:freshBatches;const expired=product.stock-freshStock;const shelfAfterExpiry=Math.max(0,product.shelfStock-Math.max(0,expired-product.warehouseStock));const warehouseAfterExpiry=Math.max(0,product.warehouseStock-Math.min(expired,product.warehouseStock));return {...product,stock:freshStock+accepted,shelfStock:shelfAfterExpiry,warehouseStock:warehouseAfterExpiry+accepted,batches};}));
   setPendingOrders(current=>current.filter(order=>order.deliveryDay>nextDay));
  }
  setDay(nextDay);setShowSummary(true);
 };
 
 return <div className="shop-empire">
  <div className="se-topbar">
   <button className="se-back" onClick={onExit}>← Playora</button>
   <div className="se-brand"><span className="se-brand-mark">S</span><span>SHOP EMPIRE<small>METROVALE BUSINESS SIMULATOR</small></span></div>
   <div className="se-day"><span>BUSINESS DAY</span><b>{String(day).padStart(2,'0')}</b></div>
  </div>
  <div className="se-world">
   <Canvas shadows={{type:THREE.PCFSoftShadowMap}} dpr={[1,1.25]} camera={{position:[0,4.2,15],fov:54,near:.1,far:280}} gl={{antialias:true,alpha:false,powerPreference:'high-performance',toneMapping:THREE.ACESFilmicToneMapping,toneMappingExposure:1.08,outputColorSpace:THREE.SRGBColorSpace}}> 
    <CityScene position={position} cameraMode={cameraMode} insideShop={insideShop} lookYaw={lookYaw} cameraDistance={cameraDistance} isMoving={isMoving} activeBasket={activeBasket} products={products} fpsNode={fpsNode}/>
   </Canvas>
   <aside className="se-map">
    <div className="se-panel-label">METROVALE <span>LIVE MAP</span></div>
    <div className="se-map-art"><div className="se-map-road se-road-a"/><div className="se-map-road se-road-b"/><div className="se-map-road se-road-c"/><div className="se-map-road se-road-d"/><div className="se-map-road se-road-e"/><div className="se-map-road se-road-f"/><div className="se-map-block b1"/><div className="se-map-block b2"/><div className="se-map-block b3"/><div className="se-map-block b4"/><div className="se-map-block b5"/><div className="se-map-block b6"/><div className="se-map-block b7"/><div className="se-map-block b8"/><div className="se-map-block b9"/><div className="se-map-block b10"/><div className="se-map-block b11"/><div className="se-map-block b12"/><span className="se-map-pin se-pin-shop" style={{left:"50%",top:"50%"}} title="Your supermarket">⌂</span><span className="se-map-pin se-pin-supplier" style={{left:"44.5%",top:"39.9%"}} title="Wholesale market">▦</span><span className="se-map-pin se-pin-property" style={{left:"55.5%",top:"62.5%"}} title="Property office">⌖</span><span className="se-map-pin se-pin-cafe" style={{left:"55.5%",top:"33.2%"}} title="Café district">☕</span><span className="se-map-player" style={{left:(50+position.x*.42)+'%',top:(50+position.z*.24)+'%'}}>●</span></div>
    <div className="se-map-legend"><span><i className="shop-dot"/> Your shop</span><span><i className="supplier-dot"/> Wholesale</span><span><i className="property-dot"/> Property office</span><span><i className="cafe-dot"/> Café</span><span><i className="player-dot"/> You</span></div>
    <div className="se-map-location"><b>{insideShop?'SUPERMARKET':'CENTRAL DISTRICT'}</b><small>{insideShop?'Main store · shopping aisles':'Commercial neighbourhood'}</small></div>
   </aside>
   <div className="se-world-status"><span className="se-status-dot"/> WORLD ACTIVE <span>·</span> {saved?'SAVED':'AUTO-SAVE ON'} <span className="se-performance-readout" ref={fpsNode}>-- FPS</span></div>
   <div className="se-city-activity"><i/> {insideShop?'STORE ACTIVE · BASKETS & LIVE CHECKOUT':'CITY LIFE · 6 VEHICLES · 8 PEDESTRIANS'}</div>
   {insideShop&&<div className="se-live-sales"><header><b>LIVE SHOPPING & CHECKOUT</b><span>DAILY {money(dailySales.revenue)}</span></header>{activeBasket&&<div className="se-active-basket"><b>{activeBasket.customer} · BASKET</b><span>{activeBasket.items.map(line=>line.quantity+' × '+line.productName).join(' · ')}</span><small className="se-pickup-status">Budget {money(activeBasket.budget)} · Prefers {activeBasket.preference} · Picks products from the shelf, carries basket to checkout…</small></div>}{saleEvents.length?saleEvents.slice(0,3).map(event=><div className={'se-sale-event '+event.status} key={event.id}><span><b>{event.customer}</b><small>{event.items} · {event.time}</small></span><strong>{event.status==='sale'?'+'+money(event.total):'MISSED'}</strong></div>):<p>Customers are browsing. First sale is on its way…</p>}<footer>{dailySales.units} units sold today</footer></div>}
   <div className="se-right-tools"><div className="se-camera-switch"><button className={cameraMode==='third'?'active':''} onClick={()=>setCameraMode('third')}>Third person</button><button className={cameraMode==='first'?'active':''} onClick={()=>setCameraMode('first')}>First person</button></div><button onClick={()=>setHelp(v=>!v)}>⌨ Controls</button><button onClick={()=>{const c=document.querySelector('.se-world canvas') as HTMLCanvasElement|null;if(c)void c.requestPointerLock();}}>🖱 Mouse look {mouseCaptured?'· ACTIVE':''}</button></div>
   {help&&<div className="se-controls"><b>MOVE</b><span>W A S D</span><b>LOOK</b><span>Mouse</span><b>ZOOM</b><span>Wheel</span><b>INTERACT</b><span>E</span><small>Click the 3D world to capture your mouse. Press Esc to release it.</small></div>}
   {nearDoor&&<button className="se-interact" onClick={enterShop}>E&nbsp; Enter your shop</button>}
   {nearbyLandmark&&!nearDoor&&!insideShop&&<button className="se-interact" onClick={()=>setSelectedLandmark(nearbyLandmark)}>E&nbsp; Explore {nearbyLandmark==='wholesale'?'wholesale market':nearbyLandmark==='property'?'property office':'corner café'}</button>}
   {selectedLandmark&&<div className="se-modal-backdrop"><section className="se-landmark-card">
    <button className="se-close" onClick={()=>setSelectedLandmark(null)}>×</button>
    <span className="se-kicker">METROVALE · DISTRICT DISCOVERY</span>
    <h2>{selectedLandmark==='wholesale'?'Central Wholesale Market':selectedLandmark==='property'?'Metrovale Property Office':'The Corner Café'}</h2>
    <p>{selectedLandmark==='wholesale'?'Your local supply hub. Browse your store catalogue, replenish shelves and plan purchases before the next business day.':selectedLandmark==='property'?'A place to scout and acquire commercial units. Purchase a retail branch and let it operate autonomously while you manage the flagship store.':'A neighbourhood meeting spot. Customer services and social activities are planned for a later business milestone.'}</p>
    {selectedLandmark==='wholesale'&&<button className="se-landmark-action" onClick={()=>{setSelectedLandmark(null);setShowManagement(true);}}>Open store supply orders →</button>}{selectedLandmark==='property'&&<div className="se-property-offer"><b>{branches} OWNED BRANCH{branches===1?'':'ES'}</b><p>Acquire an equipped neighbourhood retail unit for $75,000. It operates autonomously and contributes daily sales, cost of goods and operating expenses.</p><button className="se-landmark-action" disabled={cash<75000} onClick={()=>{setCash(v=>v-75000);setBranches(v=>v+1);setSelectedLandmark(null);}}>Purchase retail unit · $75,000</button></div>}
    <button className="se-landmark-secondary" onClick={()=>setSelectedLandmark(null)}>Back to exploring</button>
   </section></div>}

   {insideShop&&<button className="se-interact" onClick={leaveShop}>E&nbsp; Return to the street</button>}
   <div className="se-bottom-bar"><div><small>OWNER</small><b>New Entrepreneur</b></div><div><small>AVAILABLE CASH</small><b>{money(cash)}</b></div><div><small>IN STOCK</small><b>{totalUnits} units</b></div><button onClick={()=>setShowManagement(true)}>Manage shop <span>↗</span></button><button onClick={endDay}>End business day <span>→</span></button></div>
   {showManagement&&<div className="se-modal-backdrop"><section className="se-management">
    <header><div><span className="se-kicker">FIRST STORE · OPERATIONS</span><h2>Shop management</h2><p>Manage backroom stock, replenish shelves, order deliveries and set retail prices.</p></div><button className="se-close" onClick={()=>setShowManagement(false)}>×</button></header>
    <div className="se-management-stats"><div><small>AVAILABLE CASH</small><b>{money(cash)}</b></div><div><small>INVENTORY VALUE</small><b>{money(inventoryValue)}</b></div><div><small>UNITS IN STORE</small><b>{totalUnits}</b><em>{shelfUnits} on shelves · {backroomUnits} backroom</em></div><div><small>TODAY'S SALES</small><b>{money(dailySales.revenue)}</b><em>{dailySales.units} units sold</em></div><div><small>REPUTATION</small><b>{Math.round(reputation)}/100</b><em>{dailySales.missed} missed customers</em></div><div><small>BRANCHES</small><b>{branches}</b><em>Autonomous outlets</em></div><div><small>LOAN BALANCE</small><b>{money(loanBalance)}</b><em>0.5% daily interest</em></div></div>
    <section className="se-staff-panel se-finance-panel"><header><div><b>FINANCE & GROWTH</b><small>Control working capital and local promotion.</small></div><span>OPERATIONS</span></header><div className="se-finance-actions"><button disabled={loanBalance>=150000} onClick={()=>{setCash(v=>v+50000);setLoanBalance(v=>v+50000);}}>Borrow $50,000</button><button disabled={loanBalance<=0||cash<Math.min(10000,loanBalance)} onClick={()=>{const repayment=Math.min(10000,loanBalance);setCash(v=>v-repayment);setLoanBalance(v=>Math.max(0,v-repayment));}}>Repay up to $10,000</button><button onClick={()=>setMarketingLevel(v=>(v+1)%4)}>Marketing: {marketingLevel===0?'Off':'Level '+marketingLevel}</button></div><small>Utilities $850/day · Marketing $500/day per level · Loan interest 0.5%/day.</small></section>
     <section className="se-staff-panel"><header><div><b>STORE TEAM</b><small>Train specialists and keep morale high.</small></div><span>{employees.length}/2 HIRED</span></header><div className="se-staff-list">{STAFF_OPTIONS.map(option=>{const employee=employees.find(person=>person.id===option.id);return <article key={option.id}><div><b>{option.name}</b><small>{option.id==='cashier'?'Skill improves checkout speed.':'Skill increases stock replenishment quantity.'}</small>{employee?<><em>Skill {employee.skill}/5 · Morale {Math.round(employee.morale)}%</em><div className="se-employee-actions"><button disabled={employee.skill>=5||cash<2500} onClick={()=>trainEmployee(option.id)}>Train · $25.00</button><button disabled={employee.morale>=100||cash<600} onClick={()=>improveMorale(option.id)}>Boost morale · $6.00</button><button onClick={()=>releaseStaff(option.id)}>Release</button></div></>:<><em>{money(option.dailyWage)} daily wage · Hiring fee {money(option.id==='cashier'?4500:3500)}</em><button disabled={cash<(option.id==='cashier'?4500:3500)} onClick={()=>hireStaff(option.id)}>Hire</button></>}</div></article>;})}</div><small>Morale rises after profitable days and falls when the business loses money.</small></section>
    {pendingOrders.length>0&&<section className="se-pending-orders"><header><b>INCOMING DELIVERIES</b><span>{pendingOrders.length} ON THE WAY</span></header>{pendingOrders.map(order=><div key={order.id}><span><b>{order.productName}</b><small>{order.supplier} · Day {order.deliveryDay}</small></span><strong>+{order.quantity} units</strong></div>)}</section>}<div className="se-product-list">{products.map(p=><article className="se-product-row" key={p.id}>
     <div className="se-product-info"><span>{p.category}</span><b>{p.name}</b><small>On hand {p.stock}/{p.capacity} · Shelf {p.shelfStock}/{p.shelfCapacity} · Backroom {p.warehouseStock} · Unit cost {money(p.cost)} · Shelf life {p.expiryDays} days</small>{p.batches.length>0&&<em className="se-expiry-note">Next expiry: day {Math.min(...p.batches.map(batch=>batch.expiryDay))}</em>}{p.stock<=Math.max(2,Math.ceil(p.capacity*.18))&&<em className="se-stock-warning">LOW STOCK · RESTOCK SOON</em>}</div>
     <div className="se-price-control"><small>RETAIL PRICE</small><div><button onClick={()=>adjustPrice(p.id,-25)}>−</button><b>{money(p.price)}</b><button onClick={()=>adjustPrice(p.id,25)}>+</button></div></div>
     <div className="se-restock-control"><button disabled={p.shelfStock>=p.shelfCapacity||p.warehouseStock<=0} onClick={()=>replenishShelf(p.id)}>Restock shelf · {Math.min(6,p.warehouseStock,p.shelfCapacity-p.shelfStock)}</button><small>{p.warehouseStock} in backroom</small><button className="se-order-stock" disabled={p.stock+pendingOrders.filter(order=>order.productId===p.id).reduce((sum,order)=>sum+order.quantity,0)>=p.capacity||cash<p.cost} onClick={()=>orderStock(p.id)}>Order delivery</button></div>
    </article>)}</div>
    <footer>Supplier orders are paid upfront and delivered at the start of the next business day. Daily rent: {money(DAILY_RENT)} · Payroll: {money(employees.reduce((sum,employee)=>sum+employee.dailyWage,0))}/day.<button onClick={()=>setShowManagement(false)}>Done</button></footer>
   </section></div>}
   {showSummary&&report&&<div className="se-modal-backdrop"><section className="se-summary">
    <span className="se-kicker">METROVALE · DAILY CLOSE</span><h2>Day {report.day} complete</h2><p>{report.units} items sold through customer checkouts during business day {report.day}.</p>
    <div className="se-summary-row"><span>Sales revenue</span><b>{money(report.revenue)}</b></div><div className="se-summary-row"><span>Cost of goods sold</span><b>−{money(report.cogs)}</b></div><div className="se-summary-row"><span>Daily shop rent</span><b>−{money(report.rent)}</b></div><div className="se-summary-row"><span>Utilities</span><b>−{money(report.utilities)}</b></div><div className="se-summary-row"><span>Marketing</span><b>−{money(report.marketing)}</b></div><div className="se-summary-row"><span>Loan interest</span><b>−{money(report.interest)}</b></div>{report.branchRevenue>0&&<div className="se-summary-row"><span>Branch revenue included</span><b>{money(report.branchRevenue)}</b></div>}<div className="se-summary-row"><span>Staff payroll</span><b>−{money(report.payroll)}</b></div><div className="se-summary-row se-profit-row"><span>Net operating profit</span><b>{money(report.profit)}</b></div><div className="se-summary-row"><span>Expired / spoiled units</span><b>{report.spoiled}</b></div><div className="se-summary-row"><span>Missed customer visits</span><b>{report.missed}</b></div><div className="se-summary-row"><span>Shop reputation</span><b>{Math.round(report.reputation)}/100</b></div><div className="se-summary-row"><span>Available cash</span><b>{money(cash)}</b></div>
    <button onClick={()=>setShowSummary(false)}>Continue to day {day} <span>→</span></button>
   </section></div>}
  </div>
  <div className="se-footer-note">MILESTONE 05S · PHYSICAL SHOPPING & PICKUP <span>WASD TO MOVE · MANAGE STOCK · SET PRICES · CLOSE DAY</span></div>
 </div>;
}
