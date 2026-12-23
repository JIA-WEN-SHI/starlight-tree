// The order matches the seven suspension points in engine.js.
const defaults=[
  {shape:'card',scene:'deer'},
  {shape:'ball',scene:'photo',map:PATTERNS['水晶球']},
  {shape:'ball',scene:'pines'},
  {shape:'card',scene:'photo',map:PATTERNS['恋人']},
  {shape:'card',scene:'photo',map:PATTERNS['家人']},
  {shape:'card',scene:'photo',map:PATTERNS['旅行']},
  {shape:'card',scene:'cabin'}
];
const labels=['麋鹿','雪人','松林','恋人','家人','旅行','木屋'];
const options={items:defaults.map(p=>({...p})),note:'愿每一颗星，都为你亮起',duration:22,mode:'original',song:''};
const el=id=>document.getElementById(id), files=new Map(), controls=['zoom','contrast','panX','panY'];
let player,active=3, pending=0, busy=false, job=null, url=null;
function message(s,warn=false){
  el('status').textContent=s;
  el('status').classList.toggle('warn',warn);
}
function showIcon(i){
  const b=el('items').children[i], can=b.querySelector('canvas'), c=can.getContext('2d');
  const item=options.items[i];
  b.classList.toggle('mine',files.has(i));
  c.clearRect(0,0,168,168);
  c.save();
  c.beginPath();
  if(item.shape==='ball')c.arc(84,84,77,0,Math.PI*2);
  else c.rect(16,12,136,144);
  c.clip();
  if(item.map){
    const raw=atob(item.map), img=c.createImageData(168,168);
    for(let j=0;j<raw.length;j++){
      const v=raw.charCodeAt(j);
      img.data.set([8+v*.83,14+v*.95,25+v*1.05,255],4*j);
    }
    const temp=document.createElement('canvas');
    temp.width=temp.height=168;temp.getContext('2d').putImageData(img,0,0);
    c.drawImage(temp,0,0);
  }else{
    c.lineWidth=4;c.lineJoin='round';c.lineCap='round';c.strokeStyle='#d4ebff';c.shadowBlur=9;c.shadowColor='#74acff';
    const paths={
      deer:'M64 78 Q84 72 104 78 L116 66 Q122 85 103 91 L98 116 Q84 133 70 116 L65 91 Q46 85 52 66 Z M68 76 Q64 64 50 58 L42 35 M50 57 Q69 61 63 42 M100 76 Q104 64 118 58 L126 35 M118 57 Q99 61 105 42 M78 109 L90 109 M74 93 L76 94 M92 94 L94 93',
      cabin:'M36 84 L84 42 132 84 M48 76 V122 H120 V76 M74 122 V91 H94 V122 M100 54 V37 H112 V65 M36 123 Q50 122 58 124 M115 122 L135 124',
      pines:'M85 31 L56 77 H66 L43 106 H78 M85 31 L114 77 H104 L127 106 H91 M84 63 V131 M52 131 Q68 125 84 128 T118 130'
    };
    c.stroke(new Path2D(paths[item.scene]));
  }
  c.restore();c.strokeStyle='#89abcf';c.lineWidth=2;c.stroke();
}
function select(i){
  active=i;
  Array.from(el('items').children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  const f=files.get(i);
  el('slotName').textContent=(i+1)+' · '+(defaults[i].shape==='ball'?'水晶球':'相片卡')+' / '+(f?'我的照片':labels[i]);
  el('reset').disabled=!f;
  el('crop').hidden=!f;
  el('picker').textContent=f?'更换照片':'＋　选择照片';
  if(f){
    for(const id of controls)el(id).value=f[id];
    el('invert').checked=f.invert;
  }
}
function refresh(i){
  showIcon(i);select(active);
  player.refresh();
  el('again').hidden=true;
  message('照片只在本机处理。确认预览后，再保存礼物。');
}
for(const [i,name] of labels.entries()){
  const button=document.createElement('button');
  button.className='slot';button.type='button';button.title=name;
  button.setAttribute('aria-label','挂饰 '+(i+1)+' '+name);
  const icon=document.createElement('canvas');icon.width=icon.height=168;button.append(icon);
  const num=document.createElement('small');num.textContent=i+1;button.append(num);
  button.onclick=()=>select(i);
  el('items').append(button);showIcon(i);
}
select(active);
el('note').value=options.note;
el('len').textContent=options.note.length+' / 28';
el('picker').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el('file').click()}};
el('file').onchange=async e=>{
  const file=e.target.files[0],i=active;
  e.target.value='';
  if(!file||busy)return;
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)){message('请选择 JPG、PNG 或 WebP 照片。',true);return}
  const ticket=++pending;
  let image;
  try{
    image=await createImageBitmap(file,{imageOrientation:'from-image'});
    if(ticket!==pending||busy){image.close();return}
    if(Math.max(image.width,image.height)>2048){
      const scale=2048/Math.max(image.width,image.height);
      const reduced=await createImageBitmap(image,{resizeWidth:Math.max(1,Math.round(image.width*scale)),resizeHeight:Math.max(1,Math.round(image.height*scale)),resizeQuality:'high'});
      image.close();image=reduced;
      if(ticket!==pending||busy){image.close();return}
    }
    const f={image,zoom:100,contrast:112,panX:0,panY:0,invert:false};
    const map=density(image,f);
    files.get(i)?.image.close();files.set(i,f);
    options.items[i]={shape:defaults[i].shape,scene:'photo',map};
    refresh(i);
  }catch{
    if(files.get(i)?.image!==image)image?.close();
    message('没能读取这张图，请换一张主体清晰的 JPG、PNG 或 WebP 照片。',true);
  }
};
let adjust=0;
for(const control of [...controls,'invert'])el(control).oninput=()=>{
  const i=active,f=files.get(i);
  if(!f)return;
  for(const id of controls)f[id]=Number(el(id).value);
  f.invert=el('invert').checked;
  clearTimeout(adjust);
  adjust=setTimeout(()=>{
    if(files.get(i)!==f||busy)return;
    try{options.items[i].map=density(f.image,f);refresh(i)}
    catch{message('主体移出画面了，请把照片往中间挪。',true)}
  },75);
};
el('reset').onclick=()=>{
  pending++;files.get(active)?.image.close();files.delete(active);
  options.items[active]={...defaults[active]};refresh(active);
};
el('note').oninput=()=>{
  options.note=el('note').value.trim();
  el('len').textContent=el('note').value.length+' / 28';
  el('again').hidden=true;player.refresh(false);
};
el('resetView').onclick=()=>player.center();
el('fullscreen').onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await el('stage').requestFullscreen();
  }catch{message('这个浏览器暂时无法全屏，可将手机横过来预览。',true)}
};
function download(blob,filename){
  const a=el('again');
  if(url)URL.revokeObjectURL(url);
  url=URL.createObjectURL(blob);a.href=url;a.download=filename;
  a.hidden=false;a.click();
}
function lock(value){
  busy=value;
  el('inputs').disabled=el('card').disabled=el('export').disabled=value;
  el('job').hidden=!value;
  for(const id of ['play','seek','resetView'])el(id).disabled=value;
  player.sleep(value);
}
el('card').onclick=()=>{
  try{
    const html=makeGift(options,player.snapshot());
    download(new Blob([html],{type:'text/html;charset=utf-8'}),'星光来信.html');
    message('用浏览器打开贺卡。文件包含粒子图、配乐和祝福，请只发给想送的人。');
  }catch{message('贺卡生成失败，请在电脑的 Chrome 或 Edge 中重试。',true)}
};
el('cancel').onclick=()=>job?.abort();
el('export').onclick=async()=>{
  if(busy)return;
  pending++;job=new AbortController();el('again').hidden=true;el('progress').value=0;
  lock(true);message('正在准备画面，请保持页面打开…');
  try{
    const file=await renderMP4(options,(progress,w)=>{
      el('progress').value=progress;
      message('正在生成 '+(w===1920?'1080p':'720p')+' 视频　'+Math.round(progress*100)+'%');
    },job.signal);
    if(job.signal.aborted)throw Error('已取消导出。');
    download(new Blob([file],{type:'video/mp4'}),'星光来信.mp4');
    message('已生成 '+options.duration+' 秒'+(options.song?'带声':'无声')+'视频。');
  }catch(e){
    message(job.signal.aborted?'已取消导出，修改已保留。':e.message==='audio'?'设备不支持自选音乐编码，请改用原声或保存贺卡。':'当前设备未能生成视频。请用电脑 Chrome 或 Edge 重试，或保存互动贺卡。',!job.signal.aborted);
  }finally{job=null;lock(false)}
};
async function configureMusic(file){
  if(busy)return;
  lock(true);el('job').hidden=true;el('again').hidden=true;
  const previous=customPCM;
  try{
    if(file){
      message('正在本机读取音乐…');
      customPCM=await readMusic(file);
    }
    const mode=file?'custom':el('musicMode').value;
    const seconds=Number(el('duration').value);
    const data=await soundData(mode,seconds);
    if(file){el('mySong').hidden=false;el('musicMode').value=mode}
    options.duration=seconds;options.mode=mode;options.song=data;
    player.setSound();
    message(mode==='original'?'点「从头播放」听原声，可换成自己的音乐。':mode==='silent'?'预览、贺卡和视频都将静音。':'已选本地音乐，从头截取。较短的片段会循环。');
  }catch{
    customPCM=previous;el('duration').value=options.duration;el('musicMode').value=options.mode;
    message('音乐读取失败，请换用较小的 MP3、M4A 或 WAV。',true);
  }finally{lock(false)}
}
el('duration').onchange=el('musicMode').onchange=()=>configureMusic();
el('swap').onclick=()=>el('audioFile').click();
el('audioFile').onchange=e=>{
  const file=e.target.files?.[0];e.target.value='';
  if(file)configureMusic(file);
};
try{
  player=createPlayer(options,true);
  configureMusic();
}catch{
  el('scene').hidden=true;
  el('loading').textContent='当前是静态预览。请使用支持 WebGL 2 的浏览器，开启图形加速。';
  for(const id of ['inputs','play','seek','resetView','export','card']) el(id).disabled=true;
  message('当前设备无法渲染，请换用桌面 Chrome 或 Edge。',true);
}
