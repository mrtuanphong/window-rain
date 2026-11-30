{
const cv=document.getElementById('c'),ctx=cv.getContext('2d');
const DPR=Math.min(window.devicePixelRatio||1,1.5);
let W=0,H=0;
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const seeded=s=>()=>(s=s*16807%2147483647)/2147483647;

/* ---------- scenes: the built-in photo views ---------- */
const cover=(g,img,w,h)=>{const s=Math.max(w/img.naturalWidth,h/img.naturalHeight);g.drawImage(img,(w-img.naturalWidth*s)/2,(h-img.naturalHeight*s)/2,img.naturalWidth*s,img.naturalHeight*s)};
const photo=(name,src)=>{const img=new Image();img.src=src;
  const ready=img.decode?img.decode().catch(()=>{}):new Promise(r=>{img.onload=img.onerror=r});
  return {name,img,ready,draw(g,w,h){if(img.naturalWidth)cover(g,img,w,h);else{g.fillStyle='#0b1020';g.fillRect(0,0,w,h)}}}};
const SCENES=[
 photo('Village pond','assets/images/village.jpg'),
 photo('Lotus garden','assets/images/lotus.jpg'),
 photo('Village gate','assets/images/village-gate.jpg'),
];
let userImg=null;
function paint(idx,w,h){const c=mk(w,h),g=c.getContext('2d');
  if(idx==='user'&&userImg){const s=Math.max(w/userImg.width,h/userImg.height);g.drawImage(userImg,(w-userImg.width*s)/2,(h-userImg.height*s)/2,userImg.width*s,userImg.height*s)}
  else SCENES[idx].draw(g,w,h,seeded(97+idx*31));return c}
/* blur level 0 (sharp) .. 6 (very soft); each step halves resolution once more */
let blurLevel=4;try{const b=localStorage.getItem('wr-blur');if(b!==null&&+b>=0&&+b<=6)blurLevel=+b}catch(e){}
function blurOf(src){const w=src.width,h=src.height;let s=src;
  for(let i=1;i<=blurLevel;i++){const d=mk(Math.max(1,w>>i),Math.max(1,h>>i));d.getContext('2d').drawImage(s,0,0,d.width,d.height);s=d}
  const o=mk(w,h),g=o.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(s,0,0,w,h);g.fillStyle='rgba(4,8,18,.28)';g.fillRect(0,0,w,h);return o}

let cur=0,sharp,blur,prevBlur=null,fade=1,cycleStart=0;
/* WebGL raindrop-fx (refraction, merging, trails, mist); the 2D renderer below is the fallback */
const fxc=document.getElementById('fx');let fx=null,useFX=false,fxCur=null,fxTok=0;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function fxScene(idx,anim){const w=fxc.width,h=fxc.height,next=paint(idx,w,h),tok=++fxTok;
  if(anim&&fxCur&&fxCur.width===w){const mix=mk(w,h),g=mix.getContext('2d');
    for(let i=1;i<=8;i++){if(tok!==fxTok)return;g.globalAlpha=1;g.drawImage(fxCur,0,0);g.globalAlpha=i/8;g.drawImage(next,0,0);await fx.setBackground(mix);await wait(70)}}
  else await fx.setBackground(next);
  if(tok===fxTok)fxCur=next}
function applyRain(){if(!fx)return;const o=fx.options,k=rain*slow;
  const sz=Math.min(1,Math.max(.45,Math.min(innerWidth,innerHeight)/800)),area=Math.min(1,Math.max(.3,innerWidth*innerHeight/(1440*900)));
  o.spawnInterval=[(.5-.45*k)/area**.5,(.55-.45*k)/area**.5];o.dropletsPerSeconds=(150+1350*k)*area;
  o.spawnSize=[50*sz,(80+50*k)*sz];o.dropletSize=[10*sz,30*sz];o.trailDistance=[20*sz,30*sz]}
// the mist fogs most of the glass over time, so it must follow the blur level too; level 0 turns it off
const blurOpts=()=>({backgroundBlurSteps:Math.max(0,blurLevel-1),mistBlurStep:blurLevel,mist:blurLevel>0});
function applyBlur(){
  try{localStorage.setItem('wr-blur',String(blurLevel))}catch(e){}
  if(useFX){Object.assign(fx.options,blurOpts());if(fxCur)fx.setBackground(fxCur);return}
  if(sharp){blur=blurOf(sharp);prevBlur=null;fade=1}}
async function initFX(){
  if(typeof RaindropFX==='undefined')throw new Error('fx missing');
  fxc.hidden=false;fxc.width=innerWidth;fxc.height=innerHeight;
  fxCur=paint(cur,fxc.width,fxc.height);
  fx=new RaindropFX({canvas:fxc,background:fxCur,mistColor:[.02,.03,.05,1],mistTime:12,raindropLightPos:[-1,1,2,0],...blurOpts()});
  await fx.start();useFX=true;cv.hidden=true;applyRain()}
function load(idx,anim=true){
  cycleStart=performance.now();
  if(useFX){cur=idx;fxScene(idx,anim);markTiles();try{localStorage.setItem('wr-view',String(idx))}catch(e){}return}
  cur=idx;if(anim&&blur){prevBlur=blur;fade=0}sharp=paint(idx,W,H);blur=blurOf(sharp);markTiles();try{localStorage.setItem('wr-view',String(idx))}catch(e){}}

/* ---------- drops ---------- */
let small=[],big=[],rain=.6;
const S=()=>DPR;
const sprite=(()=>{const n=128,c=mk(n,n),g=c.getContext('2d'),m=n/2;
  let gr=g.createRadialGradient(m,m*1.15,m*.3,m,m,m);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(.75,'rgba(0,0,0,.18)');gr.addColorStop(1,'rgba(0,0,0,.55)');
  g.fillStyle=gr;g.beginPath();g.arc(m,m,m,0,7);g.fill();
  gr=g.createRadialGradient(m*.7,m*.6,0,m*.7,m*.6,m*.4);gr.addColorStop(0,'rgba(255,255,255,.7)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.beginPath();g.arc(m,m,m,0,7);g.fill();
  g.strokeStyle='rgba(255,255,255,.22)';g.lineWidth=3;g.beginPath();g.arc(m,m,m-3,.2*Math.PI,.8*Math.PI);g.stroke();return c})();
const lens=mk(1,1),lg=lens.getContext('2d');

function spawn(dt){const area=W*H/(1e6*S()*S());
  const n=rain*rain*area*dt*0.22;for(let i=0;i<n||Math.random()<n-i;i++){
    const r=(0.8+Math.random()**3*3.2)*S();small.push({x:Math.random()*W,y:Math.random()*H,r})}
  if(Math.random()<rain*area*dt*0.0016)big.push({x:Math.random()*W,y:Math.random()*H*.9,r:(4+Math.random()*4)*S(),vy:0,mv:false,t:0,lim:(6+Math.random()*4)*S()});
  const cap=area*1400*rain+200;if(small.length>cap)small.splice(0,small.length-cap)}

function step(dt){spawn(dt);
  for(const d of big){
    if(!d.mv){d.t+=dt;if(d.r>d.lim||d.t>40+Math.random()*4000*(1-rain))d.mv=true;continue}
    d.vy=Math.min(d.vy+dt*0.0009*d.r/S(),0.5*d.r/S());d.y+=d.vy*dt*S()*0.06;d.x+=(Math.random()-.5)*d.r*.08;
    d.trail=(d.trail||0)+d.vy*dt*S()*0.06;
    if(d.trail>d.r*1.6&&d.r>3*S()){d.trail=0;if(Math.random()<.7){small.push({x:d.x+(Math.random()-.5)*d.r*.4,y:d.y-d.r*1.2,r:d.r*(.15+Math.random()*.2)});d.r*=.985}}
    for(let i=small.length-1;i>=0;i--){const s=small[i],dx=s.x-d.x,dy=s.y-d.y;if(dx*dx+dy*dy<(d.r+s.r)**2){d.r=Math.min(Math.hypot(d.r,s.r*.6),14*S());small.splice(i,1)}}
  }
  for(let i=big.length-1;i>=0;i--){const a=big[i];if(a.y-a.r>H){big.splice(i,1);continue}
    for(let j=i-1;j>=0;j--){const b=big[j],dx=a.x-b.x,dy=a.y-b.y;if(dx*dx+dy*dy<((a.r+b.r)*.8)**2){const k=a.y>b.y?a:b,o=k===a?b:a;k.r=Math.min(Math.hypot(a.r,b.r),16*S());k.mv=k.mv||o.mv;k.vy=Math.max(a.vy,b.vy);big.splice(big.indexOf(o),1);if(k===b)break;else break}}}
}

function render(){
  ctx.globalAlpha=1;
  if(prevBlur&&fade<1){ctx.drawImage(prevBlur,0,0,W,H);ctx.globalAlpha=fade}
  ctx.drawImage(blur,0,0,W,H);ctx.globalAlpha=1;
  // small drops: mask the sharp view through them in one pass
  lg.globalCompositeOperation='source-over';lg.clearRect(0,0,W,H);lg.fillStyle='#fff';lg.beginPath();
  for(const s of small){lg.moveTo(s.x+s.r,s.y);lg.arc(s.x,s.y,s.r,0,6.283)}lg.fill();
  lg.globalCompositeOperation='source-in';lg.globalAlpha=.9;lg.drawImage(sharp,0,6*S(),W,H);lg.globalAlpha=1;
  ctx.drawImage(lens,0,0);
  ctx.globalAlpha=.55;for(const s of small)ctx.drawImage(sprite,s.x-s.r,s.y-s.r,s.r*2,s.r*2);ctx.globalAlpha=1;
  // big drops: each a tiny inverted lens of the view
  for(const d of big){const rx=d.r*.92,ry=d.r*(d.mv?1.12:1);
    ctx.save();ctx.beginPath();ctx.ellipse(d.x,d.y,rx,ry,0,0,6.283);ctx.clip();
    const k=d.r*6;ctx.translate(d.x,d.y);ctx.rotate(Math.PI);
    ctx.drawImage(sharp,Math.max(0,d.x-k),Math.max(0,d.y-k*1.2),k*2,k*2,-rx,-ry,rx*2,ry*2);ctx.restore();
    ctx.drawImage(sprite,d.x-rx,d.y-ry,rx*2,ry*2)}
}

let last=performance.now();
const slow=matchMedia('(prefers-reduced-motion: reduce)').matches?.35:1;
function frame(t){if(useFX)return;const dt=Math.min(50,t-last)*slow;last=t;
  if(fade<1){fade=Math.min(1,fade+dt/1400);if(fade===1)prevBlur=null}
  step(dt);render();requestAnimationFrame(frame)}

function resize(){
  if(useFX){fxc.width=innerWidth;fxc.height=innerHeight;fx.resize(innerWidth,innerHeight);fxScene(cur,false);applyRain();return}
  W=cv.width=Math.round(innerWidth*DPR);H=cv.height=Math.round(innerHeight*DPR);lens.width=W;lens.height=H;
  small=[];big=[];load(cur,false);for(let i=0;i<120;i++)spawn(16)}
let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(resize,150)});

