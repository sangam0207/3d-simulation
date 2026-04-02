import React, { useState, useEffect, useRef, useCallback } from 'react';



const API = import.meta.env.VITE_API_URL || 'https://spiritualdevapi.stagingapps.xyz';

const C = {
  bg:'#070b14', bg1:'#0d1426', bg2:'#121c34', bg3:'#182540', bg4:'#1e2e4e',
  border:'rgba(80,160,255,0.13)', border2:'rgba(80,160,255,0.25)',
  text:'#ddeeff', text2:'#7a9cc8', text3:'#3a5878',
  accent:'#3d8bff', accent2:'#80b8ff', accentG:'rgba(61,139,255,0.10)',
  green:'#20d47e', amber:'#ffb030', red:'#ff3d5a', teal:'#00ddc0',
  purple:'#b060ff', glow:'rgba(61,139,255,0.18)',
};
const F = {
  display:"'Outfit',sans-serif",
  mono:"'JetBrains Mono',monospace",
  body:"'Plus Jakarta Sans',sans-serif",
};

/* ── ROUTER ─────────────────────────────────────────────── */
function getRoute(){
  const h=window.location.hash;
  if(!h||h==='#'||h==='#/')return{page:'home'};
  if(h.startsWith('#/sim/'))return{page:'sim',id:h.slice(6)};
  if(h==='#/new')return{page:'new'};
  if(h==='#/library')return{page:'library'};
  return{page:'home'};
}
function nav(p){window.location.hash=p;}
function useRouter(){
  const[r,setR]=useState(getRoute());
  useEffect(()=>{const h=()=>setR(getRoute());window.addEventListener('hashchange',h);return()=>window.removeEventListener('hashchange',h);},[]);
  return r;
}

/* ════════════════════════════════════════════════════════════════
   API CLIENT
════════════════════════════════════════════════════════════════ */
const api = {
  async getAll(){const r=await fetch(`${API}/api/simulations`);if(!r.ok)throw new Error(await r.text());return r.json();},
  async getOne(id){const r=await fetch(`${API}/api/simulations/${id}`);if(!r.ok)throw new Error(await r.text());return r.json();},
  async generate(prompt,lang){
    const r=await fetch(`${API}/api/simulations/generate`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt,lang})});
    if(!r.ok){const e=await r.json().catch(()=>({error:r.statusText}));throw new Error(e.error||r.statusText);}
    return r.json();
  },
  async fix(id,errorMsg){
    const r=await fetch(`${API}/api/simulations/${id}/fix`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({errorMsg})});
    if(!r.ok){const e=await r.json().catch(()=>({error:r.statusText}));throw new Error(e.error||r.statusText);}
    return r.json();
  },
  async del(id){const r=await fetch(`${API}/api/simulations/${id}`,{method:'DELETE'});if(!r.ok)throw new Error(await r.text());return r.json();},
};

/* ════════════════════════════════════════════════════════════════
   THREE.JS HELPER FACTORY
════════════════════════════════════════════════════════════════ */
function buildHelpers(THREE) {
  return {
    makeSprite(text, color, scale) {
      var tmp=document.createElement('canvas'),tcx=tmp.getContext('2d'),fs=24;
      tcx.font='bold '+fs+'px Arial,sans-serif';
      var tw=Math.max(tcx.measureText(text).width,12),pad=12,vpad=8;
      var cv=document.createElement('canvas');
      cv.width=Math.ceil(tw+pad*2); cv.height=Math.ceil(fs+vpad*2);
      var cx=cv.getContext('2d');
      cx.fillStyle='rgba(4,8,18,0.93)'; cx.strokeStyle=color||'#3d8bff'; cx.lineWidth=2;
      cx.beginPath(); if(cx.roundRect)cx.roundRect(1,1,cv.width-2,cv.height-2,8);else cx.rect(1,1,cv.width-2,cv.height-2);
      cx.fill(); cx.stroke();
      cx.fillStyle=(color||'#3d8bff')+'44'; cx.fillRect(2,2,cv.width-4,2);
      cx.font='bold '+fs+'px Arial,sans-serif'; cx.fillStyle=color||'#ddeeff';
      cx.textAlign='center'; cx.textBaseline='middle'; cx.fillText(text,cv.width/2,cv.height/2);
      var tex=new THREE.CanvasTexture(cv);
      var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:false}));
      var s=scale||0.85; sp.scale.set(s*(cv.width/110)*2,s*(cv.height/110)*2,1);
      return sp;
    },
    makeFormula(text, scale) {
      var tmp=document.createElement('canvas'),tcx=tmp.getContext('2d'),fs=28;
      tcx.font='bold '+fs+'px Arial,sans-serif';
      var tw=Math.max(tcx.measureText(text).width,16),pad=14,vpad=10;
      var cv=document.createElement('canvas');
      cv.width=Math.ceil(tw+pad*2); cv.height=Math.ceil(fs+vpad*2);
      var cx=cv.getContext('2d');
      cx.fillStyle='rgba(3,6,14,0.96)'; cx.strokeStyle='#ffb030'; cx.lineWidth=2.5;
      cx.beginPath(); if(cx.roundRect)cx.roundRect(1,1,cv.width-2,cv.height-2,8);else cx.rect(1,1,cv.width-2,cv.height-2);
      cx.fill(); cx.stroke();
      cx.fillStyle='rgba(255,176,48,0.10)'; cx.fillRect(2,2,cv.width-4,cv.height-4);
      cx.font='bold '+fs+'px Arial,sans-serif'; cx.fillStyle='#ffcc66';
      cx.textAlign='center'; cx.textBaseline='middle'; cx.fillText(text,cv.width/2,cv.height/2);
      var tex=new THREE.CanvasTexture(cv);
      var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:false}));
      var s=scale||1.0; sp.scale.set(s*(cv.width/100)*2,s*(cv.height/100)*2,1);
      return sp;
    },
    makePulse(color) {
      var geo=new THREE.SphereGeometry(0.16,16,16);
      var mat=new THREE.MeshBasicMaterial({color:color||0xffff00});
      var mesh=new THREE.Mesh(geo,mat);
      mesh._pA=new THREE.Vector3(); mesh._pB=new THREE.Vector3();
      var geoG=new THREE.SphereGeometry(0.30,12,12);
      var matG=new THREE.MeshBasicMaterial({color:color||0xffff00,transparent:true,opacity:0.22});
      mesh.add(new THREE.Mesh(geoG,matG));
      return mesh;
    },
    movePulse(mesh,fromArr,toArr,t,speed) {
      if(!mesh||!fromArr||!toArr||fromArr[0]===undefined||toArr[0]===undefined)return;
      var progress=((t*(speed||0.5))%1+1)%1;
      if(!mesh._pA)mesh._pA=new THREE.Vector3();
      if(!mesh._pB)mesh._pB=new THREE.Vector3();
      mesh._pA.set(fromArr[0],fromArr[1],fromArr[2]);
      mesh._pB.set(toArr[0],toArr[1],toArr[2]);
      mesh.position.lerpVectors(mesh._pA,mesh._pB,progress);
    },
    makeArrowMesh(from,to,color,headRatio) {
      var group=new THREE.Group(),c=color||0x4f8eff,hr=headRatio||0.22;
      function rebuild(f,t){
        while(group.children.length)group.remove(group.children[0]);
        var start=new THREE.Vector3(f[0],f[1],f[2]),end=new THREE.Vector3(t[0],t[1],t[2]);
        var dir=new THREE.Vector3().subVectors(end,start),len=dir.length();
        if(len<0.01)return; dir.normalize();
        var shaftLen=len*(1-hr),headLen=len*hr;
        var sg=new THREE.CylinderGeometry(0.055,0.055,shaftLen,12);
        var sm=new THREE.Mesh(sg,new THREE.MeshStandardMaterial({color:c,metalness:0.4,roughness:0.3,emissive:c,emissiveIntensity:0.15}));
        sm.position.copy(start).addScaledVector(dir,shaftLen/2);
        sm.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir); group.add(sm);
        var hg=new THREE.ConeGeometry(0.20,headLen,14);
        var hm=new THREE.Mesh(hg,new THREE.MeshStandardMaterial({color:c,metalness:0.4,roughness:0.3,emissive:c,emissiveIntensity:0.28}));
        hm.position.copy(start).addScaledVector(dir,shaftLen+headLen/2);
        hm.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir); group.add(hm);
      }
      rebuild(from,to); group.update=rebuild; return group;
    },
    makeArcLine(cx,cy,cz,radius,startDeg,endDeg,color,segments) {
      var pts=[],segs=segments||64;
      for(var i=0;i<=segs;i++){
        var a=THREE.MathUtils.degToRad(startDeg+(endDeg-startDeg)*i/segs);
        pts.push(new THREE.Vector3(cx+radius*Math.cos(a),cy+radius*Math.sin(a),cz));
      }
      var geo=new THREE.BufferGeometry().setFromPoints(pts);
      return new THREE.Line(geo,new THREE.LineBasicMaterial({color:color||0xffee00,linewidth:2}));
    },
    makeLabelLine(text,color,labelPos,targetPos,scale) {
      var group=new THREE.Group();
      var tmp=document.createElement('canvas'),tcx=tmp.getContext('2d'),fs=22;
      tcx.font='bold '+fs+'px Arial,sans-serif';
      var tw=Math.max(tcx.measureText(text).width,10);
      var cv=document.createElement('canvas');
      cv.width=Math.ceil(tw+22); cv.height=Math.ceil(fs+14);
      var ctx=cv.getContext('2d');
      ctx.fillStyle='rgba(4,8,18,0.93)'; ctx.strokeStyle=color||'#80b8ff'; ctx.lineWidth=1.8;
      ctx.beginPath(); if(ctx.roundRect)ctx.roundRect(1,1,cv.width-2,cv.height-2,7);else ctx.rect(1,1,cv.width-2,cv.height-2);
      ctx.fill(); ctx.stroke();
      ctx.font='bold '+fs+'px Arial,sans-serif'; ctx.fillStyle=color||'#ddeeff';
      ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(text,cv.width/2,cv.height/2);
      var tex=new THREE.CanvasTexture(cv);
      var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:false}));
      var s=scale||0.80; sp.scale.set(s*(cv.width/110)*2,s*(cv.height/110)*2,1);
      sp.position.set(labelPos[0],labelPos[1],labelPos[2]); group.add(sp);
      if(targetPos){
        var pts=[new THREE.Vector3(labelPos[0],labelPos[1],labelPos[2]),new THREE.Vector3(targetPos[0],targetPos[1],targetPos[2])];
        var geo=new THREE.BufferGeometry().setFromPoints(pts);
        group.add(new THREE.Line(geo,new THREE.LineBasicMaterial({color:color||0x3d8bff,transparent:true,opacity:0.45})));
      }
      return group;
    },
  };
}

