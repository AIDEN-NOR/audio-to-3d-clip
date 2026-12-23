(function (ns) {
  'use strict';

  function ink(c) {
    return {
      rect(x,y,w,h,color) {
        c.fillStyle = color;
        c.fillRect(x,y,w,h);
      },
      path(data,color,stroke,width=1) {
        const p = new Path2D(data);
        if (color) { c.fillStyle = color; c.fill(p); }
        if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(p); }
      },
      glow(x,y,r,color) {
        const g = c.createRadialGradient(x,y,0,x,y,r);
        g.addColorStop(0,color);
        g.addColorStop(1,'transparent');
        c.fillStyle = g;
        c.fillRect(x-r,y-r,2*r,2*r);
      }
    };
  }

  // Кэшируем фасады и ветви, каждый кадр двигаем только слои.
  function street() {
    const layer = document.createElement('canvas');
    layer.width = 1600;
    layer.height = 720;
    const c = layer.getContext('2d');
    const {rect,path,glow} = ink(c);
    let seed = 1401;
    const rand = () => (seed = seed*16807%2147483647)/2147483647;
    const sky = c.createLinearGradient(0,0,0,720);
    ['#26374c','#ad8290','#48586b'].forEach((color,i)=>sky.addColorStop(i/2,color));
    rect(0,0,1600,720,sky);
    for(let x=0;x<1600;x+=87) rect(x,260+rand()*95,91,300,'#716674');
    function block(x,y,cols,scale) {
      c.save();
      c.translate(x,y);
      c.scale(scale,scale);
      const w = cols*40;
      rect(-3,-6,w+6,7,'#222c39');
      rect(0,-8,w,2,'#b4bbc4');
      rect(w,-4,45,450,'#253142');
      for(let i=0;i<cols;i++){
        const a = i*40;
        if(i%5===1) rect(a,-18,32,12,'#384054');
        if(i%7===2) path('M'+a+' 0v-48m-15 6h30m-25 8h20',null,'#182333',1.5);
        for(let j=0;j<12;j++){
          const b=j*36;
          rect(a,b,40,36,'#2d3849');
          rect(a+1,b+1,39,35,rand()<.5?'#485364':'#424e60');
          const balcony=i%4===0;
          const size=balcony?35:22;
          const left=a+(40-size)/2;
          const lit=rand()<.24;
          rect(left-2,b+6,size+4,21,'#202836');
          rect(left,b+8,size,17,lit?(rand()<.82?'#ffc68b':'#b4d7de'):'#28374a');
          if(lit) glow(left+10,b+17,30,'#ffb45655');
          rect(left+size*.6,b+8,2,17,'#333643');
          rect(left,b+8,size,rand()*8,'#20273988');
          if(balcony) rect(a,b+22,40,12,'#69717e');
          rect(left-1,b+26,size+2,2,'#a8abb3');
        }
      }
      c.restore();
    }
    block(524,280,18,.61);
    block(-30,109,16,1.08);
    block(1000,166,19,1);
    rect(0,519,1600,201,'#8592a4');
    path('M753 519L940 519 1500 720H380Z','#525e70');
    for(let i=0;i<1100;i++) rect(rand()*1600,520+rand()*200,rand()*48,rand()*3,'#293a5029');
    for(const x of [515,700,932,1290]){
      function branch(a,b,len,angle) {
        const u=a+len*Math.sin(angle), v=b-len*Math.cos(angle);
        path('M'+a+' '+b+'L'+u+' '+v,null,'#1a2636',len*.065);
        if(len>12) for(const sign of [-1,1]) branch(u,v,len*.72,angle+sign*rand()*.83);
      }
      branch(x,558,85,0);
    }
    return layer;
  }

  let skyline;
  ns.drawYard = function(c,w,h,t,energy) {
    skyline ||= street();
    c.save();
    c.translate(w/2,0);
    c.scale(h/720,h/720);
    const {rect,path,glow} = ink(c);
    const drift = Math.sin(t*.13);
    c.drawImage(skyline,-800+drift*23,0);
    c.save();
    c.translate(37*drift,0);
    path('M-810 22 Q-280 272 110 137 Q460 211 810 42 M-810 62 Q-280 298 110 146 Q460 250 810 58',null,'#162233',2);
    path('M113 610L110 113 55 113',null,'#1a2535',9);
    rect(31,111,51,9,'#292d38');
    rect(36,120,41,5,'#fff2bb');
    path('M36 125L-104 592H238L77 125Z','#ffd28212');
    glow(56,125,124+energy*26,'#ffbc6299');
    glow(56,125,39,'#fff2bdcc');
    // Скамейка и следы на снегу
    for(const x of [-55,65]) rect(x,577,7,44,'#182132');
    for(const y of [564,577,593]) rect(-72,y,163,10,'#392933');
    rect(-72,590,163,4,'#bec6d2');
    c.restore();
    // Фигура в вязаной шапке у края кадра
    c.save();
    c.translate(w>h?-330:-120,477+Math.sin(t*1.6)*2);
    c.scale(w>h?1:.72,w>h?1:.72);
    path('M-95 266L-93 138Q-90 104 -50 93Q-79 54 -38 48L-38 0H30L26 75Q74 99 68 138L86 266Z','#101927');
    path('M-35 -7Q-50 37 -9 63L20 65L28 42L35 34L31 12L37 4Z','#a28b85');
    path('M-44 20Q-63 -43 -12 -48Q37 -54 39 3L-9 12L-17 42Z','#111927');
    path('M-47 15L38 -2 M-40 65Q-2 68 37 102 M-64 110Q-15 102 8 147',null,'#303b4b',6);
    path('M10 19l17 -2M22 44l9 1',null,'#302838',3);
    path('M28 45l34 9',null,'#d9cac0',4);
    glow(62,54,10,'#ff661b');
    for(let i=0;i<32;i++){
      const age=(i/32+t*.32)%1;
      glow(63+age*34+Math.sin(age*10-t*2)*age*25,53-age*129,5+age*21,'rgba(230,235,255,'+.35*(1-age)+')');
    }
    c.restore();
    for(let i=0;i<560;i++){
      const r=1+(i%4)*.55;
      const x=((i*317+t*19*r)%1440)-720+13*Math.sin(t+i);
      rect(x,(i*151+t*24*r)%720,r,r,'#eff6ff99');
    }
    c.restore();
  };

  ns.drawFinale = function(c,w,h,t,duration) {
    const span = Math.min(12,duration*.18);
    const elapsed = t-(duration-span);
    if (!span || elapsed<=0) return;
    c.save();
    const alpha = Math.min(1,elapsed/(span*.2));
    c.globalAlpha = alpha;
    const {rect,path,glow} = ink(c);
    rect(0,0,w,h,'#07082499');
    c.translate(w*.5,h*(.45+.06*(1-alpha)));
    const scale = Math.min(h/560,w/415);
    c.scale(scale,scale);
    c.lineJoin = c.lineCap = 'round';
    const cyan='#6cfff7', dark='#161139', skin='#eda3b7';
    glow(0,0,290,'#a543dfcc');
    c.strokeStyle=cyan;
    c.lineWidth=2;
    c.beginPath();
    c.arc(0,-29,137,0,Math.PI*2);
    c.stroke();
    c.translate(0,Math.sin(t*2)*3);
    // Высокий хвост, куртка и светящийся воротник
    path('M-34 -99Q-154 -215 -151 -33Q-135 76 -182 105Q-88 88 -99 -11Q-101 -112 -44 -69Z','#492574',cyan,2);
    path('M-148 45Q-122 17 -131 -56Q-118 -18 -124 26Z','#ef49aa');
    path('M-190 760L-150 222L-123 106L-60 73L-83 25L91 21L64 78L121 115L155 222L190 760Z',dark,cyan,3);
    path('M-31 16L-32 78L-56 91L0 164L53 88L28 75L26 19Z',skin);
    path('M-31 24L-31 78L26 52L27 17Z','#993d78');
    path('M-77 53L-5 159L66 59L34 168L0 205Z','#502776','#ff66c4',5);
    path('M-115 127L-52 155L-26 217M-119 144L-61 170',null,cyan,4);
    path('M-67 -68Q-75 21 -10 53Q2 61 19 50Q64 18 63 -67Z',skin,dark,3);
    path('M-65 -65L-44 2L-15 45Q-63 25 -65 -65Z','#bb5489');
    path('M-67 13Q-116 -114 -13 -134Q90 -142 71 -12L52 7L42 -75Q11 -34 -34 -30L-8 -64Q-41 -33 -67 13Z','#271850',cyan,2);
    path('M-78 -29Q-47 -96 19 -110Q-46 -110 -78 -29M26 -111L59 -83L66 -52Z','#ad4dcb');
    path('M-43 -17Q-24 -25 -11 -14M16 -14Q32 -24 47 -19',null,dark,4);
    for(const x of [-27,29]){
      path('M'+(x-18)+' -6q18 5 35 0q-17 20 -35 0','#fff0e7',dark,2);
      rect(x-5,-3,10,6,cyan);
      rect(x-1,-3,3,6,dark);
    }
    path('M3 2L0 13L6 14M-9 26Q3 33 17 23',null,'#873259',2);
    path('M-53 4L-38 17H-24M43 7L33 17',null,cyan,2);
    glow(-55,18,24,cyan);
    // Ладонь обращена к зрителю, пальцы сгибаются последовательно.
    const phase=elapsed*3.6;
    c.translate(104,72+8*Math.cos(phase));
    c.rotate(.18+.09*Math.sin(phase));
    path('M-16 35L-30 340L37 340L16 32Z','#37235d',cyan,3);
    path('M-17 43Q-34 25 -37 2Q-34 -8 -24 5L-19 10L-20 -9H22L23 14L15 43Z',skin,dark,2);
    for(let i=0;i<4;i++){
      const bend=(1-Math.cos(phase-i*.24))/2;
      const len=[41,51,46,34][i];
      c.save();
      c.translate(i*10.6-15,-5);
      c.rotate((i-1.5)*.09);
      const joint=-len*(.58-.31*bend);
      const tip=joint+len*(bend*.86-.42);
      c.lineWidth=11;
      path('M0 0V'+joint,null,dark,12);
      path('M0 0V'+joint,null,skin,9);
      path('M0 '+joint+'L-1 '+tip,null,'#a94477',10);
      path('M0 '+joint+'L-1 '+tip,null,'#ffd2c9',8);
      rect(-4,tip-2,6,4,cyan);
      c.restore();
    }
    rect(-21,45,43,6,cyan);
    c.restore();
  };
})(window.Audio3D);
