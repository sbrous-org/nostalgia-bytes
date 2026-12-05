(function(){
const {Term,Input,Sound,Store,Menu,run,rnd,DEVS}=NB;
const T=new Term(document.getElementById('c'),42,26);
const LEVELS=['EASY','MEDIUM','HARD'],SPEEDS=[150,110,75],TYPES=['CLASSIC','MODERN'];
let level=Store.num('serpente.level')||0; if(level>2)level=1;
const menu=new Menu(['PLAY CLASSIC','PLAY MODERN','DIFFICULTY','INSTRUCTIONS','HIGH SCORES','DEVELOPERS']);
const diffMenu=new Menu(LEVELS);
let scene='menu',type=0,acc=0,paused=false;
let snake,dir,nextDir,food,poison,score,eaten,newBest,started;
const hsKey=(t,l)=>'serpente.hs.'+t+l;
// play field: x 6..34, y 6..19 (frame at 5/35 and 5/20)
const X0=6,X1=34,Y0=6,Y1=19;

function occupied(x,y){return snake.some(s=>s.x===x&&s.y===y)||(food&&food.x===x&&food.y===y)||(poison&&poison.x===x&&poison.y===y)}
function spot(){let p;do{p={x:rnd(X0,X1),y:rnd(Y0,Y1)}}while(occupied(p.x,p.y));return p}
function reset(){
  snake=[];for(let i=0;i<5;i++)snake.push({x:13,y:13+i});
  dir=nextDir={x:0,y:-1};score=0;eaten=0;poison=null;newBest=false;paused=true;started=false;acc=0;
  food=null;food=spot();eaten=1;NB.Tilt.calibrate();
}
function die(){
  Sound.beep(200,400,'sawtooth');
  const k=hsKey(type,level);
  if(score>Store.num(k)){Store.set(k,score);newBest=true}
  scene='over';
}
function tick(){
  dir=nextDir;
  const h={x:snake[0].x+dir.x,y:snake[0].y+dir.y};
  if(type===0){
    if(h.x<X0)h.x=X1;else if(h.x>X1)h.x=X0;
    if(h.y<Y0)h.y=Y1;else if(h.y>Y1)h.y=Y0;
  }else if(h.x<X0||h.x>X1||h.y<Y0||h.y>Y1)return die();
  snake.unshift(h);
  const grow=h.x===food.x&&h.y===food.y;
  if(!grow)snake.pop();
  if(snake.slice(1).some(s=>s.x===h.x&&s.y===h.y))return die();
  if(grow){
    score++;Sound.beep(880,70);food=spot();eaten++;
    if(eaten%5===0&&!poison)poison=spot();
  }
  if(poison&&h.x===poison.x&&h.y===poison.y){
    score=Math.max(0,score-1);Sound.beep(150,200,'sawtooth');
    snake.length=Math.max(2,snake.length-2);poison=null;
  }
}
function turn(x,y){if(x===-dir.x&&y===-dir.y)return;nextDir={x,y};paused=false;started=true}
function key(k){
  if(scene==='menu'){
    const r=menu.key(k);
    if(r===0||r===1){type=r;reset();scene='play'}
    else if(r===2)scene='diff';else if(r>0)scene=['','','','help','hs','dev'][r];
  }else if(scene==='diff'){
    const r=diffMenu.key(k);
    if(r>=0){level=r;Store.set('serpente.level',r);scene='menu'}else if(k==='Escape')scene='menu';
  }else if(scene==='play'){
    if(k==='ArrowUp')turn(0,-1);else if(k==='ArrowDown')turn(0,1);
    else if(k==='ArrowLeft')turn(-1,0);else if(k==='ArrowRight')turn(1,0);
    else if(k==='Space'){paused=!paused;started=true}else if(k==='Escape')scene='menu';
  }else if(scene==='over'){
    if(k==='Enter'||k==='Space'){reset();scene='play'}else if(k==='Escape')scene='menu';
  }else if(k==='Escape'||k==='Enter')scene='menu';
}
function tiltSteer(){
  const {x,y}=NB.Tilt;
  if(Math.max(Math.abs(x),Math.abs(y))<14)return;
  if(Math.abs(x)>=Math.abs(y))turn(x>0?1:-1,0);else turn(0,y>0?-1:1);
}
function update(dt){
  if(scene==='play'&&NB.Tilt.on)tiltSteer();
  if(scene!=='play'||paused)return;
  acc+=dt;while(acc>=SPEEDS[level]&&scene==='play'){acc-=SPEEDS[level];tick()}
}
function draw(){
  T.clear();
  if(scene==='menu'){
    T.center(3,'S E R P E N T E',10);T.center(5,'o o o o o',10);
    menu.draw(T,7,9);T.center(22,'DIFFICULTY: '+LEVELS[level],14);
  }else if(scene==='diff'){
    T.center(6,'SELECT DIFFICULTY',11);diffMenu.sel=diffMenu.sel;diffMenu.draw(T,16,9);
    T.center(16,'ESC = back',8);
  }else if(scene==='help'){
    T.center(2,'INSTRUCTIONS',12);
    let y=T.wrap(3,5,(NB.mobile.matches?'SWIPE (or use TILT) to direct your SERPENTE':'USE the arrows to direct your SERPENTE')+' towards the food item(*). Do not let your SERPENTE hit itself.',36,10)+1;
    y=T.wrap(3,y,'Poisons(#) decrease the size of your SERPENTE and the SCORE by 1. Use your strategy to create your Highscore and challenge your Friends.',36,10)+1;
    y=T.wrap(3,y,'CLASSIC wraps around the edges. MODERN kills you on the walls.',36,11);
    T.center(22,(NB.mobile.matches?'Tap anywhere to go back':'Press ESC to go back'),8);
  }else if(scene==='hs'){
    T.center(3,'H I G H   S C O R E S',14);
    T.put(8,6,'LEVEL',8);T.put(20,6,'CLASSIC',8);T.put(31,6,'MODERN',8);
    LEVELS.forEach((l,i)=>{T.put(8,8+i*2,l,10);T.put(22,8+i*2,Store.num(hsKey(0,i)),14);T.put(33,8+i*2,Store.num(hsKey(1,i)),14)});
    T.center(22,(NB.mobile.matches?'Tap anywhere to go back':'Press ESC to go back'),8);
  }else if(scene==='dev'){
    T.center(7,'S E R P E N T E',10);T.center(9,'Developer:',12);
    DEVS.forEach((d,i)=>T.center(11+i,d.toUpperCase(),11));T.center(22,(NB.mobile.matches?'Tap anywhere to go back':'Press ESC to go back'),8);
  }else{
    T.put(10,2,'GAME MODE = '+TYPES[type]+' / '+LEVELS[level],15);
    T.put(16,4,'SCORE : '+score,11);
    for(let i=5;i<=35;i++){T.put(i,5,'X',13);T.put(i,20,'X',13)}
    for(let i=5;i<=20;i++){T.put(5,i,'X',13);T.put(35,i,'X',13)}
    T.put(12,22,NB.Tilt.on?'TILT STEERING ON':NB.isTouch?'TAP = PAUSE':'SPACE BAR = PAUSE',11);T.put(6,24,'* = FOOD',14);T.put(24,24,'# = POISON',12);
    T.put(food.x,food.y,'*',14);
    if(poison)T.put(poison.x,poison.y,'#',12);
    snake.forEach((s,i)=>T.put(s.x,s.y,i?'o':'O',10));
    if(paused&&scene==='play')T.center(12,started?(NB.isTouch?'PAUSED - TAP TO RESUME':'PAUSED - SPACE'):(NB.isTouch?'SWIPE TO START':'SPACE / ARROW = START'),15);
    if(scene==='over'&&!NB.mobile.matches){
      T.center(11,'GAME OVER',12);T.center(13,'YOUR SCORE = '+score,15);
      T.center(15,(newBest?'NEW ':'')+'HIGHSCORE = '+Store.num(hsKey(type,level)),14);
      T.center(17,'ENTER = retry  ESC = menu',8);
    }
  }
}

NB.bindCanvas(document.getElementById('c'),T,{
  tap(col,row){
    if(scene==='diff'){const i=diffMenu.hit(row);if(i>=0){diffMenu.sel=i;key('Enter')}return}
    if(NB.tapScreen({scene,menu,key,row}))return;
    key('Space');
  }
  ,swipe(d){if(scene==='play')key(d)}
});
const sync=NB.touchUI(document.getElementById('c'),{key,get(){
    const m=scene==='diff'?{kind:'menu',menu:diffMenu,title:'DIFFICULTY'}:null;if(m)return m;
    if(scene==='menu')return{kind:'menu',menu,title:'SERPENTE'};
    if(scene==='over')return{kind:'over',title:'GAME OVER',lines:['YOUR SCORE = '+score,(newBest?'NEW ':'')+'HIGHSCORE = '+Store.num(hsKey(type,level))]};
    return null;
  }});
reset();run({key,update,draw,sync});
})();
