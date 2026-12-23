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
    worldType: 'city',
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
    world = new World3D(width, height);
    return true;
  }

  function loop(ts) {
    requestAnimationFrame(loop);
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.08, (ts - lastTs) / 1000);
    lastTs = ts;

    const metrics = engine.getMetrics();

    if (ns.moods.has(opts.worldType)) {
      const time = engine.mode === 'none' ? ts / 1000 : engine.getCurrentTime();
      ns.drawMood(ctx, width, height, time * opts.speed, metrics.bass * opts.react, opts.worldType,
        time, $('quoteEnabled').checked ? engine.getDuration() : 0);
    } else if (world) {
      // Даже на паузе мир плавно дышит, чтобы экран был живым
      const effSpeed = engine.isPlaying() ? opts.speed : opts.speed * 0.22;
      world.updateAndRender(dt, metrics, {
        speed: opts.worldType === 'city' ? opts.speed : effSpeed,
        trackTime: engine.getCurrentTime(),
        build: engine.buildProgress(),
        preview: engine.mode === 'none',
        react: opts.react,
        shake: engine.isPlaying() ? opts.shake : 0.15
      });
      ctx.drawImage(world.getCanvas(), 0, 0, width, height);
    } else {
      ctx.fillStyle = '#070b12';
      ctx.fillRect(0, 0, width, height);
    }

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
    engine.loadFile(file);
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
      engine.startDemoMode();
      filename = 'demo';
      $('playBtn').textContent = '⏸ Пауза';
      $('stageHint').style.display = 'none';
      $('trackInfo').innerHTML = 'Играет встроенный <strong>Synthwave-бит (118 BPM)</strong>. Переключайте 3D-миры и палитры на лету!';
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
      $('quoteOption').hidden = opts.worldType !== 'yard';
      const mood = ns.moods.has(opts.worldType);
      $('paletteSelect').disabled = mood;
      $('stageHint').style.display = mood || engine.mode !== 'none' ? 'none' : '';
      $('shakeSlider').disabled = mood;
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

  initThree();
  bindUI();
  requestAnimationFrame(loop);
})(window.Audio3D);
