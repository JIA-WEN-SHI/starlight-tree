/* H.264 with optional AAC or Opus. The same muxer prepares audio-only previews. */
function silverMovie(chunks,avcc,w,h,rate,audio,seconds){
 const u8=(...s)=>Uint8Array.from(s),zeros=n=>new Uint8Array(n),s=x=>u8(...Array.from(x,c=>c.charCodeAt(0)));
 const u16=n=>u8(n>>>8,n),u32=n=>u8(n>>>24,n>>>16,n>>>8,n);
 function cat(...arr){let bytes=new Uint8Array(arr.reduce((a,b)=>a+b.length,0)),i=0;for(const a of arr){bytes.set(a,i);i+=a.length}return bytes}
 const box=(id,...data)=>cat(u32(8+data.reduce((a,b)=>a+b.length,0)),s(id),...data);
 const full=(id,flags,...data)=>box(id,u32(flags),...data);
 const matrix=cat(u32(65536),zeros(12),u32(65536),zeros(12),u32(1073741824));
 const count=chunks.length,scale=rate*1000,duration=seconds*scale;
 const ftyp=box('ftyp',s('isom'),u32(512),s('isomiso2avc1mp41'));
 const mvhd=full('mvhd',0,zeros(8),u32(scale),u32(duration),u32(65536),u16(256),zeros(10),matrix,zeros(24),u32(3));
 const tkhd=full('tkhd',7,zeros(8),u32(1),u32(0),u32(duration),zeros(16),matrix,u32(w*65536),u32(h*65536));
 const mdhd=full('mdhd',0,zeros(8),u32(scale),u32(duration),u16(0x55c4),u16(0));
 const hdlr=full('hdlr',0,u32(0),s('vide'),zeros(12),s('Snowlight'),u8(0));
 const vmhd=full('vmhd',1,zeros(8)),dinf=box('dinf',full('dref',0,u32(1),full('url ',1)));
 const avc1=box('avc1',zeros(6),u16(1),zeros(16),u16(w),u16(h),u32(72*65536),u32(72*65536),u32(0),u16(1),zeros(32),u16(24),u16(65535),box('avcC',avcc));
 const stsd=full('stsd',0,u32(1),avc1);
 const stts=full('stts',0,u32(1),u32(count),u32(1000));
 const stsc=full('stsc',0,u32(1),u32(1),u32(count),u32(1));
 const stsz=full('stsz',0,u32(0),u32(count),...chunks.map(f=>u32(f.data.length)));
 const keys=chunks.flatMap((c,i)=>c.key?[u32(i+1)]:[]);
 const stss=full('stss',0,u32(keys.length),...keys);
 const order=chunks.map((ch,i)=>Math.round(ch.t*rate/1000000)-i);
 const ctts=order.some(x=>x!==0)?full('ctts',0x01000000,u32(count),...order.map(x=>cat(u32(1),u32(x*1000)))):zeros(0);
 const videoBytes=chunks.reduce((n,c)=>n+c.data.length,0);
 function audioTrack(offset){
   if(!audio)return zeros(0);
   const {frames,skip,span,codec,config}=audio;
   const aac=codec==='aac';
   const header=full('tkhd',7,zeros(8),u32(2),u32(0),u32(duration),zeros(8),u16(0),u16(0),u16(256),u16(0),matrix,zeros(8));
   const edit=box('edts',full('elst',0,u32(1),u32(duration),u32(skip),u32(65536)));
   const media=full('mdhd',0,zeros(8),u32(48000),u32(frames.length*span),u16(0x55c4),u16(0));
   const handler=full('hdlr',0,u32(0),s('soun'),zeros(12),s('Starlight'),u8(0));
   const descriptor=(tag,bytes)=>cat(u8(tag,bytes.length),bytes);
   const codecBox=aac ? full('esds',0,descriptor(3,cat(u16(2),u8(0),
     descriptor(4,cat(u8(64,21,0,32,0),u32(384000),u32(192000),descriptor(5,config))),descriptor(6,u8(2)))))
     : box('dOps',u8(0,2),u16(skip),u32(48000),u16(0),u8(0));
   const entry=box(aac?'mp4a':'Opus',zeros(6),u16(1),zeros(8),u16(2),u16(16),zeros(4),u32(48000*65536),codecBox);
   const table=box('stbl',full('stsd',0,u32(1),entry),
     full('stts',0,u32(1),u32(frames.length),u32(span)),
     full('stsc',0,u32(1),u32(1),u32(frames.length),u32(1)),
     full('stsz',0,u32(0),u32(frames.length),...frames.map(x=>u32(x.length))),
     full('stco',0,u32(1),u32(offset)));
   return box('trak',header,edit,box('mdia',media,handler,box('minf',full('smhd',0,zeros(4)),dinf,table)));
 }
 function movie(offset){
   const stbl=box('stbl',stsd,stts,ctts,stss,stsc,stsz,full('stco',0,u32(1),u32(offset)));
   const track=count?box('trak',tkhd,box('mdia',mdhd,hdlr,box('minf',vmhd,dinf,stbl))):zeros(0);
   return box('moov',mvhd,track,audioTrack(offset+videoBytes));
 }
 const moov=movie(ftyp.length+movie(0).length+8);
 const frames=audio?.frames||[];
 const size=8+videoBytes+frames.reduce((n,c)=>n+c.length,0);
 return new Blob([ftyp,moov,u32(size),s('mdat'),...chunks.map(f=>f.data),...frames],{type:count?'video/mp4':'audio/mp4'});
}
async function renderMP4(opt,progress,signal){
 const fps=30,frames=opt.duration*fps;
 const audio=await getAudioTrack(opt,signal);
 if(typeof VideoEncoder==='undefined'||typeof VideoFrame==='undefined')throw Error('当前浏览器没有开启视频编码。请把制作台保存到电脑，用 Chrome 或 Edge 打开。');
 let config;
 for(let w of [1920,1280]){
  for(let profile of ['64002a','4d002a','42002a']){
    const trial={codec:'avc1.'+profile,width:w,height:w*9/16,framerate:fps,bitrate:w===1920?18000000:9800000,latencyMode:'realtime',avc:{format:'avc'}};
    if((await VideoEncoder.isConfigSupported(trial)).supported){config=trial;break}
  }
  if(config)break;
 }
 if(!config)throw Error('当前设备无法编码 H.264。请用电脑的 Chrome 或 Edge 打开，或先保存互动贺卡。');
 const w=config.width,h=config.height;
 let buffer=document.createElement('canvas'),gross=document.createElement('canvas');
 gross.width=w;gross.height=h;
 const ctx=gross.getContext('2d',{alpha:false});
 const parts=[];let desc=null,failed;
 let enc=new VideoEncoder({output:(chunk,info)=>{
  if(info?.decoderConfig?.description)desc=new Uint8Array(info.decoderConfig.description).slice();
  let data=new Uint8Array(chunk.byteLength);chunk.copyTo(data);parts.push({data,t:chunk.timestamp,key:chunk.type==='key'});
 },error:e=>{failed=e}});
 let fx;
 const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 try{
   enc.configure(config);
   fx=SnowEngine(buffer,opt);fx.resize(w,h);

   for(let i=0;i<frames;i++){
     if(signal.aborted)throw Error('已取消导出。');
     while(enc.encodeQueueSize>5&&!failed&&!signal.aborted)await pause(8);
     if(failed)throw failed;
     let sec=i/fps,age=sec;
     fx.draw(Math.max(age,0));ctx.drawImage(buffer,0,0);
     paintNote(ctx,opt.note,age);
     const at=Math.round(i*1e6/fps),f=new VideoFrame(gross,{timestamp:at,duration:Math.round((i+1)*1e6/fps)-at});
     try{enc.encode(f,{keyFrame:i%(fps*2)===0})}finally{f.close()}
     if(i%4===0){progress(i/frames,w);await pause(0)}
   }
   await enc.flush();
   if(failed)throw failed;
   if(parts.length!==frames||!desc||!fx.ready)throw Error('视频没有完整写入。请保持窗口开启后重试。');
   return silverMovie(parts,desc,w,h,fps,audio,opt.duration)
 }finally{
   if(enc.state!=='closed')enc.close();
   buffer.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();gross.width=0;
 }
}
