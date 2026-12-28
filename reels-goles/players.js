// Jugadores: maniqui con capturas de movimiento CMU, vestido con la camiseta por coordenadas de reposo
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {clone as skClone} from 'three/addons/utils/SkeletonUtils.js';
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const V3=THREE.Vector3, Q=THREE.Quaternion;
export const CLIPS={run:'09_01',walk:'35_01',idle:'143_04',kick:'10_05',volley:'10_02',dive:'127_24',jump:'16_01'};
export const DATA={};
let base;
export async function loadPlayers(){
  for(const [k,id] of Object.entries(CLIPS)){
    const g=await loader.loadAsync('/clips/'+id+'.glb'); if(!base) base=g;
    DATA[k]={clip:g.animations[0],gltf:g};
  }
  for(const k in DATA) analyse(k);
}
// recorre cada captura y anota trayectoria de la pelvis y de los pies
function analyse(k){
  const d=DATA[k], sc=skClone(d.gltf.scene), mx=new THREE.AnimationMixer(sc); mx.clipAction(d.clip).play();
  const get=n=>sc.getObjectByName(n), pel=get('pelvis'), bones={pl:pel,fl:get('foot_l'),fr:get('foot_r'),kl:get('calf_l'),kr:get('calf_r'),hl:get('thigh_l')};
  d.fps=60; d.n=Math.floor(d.clip.duration*60); d.s=[];
  for(let i=0;i<=d.n;i++){ mx.setTime(Math.min(i/60,d.clip.duration-1e-4)); sc.updateMatrixWorld(true);
    const o={}; for(const b in bones) o[b]=bones[b].getWorldPosition(new V3()); d.s.push(o); }
  if(k==='run'||k==='walk'){ // busca un ciclo que cierre bien
    const rel=i=>['fl','fr','kl','kr'].map(b=>d.s[i][b].clone().sub(d.s[i].pl));
    let best=[1e9]; for(let a=0;a<d.n*.35;a++){ const A=rel(a); for(let b=a+(k==='run'?36:54);b<=Math.min(d.n,a+(k==='run'?56:90));b++){
      const B=rel(b); let e=0; for(let j=0;j<4;j++) e+=A[j].distanceTo(B[j]); if(e<best[0]) best=[e,a,b]; } }
    d.loop=[best[1]/60,best[2]/60];
    const p0=d.s[best[1]].pl,p1=d.s[best[2]].pl; d.stride=Math.hypot(p1.x-p0.x,p1.z-p0.z);
  }
  if(k==='kick'||k==='volley'){ // instante del impacto: maxima velocidad de un pie
    let best=[0]; for(let i=2;i<d.n-2;i++) for(const f of ['fl','fr']){ const v=d.s[i+2][f].distanceTo(d.s[i-2][f]); if(v>best[0]) best=[v,i,f]; }
    d.hit=best[1]/60; d.foot=best[2];
    const a=d.s[Math.max(0,best[1]-30)].pl,b=d.s[best[1]].pl; d.heading=Math.atan2(b.x-a.x,b.z-a.z);
  }
}
const KITS={
  boca:{shirt:'#123a8f',band:'#ffc400',mode:1,sleeve:'#123a8f',shorts:'#0e2a6b',sock:'#123a8f',cuff:'#ffc400',num:'#d6dae6'},
  river:{shirt:'#f4f4f0',band:'#d5182a',mode:2,sleeve:'#f4f4f0',shorts:'#15151c',sock:'#f4f4f0',cuff:'#d5182a',num:'#111111'},
  fillol:{shirt:'#2e8b57',band:'#2e8b57',mode:0,sleeve:'#2e8b57',shorts:'#14141a',sock:'#14141a',cuff:'#2e8b57',num:'#ffffff',gk:true},
  ref:{shirt:'#17171c',band:'#17171c',mode:0,sleeve:'#17171c',shorts:'#101014',sock:'#101014',cuff:'#ffffff',num:'#ffffff'},
};
const ramp=(()=>{const t=new THREE.DataTexture(new Uint8Array([105,160,225,255]),4,1,THREE.RedFormat);t.needsUpdate=true;t.minFilter=t.magFilter=THREE.NearestFilter;return t;})();
export const RIM={value:new THREE.Color(0x6fa8ff)};
export const MYST={value:0};
function numTex(n){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.font='210px Anton';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.fillText(n,128,142);const t=new THREE.CanvasTexture(c);return t;}
function kitMaterial(kit,num,skin){
  const m=new THREE.MeshToonMaterial({gradientMap:ramp});
  const u={cShirt:{value:new THREE.Color(kit.shirt)},cBand:{value:new THREE.Color(kit.band)},cSleeve:{value:new THREE.Color(kit.sleeve)},cShorts:{value:new THREE.Color(kit.shorts)},
    cSock:{value:new THREE.Color(kit.sock)},cCuff:{value:new THREE.Color(kit.cuff)},cNum:{value:new THREE.Color(kit.num)},cSkin:{value:new THREE.Color(skin)},
    mode:{value:kit.mode},gk:{value:kit.gk?1:0},numMap:{value:numTex(num)},rimCol:RIM,myst:MYST};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
    s.vertexShader='varying vec3 vRest;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vRest=position;');
    // las posiciones vienen cuantizadas: se pasan a metros en reposo
    s.fragmentShader=`varying vec3 vRest; uniform vec3 cShirt,cBand,cSleeve,cShorts,cSock,cCuff,cNum,cSkin,rimCol; uniform float mode,gk,myst; uniform sampler2D numMap;\n`+
      s.fragmentShader.replace('#include <color_fragment>',`
      vec3 p=vRest; vec3 c=cSkin; float ax=abs(p.x);
      if(p.y<-0.865) c=vec3(0.035,0.035,0.045);
      else if(p.y<-0.47){ c=cSock; if(p.y>-0.53) c=cCuff; }
      else if(p.y>-0.27 && p.y<0.135 && ax<0.34){ c=cShorts; if(ax>0.165 && p.y<0.06) c=mix(cShorts,cCuff,step(abs(p.z),0.018)); }
      else if(p.y>=0.135 && p.y<0.69 && ax<0.235 && !(p.y>0.635 && ax<0.09)){
        c=cShirt;
        if(mode>0.5&&mode<1.5 && abs(p.y-0.405)<0.062) c=cBand;
        if(mode>1.5 && abs((p.y-0.40)+p.x*1.25)<0.075) c=cBand;
        if(p.y>0.615 && ax<0.13) c=cCuff;
        if(p.z<-0.03){ vec2 uv=vec2(0.5-p.x/0.27, (p.y-0.235)/0.30); if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.){ float a=texture2D(numMap,uv).a; c=mix(c,cNum,a);} }
      }
      else if(p.y>0.4 && ax>=0.235){ if(ax<0.42 || (gk>0.5&&ax<0.72)) c= ax>0.395&&ax<0.42 ? cCuff : cSleeve; if(gk>0.5&&ax>0.73) c=vec3(0.7,0.7,0.64); }
      diffuseColor.rgb=c;`)
      .replace('#include <opaque_fragment>',`
      float fr=pow(1.0-abs(dot(normalize(normal),normalize(vViewPosition))),2.5);
      outgoingLight+=rimCol*fr*0.38;
      outgoingLight=mix(outgoingLight, vec3(0.004,0.008,0.02)+vec3(0.1,0.8,1.0)*pow(fr,0.8)*2.6, myst);
      #include <opaque_fragment>`);
  };
  return m;
}
const OUT=new THREE.MeshBasicMaterial({color:0x07070c,side:THREE.BackSide});
OUT.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position+normalize(normal)*0.0075;');};
const toon=c=>{const m=new THREE.MeshToonMaterial({color:c,gradientMap:ramp});
  m.onBeforeCompile=s=>{s.uniforms.myst=MYST;s.fragmentShader='uniform float myst;\n'+s.fragmentShader.replace('#include <opaque_fragment>','outgoingLight=mix(outgoingLight,vec3(0.004,0.008,0.02),myst);\n#include <opaque_fragment>');};return m;};
