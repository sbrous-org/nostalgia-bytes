// Shared helpers: console-style terminal on a canvas, input, sound, storage, menus.
(function(){
const COLORS={7:'#bbb',8:'#777',9:'#69f',10:'#4f4',11:'#4ff',12:'#f55',13:'#f5f',14:'#ff5',15:'#fff'};

class Term{
  constructor(canvas,cols,rows){
    this.cols=cols;this.rows=rows;this.cw=14;this.chh=24;
    const dpr=Math.min(window.devicePixelRatio||1,2);
    canvas.width=cols*this.cw*dpr;canvas.height=rows*this.chh*dpr;
    canvas.style.setProperty('--w',cols*this.cw+'px');
    canvas.style.aspectRatio=cols*this.cw+'/'+rows*this.chh;
    this.ctx=canvas.getContext('2d');this.ctx.scale(dpr,dpr);
    this.ctx.font='bold 20px "Courier New",Consolas,monospace';
    this.ctx.textAlign='center';this.ctx.textBaseline='middle';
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
  let sx=0,sy=0,id=null;
  const cell=e=>{const r=canvas.getBoundingClientRect();return [Math.floor((e.clientX-r.left)/r.width*term.cols),Math.floor((e.clientY-r.top)/r.height*term.rows)]};
  canvas.addEventListener('pointerdown',e=>{
    e.preventDefault();Sound.unlock();sx=e.clientX;sy=e.clientY;id=e.pointerId;
    try{canvas.setPointerCapture(id)}catch(_){}
    if(h.down)h.down(...cell(e));
  });
  canvas.addEventListener('pointermove',e=>{
    if(id!==e.pointerId||!h.swipe)return;
    const dx=e.clientX-sx,dy=e.clientY-sy;
    if(Math.max(Math.abs(dx),Math.abs(dy))<22)return;
    h.swipe(Math.abs(dx)>Math.abs(dy)?(dx>0?'ArrowRight':'ArrowLeft'):(dy>0?'ArrowDown':'ArrowUp'));
    sx=e.clientX;sy=e.clientY;
  });
  const end=e=>{if(id!==e.pointerId)return;id=null;if(h.up)h.up()};
  canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
}
// Shared tap behaviour for non-gameplay screens. Returns true if the tap was handled.
function tapScreen(g){ // g:{scene,menu,key,items:fn(menu)->void}
  if(g.scene==='menu'){const i=g.menu.hit(g.row);if(i>=0){g.menu.sel=i;g.key('Enter')}return true}
  if(g.scene==='over'){g.key('Enter');return true}
  if(g.scene!=='play'){g.key('Escape');return true}
  return false;
}

function run(game){
  let last=performance.now();
  Input.on(k=>game.key&&game.key(k));
  (function frame(now){const dt=Math.min(100,now-last);last=now;game.update(dt);game.draw();requestAnimationFrame(frame)})(last);
}
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));

// Scrolling credits shared by every game
const DEVS=['The S.Brous','Sudipta Nath','Subhojoy Dey'];

window.NB={bindCanvas,tapScreen,Term,Input,Sound,Store,Menu,run,rnd,DEVS};
})();
