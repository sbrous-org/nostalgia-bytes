(function(){
const {Term,Input,Sound,Store,Menu,run,rnd,DEVS}=NB;
const T=new Term(document.getElementById('c'),36,27);
const menu=new Menu(['PLAY','INSTRUCTIONS','HIGH SCORE','DEVELOPERS']);
let scene='menu',hs=Store.num('egatho.hs'),acc=0,TICK=60;
let B,egg,life,score,round,newBest,flash;
// egg.mode: ride | rise | fall(to basket) | drop(miss) | scroll
const ROWS=[20,12,4];
function mk(rr,moving){return{cc:rnd(5,25),rr,d:1,mv:moving}}
function reset(){
  B=[mk(20,true),mk(12,true),mk(4,true)];
  egg={mode:'ride',i:0,x:0,y:0,col:0,apex:0};
  life=8;score=0;round=0;newBest=false;acc=0;flash=0;
}
function die(){
  Sound.beep(200,500,'sawtooth');
  if(score>hs){hs=score;newBest=true;Store.set('egatho.hs',hs)}
  scene='over';
}
function jump(){
  if(egg.mode!=='ride')return;
  const nb=B[egg.i+1];
  egg.col=B[egg.i].cc;egg.y=B[egg.i].rr-1;egg.mode='rise';egg.apex=nb.rr-4;
  Sound.beep(660,60);
}
function tick(){
  B.forEach(b=>{if(!b.mv)return;if(b.cc>=25)b.d=-1;else if(b.cc<=5)b.d=1;b.cc+=b.d});
  if(egg.mode==='rise'){
    egg.y--;if(egg.y<=egg.apex)egg.mode='fall';
  }else if(egg.mode==='fall'||egg.mode==='drop'){
    egg.y++;
    const nb=B[egg.i+1];
    if(egg.mode==='fall'&&egg.y===nb.rr-1){
      if(egg.col>nb.cc-1&&egg.col<nb.cc+5){
        egg.i++;egg.mode='ride';score++;Sound.beep(988,90);
        if(egg.i===2)startScroll();
      }else{egg.mode='drop';life--;Sound.beep(250,150,'sawtooth')}
    }
    if(egg.mode==='drop'&&egg.y>=21){
      if(life<=0)return die();
      egg.mode='ride';
    }
  }else if(egg.mode==='scroll'){
    B.forEach(b=>b.rr++);egg.s++;
    if(egg.s===16){
      B=[B[2],B[3],B[4]];egg.i=0;egg.mode='ride';
    }
  }
}
function startScroll(){
  round++;
  // two fresh baskets wait above the screen; on every third round one of them holds still
  const still=round%3===0?rnd(1,2):0;
  B.push(mk(12-16,still!==1),mk(4-16,still!==2));
  egg.mode='scroll';egg.s=0;
}
function key(k){
  if(scene==='menu'){
    const r=menu.key(k);
    if(r===0){reset();scene='play'}else if(r>0)scene=['','help','hs','dev'][r];
  }else if(scene==='play'){
    if(k==='Space'||k==='ArrowUp')jump();else if(k==='Escape')scene='menu';
  }else if(scene==='over'){
    if(k==='Enter'||k==='Space'){reset();scene='play'}else if(k==='Escape')scene='menu';
  }else if(k==='Escape'||k==='Enter')scene='menu';
}
function update(dt){
  if(scene!=='play')return;
  acc+=dt;while(acc>=TICK&&scene==='play'){acc-=TICK;tick()}
}
function frame(){
  for(let i=4;i<=30;i++){T.put(i,21,'X',13);T.put(i,2,'X',13)}
  for(let i=2;i<=21;i++){T.put(4,i,'X',13);T.put(30,i,'X',13)}
}
function draw(){
  T.clear();
  if(scene==='menu'){
    T.center(4,'E G A T H O',11);T.center(6,'o',14);T.center(7,'\\___/',10);
    menu.draw(T,11,12);T.center(24,'best '+hs,14);
  }else if(scene==='help'){
    T.center(3,'INSTRUCTIONS',12);
    let y=T.wrap(3,7,'Get your Eggs as high as you can.',30,10)+1;
    y=T.wrap(3,y,NB.mobile.matches?'TAP the screen to jump across Baskets.':'USE the SPACE bar to jump across Baskets.',30,10)+1;
    y=T.wrap(3,y,'You have 8 eggs with you. Lets see how high you can take your Eggs. GOOD LUCK!!',30,10);
    T.center(20,(NB.mobile.matches?'Tap anywhere to go back':'Press ESC to go back'),8);
  }else if(scene==='hs'){T.center(10,'B E S T  S C O R E = '+hs,14);T.center(14,(NB.mobile.matches?'Tap anywhere to go back':'Press ESC to go back'),8)}
  else if(scene==='dev'){
    T.center(7,'EGATHO',11);T.center(9,'Developers:',12);
    DEVS.slice(1).concat(DEVS[0]).forEach((d,i)=>T.center(11+i,d.toUpperCase(),10));
    T.center(20,(NB.mobile.matches?'Tap anywhere to go back':'Press ESC to go back'),8);
  }else{
    frame();T.put(14,1,'SCORE: '+score,11);
    T.put(12,22,'EGGS',12);T.put(12,23,'LEFT',12);
    for(let i=0;i<8;i++)T.put(19+(i%4),22+(i>=4?1:0),i<life?'o':' ',14);
    T.put(11,25,'SPACE = JUMP',11);
    B.forEach(b=>{if(b.rr>=3&&b.rr<=20)T.put(b.cc,b.rr,'\\___/',b.mv?10:9)});
    let ex,ey;
    if(egg.mode==='ride'||egg.mode==='scroll'){const b=B[egg.i];ex=b.cc+2;ey=b.rr-1}
    else{ex=egg.col+2;ey=egg.y}
    if(ey>=3&&ey<=20)T.put(ex,ey,'o',14);
    if(scene==='over'&&!NB.mobile.matches){
      T.center(8,'GAME OVER',12);T.center(10,'YOUR SCORE = '+score,15);
      T.center(12,(newBest?'NEW ':'')+'BEST SCORE = '+hs,14);
      T.center(15,'ENTER = retry   ESC = menu',8);
    }
  }
}

NB.bindCanvas(document.getElementById('c'),T,{
  down(col,row){
    if(NB.tapScreen({scene,menu,key,row}))return;
    key('Space');
  }
});
const sync=NB.touchUI(document.getElementById('c'),{key,get(){
    if(scene==='menu')return{kind:'menu',menu,title:'EGATHO'};
    if(scene==='over')return{kind:'over',title:'GAME OVER',lines:['YOUR SCORE = '+score,(newBest?'NEW ':'')+'BEST SCORE = '+hs]};
    return null;
  }});
reset();run({key,update,draw,sync});
})();
