// Shared helpers: console-style terminal on a canvas, input, sound, storage, menus.
(function(){
const COLORS={7:'#bbb',8:'#777',9:'#69f',10:'#4f4',11:'#4ff',12:'#f55',13:'#f5f',14:'#ff5',15:'#fff'};

class Term{
  constructor(canvas,cols,rows){
    this.canvas=canvas;this.cols=cols;this.rows=rows;this.cw=14;this.chh=24;
    this.mq=matchMedia('(pointer:coarse),(max-width:700px)');
    this.layout();
    addEventListener('resize',()=>this.layout());
    addEventListener('orientationchange',()=>setTimeout(()=>this.layout(),200));
  }
  // Desktop: fixed 14x24 cells. Phones: stretch the cell height so the grid fills the
  // free area of the screen (fonts stay readable; only the row spacing changes).
  layout(){
    const c=this.canvas;let chh=24;
    const stage=c.closest('.stage');
    if(this.mq.matches&&stage&&stage.clientWidth>0){
      const cs=getComputedStyle(stage);
      const aw=stage.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight)-6;
      const ah=stage.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom)-6;
      if(aw>50&&ah>50)chh=Math.max(18,Math.min(48,(ah/aw)*(this.cols*this.cw)/this.rows));
    }
    this.chh=chh;
    const dpr=Math.min(window.devicePixelRatio||1,2);
    c.width=Math.round(this.cols*this.cw*dpr);c.height=Math.round(this.rows*chh*dpr);
    c.style.setProperty('--w',this.cols*this.cw+'px');
    c.style.aspectRatio=(this.cols*this.cw)+'/'+(this.rows*chh);
    this.ctx=c.getContext('2d');this.ctx.setTransform(dpr,0,0,dpr,0,0);
    this.ctx.font='bold '+Math.round(Math.min(20,chh*.85))+'px "Courier New",Consolas,monospace';
    this.ctx.textAlign='center';this.ctx.textBaseline='middle';
  }
  setSize(cols,rows){if(cols===this.cols&&rows===this.rows)return;this.cols=cols;this.rows=rows;this.layout()}
  // word-wrapped paragraph; returns the next free row
  wrap(x,y,text,width,c=10){
    let line='';
    for(const w of String(text).split(' ')){
      if((line+' '+w).trim().length>width){this.put(x,y++,line,c);line=w}else line=(line+' '+w).trim();
    }
    if(line)this.put(x,y++,line,c);
    return y;
  }
  clear(){this.ctx.fillStyle='#000';this.ctx.fillRect(0,0,this.cols*this.cw,this.rows*this.chh)}
  put(x,y,s,c=15){
    const g=this.ctx;g.fillStyle=COLORS[c]||c;s=String(s);
    for(let i=0;i<s.length;i++){if(s[i]!==' ')g.fillText(s[i],(x+i+.5)*this.cw,(y+.5)*this.chh+1)}
  }
  center(y,s,c=15){this.put(Math.floor((this.cols-String(s).length)/2),y,s,c)}
  lines(x,y,arr,c=10){arr.forEach((s,i)=>this.put(x,y+i,s,c))}
}

const Input={
  down:new Set(),handlers:[],
  norm(k){return k===' '?'Space':({w:'ArrowUp',s:'ArrowDown',a:'ArrowLeft',d:'ArrowRight',W:'ArrowUp',S:'ArrowDown',A:'ArrowLeft',D:'ArrowRight'}[k]||k)},
  press(k){if(!this.down.has(k)){this.down.add(k);Sound.unlock();this.handlers.forEach(h=>h(k))}},
  release(k){this.down.delete(k)},
  on(h){this.handlers.push(h)},
  held(k){return this.down.has(k)}
};
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  const k=Input.norm(e.key);
  if(k.startsWith('Arrow')||k==='Space'||k==='Enter'||k==='Escape')e.preventDefault();
  if(k==='m'||k==='M'){Sound.muted=!Sound.muted;return}
  Input.press(k);
});
addEventListener('keyup',e=>Input.release(Input.norm(e.key)));
addEventListener('blur',()=>Input.down.clear());
document.addEventListener('DOMContentLoaded',()=>{
  document.querySelectorAll('[data-key]').forEach(b=>{
    const k=b.dataset.key;
    b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture&&b.setPointerCapture(e.pointerId);Input.press(k)});
    ['pointerup','pointercancel','lostpointercapture'].forEach(ev=>b.addEventListener(ev,()=>Input.release(k)));
    b.addEventListener('contextmenu',e=>e.preventDefault());
  });
});

