(function (ns) {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const { AudioEngine, World3D } = ns;

  const canvas = $('compositeCanvas');
  const ctx = canvas.getContext('2d');
  const audioEl = $('audioEl');
  const engine = new AudioEngine(audioEl);

  let width = 1280;
  let height = 720;
  let world = null;

  const opts = {
    worldType: 'auto',
    palette: 'cyber',
    format: '16:9',
    speed: 1.0,
    react: 1.2,
    shake: 0.6,
  };

  let recorder = null;
  let filename = 'audio-3d-clip';
  let isRecording = false;
  let lastTs = 0;

  function fmtTime(sec) {
    if (!isFinite(sec) || sec < 0) return '0:00';
    const s = Math.floor(sec);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${r < 10 ? '0' : ''}${r}`;
  }

  function setCanvasFormat(fmt) {
    opts.format = fmt;
    if (fmt === '9:16') {
      width = 720;
      height = 1280;
    } else {
      width = 1280;
      height = 720;
    }
    canvas.width = width;
    canvas.height = height;
    if (world) world.resize(width, height);
  }

  function initThree() {
    if (typeof window.THREE === 'undefined') {
      $('trackInfo').innerHTML = '<strong>Ошибка:</strong> не удалось загрузить Three.js с CDN (проверьте интернет).';
      return false;
    }
    try { world = new World3D(width, height); }
    catch { $('trackInfo').textContent='WebGL недоступен. Можно использовать рисованные сцены.'; return false; }
    return true;
  }

  let sourceFile, job, downloadUrl;
  const classic = 'Ни один человек не может долго быть двуликим: иметь одно лицо для себя, а другое — для толпы. В конце концов он сам перестанет понимать, какое из них подлинное.';
  let randomQuote;
  function shuffle() {
    const pool=ns.quotes.filter(q=>q!==randomQuote);
    randomQuote=pool[Math.floor(Math.random()*pool.length)];
    $('selectedQuote').textContent=randomQuote;
  }
  function settings(){
    const ending=$('ending').value;
    const text=ending==='custom'?$('customText').value.trim():ending==='random'?randomQuote:classic;
    return {...opts,ending,text,mood:$('mood').value,effect:$('effect').value,cuts:engine.analysis?.cuts};
  }

  function syncControls() {
    const ending=$('ending').value;
    $('customText').hidden=ending!=='custom';
    $('shuffle').hidden=$('selectedQuote').hidden=ending!=='random';
    audioEl.loop=ending==='loop';
    $('chapters').hidden=opts.worldType!=='auto';
    $('paletteSelect').parentElement.hidden=ns.moods.has(opts.worldType);
    $('mood').parentElement.hidden=opts.worldType!=='auto';
    $('effect').options[0].textContent=opts.worldType==='auto'?'По настроению':'Оригинал';
    $('shakeSlider').parentElement.hidden=ns.moods.has(opts.worldType)&&opts.worldType!=='auto';
    $('ending').querySelector('[value=vanish]').textContent=['auto','yard'].includes(opts.worldType)?'Исчезновение героя':'Уход в темноту';
  }

  function timeline(time,duration){
    if(opts.worldType!=='auto')return;
    const cuts=engine.analysis?.cuts||ns.defaultCuts(duration||60);
    const index=ns.chapterAt(cuts,time);
    [...$('chapters').children].forEach((el,i)=>{
      const label=ns.chapters[i]+' · '+fmtTime(cuts[i]);
      if(el.textContent!==label)el.textContent=label;
      el.disabled=!duration;
      el.classList.toggle('active',index===i);
    });
  }

  async function exportAll(){
    if(job){job.abort();return;}
    if(!sourceFile||engine.mode!=='file')return;
    const file=sourceFile, name=filename, config=settings();
    const resolution={height:+$('resolution').value,fps:+$('fps').value,quality:+$('quality').value};
    job=new AbortController();
    const status=$('exportStatus');
    $('exportBtn').textContent='Отменить экспорт';
    $('progress').hidden=false;
    $('progress').value=0;
    $('download').hidden=true;
    status.textContent='Подготовка звука…';
    try{
      await engine.pending;
      job.signal.throwIfAborted();
      if(!engine.analysis)throw Error('Не удалось декодировать файл. Попробуйте обычную запись.');
      config.cuts=engine.analysis.cuts;
      const blob=await ns.exportClip(file,engine.analysis,config,resolution,n=>{
        $('progress').value=n;
        status.textContent='Рендер · '+n+'% · Не закрывайте вкладку';
      },job.signal);
      if(downloadUrl)URL.revokeObjectURL(downloadUrl);
      downloadUrl=URL.createObjectURL(blob);
      $('download').href=downloadUrl;
      $('download').download=name+'.webm';
      $('download').hidden=false;
      status.textContent='Готово · '+(blob.size/1048576).toFixed(1)+' МБ';
    } catch(e){
      status.textContent=job.signal.aborted?'Экспорт отменён':'Экспорт не завершён. '+e.message;
    }finally{
      job=null;
      $('progress').hidden=true;
      $('exportBtn').textContent='Экспортировать весь трек';
      $('exportBtn').disabled=engine.mode!=='file';
    }
  }

  function loop(ts) {
    requestAnimationFrame(loop);
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.08, (ts - lastTs) / 1000);
    lastTs = ts;

    const metrics = engine.getMetrics();

    const time=engine.mode==='none'?ts/1000:engine.getCurrentTime();
    const duration=engine.getDuration();
    const config=settings();
    if(!duration)config.cuts=ns.defaultCuts(60);
    if(engine.mode==='none')config.ending='none';
    const clock=duration?time:time%60;
    ns.renderClip(ctx,width,height,clock,duration,metrics,config,world,dt,engine.buildProgress());
    timeline(clock,duration);
    // Обновление таймлайна
    const cur = engine.getCurrentTime();
    const dur = engine.getDuration();
    $('timeText').textContent = `${fmtTime(cur)} / ${fmtTime(dur)}`;
    if (dur > 0) {
      $('seekSlider').max = dur.toFixed(1);
      $('seekSlider').value = cur.toFixed(1);
    }
  }

  // --- Запись готового видеоклипа со звуком ---
  function startRecording() {
    if (typeof MediaRecorder === 'undefined') {
      $('recStatus').textContent = 'Ваш браузер не поддерживает MediaRecorder.';
      return;
    }
    if (engine.mode === 'none') {
      engine.startDemoMode();
      $('playBtn').textContent = '⏸ Пауза';
      $('stageHint').style.display = 'none';
    } else if (!engine.isPlaying()) {
      engine.play();
      $('playBtn').textContent = '⏸ Пауза';
    }

    const vStream = canvas.captureStream(30);
    const tracks = [...vStream.getVideoTracks()];
    const aStream = engine.getAudioStream();
    if (aStream) tracks.push(...aStream.getAudioTracks());
    const combined = new MediaStream(tracks);

    const candidates = [
      { mime: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
      { mime: 'video/mp4', ext: 'mp4' },
      { mime: 'video/webm;codecs=vp9,opus', ext: 'webm' },
      { mime: 'video/webm;codecs=vp8,opus', ext: 'webm' },
      { mime: 'video/webm', ext: 'webm' }
    ];
    const picked = candidates.find(c => MediaRecorder.isTypeSupported(c.mime)) || { mime: 'video/webm', ext: 'webm' };

    const chunks = [];
    const clipName = filename;
    recorder = new MediaRecorder(combined, {
      mimeType: picked.mime,
      videoBitsPerSecond: 7000000,
      audioBitsPerSecond: 160000
    });
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: picked.mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const safeName = (clipName || 'audio-3d-clip').toLowerCase().replace(/[^a-zа-яё0-9_-]+/gi, '_').slice(0, 40);
      a.download = `${safeName}.${picked.ext}`;
      a.click();
      URL.revokeObjectURL(url);
      $('recStatus').textContent = `Готово! Клип ${(blob.size / 1048576).toFixed(1)} МБ (.${picked.ext}) сохранён в Загрузки.`;
    };

    isRecording = true;
    $('recordBtn').textContent = '⏹ Остановить и скачать';
    $('recordBtn').classList.add('recording');
    $('recStatus').textContent = `Идёт запись 3D-клипа (${width}×${height}, 30 fps, .${picked.ext})… Нажмите «Остановить» в любой момент или дождитесь конца трека.`;
    recorder.start(500);
  }

  function stopRecording() {
    if (!isRecording) return;
    isRecording = false;
    $('recordBtn').textContent = '● Записать клип';
    $('recordBtn').classList.remove('recording');
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    }
  }

  function handleAudioFile(file) {
    if (!file || !file.type.startsWith('audio/')) return;
    if(job)job.abort();
    if(downloadUrl)URL.revokeObjectURL(downloadUrl);
    $('download').hidden=true;
    sourceFile=file;
    shuffle();
    engine.loadFile(file);
    $('exportBtn').disabled=false;
    $('exportStatus').textContent='Анализируем музыку…';
    engine.pending.then(()=>{
      if(sourceFile===file && !job)$('exportStatus').textContent=engine.analysis?'Анализ готов · разрешение / FPS / качество':'Нет анализа · доступна обычная запись';
    });
    $('trackInfo').textContent = 'Загружен трек · ' + file.name;
    filename = file.name.replace(/\.[^.]+$/, '');
    $('stageHint').style.display = 'none';
    engine.play();
    $('playBtn').textContent = '⏸ Пауза';
  }

  function bindUI() {
    $('audioFileInput').addEventListener('change', (e) => {
      if (e.target.files[0]) handleAudioFile(e.target.files[0]);
      e.target.value = '';
    });

    const dz = $('dropZone');
    dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('dragover'); });
    dz.addEventListener('dragleave', () => dz.classList.remove('dragover'));
    dz.addEventListener('drop', (e) => {
      e.preventDefault();
      dz.classList.remove('dragover');
      if (e.dataTransfer.files[0]) handleAudioFile(e.dataTransfer.files[0]);
    });

    $('demoTrackBtn').addEventListener('click', () => {
      if(job)job.abort();
      sourceFile=null;
      $('exportBtn').disabled=true;
      $('exportStatus').textContent='Для экспорта загрузите аудиофайл';
      engine.startDemoMode();
      filename = 'demo';
      $('playBtn').textContent = '⏸ Пауза';
      $('stageHint').style.display = 'none';
      $('trackInfo').textContent = 'Демо · 118 BPM. Нажмите на часть трека для перехода.';
    });

    $('playBtn').addEventListener('click', () => {
      if (engine.mode === 'none') {
        engine.startDemoMode();
        $('playBtn').textContent = '⏸ Пауза';
        $('stageHint').style.display = 'none';
        return;
      }
      if (engine.isPlaying()) {
        engine.pause();
        $('playBtn').textContent = '▶ Старт';
      } else {
        engine.play();
        $('playBtn').textContent = '⏸ Пауза';
      }
    });

    $('restartBtn').addEventListener('click', () => {
      engine.seek(0);
      if (engine.mode === 'none') engine.startDemoMode();
      else engine.play();
      $('playBtn').textContent = '⏸ Пауза';
    });

    $('seekSlider').addEventListener('input', (e) => {
      engine.seek(parseFloat(e.target.value));
    });

    audioEl.addEventListener('ended', () => {
      $('playBtn').textContent = '▶ Старт';
      if (isRecording) stopRecording();
    });

    $('recordBtn').addEventListener('click', () => {
      if (isRecording) stopRecording();
      else startRecording();
    });

    $('worldSelect').addEventListener('change', (e) => {
      opts.worldType = e.target.value;
      if(!['auto','yard'].includes(opts.worldType) && $('ending').value==='classic')$('ending').value='none';
      syncControls();
      const mood = ns.moods.has(opts.worldType);
      $('paletteSelect').disabled = mood;
      $('stageHint').style.display = mood || engine.mode !== 'none' ? 'none' : '';
      $('shakeSlider').disabled = mood && opts.worldType!=='auto';
      if (world && !mood) world.setWorld(opts.worldType);
    });

    $('paletteSelect').addEventListener('change', (e) => {
      opts.palette = e.target.value;
      if (world) world.setPalette(opts.palette);
    });

    $('formatSelect').addEventListener('change', (e) => {
      if (isRecording) stopRecording();
      setCanvasFormat(e.target.value);
    });

    $('speedSlider').addEventListener('input', (e) => {
      opts.speed = parseFloat(e.target.value);
      $('speedVal').textContent = opts.speed.toFixed(1) + '×';
    });

    $('reactSlider').addEventListener('input', (e) => {
      opts.react = parseFloat(e.target.value);
      $('reactVal').textContent = opts.react.toFixed(1) + '×';
    });

    $('shakeSlider').addEventListener('input', (e) => {
      const pct = parseInt(e.target.value, 10);
      opts.shake = pct / 100;
      $('shakeVal').textContent = pct + '%';
    });

    function fullscreen() {
      if (document.fullscreenElement) document.exitFullscreen();
      else canvas.requestFullscreen().catch(() => {
        $('recStatus').textContent = 'Полноэкранный режим недоступен.';
      });
    }
    $('fullBtn').hidden = !document.fullscreenEnabled;
    $('fullBtn').addEventListener('click', fullscreen);
    document.addEventListener('keydown', e => {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.target.matches('input,select,textarea')) return;
      if (e.code === 'KeyF' && document.fullscreenEnabled) fullscreen();
      if (e.code === 'Space' && !e.target.matches('button')) {
        e.preventDefault();
        $('playBtn').click();
      }
    });
  }

  shuffle();
  syncControls();
  $('shuffle').onclick=shuffle;
  $('ending').onchange=syncControls;
  $('exportBtn').onclick=exportAll;
  ns.chapters.forEach((name,i)=>{
    const button=document.createElement('button');
    button.onclick=()=>engine.seek((engine.analysis?.cuts||ns.defaultCuts(engine.getDuration()))[i]);
    $('chapters').append(button);
  });
  initThree();
  bindUI();
  requestAnimationFrame(loop);
})(window.Audio3D);
