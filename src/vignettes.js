window.Audio3D.installScenes = function (ns) {
  'use strict';

  function ink(c) {
    return {
      rect(x, y, w, h, color) {
        c.fillStyle = color;
        c.fillRect(x, y, w, h);
      },
      path(data, color, stroke, width = 1) {
        const p = new Path2D(data);
        if (color) { c.fillStyle = color; c.fill(p); }
        if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(p); }
      },
      glow(x, y, r, color) {
        const g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, color);
        g.addColorStop(1, 'transparent');
        c.fillStyle = g;
        c.fillRect(x - r, y - r, 2 * r, 2 * r);
      }
    };
  }

  /**
   * Мрачная панорама ночных панелек (бесшовная полоса 1600px для прокрутки при ходьбе думера).
   */
  function street() {
    const layer = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(1600,720) : document.createElement('canvas');
    layer.width = 1600;
    layer.height = 720;
    const c = layer.getContext('2d');
    const { rect, path, glow } = ink(c);
    let seed = 1401;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

    // Тяжёлое мрачное ночное/сумеречное небо
    const sky = c.createLinearGradient(0, 0, 0, 540);
    sky.addColorStop(0, '#04060a');
    sky.addColorStop(0.55, '#0d141d');
    sky.addColorStop(1, '#18212b');
    rect(0, 0, 1600, 720, sky);

    // Дальний силуэт спального района в тумане
    for (let x = 0; x < 1600; x += 82) {
      rect(x, 235 + rand() * 110, 86, 320, '#0f151d');
    }

    function block(x, y, cols, scale) {
      c.save();
      c.translate(x, y);
      c.scale(scale, scale);
      const w = cols * 40;
      rect(-3, -6, w + 6, 7, '#0b1016');
      rect(0, -8, w, 2, '#28313c');
      rect(w, -4, 42, 460, '#0c1219');

      for (let i = 0; i < cols; i++) {
        const a = i * 40;
        if (i % 5 === 1) rect(a, -18, 32, 12, '#131a23');
        if (i % 7 === 2) path('M' + a + ' 0v-48m-15 6h30m-25 8h20', null, '#0a0f16', 1.5);
        for (let j = 0; j < 12; j++) {
          const b = j * 36;
          rect(a, b, 40, 36, '#121821');
          rect(a + 1, b + 1, 38, 34, rand() < 0.5 ? '#171e27' : '#131922');
          const balcony = i % 4 === 0;
          const size = balcony ? 34 : 21;
          const left = a + (40 - size) / 2;
          const lit = rand() < 0.085;
          rect(left - 2, b + 6, size + 4, 21, '#090d12');
          rect(left, b + 8, size, 17, lit ? (rand() < 0.78 ? '#d99852' : '#6c91a3') : '#101720');
          if (lit) glow(left + 10, b + 17, 26, '#d98a3c38');
          rect(left + size * 0.6, b + 8, 2, 17, '#151921');
          if (balcony) rect(a, b + 22, 40, 12, '#222a33');
          rect(left - 1, b + 26, size + 2, 2, '#262f38');
        }
      }
      c.restore();
    }

    block(470, 265, 19, 0.62);
    block(-30, 105, 16, 1.08);
    block(980, 155, 19, 1.0);

    // Мрачный мокрый асфальт и тротуар
    rect(0, 518, 1600, 202, '#0b0f14');
    path('M0 518 H1600 V548 H0 Z', '#131920');
    for (let i = 0; i < 1200; i++) {
      rect(rand() * 1600, 520 + rand() * 200, rand() * 44, rand() * 2.5, '#1d27332e');
    }

    // Голые чёрные осенние деревья
    for (const x of [360, 690, 960, 1340]) {
      function branch(a, b, len, angle) {
        const u = a + len * Math.sin(angle);
        const v = b - len * Math.cos(angle);
        path('M' + a + ' ' + b + 'L' + u + ' ' + v, null, '#090d12', len * 0.068);
        if (len > 12) {
          for (const sign of [-1, 1]) {
            branch(u, v, len * 0.72, angle + sign * rand() * 0.82);
          }
        }
      }
      branch(x, 550, 88, 0);
    }

    // Нижний туман у основания панелек
    const fog = c.createLinearGradient(0, 410, 0, 550);
    fog.addColorStop(0, 'rgba(18,26,35,0)');
    fog.addColorStop(1, 'rgba(16,22,30,0.42)');
    rect(0, 410, 1600, 140, fog);

    return layer;
  }

  // Контуры в координатах исходника 628 × 1062. Голова и корпус
  // имеют разные точки вращения, руки остаются в карманах.
  const jacket = new Path2D('M261 161 Q239 165 241 182 L216 188 L203 199 Q173 210 177 252 L148 376 Q147 393 156 402 Q141 465 198 527 L222 501 Q301 515 353 496 L390 531 Q481 456 479 413 L469 367 L451 266 Q457 232 423 201 L397 195 L383 185 L371 161 L348 154 L277 177Z');
  const head = new Path2D('M235 93 Q226 62 259 32 Q290 4 335 28 Q375 62 354 112 L345 126 L349 155 L306 192 L267 183 L276 168 L260 162 L241 163 L239 158 L253 149 Q229 124 235 93Z');

  function upperBody(c,t,tilt) {
    if (!(ns.doomer.naturalWidth || ns.doomer.width)) return;
    c.save();
    c.clip(jacket);
    c.drawImage(ns.doomer,0,0);
    c.restore();
    c.save();
    c.translate(300,170);
    c.rotate(tilt);
    c.translate(-300,-170);
    c.save();
    c.clip(head);
    c.drawImage(ns.doomer,0,0);
    c.restore();
    const {path,glow} = ink(c);
    if ((t+1)%4.7 < .17) {
      path('M242 97q9 -5 22 -1M286 95q11 -4 25 0',null,'#f8f6f7',10);
      path('M243 100q8 4 21 -1M285 98q11 4 25 -1',null,'#252231',2);
    }
    glow(241,159,7+2*Math.cos(t*3),'#ff7634');
    for(let i=0;i<32;i++){
      const a=(i/32+t*.46)%1;
      glow(240-a*48+Math.sin(a*9-t*2)*a*18,158-129*a,4+a*17,'rgba(200,218,234,'+.26*(1-a)+')');
    }
    c.restore();
  }

  function drawWalkingDoomer(c,x,y,t,energy,reflection,scale=1,gait="walk") {
    const {path,glow}=ink(c);
    const running=gait==='run';
    const step=gait==='dawn'?0:t*5.25;
    const bob=(running?20:8)*Math.cos(step*2);
    c.save();
    c.translate(x,y);
    c.scale(scale,scale);
    if(reflection) {
      c.globalAlpha*=.32;
      c.scale(1,-.38);
    } else {
      c.save();
      c.scale(1,.12);
      glow(0,-10,150,'#030508dd');
      c.restore();
    }
    c.scale(-.59,.59);
    c.translate(-310,-1032);
    const sway=12*Math.sin(step);
    // В опорной фазе стопа движется вместе с землёй. Колено
    // сгибается при переносе ноги, носок опускается перед касанием.
    for(const side of [-1,1]){
      const phase=step+(side>0?Math.PI:0);
      const lift=Math.max(0,Math.sin(phase));
      const stride=Math.cos(phase);
      const hip=310+side*47+sway;
      const knee=hip+stride*(running?65:36)-lift*(running?105:56);
      const ankle=310+side*62+stride*(running?96:46);
      const footY=969-lift*(running?126:65)+side*5;
      const ky=747+bob-lift*18;
      const pants=side<0?'#30363b':'#40464a';
      path('M'+(hip-58)+' '+(470+bob)+'L'+(knee-46)+' '+ky+'L'+(ankle-39)+' '+footY+
        'l83 0L'+(knee+45)+' '+ky+'L'+(hip+54)+' '+(477+bob)+'Z',pants,'#111419',5);
      c.save();
      c.translate(knee,ky);
      path('M-42 -18l34 26 -20 -6M12 30l25 -32',null,'#181c21',4);
      c.restore();
      c.save();
      c.translate(ankle,footY);
      c.rotate(-lift*.27);
      path('M-40 -8Q-57 14 -91 24Q-118 32 -105 56Q-94 72 37 53L40 -6Z','#0a0c10','#05060a',4);
      path('M-104 52Q-94 66 36 48M-62 12l34 6M-73 19l33 6',null,'#464a4d',4);
      c.restore();
    }
    c.translate(sway,bob);
    path('M204 475L398 475L400 555L310 574L199 551Z','#3c4246');
    c.translate(310,490);
    c.rotate(.027*Math.sin(step)-(running ? .17 : 0));
    c.translate(-310,-490);
    upperBody(c,t,.036*Math.sin(step+.5)+.013*energy);
    c.restore();
  }

  let skyline;
  function drawYard(c, w, h, t, energy, fade, options={}) {
    const {shot='yard',p=0,alpha=1}=options;
    const exiting=shot==='door' && p<1;
    const ease=(a,b)=>{
      const x=Math.max(0,Math.min(1,(p-a)/(b-a)));
      return x*x*(3-2*x);
    };
    const stepOut=exiting?ease(.18,.61):1;
    const opening=exiting?ease(.02,.23)*(1-ease(.53,.73)):0;
    const visibility=shot==='empty'?0:alpha;
    const size=.68+.32*stepOut;
    const actorTime=t;
    if(shot==='dawn')t=0;
    skyline ||= street();
    c.save();
    c.translate(w / 2, 0);
    c.scale(h / 720, h / 720);
    const { rect, path, glow } = ink(c);

    // Плавная бесконечная прокрутка ночного района (параллакс, пока думер идёт вперёд)
    const scrollFar = -((t * 36) % 1600);
    c.drawImage(skyline, scrollFar - 800, 0);
    c.drawImage(skyline, scrollFar + 800, 0);

    // Проплывающие провода и тусклый жёлтый фонарь на переднем плане
    const lampScroll = -((t * 68) % 920);
    c.save();
    path('M-810 24 Q-280 260 110 132 Q460 205 810 40 M-810 62 Q-280 288 110 144 Q460 242 810 56', null, '#0a0f16', 2);
    for (let k = -1; k <= 1; k++) {
      const lx = lampScroll + 260 + k * 920;
      path(`M${lx + 57} 615L${lx + 54} 112 ${lx} 112`, null, '#0b1017', 9);
      rect(lx - 24, 110, 50, 9, '#161b23');
      rect(lx - 19, 119, 40, 4, '#ffd98a');
      path(`M${lx - 19} 123L${lx - 155} 610H${lx + 185}L${lx + 21} 123Z`, '#ffaa440d');
      glow(lx, 123, 130 + energy * 32, '#e6943a66');
      glow(lx, 123, 34, '#ffe7a6aa');
    }
    c.restore();

    // Мокрые лужи и отражения ночных панелек + идущего думера
    const puddleShift = -((t * 68) % 640);
    const startX=w<h?-55:-220;
    const streetX=(w<h ? 0 : -95 - fade*222) + Math.sin(t * .35) * 22;
    const doomerX=startX+(streetX-startX)*stepOut;
    const doomerGroundY=605+31*stepOut;
    const door=startX-(w<h?340:640)*ease(.41,1);

    c.save();
    const water = new Path2D(
      'M-760 582Q-410 554 -60 592L-190 618L-40 638L-310 668L-760 648Z ' +
      'M30 594Q175 564 460 582L720 632L320 628L230 652L-25 636L100 618Z ' +
      'M-520 704Q-130 636 420 676L660 720H-520Z'
    );
    c.clip(water);
    c.globalAlpha = 0.62;
    for (let y = 568; y < 720; y += 2) {
      const dx = Math.sin(y * 1.9 + t * 3.4) * 5 + Math.sin(y * 0.34 - t) * 3;
      const srcY = Math.max(0, Math.min(714, Math.floor(518 - (y - 552) * 2.0)));
      c.drawImage(skyline, 0, srcY, 1600, 4, scrollFar - 800 + dx, y, 1600, 2);
      c.drawImage(skyline, 0, srcY, 1600, 4, scrollFar + 800 + dx, y, 1600, 2);
      // Дрожащая дорожка отражения от фонаря
      const reflLampX = lampScroll + 260 + dx;
      rect(reflLampX - 10, y, 20 + 10 * Math.sin(y), 2, '#e0954266');
    }
    // Отражение идущего думера в луже
    c.globalAlpha=visibility*stepOut;
    if(visibility && stepOut) drawWalkingDoomer(c, doomerX, doomerGroundY + 6, actorTime, energy, true,size,shot);

    // Капли дождя по лужам
    c.strokeStyle = '#8fa9bf55';
    c.lineWidth = 0.85;
    for (let i = 0; i < 65; i++) {
      const a = (t * 1.1 + i * 0.39) % 1;
      c.globalAlpha = 1 - a;
      c.beginPath();
      const rx = ((i * 157 + puddleShift) % 1200 + 1200) % 1200 - 600;
      c.ellipse(rx, 576 + (i * 109) % 140, 24 * a, 4.5 * a, 0, 0, Math.PI * 2);
      c.stroke();
    }
    c.restore();

    if(exiting){
      rect(door-137,86,274,542,"#29303a");
      rect(door-156,80,312,17,"#12151c");
      rect(door-45,100,90,11,"#ffdfaf");
      rect(door-108,128,216,509,'#151921');
      rect(door-87,158,174,466,'#e6ae67');
      glow(door,242,242,'rgba(255,179,78,'+(.38*opening)+')');
      const panel=174*(1-opening);
      rect(door-87,158,panel,466,'#384449');
      if(panel>20)rect(door-105+panel,372,12,5,'#c4b391');
      for(let j=0;j<3;j++)rect(door-114-j*8,609+j*10,228+j*16,10,'#474e53');
    }
    if(shot==='dawn'){
      const g=c.createLinearGradient(0,0,0,720);
      g.addColorStop(0,'#efa68c88');g.addColorStop(.52,'#ffb87044');g.addColorStop(1,'#778fa454');
      rect(-650,0,1300,720,g);
      const sunrise=p==null ? .5-.5*Math.cos(actorTime*.22) : p;
      glow(141,240-120*sunrise,340,'#ffb265cc');glow(141,240-120*sunrise,113,'#ffdf95');
      c.save();c.translate(-640,0);birds(c,actorTime,1280,98,17);c.restore();
      const traffic=(actorTime*280)%1900-980;
      rect(traffic,472,194,61,'#232a36');rect(traffic+18,448,118,36,'#232a36');
      rect(traffic+29,451,94,23,'#916957');
      glow(traffic+191,489,76,'#ffcd83bb');
      rect(-226,186,444,410,'#61919e36');
      for(const x of [-227,201])rect(x,183,12,447,'#1d2831');
      rect(-247,169,480,22,'#202938');
      rect(-208,523,369,19,'#533e30');
      for(const x of [-198,132])rect(x,542,12,75,'#1d222a');
      rect(112,201,77,94,'#244773');rect(118,207,65,68,'#dee2de');
      rect(128,217,45,43,'#273243');rect(132,221,37,22,'#b9d1da');
      for(const x of [133,161])rect(x,257,7,9,'#273243');
    }
    c.save();
    c.globalAlpha=visibility;
    if(exiting && p<.23){
      // Видна только та часть фигуры, которую уже открыла створка.
      c.beginPath();
      c.rect(door+87-174*opening,158,174*opening,466);
      c.clip();
    }
    drawWalkingDoomer(c, doomerX, doomerGroundY, actorTime, energy, false,size,shot);
    c.restore();
    if(shot!=='dawn'){
      c.save();
      c.globalAlpha=shot==='empty'?p:shot==='door'?.48:1;
      rain(c,t,true);
      if(shot==='close'||shot==='storm')rain(c,t+2,true);
      c.restore();
    }
    // Тяжёлая мрачная виньетка
    const vig = c.createRadialGradient(0, 340, 140, 0, 340, 780);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(2,4,8,0.72)');
    rect(-820, 0, 1640, 720, vig);

    c.restore();
  }

  function rain(c, t, heavy) {
    c.strokeStyle = heavy ? '#8eb0cc52' : '#b8d5ef47';
    c.lineWidth = heavy ? 1.15 : 1;
    c.beginPath();
    const count = heavy ? 860 : 610;
    for (let i = 0; i < count; i++) {
      const x = ((i * 317 - t * (heavy ? 110 : 50)) % 1480 + 1480) % 1480 - 740;
      const y = (i * 151 + t * (heavy ? 480 : 340 + (i % 5) * 61)) % 740 - 10;
      c.moveTo(x, y);
      c.lineTo(x + (heavy ? 4 : -1), y - (heavy ? 12 : 7) - (i % 8));
    }
    c.stroke();
  }

  function mirror(c,t,energy,narrow) {
    const {rect,path,glow}=ink(c);
    const breath=Math.sin(t*1.6)*4;
    const turn=.045*Math.sin(t*.85);
    const mx=narrow?28:85;
    c.save();
    c.translate(mx,0);
    glow(0,280,390,'#efae6655');
    const frame=new Path2D('M-200 573V233A200 200 0 0 1 200 233V573Z');
    for (const [width,color] of [[32,'#140e11'],[23,'#855838'],[13,'#392622'],[4,'#e2af6c']]) {
      c.strokeStyle=color;
      c.lineWidth=width;
      c.stroke(frame);
    }
    c.save();
    c.clip(frame);
    const glass=c.createLinearGradient(-160,0,160,510);
    glass.addColorStop(0,'#607789');
    glass.addColorStop(1,'#172335');
    rect(-210,0,420,590,glass);
    for(let i=0;i<22;i++) rect(-200,105+i*14,400,5,'#18263966');
    glow(132,182,156,'#ffb87980');
    c.save();
    c.translate(4,93+breath);
    c.scale(1.48,1.48);
    c.translate(-302,0);
    upperBody(c,t,turn);
    c.restore();
    path('M-182 410L82 0H107L-182 454Z M-193 357L61 0H66L-193 370Z M66 572L220 331V408L122 572Z','#e7f8ff17');
    rect(-205,0,410,580,'#8bd9ff12');
    c.restore();
    rect(-700,583,1400,137,'#39231f');
    rect(-700,584,1400,5,'#b17747');
    for(const side of [-1,1]){
      const x=side*274;
      rect(x-7,194,14,137,'#a47944');
      glow(x,226,137+energy*14,'#ffb665aa');
      rect(x-14,161,28,116,'#ffdea2');
    }
    // Передний план со спины. Наклон головы зеркально связан с отражением.
    c.translate(narrow?-153:-319,318+breath);
    c.scale(narrow?.82:1.24,narrow?.82:1.24);
    path('M-230 520L-213 250Q-210 194 -101 165L78 155Q191 174 226 252L256 530Z','#17191f','#0a0b0e',6);
    path('M-62 130L-51 191L74 184L76 85Z','#79635d');
    c.save();
    c.rotate(-turn);
    path('M55 8Q97 5 103 48L116 66L104 78L98 117L70 139L41 124Z','#cca78e','#211d22',4);
    path('M100 92L141 107',null,'#c7bcb2',5);
    glow(141,107,9,'#fe6c27');
    path('M-101 62Q-137 -59 -33 -90Q79 -116 101 10L78 56L64 90L-69 114Z','#16171c','#07080b',5);
    path('M-108 32Q-35 74 99 4L91 35Q-18 105 -98 73Z','#343437','#0a0b0d',4);
    for(let i=-9;i<=8;i++){
      const y=43-i*i*.4-i*1.6;
      path('M'+i*10+' '+y+'l3 30',null,'#121317',3);
    }
    path('M19 -89Q80 -72 97 1M105 46L116 66L105 78',null,'#e9b67f',3);
    c.restore();
    path('M-131 181Q-153 105 -95 104Q-32 121 66 104Q120 97 128 173Q24 295 -96 236Z','#26282e','#101116',6);
    path('M-115 127Q-31 160 97 116M-90 195Q-22 246 78 191M117 169L198 214',null,'#49444a',5);
    c.restore();
  }

  function room(c, t, energy, therapy, narrow) {
    const { rect, path, glow } = ink(c);
    rect(-650, 0, 1300, 720, therapy ? '#2a1e18' : '#17151e');

    // Окна, дальние огни и проезжающие машины
    rect(-535, 68, 1070, 352, '#080f1a');
    for (let i = 0; i < 62; i++) {
      const x = (i * 149) % 1040 - 520;
      const y = 190 + (i * 37) % 190;
      glow(x, y, 6 + (i % 10), i % 3 ? '#e98b47aa' : '#53bbcc99');
    }
    const car = ((t * 119) % 1300) - 650;
    glow(car, 352, 74, '#ffd688bb');
    glow(car + 48, 352, 74, '#ffd688bb');
    c.save();
    c.beginPath();
    c.rect(-535, 68, 1070, 352);
    c.clip();
    rain(c, t, false);
    c.restore();

    for (let x = -540; x <= 540; x += 216) rect(x, 60, 14, 370, '#0c0b10');
    if (therapy) for (let y = 62; y < 418; y += 16) rect(-540, y, 1080, 9, '#2b2018');
    rect(-650, 420, 1300, 300, '#1a1314');

    if (therapy) {
      mirror(c,t,energy,narrow);
    } else {
      for (let i = 0; i < 2; i++) {
        c.save();
        if (i) c.scale(-1, 1);
        path('M118 585V373Q118 336 156 336H650V615Z', '#641f2c', '#c95548', 5);
        for (let x = 149; x < 650; x += 38) rect(x, 353, 4, 185, '#411923');
        c.restore();
      }
      rect(0, 0, 5, 158, '#080c16');
      glow(0, 208, 210 + energy * 42, '#ff984777');
      path('M-24 133H24L96 208H-96Z', '#184245', '#417175', 3);
      rect(-90, 208, 180, 6, '#ffe7a4');
      path('M-193 467H193L465 720H-465Z', '#835042', '#e09563', 5);
      glow(0, 534, 244, '#ffc07588');
      path('M-32 507Q-14 494 21 507L16 557H-25Z', '#ffdfb6');
      path('M17 515Q49 509 34 533L16 540', null, '#f8deb4', 7);
      path('M-30 507Q-3 502 20 507Q-3 515 -30 507', '#392025');
      for (let i = 0; i < 24; i++) {
        const a = (i / 24 + t * 0.35) % 1;
        glow(-4 + Math.sin(a * 7 - t) * 12, 501 - a * 94, 6 + 17 * a, 'rgba(255,230,200,' + 0.21 * (1 - a) + ')');
      }
    }
  }

  function corridor(c, t, energy) {
    const { rect, path, glow } = ink(c);
    rect(-650, 0, 1300, 720, '#100d10');
    c.save();
    c.translate(11 * Math.sin(t * 0.84), 350 + 5 * Math.sin(t * 1.7));
    for (let i = 0; i < 12; i++) {
      const z = 2 ** ((t * 0.5) % 1 - i * 0.55);
      c.save();
      c.scale(z, z);
      rect(-650, -390, 1300, 800, '#302925');
      path('M-650 410L0 0L650 410Z', '#4a2928');
      path('M-650 -390L0 0L650 -390Z', '#151217');
      for (let side of [-1, 1]) {
        c.save();
        c.scale(side, 1);
        path('M469 -190L592 -243V366L469 291Z', '#130f13', '#886552', 5);
        rect(490, 51, 12, 9, '#e1ac67');
        c.restore();
      }
      glow(0, -314, 210, '#ff653766');
      rect(-114, -336, 228, 16, '#ffbc99');
      c.restore();
    }
    glow(0, 0, 67 + energy * 26, '#ce2e26aa');
    rect(-14, -29, 28, 58, '#100a0c');
    rect(9, 1, 2, 3, '#ffbd67');
    c.restore();
  }

  // Контур сидящего персонажа на исходном постере 1122 × 1402.
  const seated = new Path2D(
    'M345 296L345 285Q283 238 313 141Q330 68 412 32Q501 0 584 62' +
    'Q633 103 646 173L636 217Q648 262 630 297L610 329L603 372' +
    'L624 386L618 396L598 384L580 404L626 415Q698 429 700 487' +
    'L726 528L773 594Q803 649 787 718L780 730L640 735' +
    'Q619 758 575 761L556 752L468 752L452 764L342 777L200 789' +
    'Q138 796 115 751L86 651Q80 601 116 545L145 474Q167 423 223 402' +
    'Q237 367 274 369Q292 331 346 326Z');
  function kitchenGuest(c,t,alpha,narrow) {
    const img=ns.kitchenGuest;
    if(!img || !(img.naturalWidth || img.width) || alpha<=0)return;
    const {glow,path}=ink(c);
    c.save();
    c.globalAlpha=alpha;
    c.translate(narrow?-343:-439,50);
    c.scale(.69,.69);
    c.translate(0,766);
    c.scale(1,1+.005*Math.sin(t*1.72));
    c.translate(0,-766);
    c.save();
    c.clip(seated);
    c.drawImage(img,0,0);
    if((t+.2)%5.1<.14){
      path('M446 229Q474 224 499 231M557 236Q577 233 610 236',null,'#fdfdfd',14);
      path('M445 229Q471 240 499 232M557 235Q586 246 611 237',null,'#201c23',3);
    }
    c.restore();
    glow(619,390,11+4*Math.sin(t*2),'#ff732c');
    for(let i=0;i<45;i++){
      const a=(i/45+t*.28)%1;
      glow(620+a*61+a*22*Math.sin(10*a-t*2),390-230*a,5+a*24,
        'rgba(230,235,242,'+.22*(1-a)+')');
    }
    c.restore();
  }

  function interior(c,t,bus,alpha,narrow) {
    const {rect,path,glow}=ink(c);
    rect(-650,0,1300,720,bus?'#122332':'#282424');
    c.save();
    c.beginPath();c.rect(-610,73,1220,367);c.clip();
    skyline ||= street();
    const scroll=bus?(t*180)%1600:0;
    for(const x of [-800,800])c.drawImage(skyline,x-scroll,-65);
    for(let i=0;i<270;i++){
      const x=(i*313)%1260-630,y=(i*153+t*(24+i%70))%530;
      path('M'+x+' '+y+'l-3 15',null,'#b3d5eb52',1.4);
    }
    rect(-650,0,1300,520,'#164f712b');
    path('M-570 423L-360 73H-232L-453 423Z M122 423L321 73H354L153 423Z','#a6dcff0f');
    c.restore();
    for(let x=-610;x<=610;x+=305){
      rect(x-9,63,18,390,'#0a1119');
      rect(x-6,70,2,372,'#bdc9ce66');
    }
    rect(-650,431,1300,14,'#090f16');
    if(bus){
      rect(-650,30,1300,7,'#ebf7ff');
      glow(0,30,380,'#9cc8ff3b');
      for(let x=-530;x<600;x+=175) {
        pivot(c,x,35,.18*Math.sin(t*2.3+x*.002)+.05*Math.cos(t*5),
          ()=>path('M'+x+' 35v42l-19 25h38l-19 -25',null,'#e1ab52',5));
        path('M'+(x-74)+' 650V387q0 -22 22 -22h104q22 0 22 22v263Z','#263e55','#111928',8);
        rect(x-60,398,120,8,'#977448');
      }
      c.save();c.globalAlpha=alpha;
      c.translate(-233,156+Math.sin(t*7)*3);c.scale(.79,.79);
      upperBody(c,t,.07*Math.sin(t*.9));
      c.restore();
      for(const x of [-176,174]){
        rect(x,0,8,720,'#c48f3e');rect(x+2,0,2,720,'#ffde84');
      }
      path('M-660 720V529Q-660 484 -610 484H-108Q-64 484 -64 534V720Z M91 720V553Q91 505 143 505H650V720Z','#152535','#344e61',8);
      return;
    }
    // Кухня. Остывший чай, пепельница и стекло с каплями.
    rect(-650,448,1300,272,'#261e20');
    for(let x=-650;x<650;x+=68)rect(x,451,2,180,'#493739');
    rect(-640,506,1280,214,'#574039');
    for(let y=519;y<720;y+=39)rect(-650,y,1300,2,'#352926');
    c.save();c.translate(narrow?234:375,0);
    rect(-116,0,4,91,'#080e13');
    path('M-139 75H-89L-39 141H-189Z','#354031','#171614',4);
    glow(-114,143,325,'#ffc47177');
    rect(-188,140,148,5,'#ffdfa0');
    c.restore();
    kitchenGuest(c,t,alpha,narrow);
    c.save();c.translate(narrow?20:155,narrow?-451:0);
    rect(42,458,132,48,'#100e0e');
    c.font='bold 34px monospace';c.fillStyle='#ff8750';c.fillText('03:47',55,494);
    glow(107,478,76,'#ff532827');
    c.restore();
    c.save();c.translate(narrow?3:360,74);
    path('M-55 539Q-2 550 -39 583L-67 587',null,'#ab9b88',12);
    path('M-157 516L-146 598Q-97 614 -56 598L-50 516Z','#d4c2aa','#271d1a',3);
    path('M-154 518Q-109 496 -53 518Q-104 541 -154 518Z','#39231b','#eee1c8',5);
    c.restore();
    path('M32 602Q99 619 163 602L154 635Q93 658 40 633Z','#5d6767','#98948a',3);
    path('M33 602Q94 578 163 602Q91 628 33 602Z','#292525','#beb1a1',4);
  }

  function nightSky(c,w,h,t,energy,progress) {
    const {rect,glow,path}=ink(c);
    const img=ns.sky;
    if(!img?.width){rect(0,0,w,h,'#101d30');return;}
    const pan=progress==null ? .5-.5*Math.cos(t*.32) : .5-.5*Math.cos(Math.PI*progress);
    const scale=Math.max(w/img.width,h/img.height);
    const offset=w<h ? .1+.86*pan : pan;
    c.save();
    try {
      c.translate((w-img.width*scale)*offset,(h-img.height*scale)*.4);
      c.scale(scale,scale);
      c.drawImage(img,0,0);
      birds(c,t,1672,244,23);
      if((t+.6)%4.8<.16){
        path('M371 461L419 447M460 437L485 444',null,'#fcfcfc',14);
        path('M372 460Q396 460 419 447M461 439L485 444',null,'#211d26',3);
      }
      glow(564,508,13+energy*9,'#ff712698');
      glow(1390,144,106+energy*26,'#eef5ff25');
      for(let i=0;i<36;i++){
        const a=(i/36+t*.28)%1;
        glow(564+55*a+20*a*Math.sin(a*10-t*1.6),507-193*a,5+21*a,
          'rgba(190,206,222,'+.11*(1-a)+')');
      }
      c.strokeStyle='#c2d8fa42';
      c.lineWidth=1.2;
      c.beginPath();
      for(let i=0;i<290;i++){
        const y=(i*163+t*(344+i%11*19))%990-25;
        const x=(i*359+1780-(t*125)%1780)%1780-40;
        c.moveTo(x,y);c.lineTo(x+7,y-17);
      }
      c.stroke();
    } finally {
      c.restore();
    }
  }

  // Части фигур заданы в локальных координатах иллюстрации 583 × 435.
  // Вращение вокруг сустава оставляет неподвижными фон и точки опоры.
  const masks=new Map();
  function mask(data){
    if(!masks.has(data))masks.set(data,new Path2D(data));
    return masks.get(data);
  }
  function pivot(c,x,y,angle,paint){
    c.save();
    c.translate(x,y);
    c.rotate(angle);
    c.translate(-x,-y);
    paint();
    c.restore();
  }

  function birds(c,t,width,y,size){
    const {path}=ink(c);
    for(let i=0;i<7;i++){
      const x=(t*size*8+i*size*3)%(width+size*10)-size*5;
      const level=y+size*(Math.abs(i-3)*.65+Math.sin(t*1.1+i)*.45);
      const flap=Math.sin(10*t+i*1.4)*size*.6;
      c.save();c.translate(x,level);
      path('M'+(-size)+' '+flap+'Q-3 -3 0 1Q3 -3 '+size+' '+flap,null,'#171f2b',size*.16);
      c.restore();
    }
  }

  function animatePlate(c,img,left,top,shot,t,energy){
    const {path,glow,rect}=ink(c);
    const sin=Math.sin, cos=Math.cos;
    const breath=sin(t*1.8)+.22*sin(t*3.1);
    const blink=(t+1.6)%4.4<.14;
    const part=data=>{
      c.save();c.clip(mask(data));
      c.drawImage(img,left,top,583,435,0,0,583,435);
      c.restore();
    };
    function smoke(x,y,wind){
      glow(x,y,6+energy*8,'#ff7a3699');
      for(let i=0;i<28;i++){
        const a=(i/28+t*.33)%1;
        glow(x+a*(wind+sin(8*a-t)*12),y-a*76,2+a*10,'rgba(217,222,230,'+.16*(1-a)+')');
      }
    }
    function eyelid(x,y,len,tilt){
      if(!blink)return;
      pivot(c,x,y,tilt,()=>{
        rect(x-len/2,y-3,len,6,'#dad8d4');
        path('M'+(x-len/2)+' '+y+'q'+(len/2)+' 3 '+len+' 0',null,'#211d26',1.5);
      });
    }
    if(shot==='stairs'){
      // Человек переносит вес у лифта. Створки расходятся за его спиной.
      const openness=Math.max(0,Math.min(1,1.8-2*cos(t*.85)));
      c.save();c.clip(mask('M463 107L546 73V371L463 337Z'));
      rect(460,60,90,320,'#1c1c1e');
      rect(463,101,83,238,'#876544');
      rect(470,122,67,180,'#49362e');
      rect(464,115,82,6,'#ffedb9');
      glow(501,129,105,'#ffd484a8');
      for(const sign of [-1,1]){
        const x=sign<0?459-42*openness:502+42*openness;
        rect(x,60,43,330,'#254242');rect(x+1,60,2,330,'#102326');
      }
      c.restore();
      glow(319,27,105+15*breath,'#ffb34160');
      path('M230 362Q250 349 304 355L342 384L259 380Z','#060a1277');
      part('M259 192L310 188L315 245L302 321L308 336L300 346L295 342L300 350L286 366L270 347L263 303L249 264Z');
      pivot(c,280,204,.032*sin(t*1.5),()=>{
        part('M257 124L264 107L298 106L313 123Q339 131 330 185L319 214L305 211L260 215L245 211Q226 185 242 145Z');
        pivot(c,287,125,.09*sin(t*1.35),()=>{
          part('M269 121L261 104Q260 74 289 80L306 96L323 96L322 101L308 104L304 114L297 120L298 132Z');
          smoke(322,98,17);
        });
      });
      return;
    }
    if(shot==='desk'){
      pivot(c,201,356,.015*breath,()=>{
        part('M115 402L146 324Q112 289 172 230L200 201L243 188L267 176L323 215L349 219L367 244L404 302L403 325L293 337L248 359L163 391Z');
        pivot(c,285,207,.045*sin(t*1.14)-.035*energy,()=>{
          part('M233 164Q234 101 293 98Q341 99 354 151L359 180L374 182L375 189L357 194L349 218L326 226L285 216L266 229L248 190Z');
          eyelid(317,160,14,-.2);eyelid(342,157,10,-.2);
          smoke(369,186,12);
        });
      });
      part('M153 395L231 365L240 366L241 348L255 346L258 334L309 332L308 394L287 401L156 411Z');
      c.save();c.clip(mask('M503 169L524 158L501 299L487 291Z'));
      for(let j=0;j<20;j++)rect(475,155+(j*9+t*42)%150,42,2,'#eafaff9a');
      c.restore();
      glow(501,228,184,'rgba(91,192,255,'+(.18+energy*.14+.06*sin(t*6))+')');
      return;
    }
    if(shot==='store'){
      pivot(c,278,402,.025*sin(t*1.46),()=>{
        part('M226 435L227 377L197 319L192 241L202 176L215 154L243 143L250 125L304 120L327 148L361 178L374 295L370 330L344 355L352 435Z');
        pivot(c,275,136,.10*sin(t*.97),()=>{
          part('M248 118Q222 65 270 52Q309 43 325 80L331 91L343 91L343 98L330 102L321 120L294 135L297 150L264 142Z');
          smoke(340,95,14);
        });
      });
      // Тележка другого покупателя проезжает поперёк прохода.
      const cart=(t*139)%1400-420;
      c.save();c.translate(cart,259);
      path('M-65 -7H-32L-9 74H139L158 8H-27',null,'#607684',5);
      path('M-64 -7h32',null,'#942e27',8);
      for(let i=0;i<12;i++)path('M'+(i*15-19)+' 11l'+(9-i*2)+' 59',null,'#93a9b5',1.6);
      for(let i=0;i<4;i++)rect(-17+i*4,18+i*14,169-i*7,2,'#728fa0');
      c.restore();
      return;
    }
    if(shot==='train'){
      const lean=.032*sin(t*2.7)+.018*sin(t*6.6);
      function passenger(){
        pivot(c,282,382,lean,()=>{
          part('M171 406Q140 300 181 246L201 226L219 205L240 184L298 203L321 218L357 270L409 357L461 377L479 435L216 435Z');
          pivot(c,270,205,.065*sin(t*1.1)+lean,()=>{
            part('M212 163Q185 112 239 89Q289 76 311 126L325 141L336 140L337 147L328 152L319 174L291 186L289 219L252 209L238 185Z');
            eyelid(283,139,14,-.25);smoke(333,144,14);
          });
        });
      }
      c.save();c.globalAlpha=.26;c.translate(356,48);c.scale(-.78,.78);passenger();c.restore();
      passenger();
      part('M71 435Q74 398 110 399L415 399Q458 400 467 435Z');
      const lamp=(t*540)%1700-310;
      glow(lamp,170,215,'#ffd2984d');
      return;
    }
    if(shot==='roof'){
      birds(c,t,583,91,6);
      for(let j=0;j<28;j++){
        const x=90+(j*73)%480;
        glow(x,220+(j*11)%42,5,'rgba(255,176,90,'+(.25+.22*sin(t*2+j))+')');
      }
      part('M228 268L283 265L289 334L284 361L300 368L293 372L267 371L255 303L243 361L257 370L229 373L221 362Z');
      pivot(c,254,273,.038*sin(t*1.2),()=>{
        part('M222 268L216 196L227 173L238 165L270 162L285 184L291 234L280 267L284 277L225 279Z');
        pivot(c,254,166,.105*sin(t*.92),()=>{
          part('M233 152Q226 129 250 129Q270 126 271 143L281 142L281 149L270 150L263 162L265 169L236 169Z');
          smoke(279,145,54);
        });
        path('M232 166Q250 173 274 163L'+(312+11*sin(t*5))+' '+(170+9*sin(t*4))+'Q299 190 265 177L238 179Z','#262738','#11131c',1);
      });
      return;
    }
    if(shot==='bridge'){
      for(let j=0;j<4;j++){
        const x=(t*(48+j*4)+j*149)%622-25;
        rect(x,207,18,5,'#101722');rect(x+13,208,6,2,'#ffdb98');
        glow(x+18,209,11,'#ffdfaaab');
        for(let i=0;i<15;i++)rect(x+sin(i+t*7)*4,244+i*2,4+i%6,1,'#ffcc754a');
      }
      part('M31 435L39 354L46 294L99 215L120 173L147 160L171 158L209 172L228 212L260 236Q271 265 247 279L213 298L201 364L216 435Z');
      pivot(c,190,173,.083*sin(t*.92),()=>{
        part('M151 167Q127 136 162 113Q198 91 233 136L247 157L263 158L262 166L240 166L234 183L194 185Z');
        smoke(259,162,28);
      });
      return;
    }
    if(shot==='childhood'){
      // Баллистика мяча и прыжка синхронизирована в момент удара головой.
      const u=(t/2.6)%1;
      const jump=Math.max(0,1-((u-.5)/.105)**2);
      c.save();c.translate(0,12-19*jump);
      part('M243 180Q233 153 261 140Q282 126 302 162L295 188L313 203L321 239L344 258L343 270L321 262L350 302L329 363L360 374L358 383L309 400L312 365L323 311L314 307L302 332L255 375L270 401L247 396L229 380L284 318L268 290L257 275L260 233L240 276L222 279L239 235L268 189Z');
      c.restore();
      const f=Math.abs(u-.5)*2;
      const x=272+Math.sin((u-.5)*Math.PI)*375;
      const y=108-380*f+557*f*f;
      c.save();c.translate(x,y);c.rotate(t*4);
      c.beginPath();c.arc(0,0,20,0,Math.PI*2);c.clip();
      c.drawImage(img,left+296,top+81,44,44,-21,-21,42,42);
      c.restore();
      return;
    }
    if(shot==='vacant'){
      // Полупрозрачная занавеска закреплена на карнизе. Амплитуда
      // порыва растёт к свободному краю, складки отстают по фазе.
      for(let j=0;j<13;j++){
        const a=19+j*8, b=36+j*10+12*sin(t*1.6+j*.4);
        const d=76+j*13+(42+19*sin(t*.71))*sin(t*1.65-j*.1);
        const y=260+j*4+10*cos(t*1.65-j*.1);
        path('M'+a+' 0Q'+b+' 178 '+d+' '+y+'l17 -2Q'+(b+11)+' 170 '+(a+10)+' 0Z',
          j%2?'#fff5d79e':'#ffedd075','#fff2c985',1.2);
      }
      glow(126+32*sin(t*1.63),184,210,'#ffecac55');
      return;
    }
    if(shot==='phone'){
      const hand=.026*sin(1.43*t)+.012*sin(t*3);
      c.save();c.translate(0,4*breath);pivot(c,300,416,hand,()=>{
        part('M-3 445L0 164L19 170L87 225L103 183L143 150L177 156L168 60Q164 11 213 6L365 0Q425 -3 430 44L441 137L486 183L521 222L583 331L583 445Z');
        c.save();c.clip(mask('M198 83L380 64L397 272L211 287Z'));
        const glint=(t*107)%820-250;
        path('M'+glint+' 300l110 -282h36l-110 282Z','#ffffff21');c.restore();
      });c.restore();
      return;
    }
    // Лица и плечи отделены от неподвижных рук и предметов на столе.
    function portrait(points,neckX,neckY,angle){
      pivot(c,neckX,neckY,angle,()=>part(points));
    }
    if(shot==='love'){
      part('M0 435V151H146L166 159L192 186L234 167L278 193L303 176L342 182L384 165L465 215L583 239V435Z');
      portrait('M163 145Q139 105 170 68Q209 30 249 65Q282 93 251 147L238 176L215 172L181 196L153 170Z',188,176,.075*sin(t*.94));
      portrait('M273 202L267 150Q266 92 326 83Q378 75 406 115Q444 155 407 174L381 213L335 208Z',359,196,-.068*sin(t*.94+.5));
      for(let i=0;i<12;i++){
        const x=(t*26+i*59)%680-48,y=(t*39+i*81)%455;
        pivot(c,x,y,t*3+i,()=>path('M'+x+' '+y+'q-8 -7 -12 0q8 6 12 0','#cc7322ba'));
      }
      return;
    }
    if(shot==='friends'){
      part('M0 435V117L152 100L192 119L236 99L269 99L306 115L336 103L386 117L414 135L435 109L583 130V435Z');
      portrait('M161 104Q155 75 184 53Q215 35 226 76L212 112L187 139L165 123Z',190,115,.075*sin(t*3.1));
      portrait('M254 101Q243 70 274 52Q309 34 325 92L314 119L291 130Z',289,115,.09*sin(t*3.1+.65));
      portrait('M379 108Q365 82 390 67Q430 46 449 86L437 125L420 149L399 135Z',414,122,.065*sin(t*3.1+1.6));
      const strum=.11*sin(10*t);
      portrait('M69 145L93 127L151 174L144 194L126 192L94 173Z',97,153,strum);
      portrait('M344 184L363 157L430 189L442 201L423 212L392 195Z',370,178,-strum);
      return;
    }
    if(shot==='family'){
      part('M0 435V159L56 160L115 183L143 168L202 169L241 186L274 175L321 180L353 209L415 188L469 199L527 214L583 198V435Z');
      portrait('M46 162Q43 93 89 87Q146 85 155 153L132 185L93 201Z',92,182,.07*sin(2*t));
      portrait('M195 154Q177 112 231 88Q286 82 288 160L278 178L252 174L242 203L204 187Z',228,176,.08*sin(t*1.6));
      portrait('M314 179Q306 116 360 110Q425 108 424 184L401 212L369 242L346 222Z',367,206,.06*cos(t*2.7));
      portrait('M461 183Q480 133 536 146Q581 154 583 223L536 248L503 270L478 225Z',516,218,.04*sin(2*t));
      for(let j=0;j<38;j++){
        const x=278+sin(j*3.6)*(12+j*1.7), y=14+j*2.45;
        glow(x,y,5+4*sin(3*t+j),j%2?'#ffe996ca':'#ff663699');
      }
      for(let i=0;i<16;i++){
        const a=t%1,angle=i*Math.PI/8;
        glow(520+22*a*cos(angle),73+21*a*sin(angle)+6*a*a,3,'#fffada');
      }
    }
  }

  const night=['desk','stairs','store','train','roof','bridge'];
  const past=['childhood','love','friends','family','vacant','phone'];
  ns.atlasFor=shot=>night.includes(shot)?'night':past.includes(shot)?'past':null;

  // Каждая ячейка хранится в исходном разрешении. Отступ по краям
  // исключает попадание соседней иллюстрации при интерполяции.
  function illustrated(c,w,h,t,energy,shot,progress){
    const {rect,glow,path}=ink(c);
    const memory=past.includes(shot);
    const image=ns[ns.atlasFor(shot)];
    if(!image?.width){rect(0,0,w,h,'#101722');return;}
    const idx=(memory?past:night).indexOf(shot);
    const left=idx%2*591+4, top=Math.floor(idx/2)*443+4;
    const pan=progress == null ? .5-.5*Math.cos(t*.25) : progress;
    const scale=Math.max(w/583,h/435);
    const focus=memory?[.54,.48,.5,.51,.5,.49][idx]:[.53,.5,.5,.46,.44,.36][idx];
    const offsetX=focus;
    const offsetY=memory?[.36,.18,.23,.36,.48,.36][idx]:[.35,.18,.25,.32,.38,.43][idx];
    c.save();
    c.translate((w-583*scale)*offsetX,(h-435*scale)*offsetY);
    c.scale(scale,scale);
    const plate=ns[ns.atlasFor(shot)+'Plate'];
    if(plate?.width){
      c.drawImage(plate,left,top,583,435,0,0,583,435);
      animatePlate(c,image,left,top,shot,t,energy);
    }else c.drawImage(image,left,top,583,435,0,0,583,435);
    if(memory){
      glow(80+pan*400,24,280,'#ffb84f26');
      c.fillStyle='#ffebb486';
      for(let i=0;i<80;i++)c.fillRect((i*93+t*7)%583,(i*151+435-t*9%435)%435,1,1);
    }else{
      if(shot==='stairs'||shot==='store'){
        const flicker=Math.sin(t*7)+Math.sin(t*3.1);
        rect(0,0,583,435,flicker>1.82?'#0312274d':'#08102508');
        glow(shot==='stairs'?318:160,36,125,'#fff5b02c');
      }
      if(shot==='train'){
        c.save();c.beginPath();c.rect(0,45,177,197);c.clip();
        for(let i=0;i<12;i++){
          const px=(i*93+t*375)%340-87;
          rect(px,80+i*11,45,2,'#ffdf8b88');glow(px,80+i*11,25,'#ffc07555');
        }
        c.restore();
      }
      if(shot==='roof'||shot==='bridge'){
        for(let i=0;i<125;i++){
          const y=(i*87+t*242)%455-10, dx=shot==='roof'?14:4;
          const px=((i*43-t*70)%615+615)%615;
          path('M'+px+' '+y+'l'+dx+' -12',null,'#b4d7ff40',.7);
        }
        if(shot==='bridge'){
          for(let i=0;i<60;i++){
            const px=322+i*37%251, py=255+i*41%41.7;
            rect(px+Math.sin(t*3+i)*8,py,4+i%8,.8,'#ffbf6b80');
          }
        }
      }
    }
    c.restore();
  }

  function bathroom(c,w,h,t){
    const {rect,path,glow}=ink(c);
    c.save();c.translate(w/2,0);c.scale(h/720,h/720);
    rect(-650,0,1300,720,'#183338');
    for(let i=-7;i<7;i++)for(let j=0;j<8;j++)
      rect(i*96+1,j*96+1,93,93,(i+j)%3?'#466261':'#3e5b5c');
    rect(-193,51,386,474,'#172a32');rect(-184,59,368,457,'#91afb2');
    rect(-179,64,358,446,'#3b4e59');
    const cycle=(1+Math.cos(t*1.1))/2;
    const bend=Math.pow(cycle,4);
    c.save();c.beginPath();c.rect(-179,64,358,446);c.clip();
    glow(0,32,325,'#c7ffff99');
    c.save();c.translate(-355,90+bend*65);c.scale(1.19,1.19);
    upperBody(c,t,.07*Math.sin(t*.8));
    c.restore();
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      const hand=455-bend*146;
      path('M142 542L58 '+hand,null,'#191d23',74);
      path('M69 '+hand+'l-33 -49',null,'#dddcd5',45);
      for(let j=0;j<4;j++)path('M'+(24+j*10)+' '+(hand-40)+'l-7 -32',null,'#eee9df',9);
      c.restore();
    }
    rect(-180,64,360,450,'#92d3e217');
    for(let i=0;i<94;i++)rect(i*71%350-175,70+(i*61+t*(1+i%4))%430,1,2+i%4,'#cce8eb66');
    c.restore();
    rect(-149,26,298,11,'#ebffff');glow(0,26,215,'#d7ffff50');
    rect(-650,572,1300,152,'#23353b');
    path('M-236 558Q0 521 236 558L183 692H-183Z','#bfd2d4','#1e3036',6);
    path('M-202 565Q0 533 202 565Q0 670 -202 565','#627d82','#ebfafa',4);
    path('M0 563v-51q0 -32 34 -29h24v30',null,'#172930',20);
    path('M0 562v-51q0 -32 34 -29h24v30',null,'#c0d5d8',12);
    rect(53,513,10,89,'#c6f4ff99');
    for(let i=0;i<25;i++)rect(52+Math.sin(i+t*10)*17,595+Math.cos(i+t*5)*4,4,2,'#ebffffbb');
    c.restore();
  }

  ns.story=function(c,w,h,t,energy,shot,p,alpha,beat,mood,shake) {
    if(ns.EXTRA_SCENE_IDS && ns.EXTRA_SCENE_IDS.includes(shot)){
      ns.drawExtraScene(c,w,h,t,energy,shot,{
        ink, rain, upperBody, drawWalkingDoomer, getSkyline: () => (skyline ||= street())
      });
      return;
    }
    if(ns.atlasFor(shot))return illustrated(c,w,h,t,energy,shot,p);
    if(shot==='bath')return bathroom(c,w,h,t);
    if(shot==='run')t*=1.65;
    if(shot==='sky')return nightSky(c,w,h,t,energy,p);
    if(['therapy','anxiety','diner'].includes(shot)){
      ns.drawMood(c,w,h,t,energy,shot);
      return;
    }
    const {rect,path,glow}=ink(c);
    if(shot==='bus'||shot==='kitchen'){
      c.save();c.translate(w/2,0);c.scale(h/720,h/720);
      interior(c,t,shot==='bus',alpha,w<h);
      c.restore();
      return;
    }
    c.save();
    const framing=shot==='close'?1.32:shot==='storm'?1.28:1;
    const anchorY=shot==='storm'?.12:.07;
    c.translate(w*.5,h*anchorY);
    if(shot==='storm'){
      c.rotate(-.024-shake*beat*.012);
      c.scale(-1,1);
    }
    c.scale(framing,framing);c.translate(-w*.5,-h*anchorY);
    drawYard(c,w,h,t,energy,0,{shot,p,alpha,beat,mood});
    c.restore();
    if(shot==='storm' && p<.17){
      const opacity=Math.exp(-p*28);
      rect(0,0,w,h,'rgba(193,219,255,'+.35*opacity+')');
      c.save();c.globalAlpha=opacity;c.translate(w*.7,0);c.scale(h/720,h/720);
      path('M0 0L-58 96L-28 88L-94 226L-53 209L-119 326',null,'#e5f4ff',3);
      c.restore();
    }
  };

  function quote(c,w,h,fade) {
    const vertical = w < h;
    const lines = vertical ? [
      'Ни один человек не может',
      'долго быть двуликим:',
      'иметь одно лицо для себя,',
      'а другое — для толпы.',
      '',
      'В конце концов он сам',
      'перестанет понимать,',
      'какое из них подлинное.'
    ] : [
      'Ни один человек не может долго',
      'быть двуликим: иметь одно лицо',
      'для себя, а другое — для толпы.',
      '',
      'В конце концов он сам перестанет',
      'понимать, какое из них подлинное.'
    ];
    c.save();
    c.globalAlpha = fade;
    const shade = vertical ? c.createLinearGradient(0,h*.27,0,h*.58)
                           : c.createLinearGradient(w*.21,0,w*.51,0);
    shade.addColorStop(0,'rgba(6,10,17,0)');
    shade.addColorStop(1,'rgba(6,10,17,.88)');
    c.fillStyle = shade;
    c.fillRect(0,0,w,h);
    const x = w*(vertical ? .085 : .435);
    let y = h*(vertical ? .51 : .34);
    const size = vertical ? w*.061 : w*.029;
    c.font = size + 'px Georgia, "Times New Roman", serif';
    c.textAlign = 'left';
    c.fillStyle = '#d1a569';
    c.fillRect(x,y-size*1.6,size*1.45,2);
    c.fillStyle = '#f6f1e7';
    for (const line of lines) {
      if (line) c.fillText(line,x,y,w*(vertical ? .83 : .515));
      y += size*(line ? 1.33 : .56);
    }
    c.restore();
  }

  ns.moods = new Set([...night,...past,...(ns.EXTRA_SCENE_IDS || []),'bus','dawn','bath','auto','sky','kitchen','yard', 'therapy', 'anxiety', 'diner']);
  ns.drawMood = function (c, w, h, t, energy, type, time=0, duration=0) {
    if (type === 'yard') {
      const span = Math.min(15, duration*.45);
      const u = span ? Math.max(0, Math.min(1, (time-duration+span)/Math.min(1.6,span*.2))) : 0;
      const fade = u*u*(3-2*u);
      drawYard(c,w,h,t,energy,fade);
      if (fade) quote(c,w,h,fade);
      return;
    }
    c.save();
    c.fillStyle = '#07080b';
    c.fillRect(0, 0, w, h);
    c.translate(w / 2, 0);
    c.scale(h / 720, h / 720);
    if (type === 'anxiety') corridor(c, t, energy);
    else room(c, t, energy, type === 'therapy', w<h);
    const shade = c.createRadialGradient(0, 340, 90, 0, 340, 690);
    shade.addColorStop(0, 'transparent');
    shade.addColorStop(1, '#030612cf');
    c.fillStyle = shade;
    c.fillRect(-650, 0, 1300, 720);
    c.restore();
  };
};
window.Audio3D.installScenes(window.Audio3D);
