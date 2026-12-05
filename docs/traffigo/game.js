(function(){
const {Term,Input,Sound,Store,Menu,run,rnd,DEVS}=NB;
// Two layouts: wide (desktop / landscape, side panel) and tall (phone portrait, header panel).
const WIDE={cols:64,rows:28,lines:[5,20,35,50],lane:[12,27,42],tall:false};
const TALL={cols:35,rows:28,lines:[2,12,22,32],lane:[7,17,27],tall:true};
const pickLayout=()=>NB.mobile.matches&&innerHeight>innerWidth?TALL:WIDE;
let L=pickLayout();
const T=new Term(document.getElementById('c'),L.cols,L.rows);
const menu=new Menu(['PLAY','INSTRUCTIONS','HIGH SCORE','DEVELOPERS']);
let scene='menu',hs=Store.num('traffigo.hs'),acc=0;
let delay,car,obs,sig,score,newBest,anim,carRow=22;
// obs: {lane,y}; sig: {lane,count}

function reset(){
  NB.Tilt.calibrate();delay=1000;car=1;score=0;newBest=false;acc=0;anim=0;
  obs=[{lane:rnd(0,2),y:7}];
  sig={lane:rnd(0,2),count:0};
}
const speedScore=()=>delay<600?5:delay<800?3:1;
function die(){
  Sound.beep(150,500,'sawtooth');
  if(score>hs){hs=score;newBest=true;Store.set('traffigo.hs',hs)}
  scene='over';
}
function tickMs(){return 40+(delay-550)*0.2}
function tick(){
  anim++;
  const ty=NB.Tilt.on?NB.Tilt.y:0;
  if(Input.held('ArrowUp')||ty>12)delay=Math.max(550,delay-10);
  else if(Input.held('ArrowDown')||ty<-12)delay=Math.min(1000,delay+10);
  for(const o of obs){
    o.y++;
    if(o.y>=22){
      if(o.lane===car)return die();
      score+=speedScore();Sound.beep(700,40);
      o.y=6;o.lane=rnd(0,2);
    }
  }
  // a second car joins once the first has travelled a bit
  if(obs.length===1&&obs[0].y===15){
    let l;do{l=rnd(0,2)}while(l===obs[0].lane);
    obs.push({lane:l,y:7});
  }
  // STOP signal: leave the lane within ~10 ticks or lose points
  sig.count++;
  if(sig.count>10){
    if(sig.lane===car){const s=delay<600?1:delay<800?3:5;score=Math.max(0,score-s)}
    else{sig.count=0;sig.lane=rnd(0,2)}
  }
}
function key(k){
  if(scene==='menu'){
    const r=menu.key(k);
    if(r===0){reset();scene='play'}else if(r>0)scene=['','help','hs','dev'][r];
  }else if(scene==='play'){
    if(k==='ArrowLeft')car=Math.max(0,car-1);else if(k==='ArrowRight')car=Math.min(2,car+1);
    else if(k==='Escape')scene='menu';
  }else if(scene==='over'){
    if(k==='Enter'||k==='Space'){reset();scene='play'}else if(k==='Escape')scene='menu';
  }else if(k==='Escape'||k==='Enter')scene='menu';
}
function tiltSteer(){
  const {x}=NB.Tilt;
  if(x<-12)car=0;else if(x>12)car=2;else if(Math.abs(x)<7)car=1;
}
function update(dt){
  const want=pickLayout();
  if(want!==L){L=want;T.setSize(L.cols,L.rows)} // follows phone rotation
  if(scene==='play'&&NB.Tilt.on)tiltSteer();
  if(scene!=='play')return;
  const ms=tickMs();acc+=dt;
  while(acc>=ms&&scene==='play'){acc-=ms;tick()}
}
function speedLabel(){
  if(delay>850)return['  SLOW',14];if(delay>750)return['AVERAGE',10];return['  FAST',12];
}
function drawRoad(){
  const sc=[0,1,2].map(l=>sig.lane===l?12:10);
  const [a,b,c,d]=L.lines;
  for(let i=a;i<=d;i++){const col=i<b?sc[0]:i<c?sc[1]:sc[2];T.put(i,5,'_',col);T.put(i,25,'_',col)}
  L.lines.forEach((x,n)=>{
    const col=n===0?sc[0]:n===3?sc[2]:(sc[n-1]===12||sc[n]===12)?12:10;
    for(let j=7;j<=25;j+=2)T.put(x,j-(anim%2),'|',col);
  });
  T.put(L.lane[sig.lane]-1,4,'STOP',12);
  obs.forEach(o=>T.put(L.lane[o.lane]-3,o.y,'########',11));
  const cx=L.lane[car];
  T.put(cx-3,carRow-1,'  /^^\\  ',14);
  T.put(cx-3,carRow,'[=|##|=]',14);
  T.put(cx-3,carRow+1,' o-==-o ',14);
}
function drawPanel(){
  const [lbl,c]=speedLabel();
  const bars=Math.round((1000-delay)/450*8);
  if(L.tall){ // header above the road
    T.put(2,0,'SCORE : '+score,11);T.put(20,0,'BEST : '+hs,14);
    T.put(2,2,'SPEED',13);T.put(8,2,lbl.trim(),c);
    for(let i=0;i<8;i++)T.put(20+i,2,i<=bars?'#':'.',i<3?10:i<6?14:12);
    if(NB.Tilt.on)T.put(2,3,'TILT: ON',10);
  }else{
    T.put(53,7,'SCORE : '+score,11);T.put(53,8,'BEST  : '+hs,14);
    T.put(53,10,lbl,c);T.put(53,12,'SPEED',13);
    for(let i=0;i<8;i++)T.put(53+i,13,i<=bars?'#':'.',i<3?10:i<6?14:12);
    T.put(52,16,'UP   faster',8);T.put(52,17,'DOWN slower',8);
    if(NB.Tilt.on)T.put(52,19,'TILT: ON',10);
  }
}
function draw(){
  T.clear();
  const mid=T.cols/2;
  const back=NB.mobile.matches?'Tap anywhere to go back':'Press ESC to go back';
  if(scene==='menu'){
    T.center(4,'T R A F F I G O',11);T.center(7,'[=]   [=]   [=]',14);
    menu.draw(T,Math.floor(mid)-8,12);T.center(24,'best '+hs,14);
  }else if(scene==='help'){
    T.center(3,'INSTRUCTIONS',12);
    const w=Math.min(46,T.cols-6),x=Math.floor((T.cols-w)/2);
    let y=T.wrap(x,7,NB.mobile.matches?'TAP the left / right side of the screen to change lane, or enable TILT and steer with your phone. SWIPE up / down for speed.':'LEFT / RIGHT change lane. UP / DOWN speed up / slow down.',w,10)+1;
    y=T.wrap(x,y,'Dodge the ######## traffic. The faster you drive, the more each car you pass is worth.',w,10)+1;
    T.wrap(x,y,'When STOP shows above your lane, leave it quickly or you lose points!',w,11);
    T.center(T.rows-5,back,8);
  }else if(scene==='hs'){T.center(10,'H I G H S C O R E  =  '+hs,14);T.center(14,back,8)}
  else if(scene==='dev'){
    T.center(7,'TRAFFIGO',11);T.center(9,'Developers:',12);
    DEVS.forEach((d,i)=>T.center(11+i,d,10));T.center(T.rows-5,back,8);
  }else{
    drawRoad();drawPanel();
    if(scene==='over'&&!NB.mobile.matches){
      T.center(11,'CRASH!  GAME OVER',12);T.center(13,'YOUR SCORE = '+score,15);
      T.center(15,(newBest?'NEW ':'')+'HIGHSCORE = '+hs,14);
      T.center(17,'ENTER = retry   ESC = menu',8);
    }
  }
}
NB.bindCanvas(document.getElementById('c'),T,{
  tap(col,row){
    if(NB.tapScreen({scene,menu,key,row}))return;
    key(col<T.cols/2?'ArrowLeft':'ArrowRight');
  },
  swipe(d){if(scene!=='play'||(d!=='ArrowUp'&&d!=='ArrowDown'))return;Input.press(d);setTimeout(()=>Input.release(d),600)}
});
const sync=NB.touchUI(document.getElementById('c'),{key,get(){
  if(scene==='menu')return{kind:'menu',menu,title:'TRAFFIGO'};
  if(scene==='over')return{kind:'over',title:'CRASH!',lines:['YOUR SCORE = '+score,(newBest?'NEW ':'')+'HIGHSCORE = '+hs]};
  return null;
}});
reset();run({key,update,draw,sync});
})();
