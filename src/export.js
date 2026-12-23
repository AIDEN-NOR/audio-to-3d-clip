(function(ns) {
  'use strict';
  // This function runs in a dedicated worker. No playback clock or DOM.
  async function encode({o,w,h,fps,quality,channels,analysis,avatar,images,three}) {
    const {Muxer,ArrayBufferTarget}=self.muxLibrary;
    const target=new ArrayBufferTarget();
    const rate=48000, samples=channels[0].length, duration=samples/rate;
    const count=Math.ceil(duration*fps);
    const mux=new Muxer({target,firstTimestampBehavior:'offset',
      video:{codec:'V_VP8',width:w,height:h,frameRate:fps},
      audio:{codec:'A_OPUS',numberOfChannels:channels.length,sampleRate:rate}});
    const screen=new OffscreenCanvas(w,h);
    const ctx=screen.getContext('2d',{alpha:false,willReadFrequently:true});
    const api=self.Audio3D;
    api.doomer=avatar;
    Object.assign(api,images);
    let world;
    if(!api.moods.has(o.worldType)){
      if (three.url) importScripts(three.url);
      else importScripts(URL.createObjectURL(new Blob([three.code],{type:'text/javascript'})));
      world=new api.World3D(w,h);
      world.setPalette(o.palette);
      world.setWorld(o.worldType);
    }
    const videoConfig={codec:'vp8',width:w,height:h,framerate:fps,
      bitrate:Math.round(w*h*fps*quality),latencyMode:'quality'};
    const audioConfig={codec:'opus',sampleRate:rate,numberOfChannels:channels.length,bitrate:160000};
    if(!(await VideoEncoder.isConfigSupported(videoConfig)).supported ||
       !(await AudioEncoder.isConfigSupported(audioConfig)).supported) throw Error('Кодеки VP8 и Opus недоступны');
    let failure;
    const error=e=>{failure=e;};
    const video=new VideoEncoder({output:(chunk,meta)=>mux.addVideoChunk(chunk,meta),error});
    const audio=new AudioEncoder({output:(chunk,meta)=>mux.addAudioChunk(chunk,meta),error});
    video.configure(videoConfig);audio.configure(audioConfig);
    let cursor=0, hit=0, last=-10;
    const {frames,hits}=analysis;
    const yieldTask=()=>new Promise(resolve=>setTimeout(resolve,4));
    for(let i=0;i<count;i++){
      while(video.encodeQueueSize>8 || audio.encodeQueueSize>20){
        if(failure) throw failure;
        await yieldTask();
      }
      if(failure) throw failure;
      const t=i/fps;
      while(hit<hits.length && hits[hit]<=t)last=hits[hit++];
      const [bass,mid,high]=frames[Math.min(frames.length-1,Math.floor(t*40))];
      const beat=Math.exp(-10*(t-last));
      let build=0;
      const limit=Math.min(hits.length,24);
      for(let j=0;j<limit;j++)build+=Math.max(0,Math.min(1,(t-hits[j])/.42))*1.1/limit;
      api.renderClip(ctx,w,h,t,duration,{bass,mid,high,beat,bins:null},o,world,1/fps,build);
      const timestamp=Math.round(t*1e6);
      const frame=new VideoFrame(screen,{timestamp,duration:Math.round(Math.min(duration,(i+1)/fps)*1e6)-timestamp});
      video.encode(frame,{keyFrame:i%(fps*2)===0});
      frame.close();
      while(cursor<Math.min(samples,(i+1)*rate/fps)){
        const n=Math.min(960,samples-cursor);
        const data=new Float32Array(n*channels.length);
        channels.forEach((plane,j)=>data.set(plane.subarray(cursor,cursor+n),j*n));
        const packet=new AudioData({format:'f32-planar',sampleRate:rate,numberOfChannels:channels.length,
          numberOfFrames:n,timestamp:Math.round(cursor*1e6/rate),data});
        audio.encode(packet);packet.close();cursor+=n;
      }
      if(i%Math.ceil(fps/3)===0)postMessage({percent:Math.floor(100*i/count)});
    }
    await Promise.all([video.flush(),audio.flush()]);
    if(failure)throw failure;
    video.close();audio.close();mux.finalize();
    postMessage({file:target.buffer},[target.buffer]);
  }

  ns.exportClip=async function(file,analysis,o,settings,onProgress,signal) {
    if(!window.VideoEncoder || !window.AudioEncoder || !window.OffscreenCanvas)
      throw Error('Откройте в Chrome или выберите обычную запись');
    const {height,fps,quality}=settings;
    const landscape=o.format==='16:9';
    const width=Math.round(height*16/9);
    const decoder=new OfflineAudioContext(2,1,48000);
    const pcm=await decoder.decodeAudioData(await file.arrayBuffer());
    const channels=Array.from({length:Math.min(2,pcm.numberOfChannels)},(_,i)=>pcm.getChannelData(i).slice());
    await ns.doomer.decode();
    const avatar=await createImageBitmap(ns.doomer);
    const shots=o.worldType==='auto'?ns.plan(o.cuts,pcm.duration,o.mood).map(s=>s.shot):[o.worldType];
    const keys=new Set(shots.map(shot=>ns.atlasFor(shot)||({kitchen:'kitchenGuest',sky:'sky'})[shot]).filter(Boolean));
    for(const key of ['night','past'])if(keys.has(key))keys.add(key+'Plate');
    const images={};
    for(const key of keys){
      signal.throwIfAborted();
      await ns[key].decode();
      images[key]=await createImageBitmap(ns[key]);
    }
    signal.throwIfAborted();
    // Serialise shared scene functions to support direct file:// launches too.
    const source=['self.Audio3D={};',
      ...[ns.installScenes,ns.installWorld,ns.installDirector].map(fn=>'('+fn+')(self.Audio3D);'),
      'self.muxLibrary=('+ns.loadMuxer+')();',
      'onmessage=e=>('+encode+')(e.data).catch(err=>postMessage({error:err.message}));'].join('\n');
    const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
    const worker=new Worker(url);
    try {
      return await new Promise((resolve,reject)=>{
        signal.addEventListener('abort',()=>reject(signal.reason),{once:true});
        worker.onerror=e=>reject(Error(e.message || 'Ошибка фонового рендера'));
        worker.onmessage=({data})=>{
          if(data.error)reject(Error(data.error));
          else if(data.file)resolve(new Blob([data.file],{type:'video/webm'}));
          else onProgress(data.percent);
        };
        worker.postMessage({o,analysis,avatar,images,channels,w:landscape?width:height,h:landscape?height:width,
          fps,quality,three:{url:document.querySelector('script[data-three]').src,code:document.querySelector('script[data-three]').textContent}},[avatar,...Object.values(images),...channels.map(c=>c.buffer)].filter(Boolean));
      });
    } finally {worker.terminate();URL.revokeObjectURL(url);}
  };
})(window.Audio3D);
