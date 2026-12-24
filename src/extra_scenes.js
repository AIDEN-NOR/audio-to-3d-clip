window.Audio3D = window.Audio3D || {};

(function (ns) {
  'use strict';

  function snow(c, t, wind) {
    c.fillStyle = 'rgba(220, 232, 245, 0.72)';
    for (let i = 0; i < 240; i++) {
      const x = ((i * 251 + t * (wind || 45) + Math.sin(t + i) * 18) % 1440 + 1440) % 1440 - 720;
      const y = (i * 173 + t * (75 + (i % 5) * 26)) % 740 - 10;
      c.beginPath();
      c.arc(x, y, 1.3 + (i % 3) * 0.85, 0, Math.PI * 2);
      c.fill();
    }
  }

  function vignette(c, alpha) {
    const vig = c.createRadialGradient(0, 350, 120, 0, 350, 760);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, `rgba(2,4,9,${alpha || 0.74})`);
    c.fillStyle = vig;
    c.fillRect(-820, 0, 1640, 720);
  }

  /**
   * Рисует точную каноничную фигуру думера (верх из ns.doomer через upperBody — лицо 100% неизменно!)
   * в позе стоя или сидя.
   */
  function drawExactDoomerUpper(c, x, y, scale, facing, t, energy, upperBody) {
    c.save();
    c.translate(x, y);
    c.scale(scale * (facing < 0 ? -1 : 1), scale);
    c.translate(-305, -240);
    upperBody(c, t, 0.03 * Math.sin(t * 1.1) + 0.012 * energy);
    c.restore();
  }

  function drawSkyline(c, getSkyline, t, speedPx, yOff) {
    const sky = getSkyline();
    const s = -((t * speedPx) % 1600);
    c.drawImage(sky, s - 800, yOff || 0);
    c.drawImage(sky, s + 800, yOff || 0);
    return s;
  }

  const EXTRA_IDS = [
    'underpass', 'balcony', 'busstop', 'platform', 'taxi',
    'elevator', 'bench', 'factory', 'playground', 'sea', 'phonebooth', 'crt_tv'
  ];

  ns.EXTRA_SCENE_IDS = EXTRA_IDS;

  /**
   * Рендерит одну из 12 дополнительных анимированных сцен с неизменным лицом ns.doomer.
   */
  ns.drawExtraScene = function (c, w, h, t, energy, shot, helpers) {
    const { ink, rain, upperBody, drawWalkingDoomer, getSkyline } = helpers;
    const { rect, path, glow } = ink(c);

    c.save();
    c.fillStyle = '#05070b';
    c.fillRect(0, 0, w, h);
    c.translate(w / 2, 0);
    c.scale(h / 720, h / 720);

    if (shot === 'underpass') {
      // 01:30 · Подземный переход
      rect(-720, 0, 1440, 720, '#0c1115');
      path('M-720 0 L-180 230 V480 L-720 720 Z', '#1a2326');
      path('M720 0 L180 230 V480 L720 720 Z', '#151d20');
      path('M-720 720 L-180 480 H180 L720 720 Z', '#101518');
      rect(-180, 230, 360, 250, '#06080b');
      for (let i = 0; i < 6; i++) {
        const z = (t * 0.45 + i / 6) % 1;
        const y = 230 - z * 220;
        const lw = 60 + z * 220;
        const flick = (i === 2 && Math.sin(t * 31) > 0.75) ? 0.22 : 1;
        glow(0, y, (85 + z * 120 + energy * 35) * flick, 'rgba(160, 235, 220, 0.34)');
        rect(-lw / 2, y - 4, lw, 6 + z * 6, '#d9fff8');
      }
      drawWalkingDoomer(c, -20, 645, t, energy, false, 0.92, 'walk');
      vignette(c, 0.78);
    } else if (shot === 'balcony') {
      // 04:55 · Балкон перед рассветом
      const sky = c.createLinearGradient(0, 0, 0, 540);
      sky.addColorStop(0, '#0a111f');
      sky.addColorStop(0.65, '#1d2b3e');
      sky.addColorStop(1, '#394658');
      rect(-720, 0, 1440, 720, sky);
      drawSkyline(c, getSkyline, t, 8, 85);
      rect(-720, 0, 210, 720, '#161c24');
      drawExactDoomerUpper(c, -95, 430, 0.92, -1, t, energy, upperBody);
      rect(-720, 490, 1440, 16, '#2d3744');
      for (let x = -680; x <= 680; x += 52) rect(x, 504, 6, 216, '#1c242e');
      glow(320, 440, 240 + energy * 35, 'rgba(180, 155, 190, 0.16)');
      vignette(c, 0.66);
    } else if (shot === 'busstop') {
      // 00:05 · Остановка в метель
      drawSkyline(c, getSkyline, t, 5, 0);
      rect(-290, 235, 580, 18, '#1b242e');
      rect(-270, 253, 14, 345, '#141c24');
      rect(256, 253, 14, 345, '#141c24');
      rect(-256, 253, 512, 260, 'rgba(130, 165, 195, 0.10)');
      glow(140, 380, 130 + energy * 28, 'rgba(255, 220, 150, 0.32)');
      rect(100, 320, 80, 120, '#d8cfb8');
      rect(-720, 580, 1440, 140, '#161e27');
      drawWalkingDoomer(c, -65, 628, t, energy, false, 0.86, 'dawn');
      snow(c, t, 135);
      vignette(c, 0.72);
    } else if (shot === 'platform') {
      // 00:55 · Пустой перрон
      rect(-720, 0, 1440, 720, '#070b12');
      rect(-720, 460, 1440, 260, '#141a22');
      path('M-720 460 H720', null, '#c9b458', 6);
      const trX = ((t * 780) % 2800) - 1400;
      rect(trX, 270, 920, 185, '#1b2630');
      for (let i = 0; i < 8; i++) {
        rect(trX + 35 + i * 110, 305, 76, 62, '#ffe0a3');
        glow(trX + 73 + i * 110, 336, 70 + energy * 22, 'rgba(255, 210, 130, 0.25)');
      }
      rect(-380, 60, 12, 420, '#10161e');
      glow(-374, 90, 165 + energy * 32, 'rgba(165, 210, 255, 0.30)');
      drawWalkingDoomer(c, -120, 638, t, energy, false, 0.9, 'dawn');
      rain(c, t, false);
      vignette(c, 0.74);
    } else if (shot === 'taxi') {
      // 02:55 · Заднее сиденье такси
      rect(-720, 0, 1440, 720, '#090b10');
      path('M-540 120 Q0 60 540 130 L580 430 H-580 Z', '#060c15', '#181d26', 10);
      c.save();
      c.beginPath();
      c.moveTo(-540, 120); c.quadraticCurveTo(0, 60, 540, 130); c.lineTo(580, 430); c.lineTo(-580, 430); c.closePath();
      c.clip();
      drawSkyline(c, getSkyline, t, 210, -80);
      for (let i = 0; i < 9; i++) {
        const lx = 740 - ((t * 440 + i * 190) % 1600);
        glow(lx, 250 + (i % 3) * 40, 85 + energy * 30, i % 2 ? '#ff446677' : '#ffbf5488');
      }
      rain(c, t, true);
      c.restore();
      rect(-720, 430, 1440, 290, '#10131a');
      const bump = Math.sin(t * 9) * 2;
      drawExactDoomerUpper(c, -155, 445 + bump, 1.0, -1, t, energy, upperBody);
      vignette(c, 0.78);
    } else if (shot === 'elevator') {
      // Лифт 9-этажки (отражение неизменного лица думера в зеркале лифта)
      rect(-720, 0, 1440, 720, '#1c1814');
      rect(-460, 50, 920, 670, '#2a231c');
      rect(340, 260, 68, 220, '#15181c');
      for (let i = 0; i < 9; i++) {
        const active = Math.floor(t * 0.8) % 9 === i;
        rect(362, 280 + i * 21, 24, 12, active ? '#ff6a33' : '#3a4048');
      }
      const fl = Math.sin(t * 19) > 0.9 ? 0.45 : 1;
      glow(0, 70, (290 + energy * 40) * fl, 'rgba(255, 225, 165, 0.34)');
      rect(-165, 130, 330, 360, '#141a20');
      c.save();
      c.beginPath(); c.rect(-156, 138, 312, 344); c.clip();
      rect(-156, 138, 312, 344, '#1b242b');
      drawExactDoomerUpper(c, 0, 365, 1.08, 1, t, energy, upperBody);
      rect(-156, 138, 312, 344, 'rgba(155, 200, 220, 0.14)');
      c.restore();
      drawWalkingDoomer(c, -250, 670, t, energy, false, 0.92, 'dawn');
      vignette(c, 0.76);
    } else if (shot === 'bench') {
      // Парк · одинокая скамейка
      const sky = c.createLinearGradient(0, 0, 0, 540);
      sky.addColorStop(0, '#05080d'); sky.addColorStop(1, '#141e28');
      rect(-720, 0, 1440, 720, sky);
      for (const x of [-520, -240, 260, 510]) {
        rect(x - 10, 140, 20, 420, '#0a0e13');
        glow(x, 160, 130, 'rgba(12, 18, 24, 0.85)');
      }
      rect(160, 120, 10, 450, '#0e141c');
      glow(165, 120, 210 + energy * 40, 'rgba(255, 190, 100, 0.45)');
      c.fillStyle = '#ffebb8'; c.beginPath(); c.arc(165, 120, 16, 0, Math.PI * 2); c.fill();
      rect(-720, 550, 1440, 170, '#0c1116');
      for (const y of [470, 492, 518]) rect(-200, y, 320, 14, '#362724');
      rect(-170, 518, 12, 65, '#12171d'); rect(80, 518, 12, 65, '#12171d');
      drawExactDoomerUpper(c, -60, 425, 0.84, -1, t, energy, upperBody);
      c.fillStyle = '#a86432';
      for (let i = 0; i < 45; i++) {
        const lx = ((i * 197 + t * 38 + Math.sin(t * 2 + i) * 28) % 1400) - 700;
        const ly = (i * 131 + t * 75) % 620;
        c.fillRect(lx, ly, 7, 4);
      }
      vignette(c, 0.72);
    } else if (shot === 'factory') {
      // Промзона и трубы ТЭЦ
      const sky = c.createLinearGradient(0, 0, 0, 540);
      sky.addColorStop(0, '#090b0f'); sky.addColorStop(1, '#232830');
      rect(-720, 0, 1440, 720, sky);
      const chimneys = [-340, -140, 180, 360];
      chimneys.forEach((cx, idx) => {
        path(`M${cx - 28} 540 L${cx - 14} 170 H${cx + 14} L${cx + 28} 540 Z`, '#14181f');
        glow(cx, 178, 20 + energy * 18, 'rgba(255, 45, 45, 0.7)');
        for (let k = 0; k < 10; k++) {
          const a = (t * 0.28 + k / 10 + idx * 0.2) % 1;
          glow(cx + a * 180, 165 - a * 130, 26 + a * 65, `rgba(125, 138, 152, ${(0.28 * (1 - a)).toFixed(3)})`);
        }
      });
      const shift = -((t * 58) % 120);
      rect(-720, 440, 1440, 140, '#1c2128');
      for (let x = -780; x <= 780; x += 120) rect(x + shift, 440, 4, 140, '#0d1015');
      rect(-720, 580, 1440, 140, '#0d1116');
      drawWalkingDoomer(c, -110, 648, t, energy, false, 0.88, 'walk');
      vignette(c, 0.72);
    } else if (shot === 'playground') {
      // Детская площадка ночью
      drawSkyline(c, getSkyline, t, 4, -20);
      path('M-340 580 L-240 240 L-140 580 M-240 240 H120 M120 240 L20 580 M120 240 L220 580', null, '#18222c', 8);
      const sw = Math.sin(t * 1.9) * 32;
      path(`M-100 240 L${-100 + sw} 490 M-40 240 L${-40 + sw} 490`, null, '#384654', 3);
      rect(-112 + sw, 488, 84, 10, '#5a3a2e');
      glow(240, 220, 180 + energy * 30, 'rgba(255, 195, 110, 0.25)');
      drawExactDoomerUpper(c, -70 + sw, 420, 0.72, -1, t, energy, upperBody);
      snow(c, t, 25);
      vignette(c, 0.74);
    } else if (shot === 'sea') {
      // Берег холодного моря
      const sky = c.createLinearGradient(0, 0, 0, 420);
      sky.addColorStop(0, '#09101a'); sky.addColorStop(1, '#2a3b4c');
      rect(-720, 0, 1440, 420, sky);
      glow(0, 390, 260 + energy * 35, 'rgba(160, 195, 220, 0.22)');
      rect(-720, 420, 1440, 150, '#0d1924');
      c.strokeStyle = 'rgba(180, 210, 230, 0.28)';
      c.lineWidth = 2;
      for (let row = 0; row < 7; row++) {
        const y = 435 + row * 19;
        c.beginPath();
        for (let x = -720; x <= 720; x += 24) {
          const wy = y + Math.sin(x * 0.025 + t * (1.8 + row * 0.2)) * (3 + energy * 4);
          if (x === -720) c.moveTo(x, wy); else c.lineTo(x, wy);
        }
        c.stroke();
      }
      rect(-720, 570, 1440, 150, '#161b21');
      drawWalkingDoomer(c, -180, 645, t, energy, false, 0.9, 'dawn');
      rain(c, t, false);
      vignette(c, 0.68);
    } else if (shot === 'phonebooth') {
      // Телефонная будка под дождём
      drawSkyline(c, getSkyline, t, 6, 0);
      rect(-150, 150, 300, 470, '#121a24');
      glow(0, 240, 230 + energy * 45, 'rgba(255, 200, 115, 0.38)');
      rect(-132, 170, 264, 340, 'rgba(255, 215, 150, 0.14)');
      rect(-140, 140, 280, 26, '#2b3847');
      rect(60, 290, 56, 90, '#2a333d');
      drawWalkingDoomer(c, -22, 615, t, energy, false, 0.84, 'dawn');
      c.strokeStyle = '#1b2633'; c.lineWidth = 8;
      c.strokeRect(-136, 168, 272, 344);
      rain(c, t, true);
      vignette(c, 0.76);
    } else if (shot === 'crt_tv') {
      // Старый телевизор (белый шум)
      rect(-720, 0, 1440, 720, '#090b10');
      rect(-720, 530, 1440, 190, '#121318');
      rect(140, 310, 250, 210, '#261e1a');
      rect(162, 330, 175, 148, '#a8bcc9');
      for (let i = 0; i < 340; i++) {
        const sx = 164 + ((i * 53 + Math.floor(t * 60) * 17) % 170);
        const sy = 332 + ((i * 37 + Math.floor(t * 60) * 29) % 142);
        rect(sx, sy, 5, 3, i % 2 ? '#eef6ff' : '#32404d');
      }
      glow(245, 405, 340 + energy * 65, 'rgba(165, 210, 245, 0.34)');
      drawExactDoomerUpper(c, -145, 445, 0.96, -1, t, energy, upperBody);
      vignette(c, 0.80);
    }

    c.restore();
  };
})(window.Audio3D);