const Sound={
  ctx:null,muted:false,
  unlock(){if(!this.ctx){const A=window.AudioContext||window.webkitAudioContext;if(A)this.ctx=new A()}if(this.ctx&&this.ctx.state==='suspended')this.ctx.resume()},
  beep(freq=523,ms=80,type='square',vol=.04){
    if(this.muted||!this.ctx)return;
    const o=this.ctx.createOscillator(),g=this.ctx.createGain(),t=this.ctx.currentTime;
    o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+ms/1000);
    o.connect(g);g.connect(this.ctx.destination);o.start(t);o.stop(t+ms/1000);
  }
};

const Store={
  num(k){try{return parseInt(localStorage.getItem('nb.'+k))||0}catch(e){return 0}},
  set(k,v){try{localStorage.setItem('nb.'+k,String(v))}catch(e){}}
};

class Menu{
  constructor(items){this.items=items;this.sel=0}
  key(k){
    if(k==='ArrowDown'){this.sel=(this.sel+1)%this.items.length;Sound.beep(700,40);return -1}
    if(k==='ArrowUp'){this.sel=(this.sel+this.items.length-1)%this.items.length;Sound.beep(700,40);return -1}
    if(k==='Enter'||k==='Space'){Sound.beep(534,120);return this.sel}
    return -1;
  }
  hit(row){ // nearest item to a tapped row (forgiving touch target)
    if(this._y==null)return -1;
    const i=Math.round((row-this._y)/this._gap);
    return i>=-1&&i<=this.items.length?Math.max(0,Math.min(this.items.length-1,i)):-1;
  }
  draw(t,x,y,gap=1){this._y=y;this._gap=gap;this.items.forEach((s,i)=>{const on=i===this.sel;t.put(x,y+i*gap,(on?'* ':'  ')+s,on?14:7)})}
}

// Pointer/touch on the canvas: h.down(col,row) h.up() h.swipe('ArrowUp'...)
function bindCanvas(canvas,term,h){
  let sx=0,sy=0,id=null,moved=false,dc=null;
  const cell=e=>{const r=canvas.getBoundingClientRect();return [Math.floor((e.clientX-r.left)/r.width*term.cols),Math.floor((e.clientY-r.top)/r.height*term.rows)]};
  canvas.addEventListener('pointerdown',e=>{
    e.preventDefault();Sound.unlock();sx=e.clientX;sy=e.clientY;id=e.pointerId;moved=false;dc=cell(e);
    try{canvas.setPointerCapture(id)}catch(_){}
    if(h.down)h.down(...dc);
  });
  canvas.addEventListener('pointermove',e=>{
    if(id!==e.pointerId||!h.swipe)return;
    const dx=e.clientX-sx,dy=e.clientY-sy;
    if(Math.max(Math.abs(dx),Math.abs(dy))<22)return;
    moved=true;
    h.swipe(Math.abs(dx)>Math.abs(dy)?(dx>0?'ArrowRight':'ArrowLeft'):(dy>0?'ArrowDown':'ArrowUp'));
    sx=e.clientX;sy=e.clientY;
  });
  // h.tap fires on release, only if the finger did not swipe
  const end=(e,cancel)=>{if(id!==e.pointerId)return;id=null;if(h.up)h.up();if(!cancel&&!moved&&h.tap)h.tap(...dc)};
  canvas.addEventListener('pointerup',e=>end(e,false));canvas.addEventListener('pointercancel',e=>end(e,true));
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
}
// Shared tap behaviour for non-gameplay screens. Returns true if the tap was handled.
function tapScreen(g){ // g:{scene,menu,key,items:fn(menu)->void}
  if(g.scene==='menu'){const i=g.menu.hit(g.row);if(i>=0){g.menu.sel=i;g.key('Enter')}return true}
  if(g.scene==='over'){g.key('Enter');return true}
  if(g.scene!=='play'){g.key('Escape');return true}
  return false;
}

