'use strict';

// Night Shift — a small, single-button street skating game.
(() => {
  const $ = id => document.getElementById(id);
  const canvas = $('game');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled=false;
  const start=$('start'), pause=$('pause'), help=$('game-help');
  const instructions=help.textContent;
  let state='ready', frame, last, distance=0, bonus=0, playerY=0, velocity=0;
  let best=0, objects=[], sparks=[], nextCone=80;
  const pad = score => String(score).padStart(4,'0');
  const score = () => Math.floor(distance/10)+bonus;
  const W=360, H=180, floor=149;
  try { best = Number(localStorage.getItem('fs-nightshift')) || 0; } catch {}
  $('best').textContent=pad(best);

  const ink='#080c22', mint='#c3ff00', blue='#43f4ff', pink='#ff54b8';
  function rect(x,y,w,h,c) { ctx.fillStyle=c; ctx.fillRect(Math.floor(x),Math.floor(y),w,h); }
  function label(text,y,color,size=10) {
    ctx.font='900 '+size+'px monospace';
    ctx.textAlign='center';
    ctx.fillStyle=ink;ctx.fillText(text,181,y+2);
    ctx.fillStyle=color;ctx.fillText(text,180,y);
  }
  const sky=ctx.createLinearGradient(0,0,0,140);
  sky.addColorStop(0,'#07092c');sky.addColorStop(.54,'#323072');sky.addColorStop(1,'#ed529c');
  function city() {
    rect(0,0,W,H,sky);
    for(let i=0;i<60;i++) rect((i*137+61)%360,i*i*73%78,1+i%2,1,'#bebfee');
    for(let y=-36;y<36;y++) {
      const x=Math.sqrt(36*36-y*y)|0;
      if(y<0 || y%6>1) rect(264-x,76+y,2*x,1,y<0 ? '#ffaf68' : '#fb529f');
    }
    for(let layer=0;layer<2;layer++) {
      const step=layer?28:17;
      const scroll=distance*(layer?.24:.085);
      for(let i=0;i<W/step+2;i++) {
        const id=i+Math.floor(scroll/step);
        const x=i*step-scroll%step;
        const h=20+(id*37%48)+(layer?0:19);
        const y=floor-h;
        rect(x,y,step-1,h,layer ? '#131532' : '#36306a');
        rect(x+3,y-5,step-10,6,layer ? '#131532' : '#36306a');
        if(id%4===0) {
          rect(x+5,y-18,2,18,ink); rect(x+5,y-19,2,2,pink);
        }
        for(let row=0;row<h-7;row+=7) for(let j=3;j<step-3;j+=5) {
          if ((row*31+j*13+id)%5<2) rect(x+j,y+row+2,2,3,layer?'#3294b8':'#8871b6');
        }
      }
    }
    for (let i=0;i<6;i++) {
      const x=i*80-distance*.72%80;
      rect(x,126,3,22,ink);rect(x,126,1,20,blue);
    }
    rect(0,125,W,4,ink); rect(0,125,W,1,blue);
    rect(0,floor,W,H-floor,'#11132b');
    rect(0,floor,W,2,blue);
    for(let i=0;i<11;i++) {
      const x=i*38-distance%38;
      for(let y=3;y<=31;y++)rect(x+(x-180)*y/160,floor+y,1,1,'#246d94');
    }
    for(const y of [5,12,22])rect(0,floor+y,W,1,'#284472');
  }

  // An original sprite in the red shirt from Fritz’s skate session.
  const palette = {k:ink,r:'#e72845',a:'#971635',s:'#efae7e',w:'#ffffef',b:'#42496d',d:'#202642',l:mint};
  const skater = [
    '     kkkkk  ','    krrrrrk ','    krrrrrrr','    kkksssk ','    ksskssk ',
    '     ksssk  ','   kkrrsk   ','  krrrrrrk  ',' krrarrrrk  ',' krkarrrrsk ',
    'ksk karrrksk','ks  krrark s','    kkkkkk  ','   kbbbbbdk ','  kbdkkkbbk ',
    '  kbdk kbk  ','  kddk kbdk ','  kkwk  kkwk','  kwwwk kwww'
  ];
  function rider() {
    rect(49,floor-1,36,2,'#13142e');
    const bob=playerY ? 0 : Math.round(Math.sin(distance/17));
    const y=floor-7-Math.round(playerY);
    const pitch=playerY ? Math.round(velocity/100) : 0;
    skater.forEach((row,i) => {
      for(let j=0;j<row.length;j++) if(palette[row[j]]) {
        const crouch = playerY>0 && i<13 ? 3 : 0;
        rect(51+2*j+(i<12?bob:0),y-38+2*i+crouch,2,2,palette[row[j]]);
      }
    });
    for(let x=0;x<34;x++) {
      const rise=(x<3||x>30)?2:0;
      const fy=y+Math.round((x-17)*pitch/16);
      rect(49+x,fy-rise,1,3,mint);
      if((x>=5&&x<9)||(x>=25&&x<29))rect(49+x,fy+3,1,4,'#fff7d9');
    }
  }
  function cone(x) {
    rect(x-10,floor-3,21,3,'#ff6137');
    for(let y=0;y<18;y++) {
      const w=1+Math.floor(y/3);
      rect(x-w,floor-21+y,2*w+1,1,y>7&&y<12?'#fff7e3':'#ff5324');
    }
  }
  function tofu(x,y) {
    rect(x-7,y-7,15,15,ink);
    rect(x-6,y-6,13,13,'#fff5c6');rect(x-6,y+4,13,3,'#d69850');
    rect(x-4,y-3,2,3,ink);rect(x+3,y-3,2,3,ink);rect(x-2,y+1,5,1,ink);
    rect(x-2,y-11,5,1,mint);rect(x,y-13,1,5,mint);
  }
  function draw() {
    city();
    for(const o of objects) {
      if(o.type==='cone') cone(o.x);
      else tofu(o.x,floor-o.y);
    }
    if(state==='ready') {cone(200);tofu(200,90);}
    rider();
    for(const s of sparks) rect(s.x,s.y,2,2,s.color);
    if(state!=='running') {
      rect(73,18,214,54,'#070820ed');
      label(state==='ready'?'NIGHT SHIFT':state==='paused'?'PAUSED':'BAILED!  '+pad(score()),44,mint,21);
      label(state==='ready'?'PRESS START':state==='paused'?'TAP TO RESUME':'TAP TO RETRY',60,'#fff');
    }
  }

  function setState(value) {
    state=value;
    cancelAnimationFrame(frame);
    start.textContent=({running:'Ollie',paused:'Resume',over:'Retry',ready:'Start game'})[state];
    pause.disabled=state!=='running';
    help.textContent=state==='over' ? 'Bailed! Score '+score()+'. Press Space or tap to retry.' :
      state==='paused' ? 'Paused. Press Space or tap to resume.' : instructions;
    if(state==='running') { last=performance.now();frame=requestAnimationFrame(tick); }
    draw();
  }
  function tick(time) {
    if(state!=='running')return;
    const dt=Math.max(0,Math.min((time-last)/1000,.04));
    last=time;
    const speed=Math.min(320,145+distance/60);
    distance+=speed*dt;
    nextCone-=speed*dt;
    if(nextCone<=0) {
      objects.push({type:'cone',x:378});
      if(Math.random()>.25) objects.push({type:'tofu',x:382,y:69+Math.random()*17});
      nextCone=(1.1+Math.random()*.8)*speed+39;
    }
    velocity-=900*dt;
    playerY=Math.max(0,playerY+velocity*dt);
    if(!playerY)velocity=0;
    for(const s of sparks) { s.x+=s.vx*dt; s.y+=s.vy*dt; s.vy+=400*dt; s.life-=dt; }
    sparks=sparks.filter(s=>s.life>0);
    for(const o of objects) {
      o.x-=speed*dt;
      if(Math.abs(o.x-66)>17)continue;
      if(o.type==='cone' && playerY<17) {
        best=Math.max(score(),best);
        $('best').textContent=pad(best);
        try { localStorage.setItem('fs-nightshift',String(best)); } catch {}
        $('score').textContent=pad(score());
        setState('over');
        return;
      }
      if(o.type==='tofu' && playerY+44>o.y-5 && playerY<o.y+8) {
        bonus+=50;
        for(let i=0;i<10;i++)sparks.push({x:o.x,y:floor-o.y,vx:Math.random()*190-95,vy:-Math.random()*120,life:.42,color:i%2?mint:'#feae45'});
        o.x=-30;
      }
    }
    objects=objects.filter(o=>o.x>-16);
    $('score').textContent=pad(score());
    draw();
    frame=requestAnimationFrame(tick);
  }
  function action() {
    if(state==='running') {
      if(!playerY && velocity<=0)velocity=336;
      return;
    }
    if(state!=='paused') {
      distance=bonus=playerY=velocity=0;
      nextCone=0;objects=[];sparks=[];
      $('score').textContent=pad(0);
    }
    setState('running');
  }
  const stop=()=>{ if(state==='running') setState('paused'); };
  start.addEventListener('click',action);
  canvas.addEventListener('click',action);
  pause.addEventListener('click',stop);
  document.addEventListener('keydown',event=>{
    if(!$('reader').open || $('reader').dataset.article!=='arcade' || event.altKey || event.ctrlKey || event.metaKey)return;
    if(event.code==='KeyP') {
      if(state==='paused')action();
      else stop();
    }
    if(event.code==='Space' || (event.code==='Enter' && event.target===canvas)) {
      if(event.target.closest('button,a') && event.target!==start)return;
      event.preventDefault();
      if(!event.repeat)action();
    }
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  window.addEventListener('blur',stop);
  window.NightShift={draw,pause:stop};
})();
