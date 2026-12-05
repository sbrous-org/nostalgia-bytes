(function(){
const {Term,Input,Sound,Store,Menu,run,rnd,DEVS}=NB;
const T=new Term(document.getElementById('c'),44,30);
const menu=new Menu(['PLAY','INSTRUCTIONS','HIGH SCORE','DEVELOPERS']);
let scene='menu',hs=Store.num('broppy.hs'),acc=0,TICK=85;
let rr,walls,bonus,score,ready,newBest;

function reset(){
  rr=15;score=0;ready=true;newBest=false;acc=0;
  walls=[{x:33,k:rnd(1,13),s:false},{x:47,k:rnd(1,13),s:false}];
  bonus={x:38,y:rnd(8,19),got:false};
}
function die(){
  Sound.beep(523,400);
  if(score>hs){hs=score;newBest=true;Store.set('broppy.hs',hs)}
  scene='over';
}
function tick(){
  rr+=Input.held('ArrowUp')||Input.held('Space')?-1:1;
  if(rr<=5||rr>=25)return die();
  walls.forEach(w=>w.x--);
  const w=walls.find(w=>w.x===13);
  if(w){if(rr<=6+w.k||rr>=10+w.k)return die();score++;Sound.beep(880,50)}
  walls=walls.filter(w=>w.x>=11);
  const last=walls[walls.length-1];
  if(last.x<=33)walls.push({x:last.x+14,k:rnd(1,13),s:false});
  bonus.x--;
  if(bonus.x===13&&!bonus.got&&Math.abs(rr-bonus.y)<=1){bonus.got=true;score+=10;Sound.beep(1200,90)}
  if(bonus.x<=10)bonus={x:38,y:rnd(8,19),got:false};
}
function drawFrame(){
  for(let i=11;i<34;i++){T.put(i,5,'-',15);T.put(i,25,'-',15)}
  for(let i=6;i<25;i++){T.put(10,i,'|',15);T.put(34,i,'|',15)}
}
function banner(){T.center(2,'* B R O P P Y *',11)}
function key(k){
  if(scene==='menu'){
    const r=menu.key(k);
    if(r===0){reset();scene='play'}else if(r>0)scene=['','help','hs','dev'][r];
  }else if(scene==='play'){
    if(ready&&(k==='Space'||k==='ArrowUp'||k==='Enter'))ready=false;
  }else if(scene==='over'){
    if(k==='Enter'||k==='Space'){reset();scene='play'}else if(k==='Escape')scene='menu';
  }else if(k==='Escape'||k==='Enter')scene='menu';
}
function update(dt){
  if(scene!=='play'||ready)return;
  acc+=dt;while(acc>=TICK&&scene==='play'){acc-=TICK;tick()}
}
function draw(){
  T.clear();
  if(scene==='menu'){banner();menu.draw(T,15,14);T.center(25,'ARROWS + ENTER',8);T.center(27,'best '+hs,14)}
  else if(scene==='help'){
    T.center(4,'INSTRUCTIONS',12);
    let y=T.wrap(4,8,NB.mobile.matches?'Help your bird get past the obstacles by touching and holding the screen to fly up.':'Help your bird to get past the obstacles by jumping using the UP ARROW / SPACE.',36,10)+1;
    y=T.wrap(4,y,'Collect the bonuses (*) and boost your score. Make sure you dont get your bird killed in the process of collecting bonuses. Lets see if your Bird is Broppy enough to survive the mission...',36,10);
    T.center(20,(NB.mobile.matches?'Tap anywhere to go back':'Press ESC to go back'),8);
  }else if(scene==='hs'){T.center(10,'H I G H S C O R E  =  '+hs,14);T.center(14,(NB.mobile.matches?'Tap anywhere to go back':'Press ESC to go back'),8)}
  else if(scene==='dev'){
    T.center(8,'Broppy Birds',11);T.center(10,'Developers:',12);
    DEVS.forEach((d,i)=>T.center(12+i,d,10));T.center(20,(NB.mobile.matches?'Tap anywhere to go back':'Press ESC to go back'),8);
  }else{
    drawFrame();T.put(11,3,'SCORE:::'+score,15);T.put(26,3,'BEST:'+hs,14);
    walls.forEach(w=>{if(w.x<11||w.x>33)return;for(let y=6;y<25;y++)if(y<=6+w.k||y>=10+w.k)T.put(w.x,y,'|',10)});
    if(!bonus.got&&bonus.x>=11&&bonus.x<=33)T.put(bonus.x,bonus.y,'*',14);
    T.put(13,Math.max(6,Math.min(24,rr)),'&',scene==='over'?12:14);
    if(ready)T.center(15,NB.isTouch?'TAP to start':'Press SPACE to start',15);
    if(scene==='over'&&!NB.mobile.matches){
      T.center(11,'GAME OVER',12);T.center(13,'YOUR SCORE = '+score,15);
      T.center(15,(newBest?'NEW ':'')+'HIGHSCORE = '+hs,14);
      T.center(18,'ENTER = retry   ESC = menu',8);
    }
  }
}

NB.bindCanvas(document.getElementById('c'),T,{
  down(col,row){
    if(NB.tapScreen({scene,menu,key,row}))return;
    Input.press('Space');
  }
  ,up(){Input.release('Space')}
});
const sync=NB.touchUI(document.getElementById('c'),{key,get(){
    if(scene==='menu')return{kind:'menu',menu,title:'BROPPY'};
    if(scene==='over')return{kind:'over',title:'GAME OVER',lines:['YOUR SCORE = '+score,(newBest?'NEW ':'')+'HIGHSCORE = '+hs]};
    return null;
  }});
reset();run({key,update,draw,sync});
})();