const rnd=i=>{const x=Math.sin(i*91.7+13.1)*43758.5453;return x-Math.floor(x);};
function addHair(head,style,color){
  const hm=toon(color), g=new THREE.Group(); head.add(g);
  const s=(r,x,y,z,sx=1,sy=1,sz=1)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,12,9),hm);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;g.add(m);return m;};
  // coordenadas relativas al hueso de la cabeza: centro del craneo aprox (0,0.10,0.01)
  if(style==='curls'){ for(let i=0;i<150;i++){const a=rnd(i)*Math.PI*2,e=rnd(i+99)*1.75-.45; const dx=Math.cos(e)*Math.sin(a),dy=Math.sin(e),dz=Math.cos(e)*Math.cos(a);
      if(dz>.35&&dy<.62) continue; s(.036+rnd(i+5)*.016, dx*.103, .105+dy*.118, .0+dz*.112); } }
  else { const cap=new THREE.Mesh(new THREE.SphereGeometry(.112,20,14,0,Math.PI*2,0,Math.PI*.5),hm); cap.position.set(0,.105,0); cap.scale.set(.98,1.12,1.1); cap.rotation.x=-.42; g.add(cap);
    if(style==='long'){ s(.09,0,.05,-.065,1.15,1.25,.8); } }
  return g;
}
export function makeAthlete(scene,{kit='boca',num='10',skin=0xc98a62,hair=0x1d120b,style='short',height=.93,bulk=1}={}){
  const root=skClone(base.scene); const holder=new THREE.Group(); holder.add(root); scene.add(holder);
  root.scale.set(height*bulk,height,height*bulk);
  const k=KITS[kit], kitM=kitMaterial(k,num,skin); const extra=[];
  root.traverse(o=>{ if(!o.isSkinnedMesh) return; o.frustumCulled=false;
    if(o.name.startsWith('Super')){ o.material=kitM; o.castShadow=true; extra.push(o); }
    else if(o.name.startsWith('Eyebrows')) o.material=toon(hair);
  });
  for(const o of extra){ const ol=new THREE.SkinnedMesh(o.geometry,OUT); ol.bind(o.skeleton,o.bindMatrix); ol.frustumCulled=false; ol.position.copy(o.position);ol.quaternion.copy(o.quaternion);ol.scale.copy(o.scale); o.parent.add(ol); }
  const bone=n=>root.getObjectByName(n);
  addHair(bone('Head'),style,hair);
  const mixer=new THREE.AnimationMixer(root), act={};
  for(const n in DATA){ const a=mixer.clipAction(DATA[n].clip); a.play(); a.enabled=true; a.setEffectiveWeight(0); act[n]=a; }
  const rootB=bone('root'), pel=bone('pelvis');
  const A={holder,root,bone,mixer,act,height,
    // layers: [{clip, time, w}] ; el desplazamiento de la captura se anula (manda la trayectoria de la jugada)
    pose(layers){
      for(const n in act) act[n].setEffectiveWeight(0);
      let tot=0; for(const l of layers) tot+=l.w;
      let ox=0,oz=0;
      for(const l of layers){ if(l.w<=1e-4) continue; const d=DATA[l.clip]; act[l.clip].setEffectiveWeight(l.w/tot); act[l.clip].time=Math.max(0,Math.min(l.time,d.clip.duration-1e-3));
        const i=Math.round(act[l.clip].time*60), s=d.s[Math.min(i,d.s.length-1)].pl; ox+=s.x*l.w/tot; oz+=s.z*l.w/tot; }
      mixer.update(0);
      root.position.set(-ox*height*bulk,0,-oz*height*bulk);
    },
    // apunta un hueso (hacia su hijo) en una direccion del mundo local del jugador
    aim(bn,child,dir,w=1){
      if(w<=0) return; const b=bone(bn), c=bone(child); holder.updateMatrixWorld(true);
      const p=b.getWorldPosition(new V3()), cp=c.getWorldPosition(new V3()), cur=cp.sub(p).normalize();
      const want=new V3(...dir).normalize().applyQuaternion(holder.getWorldQuaternion(new Q()));
      const dq=new Q().setFromUnitVectors(cur,want); dq.slerp(new Q(),1-w);
      const bw=b.getWorldQuaternion(new Q()), pw=b.parent.getWorldQuaternion(new Q());
      b.quaternion.copy(pw.invert().multiply(dq.multiply(bw)));
    },
    drop(y){ root.position.y=y; },
  };
  return A;
}
