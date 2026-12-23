// The encoder delay is removed by the MP4 edit list, including in the HTML preview.
function originalSound(seconds){
  const bytes=Uint8Array.from(atob(ORIGINAL_TRACK.data),c=>c.charCodeAt(0));
  let offset=0;
  const frames=ORIGINAL_TRACK.sizes.map(size=>{offset+=size;return bytes.subarray(offset-size,offset)});
  // One extra eight-second phrase on a beat boundary. Preserve the opening and the final decay.
  if(seconds===22)frames.splice(590,0,...frames.slice(215,590));
  return {frames,span:1024,skip:1024,codec:'aac',config:Uint8Array.of(17,144,86,229,0)};
}
const readData=blob=>new Promise((ok,fail)=>{
  const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=fail;r.readAsDataURL(blob);
});
let customPCM=null;
async function readMusic(file){
  if(file.size>60*1024*1024)throw Error('请选择小于 60 MB 的音乐。');
  const context=new OfflineAudioContext(2,1,48000);
  const decoded=await context.decodeAudioData(await file.arrayBuffer());
  if(decoded.duration<.5)throw Error('音乐太短了。');
  const buf=new Float32Array(48000*22*2);
  const l=decoded.getChannelData(0),r=decoded.getChannelData(Math.min(1,decoded.numberOfChannels-1));
  const fade=Math.min(6000,Math.floor(l.length/6));
  for(let i=0;i<buf.length/2;i++){
    const j=i%(l.length-fade),blend=j/fade;
    for(let k=0;k<2;k++){
      const ch=k?r:l;
      buf[2*i+k]=i!==j && j<fade?ch[j]*blend+ch[l.length-fade+j]*(1-blend):ch[j];
    }
  }
  return buf;
}
function selectedSamples(seconds){
  const samples=customPCM.slice(0,seconds*96000);
  for(let i=0;i<48000;i++){
    const j=samples.length-2-2*i,env=Math.sin(i/48000*Math.PI*.5)**2;
    samples[j]*=env;samples[j+1]*=env;
  }
  return samples;
}
function wave(samples){
  const data=new ArrayBuffer(44+2*samples.length),v=new DataView(data);
  const word=(i,s)=>Array.from(s).forEach((c,k)=>v.setUint8(i+k,c.charCodeAt(0)));
  const n=(i,k)=>v.setUint32(i,k,true);
  word(0,'RIFF');n(4,data.byteLength-8);word(8,'WAVEfmt ');n(16,16);n(20,131073);
  n(24,48000);n(28,192000);n(32,1048580);word(36,'data');n(40,data.byteLength-44);
  for(let i=0;i<samples.length;i++)v.setInt16(44+i*2,Math.round(Math.max(-1,Math.min(1,samples[i]))*32767),true);
  return new Blob([data],{type:'audio/wav'});
}
async function soundData(mode,seconds){
  if(mode==='silent')return '';
  const file=mode==='original'?silverMovie([],new Uint8Array(),0,0,30,originalSound(seconds),seconds):wave(selectedSamples(seconds));
  return readData(file);
}
async function getAudioTrack(opt,signal){
  if(opt.mode==='silent')return null;
  if(opt.mode==='original')return originalSound(opt.duration);
  if(!window.AudioEncoder)throw Error('audio');
  const samples=selectedSamples(opt.duration);
  for(const codec of ['mp4a.40.2','opus']){
    const settings={codec,sampleRate:48000,numberOfChannels:2,bitrate:176000};
    if(codec==='opus')settings.opus={frameDuration:20000};
    const aac=codec!=='opus',span=aac?1024:960;
    const frames=[];let failed,config=Uint8Array.of(17,144),skip=aac?1024:312;
    const enc=new AudioEncoder({
      output(c,m){
        const d=m?.decoderConfig?.description;
        if(d&&aac)config=new Uint8Array(d);
        if(d&&!aac&&d.byteLength>12)skip=new DataView(d).getUint16(10,true);
        const buf=new Uint8Array(c.byteLength);
        c.copyTo(buf);frames.push(buf);
      },error(e){failed=e}
    });
    try{
      if(!(await AudioEncoder.isConfigSupported(settings)).supported)continue;
      enc.configure(settings);
      for(let i=0;i<samples.length/2+span;i+=span){
        if(signal.aborted)throw Error('cancel');
        const part=new Float32Array(span*2);
        part.set(samples.subarray(i*2,(i+span)*2));
        const frame=new AudioData({format:'f32',sampleRate:48000,numberOfChannels:2,numberOfFrames:span,timestamp:Math.round(i*1e6/48000),data:part});
        try{enc.encode(frame)}finally{frame.close()}
        if(enc.encodeQueueSize>36)await new Promise(r=>setTimeout(r,4));
        if(failed)throw failed;
      }
      await enc.flush();
      if(!failed&&frames.length*span>=samples.length/2+skip)
        return {frames,span,skip,config,codec:aac?'aac':'opus'};
    }catch{if(signal.aborted)throw Error('cancel')}
    finally{if(enc.state!=='closed')enc.close()}
  }
  throw Error('audio');
}
