// A cached calligraphic mask in the same silver-green glow as the particle engraving.
function paintNote(ctx,text,time){
  if(time<9.14)return;
  let art=paintNote.cache;
  if(!art||art.text!==text){
    const paper=document.createElement('canvas');
    paper.width=780;paper.height=240;
    const brush=paper.getContext('2d',{willReadFrequently:true});
    const ink='KaiTi, STKaiti, "Kaiti SC", "Songti SC", FangSong, SimSun, serif';
    const chars=Array.from(text);
    let seed=9728;
    const coin=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
    let lines=[chars];
    if(chars.length>14){
      let cut=Math.ceil(chars.length/2);
      for(let i=0;i<chars.length;i++){
        if(/[,，。！？、 ]/.test(chars[i])&&i+1<=14&&chars.length-i<=15&&Math.abs(i+1-cut)<4){cut=i+1;break}
      }
      lines=[chars.slice(0,cut),chars.slice(cut)];
    }
    brush.textBaseline='middle';brush.textAlign='center';
    for(let n=0;n<lines.length;n++){
      const line=lines[n];
      const size=Math.min(46,604/Math.max(1,line.length));
      brush.font='400 '+size+'px '+ink;
      const widths=line.map(c=>brush.measureText(c).width+size*.067);
      let x=390-widths.reduce((v,w)=>v+w,0)/2;
      for(const [i,char] of line.entries()){
        brush.save();
        brush.translate(x+widths[i]/2,71+67*n+(coin()-.5)*2.5);
        brush.transform(1,-.016,-.105,1,0,0);
        brush.fillStyle='#baf6de';brush.strokeStyle='#99deca';brush.lineWidth=.45;
        brush.fillText(char,0,0);brush.strokeText(char,0,0);
        brush.restore();x+=widths[i];
      }
    }
    const img=brush.getImageData(0,0,paper.width,paper.height);
    const dot=[],bits=img.data;
    for(let k=0;k<bits.length;k+=4){
      if(bits[k+3]<45)continue;
      const px=(k/4)%paper.width,py=Math.floor(k/4/paper.width);
      bits[k+3]*=.62+.38*coin();
      if(coin()<.036)dot.push([px,py,coin()]);
    }
    brush.putImageData(img,0,0);
    brush.fillStyle='#c9ffe8';
    for(const [x,y,s] of dot){
      brush.globalAlpha=.27+.71*s;
      brush.beginPath();brush.arc(x+5*(coin()-.5),y+5*(coin()-.5),.45+1.15*s,0,Math.PI*2);brush.fill();
    }
    art=paintNote.cache={text,paper,dot};
  }
  const k=ctx.canvas.width/1920;
  const progress=Math.min(1,Math.max(0,(time-9.14)/1.83));
  const lineY=text?544:559;
  ctx.save();ctx.scale(k,k);ctx.translate(1406,lineY);ctx.rotate(-.019);
  ctx.globalAlpha=Math.min(1,progress*3.6);
  const glow=ctx.createLinearGradient(-222,0,222,0);
  glow.addColorStop(0,'rgba(128,222,189,0)');glow.addColorStop(.5,'#9efadb');glow.addColorStop(1,'rgba(128,222,189,0)');
  ctx.strokeStyle=glow;ctx.lineWidth=1.2;ctx.shadowColor='#55d49e';ctx.shadowBlur=9*k;
  for(const side of [-1,1]){
    ctx.beginPath();ctx.moveTo(19*side,0);ctx.quadraticCurveTo(78*side,-4,side*222*Math.min(1,progress*3+.16),1);ctx.stroke();
  }
  function star(x,y,r){
    ctx.save();ctx.translate(x,y);
    ctx.fillStyle='#caffea';ctx.beginPath();ctx.moveTo(0,-r);
    for(let i=0;i<4;i++){ctx.quadraticCurveTo(0,0,r,0);ctx.rotate(Math.PI/2)}
    ctx.fill();ctx.restore();
  }
  star(0,0,9+2*Math.sin(3*time));star(-39,-1,2.2);star(39,-1,2.2);
  if(text){
    const edge=780*Math.min(1,progress*1.1);
    ctx.save();ctx.beginPath();ctx.rect(-390,4,edge,229);ctx.clip();
    ctx.shadowBlur=k*13;ctx.shadowColor='#359479';ctx.drawImage(art.paper,-390,0);
    ctx.shadowBlur=k*3;ctx.globalAlpha*=.39;ctx.drawImage(art.paper,-390,0);
    ctx.restore();
    ctx.shadowBlur=9*k;
    for(let i=0;i<art.dot.length;i+=7){
      const [x,y,s]=art.dot[i];
      if(x>edge)continue;
      const flare=Math.max(0,Math.sin(s*91+time*2.32))**16;
      if(flare>.28)star(x-390,y,(1+4*flare)*s);
    }
    if(progress<.91)star(edge-390,72+3*Math.sin(time*9),8);
  }
  ctx.restore();
}

