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
    ['#101822','#55606a','#48586b'].forEach((color,i)=>sky.addColorStop(i/2,color));
    rect(0,0,1600,720,sky);
    for(let x=0;x<1600;x+=87) rect(x,260+rand()*95,91,300,'#39414b');
    function block(x,y,cols,scale) {
      c.save();
      c.translate(x,y);
      c.scale(scale,scale);
      const w = cols*40;
      rect(-3,-6,w+6,7,'#222c39');
      rect(0,-8,w,2,'#636b73');
      rect(w,-4,45,450,'#253142');
      for(let i=0;i<cols;i++){
        const a = i*40;
        if(i%5===1) rect(a,-18,32,12,'#384054');
        if(i%7===2) path('M'+a+' 0v-48m-15 6h30m-25 8h20',null,'#182333',1.5);
        for(let j=0;j<12;j++){
          const b=j*36;
          rect(a,b,40,36,'#2d3849');
          rect(a+1,b+1,39,35,rand()<.5?'#313944':'#29333d');
          const balcony=i%4===0;
          const size=balcony?35:22;
          const left=a+(40-size)/2;
          const lit=rand()<.13;
          rect(left-2,b+6,size+4,21,'#202836');
          rect(left,b+8,size,17,lit?(rand()<.82?'#ffc68b':'#b4d7de'):'#28374a');
          if(lit) glow(left+10,b+17,30,'#ffb45655');
          rect(left+size*.6,b+8,2,17,'#333643');
          rect(left,b+8,size,rand()*8,'#20273988');
          if(balcony) rect(a,b+22,40,12,'#69717e');
          rect(left-1,b+26,size+2,2,'#626971');
        }
      }
      c.restore();
    }
    block(524,280,18,.61);
    block(-30,109,16,1.08);
    block(1000,166,19,1);
    rect(0,519,1600,201,'#202a31');
    path('M753 519L940 519 1500 720H380Z','#161c23');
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
  function drawYard(c,w,h,t,energy) {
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
    rect(-72,590,163,4,'#686970');
    c.restore();
    // Отражения в асфальте с небольшим сдвигом каждой строки.
    c.save();
    const water = new Path2D('M-720 590Q-410 558 -83 596L-200 611L-56 630L-305 659L-720 641Z M44 597Q165 566 434 581L675 628L330 623L235 644L-16 630L107 616Z M-460 701Q-134 636 375 674L597 720H-410Z');
    c.clip(water);
    c.globalAlpha = .68;
    for(let y=570;y<720;y+=2) {
      const dx=drift*23+Math.sin(y*2+t*3)*6+Math.sin(y*.34-t)*4;
      c.drawImage(skyline,0,Math.floor(519-(y-552)*2.1),1600,5,-800+dx,y,1600,2);
      rect(49+dx+14*drift,y,17+12*Math.sin(y),2,'#ffb65c99');
    }
    c.strokeStyle='#c0d2df77';
    c.lineWidth=.8;
    for(let i=0;i<60;i++){
      const a=(t+i*.39)%1;
      c.globalAlpha=1-a;
      c.beginPath();
      c.ellipse(i*157%1120-560,580+i*109%140,26*a,5*a,0,0,Math.PI*2);
      c.stroke();
    }
    c.restore();
    // Вся фотография помещается на щите, включая края исходного снимка.
    const size=w>h?390:265;
    const x=w>h?-518:-size/2;
    const y=w>h?265:298;
    const height=size*ns.doomer.naturalHeight/(ns.doomer.naturalWidth||1);
    for(const offset of [.12,.88]) rect(x+offset*size,y+height,8,583-y-height,'#10151d');
    rect(x-9,y-9,size+18,height+18,'#0e1319');
    if(ns.doomer.naturalWidth) {
      c.globalAlpha=.83;
      c.drawImage(ns.doomer,x,y,size,height);
      c.globalAlpha=1;
    }
    rain(c,t);
    c.restore();
  }

  function rain(c,t) {
    c.strokeStyle='#b8d5ef47';
    c.lineWidth=1;
    c.beginPath();
    for(let i=0;i<610;i++){
      const x=((i*317+t*50)%1440)-720;
      const y=(i*151+t*(340+i%5*61))%740-10;
      c.moveTo(x,y);
      c.lineTo(x-1,y-7-i%8);
    }
    c.stroke();
  }

  function room(c,t,energy,therapy) {
    const {rect,path,glow}=ink(c);
    rect(-650,0,1300,720,therapy?'#453428':'#17151e');
    // Окна, дальние огни и проезжающие машины
    rect(-535,68,1070,352,'#0a1422');
    for(let i=0;i<62;i++){
      const x=i*149%1040-520;
      const y=190+i*37%190;
      glow(x,y,6+i%10,i%3?'#e98b47aa':'#53bbcc99');
    }
    const car=(t*119)%1300-650;
    glow(car,352,74,'#ffd688bb');
    glow(car+48,352,74,'#ffd688bb');
    c.save();
    c.beginPath();
    c.rect(-535,68,1070,352);
    c.clip();
    rain(c,t);
    c.restore();
    for(let x=-540;x<=540;x+=216) rect(x,60,14,370,'#0c0b10');
    if(therapy) for(let y=62;y<418;y+=16) rect(-540,y,1080,9,'#36291f');
    rect(-650,420,1300,300,'#211819');
    if(therapy){
      for(let x=-600;x<640;x+=45) rect(x,420,2,130,'#120f13');
      rect(-650,550,1300,170,'#4a312a');
      for(const side of [-1,1]){
        c.save();
        c.scale(side,1);
        path('M82 656L87 478Q93 441 158 439L184 299Q188 261 301 280Q344 288 337 365L337 648Z','#170f13','#875644',4);
        path('M101 535Q105 480 172 477L300 480L318 568L112 568Z','#57302a','#ad7151',3);
        path('M163 537L175 370Q190 331 217 368L222 534Z','#321b1c','#86533d',3);
        c.restore();
      }
      rect(-5,192,10,376,'#25151a');
      rect(-54,564,108,8,'#1b1113');
      glow(0,227,280+energy*30,'#ffac4eb0');
      path('M-52 142H52L89 257H-89Z','#ffc77c');
      for(let x=-48;x<=48;x+=8) path('M'+x+' 143L'+x*1.7+' 256',null,'#ad61375e',2);
    } else {
      for(let i=0;i<2;i++){
        c.save();
        if(i) c.scale(-1,1);
        path('M118 585V373Q118 336 156 336H650V615Z','#641f2c','#c95548',5);
        for(let x=149;x<650;x+=38) rect(x,353,4,185,'#411923');
        c.restore();
      }
      rect(0,0,5,158,'#080c16');
      glow(0,208,210+energy*42,'#ff984777');
      path('M-24 133H24L96 208H-96Z','#184245','#417175',3);
      rect(-90,208,180,6,'#ffe7a4');
      path('M-193 467H193L465 720H-465Z','#835042','#e09563',5);
      glow(0,534,244,'#ffc07588');
      path('M-32 507Q-14 494 21 507L16 557H-25Z','#ffdfb6');
      path('M17 515Q49 509 34 533L16 540',null,'#f8deb4',7);
      path('M-30 507Q-3 502 20 507Q-3 515 -30 507','#392025');
      for(let i=0;i<24;i++){
        const a=(i/24+t*.35)%1;
        glow(-4+Math.sin(a*7-t)*12,501-a*94,6+17*a,'rgba(255,230,200,'+.21*(1-a)+')');
      }
    }
  }

  function corridor(c,t,energy) {
    const {rect,path,glow}=ink(c);
    rect(-650,0,1300,720,'#100d10');
    c.save();
    c.translate(11*Math.sin(t*.84),350+5*Math.sin(t*1.7));
    for(let i=0;i<12;i++){
      const z=2**((t*.5)%1-i*.55);
      c.save();
      c.scale(z,z);
      rect(-650,-390,1300,800,'#302925');
      path('M-650 410L0 0L650 410Z','#4a2928');
      path('M-650 -390L0 0L650 -390Z','#151217');
      for(let side of [-1,1]){
        c.save();
        c.scale(side,1);
        path('M469 -190L592 -243V366L469 291Z','#130f13','#886552',5);
        rect(490,51,12,9,'#e1ac67');
        c.restore();
      }
      glow(0,-314,210,'#ff653766');
      rect(-114,-336,228,16,'#ffbc99');
      c.restore();
    }
    glow(0,0,67+energy*26,'#ce2e26aa');
    rect(-14,-29,28,58,'#100a0c');
    rect(9,1,2,3,'#ffbd67');
    c.restore();
  }

  ns.moods = new Set(['yard','portrait','therapy','anxiety','diner']);
  ns.drawMood = function(c,w,h,t,energy,type) {
    if(type==='yard') return drawYard(c,w,h,t,energy);
    c.save();
    c.fillStyle='#07080b';
    c.fillRect(0,0,w,h);
    if(type==='portrait'){
      const img=ns.doomer;
      if(img.naturalWidth) {
        const s=Math.min(w/img.naturalWidth,h/img.naturalHeight);
        const a=img.naturalWidth*s,b=img.naturalHeight*s;
        c.drawImage(img,(w-a)/2,(h-b)/2,a,b);
      }
    } else {
      c.translate(w/2,0);
      c.scale(h/720,h/720);
      if(type==='anxiety') corridor(c,t,energy);
      else room(c,t,energy,type==='therapy');
      const shade=c.createRadialGradient(0,340,90,0,340,690);
      shade.addColorStop(0,'transparent');
      shade.addColorStop(1,'#030612cf');
      c.fillStyle=shade;
      c.fillRect(-650,0,1300,720);
    }
    c.restore();
  };
})(window.Audio3D);
