const assert = require('node:assert/strict');
global.window={Audio3D:{sky:{width:1672,height:941}}};
global.Path2D=class {};
require('../src/vignettes.js');
require('../src/director.js');
const api=window.Audio3D;
for (const [w,h] of [[1280,720],[720,1280]]) {
  const stack=[];
  let scale=1, eyes=0;
  const c=new Proxy({
    save(){stack.push(scale);},
    restore(){scale=stack.pop();},
    scale(x){scale*=x;},
    drawImage(){assert.equal(scale,Math.max(w/1672,h/941));},
    createRadialGradient:()=>({addColorStop(){}}),
    stroke(){if(this.strokeStyle==='#211d26')eyes++;}
  },{get:(obj,key)=>obj[key]??(()=>{})});
  for(const time of [4.1,4.22,4.25,4.3,4.5,9.04,9.22,4.25]){
    api.renderClip(c,w,h,time,60,{beat:0,bass:.2},
      {worldType:'sky',mood:'melancholy',speed:1,react:1,effect:'none'});
    assert.equal(stack.length,0);
    assert.equal(scale,1);
  }
  assert.equal(eyes,5);
}