/* ════════════════════════════════════════════════════════════════
   SYS_PLAN — Stage 1 AI prompt
════════════════════════════════════════════════════════════════ */
const SYS_PLAN = `You are an NCERT science & mathematics curriculum expert AND a 3D scene director for Three.js.
Convert a topic into a detailed 3D scene plan.

OUTPUT: ONLY valid JSON — no markdown, no extra text.

LABEL RULES (critical):
- Every label position must differ by ≥1.5 world units from every other label
- Formula labels always at y≥5.5 (topmost elements)
- Never place a label directly on mesh center — offset by 1.0-2.0 units
- Include exact positions for every label in key_parts

CONTROLS RULES (generate 3-6 rich controls):
- angle/rotation controls for interactive geometry
- speed control for all animations
- scale or domain-specific params (wavelength, resistance, mass, etc.)
Each control: id, label_en, label_hi, min, max, value, unit, effect, type ("angle"|"speed"|"scale"|"param")

OUTPUT FORMAT:
{
  "ncert_chapter": "Class X Maths — Chapter 8: Introduction to Trigonometry",
  "subject": "Mathematics",
  "difficulty": "Class 9-10",
  "topic_en": "Trigonometric Ratios on Unit Circle",
  "topic_hi": "इकाई वृत्त पर त्रिकोणमितीय अनुपात",
  "scene_type": "trigonometry",
  "background_color": "#070b14",
  "camera_dist": 14,
  "camera_y": 4,
  "key_parts": [
    {"name_en":"Unit Circle","name_hi":"इकाई वृत्त","color":"#3d8bff","description":"Circle of radius 1","type":"shape"},
    {"name_en":"sin θ = opp/hyp","name_hi":"sin θ = लंब/कर्ण","color":"#ffb030","description":"Sine ratio formula","type":"formula"},
    {"name_en":"Hypotenuse","name_hi":"कर्ण","color":"#20d47e","description":"Radius line = 1","type":"part"}
  ],
  "ncert_facts": [
    "sin²θ + cos²θ = 1 (Pythagorean identity)",
    "For θ=30°: sin=1/2, cos=√3/2, tan=1/√3"
  ],
  "formulas": ["sin θ = opp/hyp", "cos θ = adj/hyp", "tan θ = opp/adj", "sin²θ+cos²θ=1"],
  "controls": [
    {"id":"angle","label_en":"Angle θ","label_hi":"कोण θ","min":5,"max":85,"value":45,"unit":"°","effect":"rotates the radius and updates sin/cos projections","type":"angle"},
    {"id":"speed","label_en":"Animation Speed","label_hi":"एनिमेशन गति","min":0,"max":100,"value":50,"unit":"%","effect":"controls auto-rotation speed of the angle ray","type":"speed"},
    {"id":"showTan","label_en":"Show Tangent","label_hi":"स्पर्श रेखा दिखाएं","min":0,"max":1,"value":1,"unit":"","effect":"toggle tangent line display","type":"param"}
  ],
  "steps_en": [
    "Step 1: Place a point on the unit circle at angle θ from the positive x-axis",
    "Step 2: The x-coordinate of this point equals cos θ",
    "Step 3: The y-coordinate of this point equals sin θ",
    "Step 4: The ratio y/x = tan θ (when x≠0)",
    "Step 5: The Pythagorean identity: sin²θ + cos²θ = 1 always holds"
  ],
  "steps_hi": [
    "चरण 1: इकाई वृत्त पर कोण θ पर एक बिंदु रखें",
    "चरण 2: इस बिंदु का x-निर्देशांक cos θ के बराबर होता है",
    "चरण 3: इस बिंदु का y-निर्देशांक sin θ के बराबर होता है",
    "चरण 4: अनुपात y/x = tan θ (जब x≠0)",
    "चरण 5: पाइथागोरस की पहचान: sin²θ + cos²θ = 1 हमेशा सत्य है"
  ],
  "concept_en": "<h4>Trigonometric Ratios</h4><p>For any angle θ on the unit circle, the point (cos θ, sin θ) lies on the circle. This gives us the three fundamental ratios: <b>sin</b> (y-coordinate), <b>cos</b> (x-coordinate), and <b>tan</b> (y/x).</p><ul><li>sin²θ + cos²θ = 1</li><li>Range of sin and cos: [-1, 1]</li></ul>",
  "concept_hi": "<h4>त्रिकोणमितीय अनुपात</h4><p>इकाई वृत्त पर किसी भी कोण θ के लिए, बिंदु (cos θ, sin θ) वृत्त पर स्थित होता है।</p>",
  "quiz": [
    {"q":"sin 90° = ?","opts":["0","1","−1","√2/2"],"ans":1,"exp":"At 90°, the point is at (0,1), so sin 90° = 1"},
    {"q":"Which identity is always true?","opts":["sin θ = cos θ","sin²θ+cos²θ=1","tan θ = 1","sin θ > cos θ"],"ans":1,"exp":"The Pythagorean identity sin²θ+cos²θ=1 always holds"},
    {"q":"cos 0° = ?","opts":["0","1/2","1","−1"],"ans":2,"exp":"At 0°, point is at (1,0), so cos 0° = 1"}
  ]
}

SCENE TYPE LABEL POSITIONS (guarantee no overlap — use these exact coordinate zones):

pythagorean: Formula y=5.8 · vertex labels: A(-0.6,-0.6,0) B(4.6,-0.6,0) C(-0.6,3.6,0) · side labels mid+perp offset · square labels: a²(2,-3.5,0) b²(-3,1.5,0) c²(3.8,3,0)
trigonometry: Formula y=6.2,5.2 · sinθ(4.5,1.8,0) cosθ(1.5,-4.2,0) tanθ(-5,2.5,0) θ(0.9,0.5,0) radius(1.5,1.2,0)
geometry/triangle: Formula y=6.5 · A(-4.5,-0.5,0) B(4.5,-0.5,0) C(0,5.5,0) · sides at midpoints + 1.2 outward
parabola: Formula y=6.2 · Focus(2,2,0) Vertex(2,0.3,0) Directrix(-5.5,-1.5,0) Axis(2,3.5,0)
optics: Formula y=6.0 · Incident(-5.5,5,0) Normal(2,3.5,0) Reflected(5.5,5,0) ∠i(-1.5,1.5,0) ∠r(1.5,1.5,0)
circuit: Formula y=6.0 · Battery(-7,2.5,0) alternating top/bottom for components
orbital: Formula y=7 · Sun(0,2,0) planets at orbit edges staggered angles
wave: Formula y=5.8 · Speaker(-6.5,2,0) Compression(0,4,0) Rarefaction(3.5,4,0)
mechanics: Formula y=6.5 · Applied(5.5,0.5,0) Normal(0.5,4,0) Friction(-5.5,0.5,0) Weight(0.5,-3.5,0)
atomic: Nucleus(-0.5,0,0) orbits labeled at +1 unit from torus edge at staggered angles

Generate ALL fields: ncert_chapter, subject, difficulty, topic_en, topic_hi, scene_type,
background_color, camera_dist, camera_y, key_parts (with type field), ncert_facts,
formulas, controls, steps_en, steps_hi, concept_en, concept_hi, quiz.`;

