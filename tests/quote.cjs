const assert = require('node:assert/strict');
global.window = { Audio3D: {doomer:{naturalWidth:0}} };
global.Path2D = class {};
global.document = { createElement: () => ({ getContext: () => ctx }) };
let text = [];
const ctx = new Proxy({
  createLinearGradient: () => ({addColorStop(){}}),
  createRadialGradient: () => ({addColorStop(){}}),
  fillText: line => text.push(line)
}, {get: (obj, key) => obj[key] ?? (() => {})});
require('../src/vignettes.js');
function render(time, duration, type='yard', vertical=false) {
  text = [];
  window.Audio3D.drawMood(ctx,vertical?720:1280,vertical?1280:720,time*2,0,type,time,duration);
  return text.join(' ');
}
const quote = 'Ни один человек не может долго быть двуликим: иметь одно лицо для себя, а другое — для толпы. В конце концов он сам перестанет понимать, какое из них подлинное.';
assert.equal(render(45,60),'');
assert.equal(render(48,60),quote);
assert.equal(render(60,60,'yard',true),quote);
assert.equal(render(10,60),'');
assert.equal(render(55,0),'');
assert.equal(render(55,60,'diner'),'');
assert.equal(render(4,10),'');
assert.equal(render(9,10),quote);
