const assert = require('node:assert/strict');
global.window={Audio3D:{}};
global.Path2D=class {};
require('../src/vignettes.js');
const api=window.Audio3D;
for(const name of ['past','night','pastPlate','nightPlate'])api[name]={width:1182,height:1330};
const shots=[...api.moods].filter(key=>api.atlasFor(key));
assert.equal(shots.length,12);
function sample(shot,t){
  const events=[];
  let depth=0;
  const ctx=new Proxy({
    save(){ depth++; },restore(){assert(depth>0);depth--;},
    createRadialGradient(){return {addColorStop(){}};},
    drawImage(img,...args){events.push(['image',img,...args]);}
  },{get:(obj,key)=>obj[key]??((...args)=>events.push([key,...args]))});
  api.story(ctx,1280,720,t,.5,shot,t/8,1,0,'alone',0);
  assert.equal(depth,0);
  const background=events.findIndex(event=>event[0]==='image');
  assert.equal(events[background][1],api[api.atlasFor(shot)+'Plate']);
  return [events.slice(0,background+1),events.slice(background+1)];
}
for(const shot of shots){
  const [base,a]=sample(shot,1.3);
  const [other,b]=sample(shot,3.21);
  assert.deepEqual(base,other,shot+' camera moved');
  assert.notDeepEqual(a,b,shot+' foreground did not move');
}