/* ════════════════════════════════════════════════════════════════
   SYS_CODE — Stage 2 AI prompt
════════════════════════════════════════════════════════════════ */
const SYS_CODE = `You are a Three.js r128 expert writing NCERT educational 3D simulations.
You receive a scene plan JSON and write COMPLETE, WORKING Three.js JavaScript.

PRE-INJECTED GLOBALS (never redeclare):
  THREE, canvas, W, H, lang
  makeSprite(text, color, scale)           — pill label sprite
  makeFormula(text, scale)                 — amber formula box (bigger, bolder)
  makePulse(color)                         — glowing animated sphere
  movePulse(mesh, fromArr, toArr, t, speed)
  makeArrowMesh(from, to, color, headRatio) — returns Group, scene.add() directly
  makeArcLine(cx,cy,cz,radius,startDeg,endDeg,color,segments)
  makeLabelLine(text,color,labelPos,targetPos,scale) — sprite + thin stem line to target

ANTI-OVERLAP LABEL SYSTEM:
  Use EXACTLY these patterns — all positions are PLAIN NUMBERS:

  // Method 1: simple sprite
  var lbl = makeSprite("Name", "#ffdd00", 0.80);
  lbl.position.set(x, y, z);
  scene.add(lbl);

  // Method 2: label with pointer stem
  scene.add(makeLabelLine("Vertex A","#ffdd00", [-4.5,-0.5,0], [-3,0,0], 0.80));

  // Method 3: formula box (amber, always at y≥5.5)
  var fml = makeFormula("a² + b² = c²", 1.05);
  fml.position.set(0, 5.8, 0);
  scene.add(fml);

  RULES:
  - Minimum 1.5 world units between any two label positions
  - Formula sprites: y ≥ 5.5, centered at x=0
  - Component labels: offset 1.0-2.0 units from the mesh they describe
  - For each labeled component, also add a short annotation arrow:
      scene.add(makeArrowMesh([labelX-0.5, labelY-0.3, 0], [compX, compY, 0], 0xffdd00, 0.32))

ARROW RULES:
  - Every important part must have BOTH a label AND an arrow
  - Annotation arrows: makeArrowMesh, headRatio 0.28-0.35, length 0.6-1.5 units
  - Ray arrows (optics): THREE.ArrowHelper — longer, vivid (yellow incident, orange reflected)
  - Force arrows (mechanics): makeArrowMesh, min length 2.5 units, thick, bright
  - Orbit paths (orbital): TorusGeometry thin ring, no arrows needed

MANDATORY CODE STRUCTURE:

var scene = new THREE.Scene();
scene.background = new THREE.Color(0x070b14);
scene.fog = new THREE.FogExp2(0x070b14, 0.016);

var camera = new THREE.PerspectiveCamera(52, W/H, 0.1, 200);
camera.position.set(0, 5, 14);

var renderer = new THREE.WebGLRenderer({canvas:canvas, antialias:true});
renderer.setSize(W, H);
renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

var ambLight = new THREE.AmbientLight(0xffffff, 0.55); scene.add(ambLight);
var sunLight = new THREE.DirectionalLight(0xffffff, 1.0);
sunLight.position.set(8,12,6); sunLight.castShadow=true;
sunLight.shadow.mapSize.width=1024; sunLight.shadow.mapSize.height=1024;
scene.add(sunLight);
var fillLight = new THREE.PointLight(0x4488ff, 0.4, 30);
fillLight.position.set(-6,4,4); scene.add(fillLight);

var grid = new THREE.GridHelper(40,40,0x1a2a44,0x0f1a2e);
grid.position.y=-0.02; scene.add(grid);

// ── SCENE OBJECTS, LABELS, FORMULAS, ANNOTATION ARROWS ──

var simParams = { angle:45, speed:50 }; // fill with ALL control ids from plan
var autoRot = false;
window.addEventListener('message', function(e){
  if(!e.data) return;
  if(e.data.type==='toggleRot') autoRot=!autoRot;
  if(e.data.type==='resetCam'){camTheta=0.4;camPhi=0.35;camDist=14;}
  if(e.data.value!==undefined) simParams[e.data.type]=e.data.value;
});

var camTheta=0.4, camPhi=0.35, camDist=14, isDrag=false, pmx=0, pmy=0;
canvas.addEventListener('mousedown',function(e){isDrag=true;pmx=e.clientX;pmy=e.clientY;canvas.style.cursor='grabbing';});
window.addEventListener('mouseup',function(){isDrag=false;canvas.style.cursor='grab';});
window.addEventListener('mousemove',function(e){
  if(!isDrag)return;
  camTheta+=(e.clientX-pmx)*0.009;
  camPhi=Math.max(-1.1,Math.min(1.3,camPhi+(e.clientY-pmy)*0.009));
  pmx=e.clientX;pmy=e.clientY;
});
canvas.addEventListener('wheel',function(e){camDist=Math.max(3,Math.min(40,camDist+e.deltaY*0.02));e.preventDefault();},{passive:false});
canvas.style.cursor='grab';
function updateCam(){
  camera.position.x=camDist*Math.sin(camTheta)*Math.cos(camPhi);
  camera.position.y=camDist*Math.sin(camPhi)+1.5;
  camera.position.z=camDist*Math.cos(camTheta)*Math.cos(camPhi);
  camera.lookAt(0,1,0);
}
window.addEventListener('resize',function(){camera.aspect=window.innerWidth/window.innerHeight;camera.updateProjectionMatrix();renderer.setSize(window.innerWidth,window.innerHeight);});

var clock=new THREE.Clock();
function animate(){
  requestAnimationFrame(animate);
  var t=clock.getElapsedTime();
  var spd=(simParams.speed||50)/50;
  if(autoRot) camTheta+=0.005;
  updateCam();
  // ── ANIMATION CODE — use simParams.angle, spd etc ──
  renderer.render(scene,camera);
}
animate();

SCENE TYPE SPECIFICS:

PYTHAGOREAN:
  Right triangle vertices: (0,0,0), (4,0,0), (0,3,0)
  Face: THREE.Shape + ShapeGeometry, MeshStandardMaterial color 0x3d8bff opacity 0.18
  Edges: EdgesGeometry + LineSegments color 0x3d8bff
  Right-angle mark at origin: 2 line segments forming L, size 0.35, color 0xffffff
  3 colored squares:
    'a' side (base=4): BoxGeometry(4,4,0.08) at position (2,-2.5,0) color 0x3d8bff opacity 0.28
    'b' side (height=3): BoxGeometry(3,3,0.08) at position (-1.5,1.5,0) color 0x20d47e opacity 0.28
    'c' side (hyp=5): BoxGeometry(5,5,0.08) rotated atan(3/4) to align with hyp, positioned at midpoint, color 0xff8800 opacity 0.28
  Labels — all well-separated using makeLabelLine with stems:
    "a = 4" at (2.2,-0.6,0) → stem to (2,0,0) — midpoint of base
    "b = 3" at (-1.8,1.5,0) → stem to (0,1.5,0) — midpoint of height
    "c = 5" at (2.8,2.5,0) → stem to (2,1.5,0) — midpoint of hyp
    "a²=16" inside blue square at (2,-2.5,0.12) — makeSprite color #3d8bff
    "b²=9"  inside green square at (-1.5,1.5,0.12) — makeSprite color #20d47e
    "c²=25" inside orange square at (3.5,1.5,0.12) — makeSprite color #ff8800
  Formula: makeFormula("a² + b² = c²") at (0,5.8,0) scale 1.1
  Vertices A,B,C as small spheres SphereGeometry(0.12) at each corner
  Animate: squares opacity pulse Math.sin(t*1.5)*0.06+0.28

TRIGONOMETRY / UNIT CIRCLE:
  Unit circle (radius=3): TorusGeometry(3,0.04,8,128) color 0x3d8bff
  X axis: makeArrowMesh([-4.5,0,0],[4.5,0,0],0x4488ff,0.08) — axis arrow
  Y axis: makeArrowMesh([0,-4.5,0],[0,4.5,0],0x4488ff,0.08) — axis arrow
  Angle ray: Line from (0,0,0) to (3*cos(θ),3*sin(θ),0) — rebuilt in animate using simParams.angle
  Point on circle: SphereGeometry(0.18) emissive 0xffdd00 — position updated in animate
  Vertical drop (sin): dashed Line from point down to x-axis — rebuilt in animate
  Horizontal drop (cos): dashed Line from point to y-axis — rebuilt in animate
  Angle arc: makeArcLine(0,0,0,0.8,0,angle,0xffee00) — rebuilt in animate
  Labels (STATIC positions, well-separated):
    "sin θ" at (4.5, 1.8, 0) — right side
    "cos θ" at (1.5, -4.2, 0) — below
    "θ" at (0.9, 0.4, 0)
    "r = 1" at (1.6, 1.4, 0)
  Formulas (top, stacked):
    makeFormula("sin²θ + cos²θ = 1") at (0, 6.4, 0)
    makeFormula("tan θ = sin θ / cos θ") at (0, 5.4, 0)
  Annotation arrows pointing to current point on circle from "sin θ" and "cos θ" labels

PARABOLA:
  Curve: 120 pts x=-5..5 y=x*x/4, glowing Line color 0x3d8bff
  Focus: SphereGeometry(0.22) emissive 0xffdd00 at (0,1,0)
  Directrix: BoxGeometry(12,0.06,0.3) at y=-1, color 0xff8800
  Vertex: SphereGeometry(0.22) emissive 0x20d47e at (0,0,0)
  Axis: dashed vertical Line x=0 from y=-2 to y=5
  Labels using makeLabelLine:
    "Focus F(0,p)" at (2.2,1.8,0) → (0.15,1,0)
    "Vertex V" at (1.8,0.4,0) → (0.15,0.1,0)
    "Directrix y=-p" at (-5.5,-1.6,0)
    "Axis x=0" at (1.6,3.8,0) → (0.1,3,0)
  Formula: makeFormula("y² = 4px") at (0,6.2,0) scale 1.05
  Animated: pulse point moves along curve

OPTICS REFLECTION:
  Mirror: BoxGeometry(9,0.13,2.5) metalness 0.96 roughness 0.04 at y=0
  Hatch lines: 10 thin LineSegments below mirror, dark
  Incident ray: THREE.ArrowHelper(dir,origin,len,0xffdd00,0.45,0.18)
    from (-5,4,0) pointing toward (0,0,0)
  Normal: dashed Line from (0,-1.8,0) to (0,2.8,0) color 0x4488ff
  Reflected ray: THREE.ArrowHelper from (0,0,0) pointing toward (5,4,0)
    color 0xff8800, length 6
  Angle arcs: makeArcLine at origin, two arcs for ∠i and ∠r
  Labels (ALL well-separated, static positions):
    "Incident Ray" at (-5.8,5.2,0) makeSprite color #ffdd00
    "Normal" at (1.8,3.8,0) makeSprite color #4488ff
    "Reflected Ray" at (5.8,5.2,0) makeSprite color #ff8800
    "∠i" at (-1.3,1.4,0) makeSprite color #ffee88
    "∠r" at (1.3,1.4,0) makeSprite color #ffee88
    "Mirror" at (0,-0.7,0) makeSprite color #b0c8e8
  Formula: makeFormula("∠i = ∠r") at (0,6.2,0) scale 1.0
  In animate: update rays using simParams.angle (both incident and reflected)

CIRCUIT:
  Rectangle wire path: top y=2.8, bottom y=-2.8, left x=-5.5, right x=5.5
  Wires: CylinderGeometry(0.04,0.04,length) color 0x88aacc
  Battery left side: 2 BoxGeometry plates + label
  3 Resistors: zigzag on top wire, evenly spaced
  Bulb right side: SphereGeometry glowing
  Electron: makePulse(0xff8800) scale 0.5, movePulse around rectangle
  Labels (alternating top/bottom, well-spaced):
    Battery: (-7,4,0), R1: (-2.5,4,0), R2: (0,4,0), R3: (2.5,4,0), Bulb: (6.5,2,0)
  Formula: makeFormula("V = IR") at (0,6.2,0)

ATOMIC (Bohr):
  Nucleus: SphereGeometry(0.55) emissive bright glow
  3 orbital TorusGeometry at radii 1.8,3.0,4.2 — thin (tube 0.025)
  3 electrons SphereGeometry(0.14) orbiting each torus — animated
  Labels at outer edge of each torus + 1.2 units at angles 30°,150°,270°:
    "n=1" at (2.3,1.2,0), "n=2" at (-3.8,1.5,0), "n=3" at (0,-5.5,0)
  Nucleus label: makeLabelLine("Nucleus","#ff8800",[0,1.3,0],[0,0.5,0])
  Electron labels near each electron (dynamic position)
  Formula: makeFormula("E = -13.6/n² eV") at (0,6.5,0)

SOLAR SYSTEM:
  Sun: SphereGeometry(1.2) emissive orange at origin
  8 planets at radii 2.5,3.5,4.6,5.8,7.2,8.8,10.4,11.8
  Orbital rings: TorusGeometry thin
  Planet labels at outer side of orbit, staggered by 45° each
  In animate: planets orbit at different speeds, spd controls overall speed
  Formula: makeFormula("F = GMm/r²") at (0,7.2,0)

FORCES/MECHANICS:
  Block: BoxGeometry(2,1,1.5) MeshStandardMaterial at (0,0.5,0)
  Ground: BoxGeometry(14,0.15,4) at y=0
  Force arrows (makeArrowMesh), min length 2.5:
    Applied force: (0,0.5,0) → (3.5,0.5,0) color 0xff8800 — updates with simParams.angle
    Weight: (0,0.5,0) → (0,-2.8,0) color 0xff3d5a
    Normal: (0,1,0) → (0,3.8,0) color 0x20d47e
    Friction: (0,0.5,0) → (-3,0.5,0) color 0xb060ff
  Labels AT arrow tips + 0.5 unit past tip
  Formula: makeFormula("F = ma") at (0,6.5,0)

WAVE:
  Speaker mesh at x=-6.5
  32 particle spheres, y=sin(kx-wt)*amplitude, colored by displacement
  Amplitude dimension lines and labels
  Labels: "Compression" (0,4.2,0) "Rarefaction" (3.5,4.2,0) "λ" (1.5,3.2,0)
  Formula: makeFormula("v = f × λ") at (0,6.0,0)

GENERAL RULES:
- Use var ONLY, never let/const
- makeArrowMesh returns Group — scene.add(makeArrowMesh(...))
- movePulse args must be PLAIN ARRAYS [x,y,z]
- Every mesh where appropriate: castShadow=true, receiveShadow=true
- simParams keys must match control ids from the plan
- Return ONLY JavaScript — no markdown, no imports`;

