// Shared by the editor, the video exporter and the offline gift.
function paintNote(ctx,text,time){
  if (!text || time<9.25) return;
  const ratio=ctx.canvas.width/1920;
  ctx.save();
  ctx.scale(ratio,ratio);
  ctx.font='500 31px system-ui, "Microsoft YaHei", sans-serif';
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.globalAlpha=Math.min(1,(time-9.25)*1.55);
  ctx.fillStyle='#e1ecff';
  ctx.shadowColor='#18365c';
  ctx.shadowBlur=6;
  ctx.fillText(text,960,1043,1540);
  ctx.restore();
}
function createPlayer(options,editor=false){
  const el=id=>document.getElementById(id);
  const scene=el('scene'), caption=el('caption').getContext('2d');
  const engine=SnowEngine(scene,options);
  const width=Math.min(1920,Math.max(scene.clientWidth<560?1024:1440,Math.round(scene.clientWidth*(devicePixelRatio||1)/16)*16));
  engine.resize(width,width*9/16);
  const seek=el('seek'), play=el('play');
  let t=editor?12.4:0, live=!editor, last=0, dirty=true, sleeping=false, drag=null;
  function paint(){
    engine.draw(t);
    caption.clearRect(0,0,1920,1080);
    paintNote(caption,options.note,t);
    if(seek){
      seek.value=Math.min(t,14);
      el('clock').textContent='00:'+String(Math.min(14,t|0)).padStart(2,'0')+' / 00:14';
    }
    dirty=false;
  }
  function label(){
    play.textContent=live?'Ⅱ　暂停':(t===0||t>=14||editor&&initial?'▶　从头播放':'▶　继续播放');
    play.setAttribute('aria-label',play.textContent.slice(2).trim());
  }
  let initial=editor;
  function frame(now){
    const dt=last?Math.min(.115,(now-last)/1000):0;
    if(!sleeping && !document.hidden && (live||dirty||(!editor&&t>=14)) && (dt>=.030||!last||dirty)){
      last=now;
      if(live){
        t+=dt;
        if(t>=14){live=false;t=14;label()}
      }else if(t>=14 && !editor){ t+=dt; }
      paint();
    }
    requestAnimationFrame(frame);
  }
  function go(sec,playing){
    initial=false; t=sec;live=playing;last=0;dirty=true;
    if(sec===0)engine.reset();
    label();
  }
  play.onclick=()=>go((initial||t>=14)?0:t,!live);
  if(seek)seek.oninput=()=>go(+seek.value,false);
  const turn=dx=>{
    if(t<8.9)go(12.4,false);
    engine.turn(dx);dirty=true;
  };
  scene.onpointerdown=e=>{drag=e.clientX;scene.setPointerCapture(e.pointerId)};
  scene.onpointermove=e=>{
    if(drag===null)return;
    turn((drag-e.clientX)*3.2/scene.clientWidth);
    drag=e.clientX;
  };
  scene.onlostpointercapture=()=>{drag=null};
  scene.onkeydown=e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();turn(e.key==='ArrowLeft'?-.1:.1)}
  };
  scene.addEventListener('webglcontextlost',()=>{
    sleeping=true;
    el('loading').textContent='图形渲染已暂停，请刷新页面后重试。';
    el('loading').hidden=false;
  });
  paint();label();
  if(!engine.ready) throw Error('WebGL');
  el('loading').hidden=true;
  el('still').hidden=true;
  requestAnimationFrame(frame);
  return {
    refresh(rebuild=true){
      if(rebuild)engine.change(options);
      if(live||t<9.95)go(12.4,false);
      dirty=true;
    },
    center(){engine.reset();go(10.82,false)},
    sleep(value){sleeping=value;last=0;dirty=true},
    snapshot(){
      const when=t;
      t=12.4;engine.reset();paint();
      const image=document.createElement('canvas');image.width=1280;image.height=720;
      const ctx=image.getContext('2d');
      ctx.drawImage(scene,0,0,1280,720);
      paintNote(ctx,options.note,t);
      t=when;dirty=true;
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
  const data=JSON.stringify(options).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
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