/* ---------- scene picker ---------- */
const box=document.getElementById('scenes');
function buildTiles(){box.innerHTML='';
  const items=SCENES.map((s,i)=>[i,s.name]);if(userImg)items.push(['user','Your photo']);
  for(const [i,name] of items){const b=document.createElement('button');b.className='tile';b.dataset.i=i;b.setAttribute('aria-pressed','false');
    const c=paint(i,168,108);b.appendChild(c);b.setAttribute('aria-label',name);b.title=name;
    const pr=document.createElement('i');pr.className='prog';b.appendChild(pr);
    b.onclick=()=>load(i);box.appendChild(b)}
  const add=document.createElement('label');add.className='tile add';add.innerHTML='<input type="file" accept="image/*" id="file" aria-label="Add your own photo"><span aria-hidden="true">+</span>';add.title='Add your own photo';box.appendChild(add);
  const note=document.createElement('span');note.className='drop-note';note.innerHTML='or drop an image<br>to look through';box.appendChild(note);
  add.querySelector('input').onchange=e=>e.target.files[0]&&useFile(e.target.files[0]);markTiles()}
function markTiles(){box.querySelectorAll('.tile[data-i]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.i===String(cur))))}
function useFile(f){if(!f.type.startsWith('image/'))return;const url=URL.createObjectURL(f),im=new Image();
  im.onload=()=>{userImg=im;buildTiles();load('user')};im.src=url}

// while dragging a file, show the controls and highlight the upload tile + its note
const bar=document.querySelector('.bar');
addEventListener('dragover',e=>{e.preventDefault();wake();bar.classList.add('dragging')});
addEventListener('dragleave',e=>{if(!e.relatedTarget)bar.classList.remove('dragging')});
addEventListener('drop',e=>{e.preventDefault();bar.classList.remove('dragging');const f=e.dataTransfer.files[0];f&&useFile(f)});

/* ---------- rain sound, synthesised ---------- */
let ac=null,master,patterGain,playing=false,patterTimer;
function noiseBuf(sec,brown){const b=ac.createBuffer(1,ac.sampleRate*sec,ac.sampleRate),d=b.getChannelData(0);let l=0;
  for(let i=0;i<d.length;i++){const w=Math.random()*2-1;if(brown){l=(l+.02*w)/1.02;d[i]=l*3.5}else d[i]=w}return b}
let synth,recOK=false;
/* real recording, crossfaded into a seamless loop that plays forever */
async function loadRecording(){
  const raw=await (await fetch('assets/audio/rain.m4a')).arrayBuffer();const src=await ac.decodeAudioData(raw);
  const sr=src.sampleRate,X=Math.floor(sr*4),N=src.length-X,a=src.getChannelData(0);
  const loop=ac.createBuffer(1,N,sr),o=loop.getChannelData(0);
  for(let i=0;i<N;i++){if(i<X){const t=i/X;o[i]=a[i]*Math.sin(t*Math.PI/2)+a[N+i]*Math.cos(t*Math.PI/2)}else o[i]=a[i]}
  // two offset copies panned apart give a wide, non-repeating stereo bed
  [[-0.55,0],[0.55,N/sr/2]].forEach(([pan,off])=>{const s=ac.createBufferSource();s.buffer=loop;s.loop=true;
    const p=ac.createStereoPanner?ac.createStereoPanner():ac.createGain();if(p.pan)p.pan.value=pan;const g=ac.createGain();g.gain.value=.8;
    s.connect(p).connect(g).connect(master);s.start(0,off)});
  recOK=true;setGain()}
/* long 34-min track: streamed through an <audio> element (too long to decode into memory), looped */
let longEl=null;
function loadLong(){return new Promise((ok,fail)=>{const el=new Audio();el.src='assets/audio/rain-long.m4a';el.loop=true;el.preload='auto';
  el.oncanplay=()=>{el.oncanplay=null;longEl=el;const g=ac.createGain();g.gain.value=1;ac.createMediaElementSource(el).connect(g).connect(master);recOK=true;setGain();ok()};
  el.onerror=()=>fail(new Error('no long track'));el.load()})}
function startAudio(){try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
  ac=new (window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=0;master.connect(ac.destination);
  synth=ac.createGain();synth.gain.value=1;synth.connect(master);
  loadLong().catch(()=>loadRecording()).catch(()=>{recOK=false});
  const white=noiseBuf(4,false),brown=noiseBuf(4,true);
  const layer=(buf,type,f,q,gain)=>{const s=ac.createBufferSource();s.buffer=buf;s.loop=true;s.playbackRate.value=.9+Math.random()*.2;const fl=ac.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=ac.createGain();g.gain.value=gain;s.connect(fl).connect(g).connect(synth);s.start();return g};
  layer(brown,'lowpass',500,.5,.9);layer(white,'bandpass',1800,.4,.18);layer(white,'highpass',5000,.3,.05);
  const lfo=ac.createOscillator(),lg2=ac.createGain();lfo.frequency.value=.07;lg2.gain.value=.12;lfo.connect(lg2).connect(master.gain);lfo.start();
  patterGain=ac.createGain();patterGain.connect(synth);
  const tick=()=>{if(!playing)return;const n=1+Math.round(rain*4);for(let i=0;i<n;i++){const t=ac.currentTime+Math.random()*.12,s=ac.createBufferSource();s.buffer=white;
    const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=1500+Math.random()*5000;f.Q.value=6;const g=ac.createGain();
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.08*rain*Math.random(),t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+.05+Math.random()*.06);
    s.connect(f).connect(g).connect(patterGain);s.start(t,Math.random()*3,.15)}patterTimer=setTimeout(tick,60+Math.random()*90)};
  startAudio.tick=tick}
const playBtn=document.getElementById('play'),ico=document.getElementById('ico'),vol=document.getElementById('vol');
const setGain=()=>{if(!ac)return;if(longEl){if(playing)longEl.play().catch(()=>{});else longEl.pause()}master.gain.setTargetAtTime(playing?vol.value*(recOK?1:.5+rain*.6):0,ac.currentTime,.4);
  synth.gain.setTargetAtTime(recOK?Math.max(0,rain-.35)*.9:1,ac.currentTime,.6)};
playBtn.onclick=async()=>{try{if(!ac)startAudio();await ac.resume()}catch(e){}
  playing=!playing;setGain();ico.innerHTML=playing?'<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/>':'<path d="M8 5v14l11-7z"/>';
  playBtn.setAttribute('aria-label',playing?'Pause rain sound':'Play rain sound');clearTimeout(patterTimer);if(playing&&startAudio.tick)startAudio.tick()};
// fill ends under the thumb's centre (thumb is 34px wide)
const paintVol=()=>vol.style.setProperty('--v',`calc(17px + (100% - 34px) * ${vol.value})`);
vol.oninput=()=>{paintVol();setGain()};paintVol();
document.getElementById('volMin').onclick=()=>{vol.value=0;vol.oninput()};
document.getElementById('volMax').onclick=()=>{vol.value=1;vol.oninput()};

const blurEl=document.getElementById('blurLvl');blurEl.value=blurLevel;
blurEl.oninput=()=>{const v=+blurEl.value;if(v!==blurLevel){blurLevel=v;applyBlur()}};
const rainEl=document.getElementById('rain');rainEl.oninput=()=>{rain=+rainEl.value;setGain();applyRain()};

/* ---------- rotate, fullscreen, idle ---------- */
/* rotate views: next photo every CYCLE_MS; the active tile shows a progress bar */
const CYCLE_MS=30000,cycle=document.getElementById('cycle');
const pageFill=document.querySelector('#pagebar i');
cycle.onchange=()=>{cycleStart=performance.now();box.classList.toggle('cycling',cycle.checked);document.getElementById('ui').classList.toggle('cycling',cycle.checked)};
(function tickCycle(t){
  if(cycle.checked){let p=(t-cycleStart)/CYCLE_MS;
    if(p>=1){load(typeof cur==='number'?(cur+1)%SCENES.length:0);p=0}
    const w=(Math.max(0,p)*100)+'%',el=box.querySelector('.tile[aria-pressed=true] .prog');if(el)el.style.width=w;pageFill.style.width=w}
  requestAnimationFrame(tickCycle)})(performance.now());
if(!(document.fullscreenEnabled||document.webkitFullscreenEnabled))document.getElementById('fs').hidden=true;
document.getElementById('fs').onclick=()=>{try{const d=document,el=d.documentElement;
  if(d.fullscreenElement||d.webkitFullscreenElement)(d.exitFullscreen||d.webkitExitFullscreen).call(d);
  else (el.requestFullscreen||el.webkitRequestFullscreen).call(el)}catch(e){}};
const ui=document.getElementById('ui');let idle;
const wake=()=>{ui.classList.remove('idle');clearTimeout(idle);idle=setTimeout(()=>{if(playing)ui.classList.add('idle')},4000)};
['mousemove','pointerdown','keydown','touchstart'].forEach(e=>addEventListener(e,wake,{passive:true}));
// arrow keys: left/down lower the volume, up/right raise it (5% per press); sliders keep their own arrows
const VOL_KEYS={ArrowLeft:-1,ArrowDown:-1,ArrowUp:1,ArrowRight:1};
addEventListener('keydown',e=>{const d=VOL_KEYS[e.key];if(!d||e.metaKey||e.ctrlKey||e.altKey||e.target.tagName==='INPUT')return;
  e.preventDefault();vol.value=Math.min(1,Math.max(0,+vol.value+d*0.05));vol.oninput()});
addEventListener('keydown',e=>{if(e.code==='Space'&&e.target.tagName!=='INPUT'&&e.target.tagName!=='BUTTON'){e.preventDefault();playBtn.click()}});

// random view on every open, never the same as last time
{let last=-1;try{const v=localStorage.getItem('wr-view');if(v!==null)last=+v}catch(e){}
 const pool=SCENES.map((_,i)=>i).filter(i=>i!==last||SCENES.length===1);cur=pool[Math.floor(Math.random()*pool.length)]}
Promise.all(SCENES.map(s=>s.ready).filter(Boolean)).then(()=>{
  buildTiles();resize();requestAnimationFrame(frame);
  initFX().catch(()=>{useFX=false;fx=null;fxc.hidden=true;cv.hidden=false})});
}
