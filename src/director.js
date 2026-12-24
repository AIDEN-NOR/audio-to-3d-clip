window.Audio3D.installDirector = function (ns) {
  'use strict';
  const clamp = n => Math.max(0, Math.min(1,n));
  ns.chapters = ['Вступление','Куплет','Припев','Дроп','Куплет 2','Финал'];
  ns.quotes = [
    'Ни один человек не может долго быть двуликим: иметь одно лицо для себя, а другое — для толпы. В конце концов он сам перестанет понимать, какое из них подлинное.',
    'Иногда, чтобы услышать себя, достаточно пропустить последний автобус.',
    'Мы помним не дорогу домой, а свет в окне, где нас ждали.',
    'У каждого окна своя ночь. Рассвет у нас общий.',
    'Иногда тишина — это ответ, который мы слишком долго перебивали.',
    'Время не стирает следы. Оно учит нас идти дальше.'
  ];
  // Псевдослучайный выбор по отсчётам песни. Повторный запуск,
  // название файла и настройки сцены не влияют на результат.
  ns.chooseFinale = function(frames) {
    let seed = 2166136261;
    const span = Math.min(320, Math.floor(frames.length / 3));
    let before=0, tail=0, beats=0;
    frames.forEach(([bass,mid,high,hit],i)=>{
      for(const value of [bass,mid,high,hit]){
        seed = Math.imul(seed ^ Math.round(value*255), 16777619);
      }
      const energy = .45*bass + .4*mid + .15*high;
      if(i>=frames.length-span){tail+=energy;beats+=hit;}
      else if(i>=frames.length-2*span)before+=energy;
    });
    function random(){
      seed = (Math.imul(seed,1664525)+1013904223)>>>0;
      return seed/4294967296;
    }
    const quiet = tail < before*.64 || tail < span*.12;
    const strong = beats*40 >= span*1.35 || tail>before*1.3;
    const chance = quiet ? .76 : strong ? .26 : .52;
    if(random()<chance){
      return {ending:'quote', text:ns.quotes[Math.floor(random()*ns.quotes.length)]};
    }
    return {ending:random()<(strong && !quiet ? .32 : .74)?'vanish':'blackout'};
  };

  // Один отсчёт на 25 мс. Поиск музыкальных границ в непересекающихся
  // окнах сохраняет порядок истории даже на коротких записях.
  ns.structure = (frames, duration) => {
    const n=frames.length;
    const prefix=[0], low=[0], attacks=[0];
    frames.forEach(([bass,mid,high,hit],i)=>{
      prefix.push(prefix[i]+bass*.4+mid*.4+high*.2);
      low.push(low[i]+bass);
      attacks.push(attacks[i]+hit);
    });
    const radius=Math.max(1,Math.min(120,Math.floor(n/28)));
    const windows=[[.03,.17,.1],[.2,.39,.3],[.41,.57,.48],[.6,.76,.68],[.79,.94,.87]];
    return [0,...windows.map(([a,b,center],k)=>{
      let best=-Infinity, at=center;
      for(let i=Math.max(radius,Math.ceil(n*a));i<Math.min(n*b,n-radius);i++){
        const change = p => (p[i+radius]-2*p[i]+p[i-radius])/radius;
        const jump=change(prefix), punch=change(low)+change(attacks)*3;
        const score=[jump+.3*punch, jump+.35*punch, punch+jump*.4+frames[i][3]*.16,
          Math.abs(jump)+Math.abs(punch)*.4, -jump-.25*punch][k] - Math.abs(i/n-center)*.46;
        if(score>best){best=score;at=i/n;}
      }
      return at*duration;
    })];
  };
  ns.chapterAt=(cuts,time)=>Math.max(0,cuts.filter(start=>start<=time).length-1);
  ns.defaultCuts=d=>[0,.1,.3,.48,.68,.87].map(x=>x*d);
  const looks = {
    melancholy: ['film',.88,'#405576'],
    anger: ['glitch',1.25,'#af3020'],
    nostalgia: ['vhs',.93,'#c08146'],
    alone: ['mono',.8,'#243544'],
    joy: ['cinema',1.1,'#ffb960'],
    fear: ['tape',1.16,'#3b7867']
  };

  function grade(c,w,h,t,beat,look,tint) {
    if(tint){
      c.fillStyle=tint+'29';
      c.fillRect(0,0,w,h);
    }
    const filters={mono:'grayscale(1) contrast(1.14)',cinema:'contrast(1.18) saturate(1.24)',
      film:'sepia(.32) contrast(1.08)',vhs:'saturate(1.48) contrast(1.13)',tape:'saturate(.55) sepia(.24)'};
    if(filters[look]){
      c.filter=filters[look];
      c.drawImage(c.canvas,0,0);
      c.filter='none';
    }
    if(look==='cinema'){
      const g=c.createLinearGradient(0,0,0,h);
      g.addColorStop(0,'#006f903d');g.addColorStop(1,'#fc913325');
      c.fillStyle=g;c.fillRect(0,0,w,h);
    }
    const tick=Math.floor(t*24);
    let seed=(tick+1)*337;
    const rand=()=> (seed=seed*16807%2147483647)/2147483647;
    if(look==='vhs'||look==='tape'){
      c.fillStyle='#03041045';
      for(let y=0;y<h;y+=4)c.fillRect(0,y,w,1);
      const y=Math.floor(t*98%h);
      c.drawImage(c.canvas,0,y,w,14,look==='tape'?19:6,y,w,14);
      if(look==='vhs'){
        c.font='bold '+Math.round(h*.033)+'px monospace';
        c.fillStyle='#fff9ebbc';c.fillText('PLAY ▶   1998',w*.05,h*.09);
      }
    }
    if(look==='film'||look==='tape'){
      c.fillStyle='#f9ebce44';
      for(let i=0;i<850;i++)c.fillRect(rand()*w,rand()*h,look==='film'?1:rand()*12,1);
      if(look==='film' && rand()<.15)c.fillRect(rand()*w,0,1,h);
    }
    if(look==='glitch' && beat>.22){
      for(let i=0;i<7;i++){
        const y=rand()*h, height=2+rand()*h*.06;
        c.drawImage(c.canvas,0,y,w,height,(rand()-.5)*beat*w*.15,y,w,height);
        c.fillStyle=i%2?'#ee147536':'#12c7ed38';c.fillRect(0,y,w,2);
      }
    }
  }

  function caption(c,w,h,text,opacity){
    c.save();
    const vertical=w<h, max=w*(vertical?.87:.65);
    const words=text.trim().split(/\s+/);
    let size=Math.min(w,h)*.055, lines;
    do{
      c.font=size+'px Georgia, serif';
      lines=[''];
      for(const word of words){
        const i=lines.length-1, s=(lines[i]+' '+word).trim();
        if(lines[i] && c.measureText(s).width>max)lines.push(word);
        else lines[i]=s;
      }
      if(lines.length*size*1.3<h*.45 || size<15)break;
      size-=2;
    }while(true);
    c.globalAlpha=opacity;
    const top=h*.92-lines.length*size*1.28;
    const g=c.createLinearGradient(0,top-size,0,h);
    g.addColorStop(0,'#04080e00');g.addColorStop(.32,'#04080ecc');g.addColorStop(1,'#04080efa');
    c.fillStyle=g;c.fillRect(0,top-size,w,h-top+size);
    c.fillStyle='#fff3df';c.textAlign='center';c.shadowColor='#000';c.shadowBlur=6;
    lines.forEach((s,i)=>c.fillText(s,w/2,top+size*(1+i*1.28),max));
    c.restore();
  }

  // Карта ночи. Группы соответствуют шести границам анализа песни.
  const routes = {
    melancholy: [['desk','stairs','elevator'],['door','sky','busstop'],['store','bus','platform'],['train','underpass','roof'],['bridge','taxi','kitchen','bath','balcony'],['dawn']],
    nostalgia: [['desk','stairs'],['door','sky','playground'],['store','bus','bench'],['train','roof','factory'],['bridge','kitchen','bath','sea'],['dawn']],
    alone: [['empty','stairs','elevator'],['door','store','phonebooth'],['diner','bus','platform'],['train','bridge','underpass'],['roof','kitchen','crt_tv','balcony'],['dawn']],
    anger: [['desk','stairs'],['door','close','factory'],['bridge','train','underpass'],['storm','run','storm'],['roof','bath','sea'],['dawn']],
    joy: [['desk','stairs'],['door','sky','bench'],['bus','train','taxi'],['bridge','roof','sea'],['diner','sky','balcony'],['dawn']],
    fear: [['desk','stairs','elevator'],['door','anxiety','underpass'],['store','train','phonebooth'],['storm','anxiety','factory'],['therapy','crt_tv','bath'],['dawn']]
  };
  const memories = {
    melancholy:['phone','love','vacant','bench','sea','crt_tv'], nostalgia:['childhood','friends','family','love','phone','vacant'],
    alone:['vacant','phone','playground','crt_tv'], fear:['vacant','phonebooth'], joy:['friends','love','sea'], anger:[]
  };
  ns.plan = function(cuts,duration,mood){
    const scenes=[];
    const flash=memories[mood];
    let memoryIndex=0;
    routes[mood].forEach((group,i)=>{
      const start=cuts[i], span=(cuts[i+1]??duration)-start;
      const count=Math.max(1,Math.min(group.length,Math.floor(span/3)));
      const length=span/count;
      for(let j=0;j<count;j++){
        const shot=group[j], at=start+j*length, end=at+length;
        const recall=i<5 && shot!=='door' && length>=5 && memoryIndex<flash.length &&
          (mood==='nostalgia'||(j===count-1 && i>0));
        const cut=recall?end-Math.min(3,length*.33):end;
        scenes.push({shot,at,end:cut});
        if(recall)scenes.push({shot:flash[memoryIndex++],at:cut,end,memory:true});
      }
    });
    return scenes;
  };

  ns.renderClip=function(c,w,h,time,duration,metrics,o,world,dt,build){
    const auto=o.worldType==='auto';
    const cuts=o.cuts || ns.defaultCuts(duration||60);
    const i=ns.chapterAt(cuts,time);
    const part=clamp((time-cuts[i])/Math.max(.001,(cuts[i+1]??(duration||60))-cuts[i]));
    const [look,pace,tint]=looks[o.mood];
    const endStart=auto?cuts[5]:duration-Math.min(15,duration*.45);
    const fade=duration?clamp((time-endStart)/Math.max(.01,duration-endStart)):0;
    const energy=metrics.bass*o.react;
    const t=time*o.speed*(auto?pace:1);
    const vanish=o.ending==='vanish'?1-clamp(fade*1.7-.18):1;
    c.save();
    let warm=false,flash=0;
    if(auto || ns.moods.has(o.worldType)){
      const plan=auto?ns.plan(cuts,duration||60,o.mood):null;
      const scene=auto?(plan.find(s=>time<s.end)||plan[plan.length-1]):null;
      const shot=scene?.shot||o.worldType;
      const elapsed=scene?time-scene.at:0;
      const length=scene?Math.max(.001,scene.end-scene.at):1;
      const camera=shot==='door'?clamp(elapsed/Math.min(2.8,length)):scene?clamp(elapsed/length):null;
      if(scene?.memory){
        warm=true;
        flash=clamp(1-Math.min(elapsed,length-elapsed)/.22);
      }
      ns.story(c,w,h,t,energy,shot,camera,vanish,metrics.beat,o.mood,o.shake);
    }else if(world){
      world.updateAndRender(dt,metrics,{...o,trackTime:duration?time:0,build,preview:!duration});
      c.drawImage(world.getCanvas(),0,0,w,h);
    }else{
      c.fillStyle="#090d14";c.fillRect(0,0,w,h);
    }
    grade(c,w,h,time,metrics.beat,o.effect==='auto'?(warm?'film':auto?look:'none'):o.effect,warm?'#ffa551':auto?tint:null);
    if(flash>0){
      c.fillStyle='rgba(255,222,164,'+(.32*flash)+')';
      c.fillRect(0,0,w,h);
    }
    const transition=Math.max(part/.07,(time-cuts[i])/.35);
    if(auto && i && i!==3 && transition<1){
      c.fillStyle='rgba(6,9,16,'+(.78*(1-transition))+')';c.fillRect(0,0,w,h);
    }
    if(o.ending==='vanish' && fade>.7){
      c.fillStyle='rgba(0,0,0,'+clamp((fade-.7)/.3)+')';c.fillRect(0,0,w,h);
    }
    if(o.ending==='blackout' && fade>.9){
      const edge=1-clamp((fade-.9)*10);
      c.fillStyle='rgba(0,0,0,'+(1-edge)+')';c.fillRect(0,0,w,h);
    }
    if(fade && o.ending==='quote'){
      caption(c,w,h,o.text,clamp(fade*7));
    }
    c.restore();
  };
};
window.Audio3D.installDirector(window.Audio3D);