/* ════════════════════════════════════════════════════════════════
   THREE.JS SIM CANVAS
════════════════════════════════════════════════════════════════ */
function SimCanvas({ code, lang, postRef, onError }) {
  const mountRef = useRef(null);
  const msgRef = useRef(null);
  if (postRef) postRef.current = (msg) => { if (msgRef.current) msgRef.current(msg); };

  useEffect(() => {
    if (!code || !mountRef.current) return;
    const mount = mountRef.current;
    while (mount.firstChild) mount.removeChild(mount.firstChild);
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'display:block;width:100%;height:100%;outline:none;cursor:grab';
    mount.appendChild(canvas);
    const W = mount.clientWidth || 900;
    const H = mount.clientHeight || 600;
    import('three').then((THREE) => {
      const helpers = buildHelpers(THREE);
      const handlers = [];
      const origAdd = window.addEventListener.bind(window);
      window.addEventListener = function(type, fn, opts) {
        if (type === 'message') { handlers.push(fn); return; }
        origAdd(type, fn, opts);
      };
      try {
        // eslint-disable-next-line no-new-func
        new Function(
          'THREE','canvas','W','H','lang',
          'makeSprite','makeFormula','makePulse','movePulse','makeArrowMesh','makeArcLine','makeLabelLine',
          code
        )(
          THREE,canvas,W,mount.clientHeight||600,lang,
          helpers.makeSprite,helpers.makeFormula,
          helpers.makePulse,helpers.movePulse,
          helpers.makeArrowMesh,helpers.makeArcLine,
          helpers.makeLabelLine
        );
      } catch (err) {
        window.addEventListener = origAdd;
        if (onError) onError(err.message);
        else {
          mount.innerHTML = `<div style="color:#ff3d5a;font-family:monospace;padding:28px;font-size:12px;line-height:1.9;height:100%;background:#070b14;overflow:auto">
            <b style="font-size:15px">⚠ Render Error</b><br/><br/>
            <span style="color:#ffb030">${err.message}</span>
            <pre style="color:#3a5878;font-size:10px;margin-top:12px;white-space:pre-wrap">${err.stack||''}</pre></div>`;
        }
        return;
      }
      window.addEventListener = origAdd;
      msgRef.current = (msg) => handlers.forEach(h => { try { h({data:msg}); } catch(e){} });
    });
    return () => { msgRef.current = null; };
  }, [code, lang]);

  return <div ref={mountRef} style={{ width:'100%', height:'100%', background:C.bg }} />;
}