function createPlayer(options,editor=false){
  const el=id=>document.getElementById(id);
  const scene=el('scene'), caption=el('caption').getContext('2d');
  const engine=SnowEngine(scene,options);
  const width=Math.min(1920,Math.max(scene.clientWidth<560?1024:1440,Math.round(scene.clientWidth*(devicePixelRatio||1)/16)*16));
  engine.resize(width,width*9/16);
  const seek=el('seek'), play=el('play'),music=new Audio();
  music.preload='auto';
  const stillTime=()=>options.duration===14?12.18:21.64;
  let t=stillTime(),running=false,last=0,dirty=true,asleep=false,drag=null,initial=true,tail=0;
  function picture(){
    engine.draw(t+tail);
    caption.clearRect(0,0,1920,1080);
    paintNote(caption,options.note,t);
    if(seek){
      seek.value=t;
      el('clock').textContent='00:'+String(Math.floor(t)).padStart(2,'0')+' / 00:'+options.duration;
    }
    dirty=false;
  }
  function label(){
    play.textContent=running?'Ⅱ　暂停':(initial||t>=options.duration||t===0?(editor?'▶　从头播放':'✧　点亮圣诞树'):'▶　继续播放');
    play.setAttribute('aria-label',play.textContent.slice(2).trim());
  }
  let baseline=0,playingAudio=false;
  function stopSound(){music.pause();playingAudio=false}
  function sync(){
    stopSound();baseline=performance.now()-t*1000;
    if(running&&!asleep&&options.song){
      music.currentTime=t;
      playingAudio=true;
      music.play().catch(e=>{
        if(e.name==='AbortError'||!running)return;
        playingAudio=false;baseline=performance.now()-t*1000;
        const status=el('status');
        if(status)status.textContent='声音未能播放，点暂停后再继续，或检查浏览器声音权限。';
      });
    }
  }
  function go(sec,playing){
    initial=false;t=sec;tail=0;running=playing;last=0;dirty=true;
    if(sec===0)engine.reset();
    sync();label();
  }
  function frame(now){
    const dt=last?Math.min(.15,(now-last)/1000):0;
    if(!asleep&&!document.hidden&&(running||dirty||(!editor&&t>=options.duration))&&(dt>=.03||!last||dirty)){
      last=now;
      if(running){
        t=playingAudio?music.currentTime:Math.max(0,(performance.now()-baseline)/1000);
        if(t>=options.duration||playingAudio&&music.ended){
          t=options.duration;running=false;stopSound();label();
        }
      }else if(!editor&&t>=options.duration){tail+=dt}
      picture();
    }
    requestAnimationFrame(frame);
  }
  function setSound(){
    stopSound();running=false;initial=true;dirty=true;t=stillTime();tail=0;engine.reset();
    if(options.song)music.src=options.song;
    else music.removeAttribute('src');
    music.load();
    if(seek)seek.max=options.duration;
    label();
  }
  setSound();
  play.onclick=()=>go(initial||t>=options.duration?0:t,!running);
  if(seek)seek.oninput=()=>go(+seek.value,false);
  const turn=dx=>{
    if(t<8.9)go(stillTime(),false);
    engine.turn(dx);dirty=true;
  };
  scene.onpointerdown=e=>{drag=e.clientX;scene.setPointerCapture(e.pointerId)};
  scene.onpointermove=e=>{
    if(drag===null)return;
    turn((drag-e.clientX)*3.2/scene.clientWidth);drag=e.clientX;
  };
  scene.onlostpointercapture=()=>{drag=null};
  scene.onkeydown=e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();turn(e.key==='ArrowLeft'?-.1:.1)}
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)go(t,false)});
  scene.addEventListener('webglcontextlost',()=>{
    asleep=true;stopSound();
    el('loading').textContent='图形渲染已暂停，请刷新页面后重试。';el('loading').hidden=false;
  });
  picture();
  if(!engine.ready)throw Error('WebGL');
  el('loading').hidden=true;el('still').hidden=true;
  requestAnimationFrame(frame);
  return {
    setSound,
    refresh(rebuild=true){
      if(rebuild)engine.change(options);
      if(running||t<11.12){go(stillTime(),false);initial=true;label()}
      dirty=true;
    },
    center(){engine.reset();go(stillTime(),false);initial=true;label()},
    sleep(value){if(value&&running)go(t,false);asleep=value;last=0;dirty=true},
    snapshot(){
      const when=t,r=engine.rotation;
      t=stillTime();engine.reset();picture();
      const image=document.createElement('canvas');image.width=1280;image.height=720;
      const ctx=image.getContext('2d');ctx.drawImage(scene,0,0,1280,720);
      paintNote(ctx,options.note,t);
      engine.turn(r);t=when;dirty=true;
      return image.toDataURL('image/jpeg',.88);
    }
  };
}