// ---- Tilt (gyro) steering -------------------------------------------------
// Readings are relative to a baseline taken when tilt is enabled / a game starts,
// and rotated to match the screen orientation. x: right is +, y: top-away ("forward") is +.
const Tilt={
  on:false,x:0,y:0,seen:false,_b:null,_raw:null,
  supported:'DeviceOrientationEvent' in window,
  _angle(){return (screen.orientation&&screen.orientation.angle)||window.orientation||0},
  _read(e){
    if(e.gamma==null||e.beta==null)return;
    this.seen=true;const g=e.gamma,b=e.beta;
    const a=((this._angle()%360)+360)%360;
    this._raw=a===90?{x:b,y:-g}:a===270?{x:-b,y:g}:a===180?{x:-g,y:-b}:{x:g,y:b};
    if(!this._b)this._b={...this._raw};
    this.x=this._raw.x-this._b.x;this.y=this._raw.y-this._b.y;
  },
  calibrate(){if(this._raw)this._b={...this._raw}},
  async enable(){
    if(!this.supported)return false;
    if(typeof DeviceOrientationEvent.requestPermission==='function'){
      try{if(await DeviceOrientationEvent.requestPermission()!=='granted')return false}catch(e){return false}
    }
    if(!this._h){this._h=e=>this._read(e);addEventListener('deviceorientation',this._h)}
    this.on=true;this._b=null;return true;
  },
  disable(){this.on=false;this.x=this.y=0},
  // Wire a pad button (#tilt) as an ON/OFF toggle.
  bindButton(btn){
    if(!btn)return;
    if(!this.supported){btn.style.display='none';return}
    const label=()=>{btn.textContent=this.on?'TILT: ON':'TILT';btn.classList.toggle('on',this.on)};
    btn.addEventListener('click',async()=>{
      Sound.unlock();
      if(this.on){this.disable();label();return}
      if(await this.enable()){
        label();this.seen=false;
        setTimeout(()=>{if(this.on&&!this.seen){this.disable();btn.textContent='NO TILT';setTimeout(label,1500)}},1500);
      }else{btn.textContent='DENIED';setTimeout(label,1500)}
    });
    label();
  }
};

// ---- Big-button overlay for menus / game-over on touch devices ---------------
function touchUI(canvas,g){
  const mq=matchMedia('(pointer:coarse),(max-width:700px)');
  const wrap=document.createElement('div');wrap.className='wrap';
  canvas.parentNode.insertBefore(wrap,canvas);wrap.appendChild(canvas);
  const ov=document.createElement('div');wrap.appendChild(ov);
  let cur=null;
  const mk=(txt,fn,cls,parent)=>{
    const b=document.createElement('button');b.textContent=txt;b.tabIndex=-1;if(cls)b.className=cls;
    b.addEventListener('mousedown',e=>e.preventDefault());
    b.addEventListener('pointerup',e=>{e.preventDefault();Sound.unlock();fn()});
    (parent||ov).appendChild(b);
  };
  const div=(cls,txt,parent)=>{const d=document.createElement('div');d.className=cls;if(txt!=null)d.textContent=txt;parent.appendChild(d);return d};
  return function sync(){
    const s=mq.matches?g.get():null;
    const id=s?s.kind+'|'+(s.title||'')+'|'+(s.lines||[]).join('/')+'|'+(s.menu?s.menu.items.join(','):''):'';
    if(id===cur)return;cur=id;ov.innerHTML='';
    ov.className='overlay'+(s?' '+s.kind:'');
    if(!s)return;
    if(s.kind==='menu'){
      if(s.title)div('ttl',s.title,ov);
      s.menu.items.forEach((t,i)=>mk(t,()=>{s.menu.sel=i;g.key('Enter')}));
    }else{ // game over card, centred over the frozen game
      const card=div('card',null,ov);
      div('ttl bad',s.title||'GAME OVER',card);
      (s.lines||[]).forEach(l=>div('ln',l,card));
      const row=div('row',null,card);
      mk('RETRY',()=>g.key('Enter'),'',row);mk('MENU',()=>g.key('Escape'),'alt',row);
    }
  };
}

function run(game){
  let last=performance.now();
  Input.on(k=>game.key&&game.key(k));
  (function frame(now){const dt=Math.min(100,now-last);last=now;game.update(dt);game.draw();if(game.sync)game.sync();requestAnimationFrame(frame)})(last);
}
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));

// Scrolling credits shared by every game
const DEVS=['The S.Brous','Sudipta Nath','Subhojoy Dey'];

document.addEventListener('DOMContentLoaded',()=>{
  const fs=document.getElementById('fs');
  if(!fs)return;
  if(!document.fullscreenEnabled){fs.style.display='none';return}
  fs.addEventListener('click',()=>{
    if(document.fullscreenElement)document.exitFullscreen();
    else document.documentElement.requestFullscreen({navigationUI:'hide'}).catch(()=>{});
  });
});
const isTouch=matchMedia('(pointer:coarse)').matches;
const mobile=matchMedia('(pointer:coarse),(max-width:700px)'); // same query the CSS uses

window.NB={mobile,isTouch,Tilt,touchUI,bindCanvas,tapScreen,Term,Input,Sound,Store,Menu,run,rnd,DEVS};
})();