/* ════════════════════════════════════════════════════════════════
   GLOBAL STYLES
════════════════════════════════════════════════════════════════ */
const GS = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;700&family=Plus+Jakarta+Sans:wght@300;400;500;600;700&display=swap');
    *,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
    html,body,#root{height:100%;}
    body{background:${C.bg};color:${C.text};font-family:${F.body};font-size:14px;overflow-x:hidden;}
    ::-webkit-scrollbar{width:5px;} ::-webkit-scrollbar-track{background:transparent;}
    ::-webkit-scrollbar-thumb{background:${C.border2};border-radius:10px;}
    @keyframes spin{to{transform:rotate(360deg);}}
    @keyframes slideUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
    @keyframes fadeIn{from{opacity:0}to{opacity:1}}
    @keyframes glowPulse{0%,100%{box-shadow:0 0 12px ${C.accentG}}50%{box-shadow:0 0 28px rgba(61,139,255,.4)}}
    @keyframes shimmer{0%,100%{opacity:.5}50%{opacity:1}}
    a{color:inherit;text-decoration:none;} button{font-family:${F.body};cursor:pointer;}
    textarea,input{font-family:${F.body};} canvas{outline:none;}
    h4{color:${C.accent2};margin-bottom:6px;font-size:13px;}
    p{margin-bottom:8px;font-size:12px;line-height:1.7;}
    ul,ol{padding-left:16px;font-size:12px;line-height:1.7;}
    b{color:${C.text};}
    input[type=range]{-webkit-appearance:none;width:100%;height:4px;border-radius:2px;background:${C.bg3};outline:none;}
    input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:14px;height:14px;border-radius:50%;cursor:pointer;box-shadow:0 0 6px ${C.glow};}
  `}</style>
);

/* ════════════════════════════════════════════════════════════════
   TOPBAR
════════════════════════════════════════════════════════════════ */
function TopBar() {
  return (
    <header style={{ position:'fixed',top:0,left:0,right:0,zIndex:200,height:54,display:'flex',alignItems:'center',justifyContent:'space-between',padding:'0 22px',background:'rgba(7,11,20,0.97)',backdropFilter:'blur(20px)',borderBottom:`1px solid ${C.border}` }}>
      <a href="#/" style={{ display:'flex',alignItems:'center',gap:10 }}>
        <div style={{ width:32,height:32,borderRadius:8,background:`linear-gradient(135deg,${C.accent},${C.teal})`,display:'flex',alignItems:'center',justifyContent:'center',boxShadow:`0 0 18px ${C.glow}` }}>
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
            <path d="M8 1L14.5 8L8 15L1.5 8Z" stroke="white" strokeWidth="1.8" fill="none"/>
            <circle cx="8" cy="8" r="2.5" fill="white"/>
          </svg>
        </div>
        <span style={{ fontFamily:F.display,fontSize:17,fontWeight:800,letterSpacing:'-0.03em' }}>
          Sim<span style={{ color:C.accent }}>Learn</span>
          <span style={{ fontSize:9,fontWeight:500,color:C.text3,letterSpacing:'0.06em',marginLeft:5,verticalAlign:'middle',fontFamily:F.mono }}>NCERT 3D</span>
        </span>
      </a>
      <nav style={{ display:'flex',alignItems:'center',gap:4 }}>
        {[['#/library','Library'],['#/new','+ Create']].map(([href,label]) => {
          const active = window.location.hash === href;
          return (
            <a key={href} href={href} style={{ padding:'6px 14px',borderRadius:7,background:active?C.accentG:'transparent',border:`1px solid ${active?C.border2:'transparent'}`,color:active?C.accent2:C.text2,fontSize:13,fontWeight:500,transition:'all .15s' }}
              onMouseEnter={e=>{ if(!active){e.currentTarget.style.background=C.accentG;e.currentTarget.style.color=C.text;}}}
              onMouseLeave={e=>{ if(!active){e.currentTarget.style.background='transparent';e.currentTarget.style.color=C.text2;}}}
            >{label}</a>
          );
        })}
      </nav>
    </header>
  );
}

/* ════════════════════════════════════════════════════════════════
   HOME PAGE — 2 curated groups, 4 topics each
════════════════════════════════════════════════════════════════ */
const TOPIC_GROUPS = [
  {
    group:'Mathematics',
    color:C.teal,
    icon:'∑',
    topics:[
      {icon:'△', title:'Triangle Properties',   sub:'Class 9', prompt:'triangle showing angle arcs at all three vertices side labels and area formula half base times height with labeled parts'},
      {icon:'⌒', title:'Parabola y²=4px',       sub:'Class 11', prompt:'parabola conic section showing focus directrix vertex axis of symmetry with animated point and formula y squared equals 4px labeled'},
     
    ],
  },
  {
    group:'Physics & Chemistry',
    color:C.accent,
    icon:'⚛',
    topics:[
      {icon:'🪞',title:'Reflection of Light',   sub:'Class 10', prompt:'Reflection of light is the bouncing back of light rays when they strike a surface, allowing us to see non-luminous objects. It follows two main laws: the angle of incidence equals the angle of reflection (i=r), and the incident ray, normal, and reflected ray all lie in the same plane'},
      {icon:'⚛', title:'Bohr Hydrogen Atom',    sub:'Class 9', prompt:'Bohr model hydrogen atom showing nucleus proton electron orbital paths three energy levels n1 n2 n3 with energy formula labeled'},
      {icon:'🪐',title:'Solar System',           sub:'Class 8', prompt:'solar system 8 planets orbiting sun with orbital path rings and planet labels at correct relative speeds gravitational force formula'},
    ],
  },
];

function HomePage() {
  const [recent, setRecent] = useState([]);
  useEffect(()=>{ api.getAll().then(d=>setRecent(d.slice(0,6))).catch(()=>{}); },[]);

  return (
    <div style={{ minHeight:'100vh', paddingTop:54 }}>
      {/* Hero */}
      <section style={{ maxWidth:1040,margin:'0 auto',padding:'64px 28px 44px',position:'relative' }}>
        <div style={{ position:'absolute',inset:0,opacity:0.015,backgroundImage:`radial-gradient(${C.text} 1px, transparent 1px)`,backgroundSize:'28px 28px',pointerEvents:'none' }}/>
        <div style={{ display:'inline-flex',alignItems:'center',gap:7,marginBottom:20,padding:'4px 12px',background:'rgba(61,139,255,0.07)',border:`1px solid ${C.border2}`,borderRadius:20 }}>
          <div style={{ width:5,height:5,borderRadius:'50%',background:C.accent,animation:'shimmer 2s infinite' }}/>
          <span style={{ fontFamily:F.mono,fontSize:10,color:C.accent,letterSpacing:'0.14em' }}>NCERT · 3D · CLASSES 6–12</span>
        </div>
        <h1 style={{ fontFamily:F.display,fontSize:'clamp(36px,5.5vw,62px)',fontWeight:900,lineHeight:1.05,letterSpacing:'-0.04em',marginBottom:18 }}>
          Visualise Every<br/>
          <span style={{ color:C.accent }}>NCERT Concept</span><br/>
          <span style={{ color:C.text2,fontWeight:300,fontSize:'0.72em' }}>in Interactive 3D.</span>
        </h1>
        <p style={{ color:C.text2,fontSize:15,lineHeight:1.8,maxWidth:460,marginBottom:30,fontWeight:300 }}>
          Type any science or maths topic. AI generates a fully labelled, 
          interactive 3D simulation — with formulas, pointer arrows, and live controls.
        </p>
        <div style={{ display:'flex',gap:10,flexWrap:'wrap',marginBottom:40 }}>
          <a href="#/new" style={{ padding:'12px 28px',background:C.accent,borderRadius:9,color:'#fff',fontFamily:F.display,fontWeight:700,fontSize:14,boxShadow:`0 0 28px rgba(61,139,255,.38)`,transition:'all .2s',display:'inline-flex',alignItems:'center',gap:8 }}
            onMouseEnter={e=>{e.currentTarget.style.transform='translateY(-2px)';e.currentTarget.style.boxShadow=`0 8px 36px rgba(61,139,255,.55)`;}}
            onMouseLeave={e=>{e.currentTarget.style.transform='none';e.currentTarget.style.boxShadow=`0 0 28px rgba(61,139,255,.38)`;}}
          >✦ Create Simulation</a>
          <a href="#/library" style={{ padding:'12px 22px',background:'transparent',border:`1px solid ${C.border2}`,borderRadius:9,color:C.text2,fontFamily:F.display,fontWeight:600,fontSize:14,transition:'all .2s' }}
            onMouseEnter={e=>{e.currentTarget.style.borderColor=C.accent;e.currentTarget.style.color=C.accent;}}
            onMouseLeave={e=>{e.currentTarget.style.borderColor=C.border2;e.currentTarget.style.color=C.text2;}}
          >Library →</a>
        </div>
        {/* Feature pills */}
       
      </section>

      {/* Recent */}
      {recent.length>0 && (
        <section style={{ maxWidth:1040,margin:'0 auto',padding:'0 28px 32px' }}>
          <SHead label="Recently Created"/>
          <div style={{ display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(248px,1fr))',gap:10 }}>
            {recent.map(s=><SimCard key={s.id} sim={s}/>)}
          </div>
        </section>
      )}

      {/* Topic groups */}
      <section style={{ maxWidth:1040,margin:'0 auto',padding:'0 28px 80px' }}>
        <SHead label="Quick Start — Click Any Topic to Generate"/>
        <div style={{ display:'flex',flexDirection:'column',gap:24 }}>
          {TOPIC_GROUPS.map(g=>(
            <div key={g.group}>
              <div style={{ display:'flex',alignItems:'center',gap:10,marginBottom:12 }}>
                <div style={{ width:28,height:28,borderRadius:7,background:`${g.color}18`,border:`1px solid ${g.color}44`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:14,color:g.color,fontWeight:800 }}>{g.icon}</div>
                <span style={{ fontFamily:F.display,fontSize:14,fontWeight:700,color:C.text }}>{g.group}</span>
                <div style={{ flex:1,height:1,background:`${g.color}33` }}/>
                <span style={{ fontFamily:F.mono,fontSize:9,color:g.color,opacity:0.7 }}>{g.topics.length} TOPICS</span>
              </div>
              <div style={{ display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(218px,1fr))',gap:8 }}>
                {g.topics.map((t,i)=><TopicBtn key={i} t={t} accentColor={g.color}/>)}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function TopicBtn({ t, accentColor }) {
  const [h,setH] = useState(false);
  const col = accentColor || C.accent;
  return (
    <button onMouseEnter={()=>setH(true)} onMouseLeave={()=>setH(false)}
      onClick={()=>{ nav('#/new'); setTimeout(()=>window.dispatchEvent(new CustomEvent('sl:pre',{detail:t.prompt})),80); }}
      style={{ padding:'14px 16px',background:h?`${col}0e`:C.bg2,border:`1px solid ${h?col:C.border}`,borderRadius:10,textAlign:'left',transition:'all .15s',cursor:'pointer',display:'flex',flexDirection:'column',gap:6 }}
    >
      <div style={{ display:'flex',justifyContent:'space-between',alignItems:'flex-start' }}>
        <span style={{ fontSize:22,lineHeight:1 }}>{t.icon}</span>
        <span style={{ fontFamily:F.mono,fontSize:9,color:h?col:C.text3,background:`${col}11`,padding:'2px 7px',borderRadius:3,border:`1px solid ${col}33`,transition:'color .15s' }}>{t.sub}</span>
      </div>
      <div style={{ fontFamily:F.display,fontSize:13,fontWeight:700,color:h?C.text:C.text,marginTop:2 }}>{t.title}</div>
      <div style={{ fontSize:10,color:h?col:C.text3,transition:'color .15s',display:'flex',alignItems:'center',gap:4 }}>
        <span style={{ fontSize:9 }}>→</span> tap to generate
      </div>
    </button>
  );
}

/* ════════════════════════════════════════════════════════════════
   NEW SIM PAGE
════════════════════════════════════════════════════════════════ */
function NewSimPage() {
  const [prompt,setPrompt] = useState('');
  const [lang,setLang] = useState('en');
  const [stage,setStage] = useState(null);
  const [stageMsg,setStageMsg] = useState('');
  const [errMsg,setErrMsg] = useState('');
  const textRef = useRef(null);

  useEffect(()=>{
    const h=(e)=>setPrompt(e.detail);
    window.addEventListener('sl:pre',h);
    if(textRef.current) textRef.current.focus();
    return()=>window.removeEventListener('sl:pre',h);
  },[]);

  const generate = useCallback(async()=>{
    if(stage&&stage!=='error') return;
    const p=prompt.trim(); if(!p) return;
    try{
      setErrMsg('');
      setStage(1); setStageMsg('Planning 3D scene, chapters & controls…');
      await new Promise(r=>setTimeout(r,500));
      setStage(2); setStageMsg('Generating Three.js with labels & formulas…');
      const sim = await api.generate(p, lang);
      nav(`#/sim/${sim.id}`);
      setStage(null);
    }catch(err){
      setStage('error');
      setErrMsg(err.message?.slice(0,200)||'Unknown error');
    }
  },[stage,prompt,lang]);

  useEffect(()=>{
    const h=(e)=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter')generate();};
    window.addEventListener('keydown',h);
    return()=>window.removeEventListener('keydown',h);
  },[generate]);

  const busy = stage && stage!=='error';
  const STAGES=[
    {n:1,label:'Scene Planning',desc:'Chapter · layout · label positions · controls JSON'},
    {n:2,label:'3D Code Generation',desc:'Three.js geometry · labels · formulas · arrows · quiz'},
  ];

  return (
    <div style={{ minHeight:'100vh',paddingTop:54,display:'flex',alignItems:'center',justifyContent:'center',padding:'68px 24px' }}>
      <div style={{ width:'100%',maxWidth:640,animation:'slideUp .35s ease' }}>
        <div style={{ fontFamily:F.mono,fontSize:10,color:C.accent,letterSpacing:'0.18em',marginBottom:10 }}>◆ NEW SIMULATION</div>
        <h2 style={{ fontFamily:F.display,fontSize:30,fontWeight:800,letterSpacing:'-0.03em',marginBottom:8 }}>What should we build?</h2>
        <p style={{ color:C.text2,fontSize:14,lineHeight:1.75,marginBottom:22,fontWeight:300 }}>
          Describe any NCERT topic — the AI creates a labelled 3D scene with formulas, 
          pointer arrows, and interactive angle/speed controls.
        </p>
        <div style={{ background:C.bg2,border:`1px solid ${busy?C.accent:C.border2}`,borderRadius:11,overflow:'hidden',marginBottom:10,transition:'border-color .25s' }}>
          <textarea ref={textRef} value={prompt} onChange={e=>setPrompt(e.target.value)} disabled={!!busy} rows={5}
            placeholder={'Examples:\n• Pythagoras theorem with colored area squares on each side\n• Sin/cos/tan on unit circle with rotating angle ray\n• Plane mirror reflection showing ∠i = ∠r\n• Parabola with focus and directrix labeled\n• Bohr hydrogen atom with electron orbits'}
            style={{ width:'100%',background:'transparent',border:'none',color:C.text,fontSize:14,padding:'16px 18px',resize:'none',outline:'none',lineHeight:1.75 }}
          />
          <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between',padding:'9px 14px',borderTop:`1px solid ${C.border}` }}>
            <div style={{ display:'flex',gap:5 }}>
              {[['en','English'],['hi','हिंदी']].map(([v,l])=>(
                <button key={v} onClick={()=>setLang(v)} style={{ padding:'3px 10px',borderRadius:5,background:lang===v?C.accentG:'transparent',border:`1px solid ${lang===v?C.accent:C.border}`,color:lang===v?C.accent2:C.text3,fontSize:12,fontWeight:500,transition:'all .15s' }}>{l}</button>
              ))}
            </div>
            <span style={{ fontSize:10,color:C.text3,fontFamily:F.mono }}>Ctrl+Enter</span>
          </div>
        </div>
        <button onClick={generate} disabled={!!busy||!prompt.trim()} style={{ width:'100%',padding:'13px 0',background:busy||!prompt.trim()?C.bg3:C.accent,border:`1px solid ${busy||!prompt.trim()?C.border:C.accent}`,borderRadius:9,color:busy||!prompt.trim()?C.text3:'#fff',fontFamily:F.display,fontSize:15,fontWeight:700,transition:'all .2s',display:'flex',alignItems:'center',justifyContent:'center',gap:10,boxShadow:busy||!prompt.trim()?'none':`0 0 22px rgba(61,139,255,.32)` }}>
          {busy?(<><div style={{ width:15,height:15,border:'2px solid rgba(255,255,255,.2)',borderTopColor:'#fff',borderRadius:'50%',animation:'spin .65s linear infinite' }}/>{stageMsg}</>):stage==='error'?'↺ Retry':'✦ Generate 3D Simulation'}
        </button>
        {stage==='error'&&(<div style={{ marginTop:10,padding:'11px 14px',background:'rgba(255,61,90,.07)',border:`1px solid rgba(255,61,90,.2)`,borderRadius:7,fontSize:12,color:'#ff8090',fontFamily:F.mono,lineHeight:1.6 }}>{errMsg}</div>)}
        {busy&&(
          <div style={{ marginTop:22,animation:'fadeIn .3s ease' }}>
            <div style={{ fontFamily:F.mono,fontSize:9,color:C.text3,letterSpacing:'0.12em',marginBottom:10 }}>PIPELINE</div>
            {STAGES.map(s=>{
              const done=typeof stage==='number'&&stage>s.n,active=stage===s.n;
              return(
                <div key={s.n} style={{ display:'flex',gap:12,padding:'10px 0',borderBottom:`1px solid ${C.border}`,opacity:done||active?1:0.28,transition:'opacity .3s' }}>
                  <div style={{ width:26,height:26,borderRadius:'50%',flexShrink:0,background:done?C.green:active?C.accent:C.bg3,border:`1px solid ${done?C.green:active?C.accent:C.border}`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:10,fontWeight:700,color:'#fff',animation:active?'glowPulse 1.5s infinite':'none',transition:'all .3s' }}>
                    {done?'✓':s.n}
                  </div>
                  <div>
                    <div style={{ fontFamily:F.display,fontSize:13,fontWeight:600,color:active?C.text:C.text2,marginBottom:2 }}>{s.label}</div>
                    <div style={{ fontSize:11,color:C.text3 }}>{s.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   SIM DETAIL PAGE
════════════════════════════════════════════════════════════════ */
function SimDetailPage({ id }) {
  const [sim,setSim]         = useState(null);
  const [notFound,setNF]     = useState(false);
  const [lang,setLang]       = useState('en');
  const [tab,setTab]         = useState('controls');
  const [panel,setPanel]     = useState(true);
  const [autoRot,setAutoRot] = useState(false);
  const [copied,setCopied]   = useState(false);
  const [quizAns,setQuizAns] = useState({});
  const [ctrlVals,setCtrlVals] = useState({});
  const [renderErr,setRenderErr] = useState(null);
  const [refreshKey,setRefreshKey] = useState(0);
  const postRef = useRef(null);

  useEffect(()=>{
    api.getOne(id)
      .then(d=>{
        setSim(d); setLang(d.lang||'en');
        const cv={}; (d.plan?.controls||[]).forEach(c=>{cv[c.id]=c.value;});
        setCtrlVals(cv);
      })
      .catch(()=>setNF(true));
  },[id]);

  const post = (msg)=>{ if(postRef.current) postRef.current(msg); };
  const shareUrl = `${location.origin}${location.pathname}#/sim/${id}`;
  const copyLink = ()=>{ navigator.clipboard.writeText(shareUrl).then(()=>{setCopied(true);setTimeout(()=>setCopied(false),2500);}); };
  const handleSlider = (cid,val)=>{ setCtrlVals(p=>({...p,[cid]:val})); post({type:cid,value:val}); };

  const handleRenderError = useCallback(async(errMsg)=>{
    setRenderErr('⟳ AI is auto-fixing the error…');
    try{
      const updated = await api.fix(id, errMsg);
      setSim(updated); setRenderErr(null); setRefreshKey(k=>k+1);
    }catch(e){
      setRenderErr('Fix failed: '+e.message?.slice(0,80));
    }
  },[id]);

  if(notFound) return(
    <div style={{ height:'100vh',display:'flex',alignItems:'center',justifyContent:'center',flexDirection:'column',gap:14,paddingTop:54 }}>
      <div style={{ fontFamily:F.display,fontSize:52,fontWeight:900,color:C.accent,opacity:.18 }}>404</div>
      <div style={{ color:C.text2 }}>Simulation not found</div>
      <a href="#/new" style={{ color:C.accent,fontFamily:F.mono,fontSize:12 }}>CREATE NEW →</a>
    </div>
  );
  if(!sim) return(
    <div style={{ height:'100vh',display:'flex',alignItems:'center',justifyContent:'center',paddingTop:54 }}>
      <div style={{ width:22,height:22,border:`2px solid ${C.border2}`,borderTopColor:C.accent,borderRadius:'50%',animation:'spin .65s linear infinite' }}/>
    </div>
  );

  const plan = sim.plan || {};
  const controls = plan.controls || [];
  const quiz = plan.quiz || [];

  return (
    <div style={{ height:'100vh',paddingTop:54,display:'flex',flexDirection:'column',overflow:'hidden' }}>
      {/* Toolbar */}
      <div style={{ height:46,display:'flex',alignItems:'center',justifyContent:'space-between',padding:'0 12px',background:C.bg1,borderBottom:`1px solid ${C.border}`,flexShrink:0,gap:6 }}>
        <div style={{ display:'flex',alignItems:'center',gap:8,minWidth:0,flex:1 }}>
          <a href="#/library" style={{ color:C.text3,fontSize:11,fontFamily:F.mono,flexShrink:0,padding:'4px 8px',borderRadius:5,border:`1px solid ${C.border}`,transition:'all .15s' }}
            onMouseEnter={e=>{e.currentTarget.style.borderColor=C.accent;e.currentTarget.style.color=C.accent;}}
            onMouseLeave={e=>{e.currentTarget.style.borderColor=C.border;e.currentTarget.style.color=C.text3;}}
          >←</a>
          <div style={{ fontFamily:F.display,fontSize:14,fontWeight:700,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap' }}>{plan.topic_en||sim.title}</div>
          {plan.difficulty&&<span style={{ flexShrink:0,padding:'2px 7px',background:C.bg3,border:`1px solid ${C.border}`,borderRadius:4,fontSize:9,color:C.teal,fontFamily:F.mono }}>{plan.difficulty}</span>}
        </div>
        <div style={{ display:'flex',gap:3,flexShrink:0 }}>
          <TB active={autoRot} onClick={()=>{setAutoRot(r=>!r);post({type:'toggleRot'});}}>⟳</TB>
          <TB onClick={()=>post({type:'resetCam'})}>⊕</TB>
          <TB onClick={()=>setRefreshKey(k=>k+1)}>↺</TB>
          <TB active={copied} onClick={copyLink}>{copied?'✓':'⎘'}</TB>
          <div style={{ width:1,background:C.border,margin:'0 4px' }}/>
          <TB active={panel} onClick={()=>setPanel(o=>!o)}>⊞</TB>
        </div>
      </div>

      {/* Body */}
      <div style={{ flex:1,display:'flex',overflow:'hidden',minHeight:0 }}>
        {/* Canvas */}
        <div style={{ flex:1,position:'relative',overflow:'hidden' }}>
          {renderErr&&(
            <div style={{ position:'absolute',top:12,left:'50%',transform:'translateX(-50%)',zIndex:10,padding:'8px 18px',background:'rgba(7,11,20,0.94)',border:`1px solid ${C.amber}`,borderRadius:7,fontSize:11,color:C.amber,fontFamily:F.mono,animation:'fadeIn .3s',whiteSpace:'nowrap' }}>
              {renderErr}
            </div>
          )}
          {sim.code&&(
            <SimCanvas key={`${id}-${refreshKey}`} code={sim.code} lang={lang} postRef={postRef} onError={handleRenderError}/>
          )}
          <div style={{ position:'absolute',bottom:0,left:0,right:0,height:28,background:'linear-gradient(transparent,rgba(7,11,20,.92))',display:'flex',alignItems:'flex-end',padding:'0 14px 6px',justifyContent:'space-between',fontSize:10,color:C.text3,fontFamily:F.mono,pointerEvents:'none' }}>
            <span>Three.js r128 · WebGL · {plan.ncert_chapter?.slice(0,42)||'NCERT 3D'}</span>
            <span>Drag orbit · Scroll zoom</span>
          </div>
        </div>

        {/* Right Panel — 320px */}
        {panel&&(
          <div style={{ width:320,flexShrink:0,background:C.bg1,borderLeft:`1px solid ${C.border}`,display:'flex',flexDirection:'column',overflow:'hidden',animation:'slideUp .2s ease' }}>
            {/* Tab bar */}
            <div style={{ display:'flex',borderBottom:`1px solid ${C.border}`,flexShrink:0 }}>
              {[['controls','Controls'],['info','Info'],['steps','Steps'],['quiz','Quiz'],['code','Code']].map(([v,l])=>(
                <button key={v} onClick={()=>setTab(v)} style={{ flex:1,padding:'9px 1px',background:'transparent',border:'none',borderBottom:`2px solid ${tab===v?C.accent:'transparent'}`,color:tab===v?C.accent2:C.text3,fontFamily:F.body,fontSize:10,fontWeight:600,cursor:'pointer',transition:'all .15s' }}>{l}</button>
              ))}
            </div>
            {/* Lang row */}
            <div style={{ display:'flex',gap:5,padding:'7px 12px',borderBottom:`1px solid ${C.border}`,flexShrink:0,alignItems:'center' }}>
              {[['en','EN'],['hi','हि']].map(([v,l])=>(
                <button key={v} onClick={()=>setLang(v)} style={{ padding:'2px 9px',borderRadius:4,background:lang===v?C.accentG:'transparent',border:`1px solid ${lang===v?C.accent:C.border}`,color:lang===v?C.accent2:C.text3,fontSize:11,fontWeight:500,transition:'all .15s' }}>{l}</button>
              ))}
              <span style={{ marginLeft:'auto',fontSize:9,color:C.text3,fontFamily:F.mono }}>#{id.slice(0,8)}</span>
            </div>
            {/* Content */}
            <div style={{ flex:1,overflowY:'auto',padding:12 }}>
              {tab==='controls'&&<ControlsTab plan={plan} lang={lang} controls={controls} ctrlVals={ctrlVals} onSlider={handleSlider} post={post} autoRot={autoRot} setAutoRot={setAutoRot} onRefresh={()=>setRefreshKey(k=>k+1)} shareUrl={shareUrl} copied={copied} copyLink={copyLink}/>}
              {tab==='info'    &&<InfoTab plan={plan} lang={lang}/>}
              {tab==='steps'   &&<StepsTab steps={(lang==='hi'?plan.steps_hi:plan.steps_en)||[]}/>}
              {tab==='quiz'    &&<QuizTab quiz={quiz} quizAns={quizAns} setQuizAns={setQuizAns}/>}
              {tab==='code'    &&<CodeTab sim={sim}/>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   CONTROLS TAB
════════════════════════════════════════════════════════════════ */
function ControlsTab({ plan, lang, controls, ctrlVals, onSlider, post, autoRot, setAutoRot, onRefresh, shareUrl, copied, copyLink }) {
  const byType = (type) => controls.filter(c=>c.type===type);
  const angleC  = byType('angle');
  const speedC  = byType('speed');
  const scaleC  = byType('scale');
  const paramC  = controls.filter(c=>!['angle','speed','scale'].includes(c.type));

  const COLORS = { angle:C.teal, speed:C.green, scale:C.purple, param:C.accent };

  const SliderGroup = ({ label, icon, items, type }) => {
    if(!items.length) return null;
    const col = COLORS[type]||C.accent;
    return (
      <div style={{ marginBottom:14 }}>
        <div style={{ display:'flex',alignItems:'center',gap:6,marginBottom:8,padding:'4px 0',borderBottom:`1px solid ${col}22` }}>
          <span style={{ fontSize:12 }}>{icon}</span>
          <span style={{ fontFamily:F.mono,fontSize:9,color:col,letterSpacing:'0.12em',fontWeight:700 }}>{label}</span>
        </div>
        {items.map(c=>{
          const val = ctrlVals[c.id]??c.value;
          const displayVal = typeof val==='number' ? (c.unit==='°'?Math.round(val):val.toFixed(val>=10?1:2)) : val;
          return (
            <div key={c.id} style={{ padding:'9px 10px',background:C.bg2,border:`1px solid ${C.border}`,borderRadius:7,marginBottom:6 }}>
              <div style={{ display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:7 }}>
                <span style={{ fontSize:12,color:C.text,fontWeight:500,lineHeight:1.2 }}>{lang==='hi'&&c.label_hi?c.label_hi:c.label_en}</span>
                <span style={{ fontFamily:F.mono,fontSize:12,color:col,background:`${col}14`,padding:'2px 8px',borderRadius:4,border:`1px solid ${col}33`,minWidth:40,textAlign:'center' }}>
                  {displayVal}{c.unit}
                </span>
              </div>
              <input type="range" min={c.min} max={c.max} step={(c.max-c.min)/200} value={val}
                style={{ width:'100%',accentColor:col,background:`linear-gradient(to right,${col} ${((val-c.min)/(c.max-c.min))*100}%,${C.bg3} 0%)` }}
                onChange={e=>onSlider(c.id,parseFloat(e.target.value))}
              />
              {c.effect&&<div style={{ fontSize:10,color:C.text3,marginTop:4,lineHeight:1.4,fontStyle:'italic' }}>{c.effect}</div>}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div>
      {/* Header card */}
      <div style={{ padding:'10px 12px',background:C.bg2,border:`1px solid ${C.border}`,borderRadius:8,marginBottom:14 }}>
        <div style={{ fontFamily:F.display,fontSize:13,fontWeight:700,marginBottom:3,lineHeight:1.3 }}>{plan.topic_en||'Simulation'}</div>
        <div style={{ fontSize:10,color:C.accent,fontFamily:F.mono,marginBottom:plan.formulas?.length?8:0 }}>{plan.ncert_chapter||''}</div>
        {plan.formulas?.length>0&&(
          <div style={{ display:'flex',flexWrap:'wrap',gap:4 }}>
            {plan.formulas.map((f,i)=>(
              <span key={i} style={{ fontFamily:F.mono,fontSize:10,color:C.amber,background:'rgba(255,176,48,0.08)',border:'1px solid rgba(255,176,48,0.22)',borderRadius:4,padding:'2px 7px',lineHeight:1.4 }}>{f}</span>
            ))}
          </div>
        )}
      </div>

      {controls.length===0&&(
        <div style={{ padding:'14px 12px',background:C.bg2,border:`1px solid ${C.border}`,borderRadius:7,marginBottom:14,textAlign:'center' }}>
          <div style={{ fontSize:11,color:C.text3,lineHeight:1.7 }}>No sliders for this topic.<br/>Drag to orbit · Scroll to zoom.</div>
        </div>
      )}

      <SliderGroup label="ANGLE / ROTATION" icon="🔄" items={angleC} type="angle"/>
     
      <SliderGroup label="SCALE / SIZE"     icon="⊕" items={scaleC} type="scale"/>
     

      {/* Camera & actions */}
      <div style={{ marginBottom:14 }}>
        <div style={{ fontFamily:F.mono,fontSize:9,color:C.text3,letterSpacing:'0.12em',marginBottom:8,padding:'4px 0',borderBottom:`1px solid ${C.border}` }}>CAMERA & SCENE</div>
        <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:6 }}>
          {[
            [autoRot?'⟳ Stop Spin':'⟳ Auto Spin', ()=>{ setAutoRot(r=>!r); post({type:'toggleRot'}); }, autoRot?C.accent:null],
            ['⊕ Reset View', ()=>post({type:'resetCam'}), null],
            ['↺ Reload 3D', onRefresh, null],
            [copied?'✓ Copied!':'⎘ Copy Link', copyLink, copied?C.green:null],
          ].map(([lbl,fn,col],i)=>(
            <button key={i} onClick={fn} style={{ padding:'8px 4px',background:col?`${col}14`:C.bg2,border:`1px solid ${col||C.border}`,borderRadius:6,color:col||C.text2,fontSize:11,fontWeight:500,cursor:'pointer',transition:'all .15s',textAlign:'center' }}
              onMouseEnter={e=>{if(!col){e.currentTarget.style.borderColor=C.border2;e.currentTarget.style.color=C.text;}}}
              onMouseLeave={e=>{if(!col){e.currentTarget.style.borderColor=C.border;e.currentTarget.style.color=C.text2;}}}
            >{lbl}</button>
          ))}
        </div>
      </div>

     
    </div>
  );
}

/* ── INFO TAB ── */
function InfoTab({ plan, lang }) {
  return (
    <>
      {(lang==='hi'?plan.concept_hi:plan.concept_en)&&(
        <div style={{ background:C.bg2,border:`1px solid ${C.border}`,borderRadius:7,padding:'11px 13px',marginBottom:11,fontSize:12,color:C.text2,lineHeight:1.8 }}
          dangerouslySetInnerHTML={{__html:lang==='hi'?plan.concept_hi:plan.concept_en}}/>
      )}
      {plan.ncert_facts?.length>0&&(
        <div style={{ marginBottom:12 }}>
          <PL>NCERT FACTS</PL>
          {plan.ncert_facts.map((f,i)=>(
            <div key={i} style={{ display:'flex',gap:8,padding:'6px 0',borderBottom:`1px solid ${C.border}` }}>
              <span style={{ color:C.accent,fontSize:11,flexShrink:0,marginTop:1 }}>◆</span>
              <span style={{ fontSize:11,color:C.text2,lineHeight:1.6 }}>{f}</span>
            </div>
          ))}
        </div>
      )}
      {plan.formulas?.length>0&&(
        <div style={{ marginBottom:12 }}>
          <PL>FORMULAS</PL>
          {plan.formulas.map((f,i)=>(
            <div key={i} style={{ padding:'7px 10px',background:'rgba(255,176,48,0.06)',border:'1px solid rgba(255,176,48,0.2)',borderRadius:6,fontFamily:F.mono,fontSize:11,color:C.amber,marginBottom:5 }}>{f}</div>
          ))}
        </div>
      )}
    </>
  );
}

/* ── STEPS TAB ── */
function StepsTab({ steps }) {
  const [a,setA]=useState(0);
  if(!steps.length)return<div style={{color:C.text3,fontSize:12,padding:'16px 0'}}>No steps available.</div>;
  return(
    <div>{steps.map((s,i)=>(
      <div key={i} onClick={()=>setA(i)} style={{ display:'flex',gap:9,padding:'10px 0',borderBottom:`1px solid ${C.border}`,cursor:'pointer' }}>
        <div style={{ width:21,height:21,borderRadius:'50%',flexShrink:0,background:a===i?C.accent:C.bg3,border:`1px solid ${a===i?C.accent:C.border}`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:9,fontWeight:700,color:a===i?'#fff':C.text3,transition:'all .15s' }}>{i+1}</div>
        <div style={{ fontSize:12,color:a===i?C.text:C.text2,lineHeight:1.65,paddingTop:2 }}>{s}</div>
      </div>
    ))}</div>
  );
}

/* ── QUIZ TAB ── */
function QuizTab({ quiz, quizAns, setQuizAns }) {
  if(!quiz.length)return<div style={{color:C.text3,fontSize:12,padding:'16px 0'}}>No quiz questions.</div>;
  return(
    <div style={{ display:'flex',flexDirection:'column',gap:14 }}>
      {quiz.map((q,qi)=>{
        const answered=quizAns[qi]!==undefined,correct=answered&&quizAns[qi]===q.ans;
        return(
          <div key={qi} style={{ background:C.bg2,border:`1px solid ${C.border}`,borderRadius:7,padding:'11px 13px' }}>
            <div style={{ fontSize:12,fontWeight:600,color:C.text,marginBottom:9,lineHeight:1.5 }}>Q{qi+1}. {q.q}</div>
            <div style={{ display:'flex',flexDirection:'column',gap:4 }}>
              {q.opts.map((opt,oi)=>{
                const sel=quizAns[qi]===oi,isCorr=oi===q.ans;
                let bg=C.bg3,bdr=C.border,col=C.text2;
                if(answered){if(isCorr){bg='rgba(32,212,126,.1)';bdr=C.green;col=C.green;}else if(sel){bg='rgba(255,61,90,.1)';bdr=C.red;col=C.red;}}
                return(<button key={oi} disabled={answered} onClick={()=>setQuizAns(a=>({...a,[qi]:oi}))} style={{ padding:'6px 9px',background:bg,border:`1px solid ${bdr}`,borderRadius:5,color:col,fontSize:11,textAlign:'left',cursor:answered?'default':'pointer',transition:'all .15s' }}>{String.fromCharCode(65+oi)}. {opt}</button>);
              })}
            </div>
            {answered&&<div style={{ marginTop:7,fontSize:11,color:correct?C.green:'#ff8090',lineHeight:1.5 }}>{correct?'✓ Correct! ':'✗ '}{q.exp}</div>}
          </div>
        );
      })}
    </div>
  );
}

/* ── CODE TAB ── */
function CodeTab({ sim }) {
  const [v,setV]=useState('code'),[cp,setCp]=useState(false);
  const text=v==='code'?sim.code||'':JSON.stringify(sim.plan,null,2);
  const copy=()=>{navigator.clipboard.writeText(text).then(()=>{setCp(true);setTimeout(()=>setCp(false),2000);});};
  return(
    <>
      <div style={{ display:'flex',gap:4,marginBottom:8 }}>
        {[['code','Code'],['plan','JSON Plan']].map(([val,l])=>(
          <button key={val} onClick={()=>setV(val)} style={{ padding:'3px 10px',borderRadius:4,border:`1px solid ${v===val?C.accent:C.border}`,background:v===val?C.accentG:'transparent',color:v===val?C.accent2:C.text3,fontSize:10,fontFamily:F.mono,cursor:'pointer',transition:'all .15s' }}>{l}</button>
        ))}
      </div>
      <pre style={{ background:C.bg,border:`1px solid ${C.border}`,borderRadius:6,padding:9,fontSize:10,color:v==='code'?'#88bbff':'#88e8b0',lineHeight:1.65,maxHeight:390,overflowY:'auto',whiteSpace:'pre-wrap',wordBreak:'break-all',fontFamily:F.mono }}>{text}</pre>
      <button onClick={copy} style={{ width:'100%',marginTop:6,padding:'6px 0',borderRadius:5,background:'transparent',border:`1px solid ${cp?C.green:C.border}`,color:cp?C.green:C.text3,fontFamily:F.mono,fontSize:10,cursor:'pointer',transition:'all .15s' }}>{cp?'✓ Copied':'Copy Code'}</button>
    </>
  );
}

/* ════════════════════════════════════════════════════════════════
   LIBRARY
════════════════════════════════════════════════════════════════ */
function LibraryPage() {
  const [sims,setSims]=useState([]),[loading,setLoading]=useState(true);
  const [delId,setDelId]=useState(null),[filter,setFilter]=useState('All');
  useEffect(()=>{ api.getAll().then(d=>{setSims(d);setLoading(false);}).catch(()=>setLoading(false)); },[]);
  const subjects=['All',...new Set(sims.map(s=>s.plan?.subject).filter(Boolean))];
  const filtered=filter==='All'?sims:sims.filter(s=>s.plan?.subject===filter);
  const confirmDelete=async(id)=>{ await api.del(id).catch(()=>{}); setSims(p=>p.filter(s=>s.id!==id)); setDelId(null); };
  return(
    <div style={{ minHeight:'100vh',paddingTop:54 }}>
      <div style={{ maxWidth:1040,margin:'0 auto',padding:'36px 28px' }}>
        <div style={{ display:'flex',justifyContent:'space-between',alignItems:'flex-end',marginBottom:22,flexWrap:'wrap',gap:10 }}>
          <div>
            <div style={{ fontFamily:F.mono,fontSize:10,color:C.accent,letterSpacing:'0.15em',marginBottom:6 }}>YOUR SIMULATIONS</div>
            <h2 style={{ fontFamily:F.display,fontSize:28,fontWeight:800,letterSpacing:'-0.03em' }}>Library</h2>
          </div>
          <div style={{ display:'flex',gap:6,alignItems:'center',flexWrap:'wrap' }}>
            {subjects.map(s=>(<button key={s} onClick={()=>setFilter(s)} style={{ padding:'5px 11px',borderRadius:5,fontSize:11,background:filter===s?C.accentG:'transparent',border:`1px solid ${filter===s?C.accent:C.border}`,color:filter===s?C.accent2:C.text3,cursor:'pointer',transition:'all .15s' }}>{s}</button>))}
            <a href="#/new" style={{ padding:'7px 16px',background:C.accent,borderRadius:7,color:'#fff',fontFamily:F.display,fontWeight:700,fontSize:12 }}>+ New</a>
          </div>
        </div>
        {loading?(
          <div style={{ padding:'72px 0',textAlign:'center' }}><div style={{ width:22,height:22,border:`2px solid ${C.border2}`,borderTopColor:C.accent,borderRadius:'50%',animation:'spin .65s linear infinite',display:'inline-block' }}/></div>
        ):filtered.length===0?(
          <div style={{ padding:'72px 0',textAlign:'center',border:`1px dashed ${C.border}`,borderRadius:11 }}>
            <div style={{ fontSize:38,marginBottom:12 }}>🔬</div>
            <div style={{ fontFamily:F.display,fontSize:15,color:C.text2,marginBottom:8 }}>No simulations yet</div>
            <a href="#/new" style={{ color:C.accent,fontFamily:F.mono,fontSize:12 }}>CREATE FIRST →</a>
          </div>
        ):(
          <div style={{ display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(256px,1fr))',gap:10 }}>
            {filtered.map(s=><SimCard key={s.id} sim={s} onDelete={()=>setDelId(s.id)}/>)}
          </div>
        )}
      </div>
      {delId&&(
        <div style={{ position:'fixed',inset:0,background:'rgba(0,0,0,.8)',zIndex:300,display:'flex',alignItems:'center',justifyContent:'center' }}>
          <div style={{ background:C.bg2,border:`1px solid ${C.border2}`,borderRadius:11,padding:24,width:300 }}>
            <div style={{ fontFamily:F.display,fontWeight:700,fontSize:14,marginBottom:7 }}>Delete simulation?</div>
            <div style={{ fontSize:12,color:C.text2,marginBottom:18 }}>This cannot be undone.</div>
            <div style={{ display:'flex',gap:7 }}>
              <button onClick={()=>confirmDelete(delId)} style={{ flex:1,padding:'8px 0',background:C.red,border:'none',borderRadius:6,color:'#fff',fontFamily:F.display,fontWeight:700,fontSize:12,cursor:'pointer' }}>Delete</button>
              <button onClick={()=>setDelId(null)} style={{ padding:'8px 14px',background:'transparent',border:`1px solid ${C.border}`,borderRadius:6,color:C.text2,fontSize:12,cursor:'pointer' }}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   SHARED COMPONENTS
════════════════════════════════════════════════════════════════ */
function SimCard({ sim, onDelete }) {
  const [h,setH]=useState(false);
  const subjColor={'Mathematics':C.teal,'Physics':C.accent,'Chemistry':C.purple,'Astronomy':C.amber}[sim.plan?.subject]||C.accent;
  return(
    <div onMouseEnter={()=>setH(true)} onMouseLeave={()=>setH(false)} style={{ background:h?C.bg3:C.bg2,border:`1px solid ${h?subjColor:C.border}`,borderRadius:10,padding:'14px 16px',transition:'all .18s' }}>
      <div style={{ display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:7 }}>
        <span style={{ fontFamily:F.mono,fontSize:9,color:C.text3 }}>#{sim.id.slice(0,8)}</span>
        <div style={{ display:'flex',gap:4 }}>
          {sim.plan?.difficulty&&<span style={{ fontSize:9,fontFamily:F.mono,color:subjColor,background:`${subjColor}14`,padding:'1px 5px',borderRadius:3,border:`1px solid ${subjColor}33` }}>{sim.plan.difficulty}</span>}
          {sim.plan?.subject&&<span style={{ fontSize:9,fontFamily:F.mono,color:C.text3,background:C.bg,padding:'1px 5px',borderRadius:3,border:`1px solid ${C.border}` }}>{sim.plan.subject}</span>}
        </div>
      </div>
      <div style={{ fontFamily:F.display,fontSize:14,fontWeight:700,marginBottom:5,lineHeight:1.3 }}>{sim.title||'Untitled'}</div>
      {sim.plan?.ncert_chapter&&<div style={{ fontSize:10,color:subjColor,marginBottom:5,fontFamily:F.mono,opacity:0.8 }}>{sim.plan.ncert_chapter?.split('—')[0]?.trim()?.slice(0,44)}</div>}
      <div style={{ fontSize:11,color:C.text3,marginBottom:13,lineHeight:1.5 }}>{sim.prompt?.slice(0,65)}…</div>
      <div style={{ display:'flex',justifyContent:'space-between',alignItems:'center' }}>
        <span style={{ fontSize:10,color:C.text3,fontFamily:F.mono }}>{new Date(sim.createdAt).toLocaleDateString()}</span>
        <div style={{ display:'flex',gap:4 }}>
          {onDelete&&(<button onClick={e=>{e.stopPropagation();onDelete();}} style={{ padding:'3px 7px',background:'transparent',border:`1px solid ${C.border}`,borderRadius:4,color:C.text3,fontSize:10,cursor:'pointer' }}
            onMouseEnter={e=>{e.currentTarget.style.borderColor=C.red;e.currentTarget.style.color=C.red;}}
            onMouseLeave={e=>{e.currentTarget.style.borderColor=C.border;e.currentTarget.style.color=C.text3;}}>Del</button>)}
          <a href={`#/sim/${sim.id}`} style={{ padding:'3px 10px',borderRadius:4,background:h?`${subjColor}18`:'transparent',border:`1px solid ${h?subjColor:C.border}`,color:h?subjColor:C.text2,fontSize:10,fontWeight:500,transition:'all .15s' }}>Open →</a>
        </div>
      </div>
    </div>
  );
}
function SHead({ label }){ return(<div style={{ display:'flex',alignItems:'center',gap:9,marginBottom:14 }}><div style={{ width:3,height:13,borderRadius:2,background:C.accent }}/><span style={{ fontFamily:F.mono,fontSize:9,color:C.text3,letterSpacing:'0.12em' }}>{label.toUpperCase()}</span><div style={{ flex:1,height:1,background:C.border }}/></div>);}
function PL({ children }){ return <div style={{ fontFamily:F.mono,fontSize:9,color:C.text3,letterSpacing:'0.12em',marginBottom:7 }}>{children}</div>; }
function TB({ children,onClick,active }){
  return(
    <button onClick={onClick} style={{ width:30,height:30,display:'flex',alignItems:'center',justifyContent:'center',background:active?C.accentG:'transparent',border:`1px solid ${active?C.accent:C.border}`,borderRadius:6,color:active?C.accent2:C.text3,fontSize:12,cursor:'pointer',transition:'all .15s' }}
      onMouseEnter={e=>{if(!active){e.currentTarget.style.borderColor=C.border2;e.currentTarget.style.color=C.text;}}}
      onMouseLeave={e=>{if(!active){e.currentTarget.style.borderColor=C.border;e.currentTarget.style.color=C.text3;}}}
    >{children}</button>
  );
}

/* ════════════════════════════════════════════════════════════════
   ROOT APP
════════════════════════════════════════════════════════════════ */
export default function App() {
  const route = useRouter();
  return (
    <>
      <GS/>
      <TopBar/>
      {route.page==='home'    && <HomePage/>}
      {route.page==='new'     && <NewSimPage/>}
      {route.page==='library' && <LibraryPage/>}
      {route.page==='sim'     && <SimDetailPage id={route.id}/>}
    </>
  );
}