function startGift(data){
  try{createPlayer(data)}
  catch{
    document.getElementById('scene').hidden=true;
    document.getElementById('play').hidden=true;
    document.getElementById('loading').textContent='静态贺卡 · 用支持 WebGL 2 的浏览器欣赏动画';
  }
}
function makeGift(options,poster){
  // Data is JSON only. Escape all markup before inlining the recipient's note.
  const data=JSON.stringify({items:options.items,note:options.note,duration:options.duration,song:options.song}).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
  const source='const RIDGE='+JSON.stringify(RIDGE)+';\n'+[SnowEngine,paintNote,createPlayer,startGift].map(x=>x.toString()).join('\n')+
    '\nstartGift('+data+');';
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>送你一棵圣诞树</title><link rel="icon" href="data:,">
<style>body{margin:0;background:#010409;color:#cedcf2;font:14px system-ui;display:grid;place-items:center;min-height:100svh}
main{width:min(100vw,calc((100svh - 68px)*1.7777778));text-align:center}section{position:relative;aspect-ratio:16/9}
canvas,img{position:absolute;inset:0;width:100%;height:100%}#caption{pointer-events:none}#scene{touch-action:pan-y;cursor:grab}
button{border:1px solid #536782;border-radius:24px;padding:9px 18px;background:#0d182b;color:inherit;font:inherit;cursor:pointer;margin-top:12px}
#loading{position:absolute;left:0;right:0;bottom:2%;text-shadow:0 0 10px #000}</style>
<main><section><img id="still" src="${poster}" alt="圣诞贺卡"><canvas id="scene" tabindex="0" aria-label="左右拖动旋转圣诞树"></canvas><canvas width="1920" height="1080" id="caption"></canvas><span id="loading">正在点亮星光…</span></section><button id="play">从头播放</button></main>
<script>${source}<\/script></html>`;
}
