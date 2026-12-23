global.window=global;
require('../src/audio_engine.js');
const assert=require('node:assert/strict');
const engine=new Audio3D.AudioEngine({currentTime:0});
engine.mode='file';
let samples=new Float32Array(8000*5);
global.OfflineAudioContext=class{decodeAudioData(){return {getChannelData:()=>samples,sampleRate:8000}}};
(async()=>{
const run=()=>engine.mapBass({arrayBuffer:()=>null},undefined);
await run();assert.equal(engine.bassMap.length,0);
for(let i=0;i<samples.length;i++){
 const t=i/8000;
 samples[i]=.15*Math.sin(2*Math.PI*1800*t);
 if(t>=1 && t%1<.15) samples[i]+=.45*Math.sin(2*Math.PI*65*t);
}
await run();console.log(engine.bassMap);assert.equal(engine.bassMap.length,4);
const progress=t=>{engine.audioEl.currentTime=t;return engine.buildProgress()};
assert.equal(progress(.99),0);assert.equal(progress(1.6),progress(1.95));assert(progress(4.8)>1);assert.equal(progress(.5),0);
console.log("PASS");
})();
