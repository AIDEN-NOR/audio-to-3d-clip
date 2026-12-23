window.Audio3D = window.Audio3D || {};

(function (ns) {
  'use strict';

  class AudioEngine {
    constructor(audioEl) {
      this.audioEl = audioEl;
      this.ctx = null;
      this.analyser = null;
      this.masterGain = null;
      this.mediaSource = null;
      this.recordDest = null;
      this.freqData = null;

      this.mode = 'none'; // 'file' | 'demo' | 'none'
      this.demoPlaying = false;
      this.demoTimer = null;
      this.demoStep = 0;
      this.demoElapsed = 0;
      this.demoDuration = 60; // 1-минутный зацикленный демо-бит

      // Сглаженные метрики
      this.bass = 0;
      this.mid = 0;
      this.high = 0;
      this.beat = 0;
      this._bassAvg = 0.2;
      this._lastBeatTs = 0;
    }

    ensureContext() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.85;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 1024;
      this.analyser.smoothingTimeConstant = 0.78;
      this.freqData = new Uint8Array(this.analyser.frequencyBinCount);

      this.recordDest = this.ctx.createMediaStreamDestination();

      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
      this.analyser.connect(this.recordDest);

      if (this.audioEl) {
        this.mediaSource = this.ctx.createMediaElementSource(this.audioEl);
        this.mediaSource.connect(this.masterGain);
      }
    }

    loadFile(file) {
      this.stopDemo();
      this.ensureContext();
      if (this._objectUrl) URL.revokeObjectURL(this._objectUrl);
      this._objectUrl = URL.createObjectURL(file);
      this.audioEl.src = this._objectUrl;
      this.audioEl.load();
      this.mode = 'file';
      this.liveHits = [];
      this.bassMap = null;
      this.analysis = null;
      this.finale = {ending:'vanish'};
      this.pending = this.mapBass(file, this._objectUrl);
    }

    // Первый проход на пониженной частоте даёт одинаковую застройку
    // при перемотке, смене сцены и повторной записи.
    async mapBass(file, url) {
      try {
        const decoder = new OfflineAudioContext(1, 1, 8000);
        const pcm = await decoder.decodeAudioData(await file.arrayBuffer());
        if (url !== this._objectUrl || this.mode !== 'file') return;
        const samples = pcm.getChannelData(0);
        const hits = [], frames = [];
        let low = 0, bass = 0, avg = 0, last = -1;
        const step = Math.round(pcm.sampleRate * .025);
        const k = 1 - Math.exp(-2 * Math.PI * 135 / pcm.sampleRate);
        for (let i=0; i<samples.length; i+=step) {
          let sum=0, mid=0, high=0, prev=0;
          for (let j=i; j<Math.min(i+step,samples.length); j++) {
            low += k*(samples[j]-low);
            bass += k*(low-bass);
            sum += bass*bass;
            mid += (samples[j]-bass)**2;
            high += (samples[j]-prev)**2;
            prev = samples[j];
          }
          const level = Math.sqrt(sum/step);
          const time = i/pcm.sampleRate;
          if (level > Math.max(.013, avg*1.48) && time-last>.24) {
            hits.push(time);
            last = time;
          }
          frames.push([Math.min(1,level*4), Math.min(1,Math.sqrt(mid/step)*4),
            Math.min(1,Math.sqrt(high/step)*5), Number(time===last)]);
          avg += .16*(level-avg);
        }
        this.bassMap = hits;
        if(ns.chooseFinale)this.finale=ns.chooseFinale(frames);
        if (ns.structure) this.analysis = {frames,hits,cuts:ns.structure(frames,samples.length/pcm.sampleRate)};
      } catch {
        // При отсутствии офлайн-декодера используем живой анализатор.
      }
    }

    buildProgress() {
      const t = this.getCurrentTime();
      const rise = start => Math.max(0, Math.min(1, (t-start)/.42));
      if (this.mode === 'demo') {
        const period = 60/118;
        const n = Math.floor(t/period);
        return Math.min(1.1, (n + rise(n*period))*1.1/24);
      }
      const hits = this.bassMap || this.liveHits || [];
      const count = Math.min(24, hits.length);
      let value = 0;
      for (let i=0; i<count; i++) value += rise(hits[i]);
      return value*1.1/(this.bassMap ? Math.max(1,count) : 24);
    }

    startDemoMode() {
      this.ensureContext();
      if (this.audioEl) {
        this.audioEl.pause();
        this.audioEl.currentTime = 0;
      }
      this.stopDemo();
      this.analysis = null;
      this.finale = {ending:'quote', text:ns.quotes?.[0]};
      this.mode = 'demo';
      this.demoStep = 0;
      this.demoElapsed = 0;
      this.play();
    }

    play() {
      this.ensureContext();
      if (this.mode === 'file') {
        this.audioEl.play().catch(() => {});
      } else if (this.mode === 'demo') {
        if (this.demoPlaying) return;
        this.demoStart = this.ctx.currentTime;
        this.demoPlaying = true;
        this._startDemoLoop();
      }
    }

    pause() {
      if (this.mode === 'file') {
        this.audioEl.pause();
      } else if (this.mode === 'demo') {
        this.stopDemo();
      }
    }

    stopDemo() {
      if (this.demoPlaying) this.demoElapsed = this.getCurrentTime();
      this.demoPlaying = false;
      if (this.demoTimer) {
        clearInterval(this.demoTimer);
        this.demoTimer = null;
      }
    }

    isPlaying() {
      if (this.mode === 'file') return this.audioEl && !this.audioEl.paused && !this.audioEl.ended;
      if (this.mode === 'demo') return this.demoPlaying;
      return false;
    }

    getCurrentTime() {
      if (this.mode === 'file') return this.audioEl ? this.audioEl.currentTime : 0;
      if (this.mode === 'demo' && this.demoPlaying) {
        return (this.demoElapsed + this.ctx.currentTime - this.demoStart) % this.demoDuration;
      }
      if (this.mode === 'demo') return this.demoElapsed;
      return 0;
    }

    getDuration() {
      if (this.mode === 'file') return (this.audioEl && isFinite(this.audioEl.duration)) ? this.audioEl.duration : 0;
      if (this.mode === 'demo') return this.demoDuration;
      return 0;
    }

    seek(sec) {
      if (this.mode === 'file' && this.audioEl) {
        this.audioEl.currentTime = Math.max(0, Math.min(this.getDuration() || sec, sec));
      } else if (this.mode === 'demo') {
        this.demoStart = this.ctx.currentTime;
        this.demoElapsed = Math.max(0, Math.min(this.demoDuration, sec));
      }
    }

    getAudioStream() {
      this.ensureContext();
      return this.recordDest ? this.recordDest.stream : null;
    }

    // --- Встроенный процедурный Synthwave-бит (118 BPM) ---
    _startDemoLoop() {
      if (this.demoTimer) clearInterval(this.demoTimer);
      const stepSec = (60 / 118) / 4; // 16-е ноты
      const bassNotes = [55, 55, 55, 55, 65.41, 65.41, 73.42, 73.42]; // A1, C2, D2
      const arpNotes = [220, 261.63, 329.63, 392, 440, 392, 329.63, 261.63];

      const tick = () => {
        if (!this.demoPlaying || !this.ctx) return;
        const now = this.ctx.currentTime;
        const s = this.demoStep;
        this.demoStep++;


        // 1. Бочка (Kick) на каждую четверть
        if (s % 4 === 0) {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(145, now);
          osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
          gain.gain.setValueAtTime(0.95, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
          osc.connect(gain);
          gain.connect(this.masterGain);
          osc.start(now);
          osc.stop(now + 0.24);
        }

        // 2. Снэйр / клэп на 2-ю и 4-ю доли
        if (s % 8 === 4) {
          this._playNoiseBurst(now, 0.14, 1400, 0.36);
        }

        // 3. Хай-хэт на каждую 8-ю
        if (s % 2 === 1) {
          this._playNoiseBurst(now, 0.045, 7200, 0.16);
        }

        // 4. Синтвейв-бас (пила с фильтром) на каждую 8-ю
        if (s % 2 === 0) {
          const bar = Math.floor(s / 16) % bassNotes.length;
          const freq = bassNotes[bar] * (s % 4 === 2 ? 2 : 1);
          const osc = this.ctx.createOscillator();
          const flt = this.ctx.createBiquadFilter();
          const gain = this.ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq, now);
          flt.type = 'lowpass';
          flt.frequency.setValueAtTime(620, now);
          flt.frequency.exponentialRampToValueAtTime(180, now + 0.16);
          gain.gain.setValueAtTime(0.32, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
          osc.connect(flt);
          flt.connect(gain);
          gain.connect(this.masterGain);
          osc.start(now);
          osc.stop(now + 0.2);
        }

        // 5. Неоновый арпеджиатор
        const arpFreq = arpNotes[s % arpNotes.length] * (Math.floor(s / 32) % 2 === 0 ? 1 : 1.25);
        const aOsc = this.ctx.createOscillator();
        const aGain = this.ctx.createGain();
        aOsc.type = 'triangle';
        aOsc.frequency.setValueAtTime(arpFreq, now);
        aGain.gain.setValueAtTime(0.14, now);
        aGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        aOsc.connect(aGain);
        aGain.connect(this.masterGain);
        aOsc.start(now);
        aOsc.stop(now + 0.15);
      };

      tick();
      this.demoTimer = setInterval(tick, Math.round(stepSec * 1000));
    }

    _playNoiseBurst(now, dur, cutoff, vol) {
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'highpass';
      flt.frequency.value = cutoff;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(flt);
      flt.connect(g);
      g.connect(this.masterGain);
      src.start(now);
    }

    /**
     * Возвращает актуальные уровни частот (0..1), импульс бита и сырой массив FFT-бинов.
     */
    getMetrics() {
      if (!this.analyser || !this.freqData) {
        return { bass: 0, mid: 0, high: 0, beat: 0, bins: null };
      }

      this.analyser.getByteFrequencyData(this.freqData);
      const d = this.freqData;
      const n = d.length; // 512 бинов при fftSize=1024

      const avgRange = (i0, i1) => {
        let sum = 0;
        const end = Math.min(n - 1, i1);
        for (let i = i0; i <= end; i++) sum += d[i];
        return sum / Math.max(1, (end - i0 + 1) * 255);
      };

      const rawBass = avgRange(1, 7);
      const rawMid = avgRange(8, 56);
      const rawHigh = avgRange(57, 220);

      this.bass = this.bass * 0.55 + rawBass * 0.45;
      this.mid = this.mid * 0.65 + rawMid * 0.35;
      this.high = this.high * 0.65 + rawHigh * 0.35;

      // Детектор удара бита по резкому всплеску баса
      this._bassAvg = this._bassAvg * 0.94 + rawBass * 0.06;
      const now = performance.now();
      if (rawBass > this._bassAvg * 1.28 && rawBass > 0.35 && now - this._lastBeatTs > 220) {
        this.beat = 1.0;
        if (this.mode === 'file' && !this.bassMap && this.isPlaying()) {
          const t = this.getCurrentTime();
          if (!this.liveHits.some(hit => Math.abs(hit-t)<.22)) this.liveHits.push(t);
        }
        this._lastBeatTs = now;
      } else {
        this.beat *= 0.86;
      }

      return {
        bass: this.bass,
        mid: this.mid,
        high: this.high,
        beat: this.beat,
        bins: d
      };
    }
  }

  ns.AudioEngine = AudioEngine;
})(window.Audio3D);
