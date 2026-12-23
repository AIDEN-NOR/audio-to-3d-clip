const assert = require('node:assert/strict');
global.window={Audio3D:{doomer:{naturalWidth:0}}};
global.Path2D=class {};
global.document={createElement:()=>({getContext:()=>ctx})};
let lines=[];
const ctx=new Proxy({
  createLinearGradient:()=>({addColorStop(){}}),
  createRadialGradient:()=>({addColorStop(){}}),
  measureText:t=>({width:t.length*10}),
  fillText:t=>lines.push(t)
},{get:(obj,key)=>obj[key]??(()=>{})});
require('../src/director.js');
require('../src/vignettes.js');
const api=window.Audio3D;
for (const drop of [17,21]){
  const frames=Array.from({length:1600},(_,i)=>i<drop*40?[.1,.1,.1,0]:[.8,.7,.5,i===drop*40?1:0]);
  const cuts=api.structure(frames,40);
  assert.equal(cuts[3],drop);
  assert(cuts.every((t,i)=>!i||t>cuts[i-1]));
  assert.equal(api.chapterAt(cuts,drop),3);
}
const options={worldType:'auto',mood:'melancholy',speed:1,react:1,shake:.5,ending:'quote',text:'Тест финала'};
for(const mood of ['melancholy','anger','nostalgia','alone','joy','fear']){
  for(const time of [2,10,20,30,45,58,4]){
    lines=[];
    api.renderClip(ctx,720,1280,time,60,{beat:.6,bass:.7},{...options,mood,effect:'auto'});
    assert.equal(lines.includes(options.text),time===58);
  }
}
const quiet=[],loud=[];
for(let n=0;n<100;n++){
  for(const soft of [true,false]){
    const frames=Array.from({length:960},(_,i)=>i<640?[.5,n/100,.2,0]:
      soft?[.02,.01,0,0]:[.94,.85,.67,Number(i%15===0)]);
    const result=api.chooseFinale(frames);
    assert.deepEqual(result,api.chooseFinale(frames.map(row=>row.slice())));
    if(result.ending==='quote')assert(api.quotes.includes(result.text));
    (soft?quiet:loud).push(result.ending);
  }
}
assert(quiet.filter(x=>x==='quote').length>loud.filter(x=>x==='quote').length);
assert.deepEqual(new Set([...quiet,...loud]),new Set(['vanish','blackout','quote']));
