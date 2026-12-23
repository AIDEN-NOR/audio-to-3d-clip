(function (ns) {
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
    const layer = document.createElement('canvas');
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

  /**
   * Рисует идущего думера в чёрной шапке-бини, длинном пальто/худи с сигаретой
   * (анимация шага, взмах ног, покачивание, дымок, брызги в луже).
   */
  function drawWalkingDoomer(c, x, groundY, t, energy, isReflection) {
    const stride = t * 4.2;
    const stepL = Math.sin(stride);
    const stepR = Math.sin(stride + Math.PI);
    const bob = Math.abs(Math.cos(stride)) * 4.5;

    c.save();
    c.translate(x, groundY);
    if (isReflection) {
      c.scale(1, -0.58);
      c.globalAlpha = 0.28;
    }

    const coatCol = '#090c11';
    const coatEdge = '#2c3947';
    const pantsCol = '#0c1016';
    const bootCol = '#05070a';

    // Ноги (задняя и передняя по циклу шага)
    const drawLeg = (phase, isBack) => {
      const hipX = 0;
      const hipY = -74 - bob;
      const swing = phase * 22;
      const lift = Math.max(0, -Math.cos(stride + (isBack ? Math.PI : 0))) * 10;
      const kneeX = hipX + swing * 0.55 + 4;
      const kneeY = hipY + 36 - lift * 0.5;
      const footX = hipX + swing;
      const footY = -4 - lift;

      c.strokeStyle = isBack ? '#06080c' : pantsCol;
      c.lineWidth = 14;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(hipX, hipY);
      c.lineTo(kneeX, kneeY);
      c.lineTo(footX, footY);
      c.stroke();

      // Ботинок
      c.fillStyle = bootCol;
      c.beginPath();
      c.ellipse(footX + 6, footY + 2, 11, 5, 0, 0, Math.PI * 2);
      c.fill();
    };

    drawLeg(stepR, true);
    drawLeg(stepL, false);

    // Сутулый силуэт пальто / худи
    const torsoY = -144 - bob;
    c.fillStyle = coatCol;
    c.strokeStyle = coatEdge;
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(-22, torsoY + 12);
    c.quadraticCurveTo(-26, torsoY + 55, -24 - stepL * 4, torsoY + 96);
    c.lineTo(22 + stepL * 4, torsoY + 94);
    c.quadraticCurveTo(26, torsoY + 52, 20, torsoY + 8);
    c.quadraticCurveTo(4, torsoY - 4, -22, torsoY + 12);
    c.closePath();
    c.fill();
    c.stroke();

    // Рука в кармане пальто (лёгкое покачивание)
    c.strokeStyle = '#18212c';
    c.lineWidth = 11;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-4, torsoY + 20);
    c.quadraticCurveTo(-14, torsoY + 46, 2 + stepR * 3, torsoY + 62);
    c.stroke();

    // Голова думера (чуть наклонена вперёд, в профиль вправо)
    const headX = 5;
    const headY = torsoY - 14;

    // Шея и лицо
    c.fillStyle = '#9aa0a6';
    c.beginPath();
    c.ellipse(headX, headY + 4, 15, 18, 0.12, 0, Math.PI * 2);
    c.fill();

    // Тень под глазами и усталый взгляд
    c.fillStyle = '#2d333b';
    c.fillRect(headX + 5, headY + 1, 7, 3);
    c.fillStyle = '#11151a';
    c.fillRect(headX + 7, headY + 1, 3, 2);
    // Лёгкая щетина
    c.fillStyle = 'rgba(20, 24, 30, 0.45)';
    c.beginPath();
    c.arc(headX + 4, headY + 13, 10, 0, Math.PI);
    c.fill();

    // Чёрная шапка-бини
    c.fillStyle = '#07090d';
    c.strokeStyle = '#2d3845';
    c.lineWidth = 1.4;
    c.beginPath();
    c.arc(headX - 2, headY - 3, 17, Math.PI * 0.95, Math.PI * 2.08);
    c.quadraticCurveTo(headX + 14, headY - 12, headX - 18, headY - 4);
    c.closePath();
    c.fill();
    c.stroke();
    // Отворот шапки
    c.fillStyle = '#10151d';
    c.fillRect(headX - 18, headY - 8, 34, 6);

    // Сигарета с тлеющим огоньком и дымом
    if (!isReflection) {
      const cigX = headX + 14;
      const cigY = headY + 12;
      c.strokeStyle = '#d8dce0';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(cigX, cigY);
      c.lineTo(cigX + 11, cigY + 2);
      c.stroke();

      const emberR = 3 + energy * 3.5;
      const { glow } = ink(c);
      glow(cigX + 11, cigY + 2, emberR * 3.5, '#ff6a1a88');
      c.fillStyle = '#ff7b29';
      c.beginPath();
      c.arc(cigX + 11, cigY + 2, 2.2, 0, Math.PI * 2);
      c.fill();

      // Лёгкие струйки дыма, уходящие назад при ходьбе
      for (let i = 0; i < 6; i++) {
        const a = (t * 0.65 + i / 6) % 1;
        const sx = cigX + 10 - a * 34 + Math.sin(t * 2 + i) * 5;
        const sy = cigY - a * 36;
        c.fillStyle = `rgba(180, 195, 210, ${(0.22 * (1 - a)).toFixed(3)})`;
        c.beginPath();
        c.arc(sx, sy, 2.5 + a * 7, 0, Math.PI * 2);
        c.fill();
      }
    }

    c.restore();

    // Брызги и круги на луже под шагом думера
    if (!isReflection) {
      const ripplePhase = (stride / Math.PI) % 1;
      c.save();
      c.strokeStyle = `rgba(170, 200, 225, ${(0.55 * (1 - ripplePhase)).toFixed(3)})`;
      c.lineWidth = 1.2;
      c.beginPath();
      c.ellipse(x, groundY + 2, 10 + ripplePhase * 34, 2.5 + ripplePhase * 7, 0, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }
  }

  let skyline;
  function drawYard(c, w, h, t, energy) {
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
    const doomerX = -110 + Math.sin(t * 0.35) * 45;
    const doomerGroundY = 636;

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
    drawWalkingDoomer(c, doomerX, doomerGroundY + 6, t, energy, true);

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

    // Идущий по лужам думер (передний план)
    drawWalkingDoomer(c, doomerX, doomerGroundY, t, energy, false);

    // Сильный косой дождь
    rain(c, t, true);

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

  /**
   * Рисует сидящего думера в кресле у психолога, смотрящего в зеркало.
   */
  function drawSeatedDoomer(c, x, y, t, energy) {
    const breath = Math.sin(t * 1.6) * 2.2;
    c.save();
    c.translate(x, y);

    // Ноги сидя
    c.strokeStyle = '#0c1016';
    c.lineWidth = 18;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(-10, 48);
    c.lineTo(44, 52);
    c.lineTo(54, 128);
    c.stroke();
    c.beginPath();
    c.moveTo(-18, 56);
    c.lineTo(32, 62);
    c.lineTo(38, 134);
    c.stroke();

    // Сутулый корпус в тёмном худи/пальто
    c.fillStyle = '#0c1015';
    c.strokeStyle = '#33404f';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-42, 60);
    c.quadraticCurveTo(-50, -8 + breath, -26, -34 + breath);
    c.quadraticCurveTo(6, -42 + breath, 26, -18 + breath);
    c.quadraticCurveTo(36, 22, 20, 62);
    c.closePath();
    c.fill();
    c.stroke();

    // Руки, сложенные на коленях
    c.strokeStyle = '#19212b';
    c.lineWidth = 13;
    c.beginPath();
    c.moveTo(6, -12 + breath);
    c.quadraticCurveTo(34, 18 + breath, 36, 46);
    c.stroke();

    // Голова в шапке-бини, повёрнутая в сторону зеркала
    const hx = 10;
    const hy = -58 + breath;
    c.fillStyle = '#9aa1a8';
    c.beginPath();
    c.ellipse(hx, hy, 19, 23, 0.14, 0, Math.PI * 2);
    c.fill();

    // Глаза и тёмные круги (смотрит вправо, на зеркало)
    c.fillStyle = '#242a32';
    c.fillRect(hx + 6, hy - 4, 9, 4);
    c.fillStyle = '#0e1116';
    c.fillRect(hx + 9, hy - 4, 4, 2.5);

    // Чёрная шапка-бини
    c.fillStyle = '#07090d';
    c.strokeStyle = '#364352';
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(hx - 2, hy - 7, 21, Math.PI * 0.92, Math.PI * 2.1);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = '#121820';
    c.fillRect(hx - 22, hy - 14, 42, 8);

    // Лёгкий дымок / выдох в такт музыке
    const glowA = 0.12 + energy * 0.15;
    c.fillStyle = `rgba(210, 225, 240, ${glowA.toFixed(3)})`;
    c.beginPath();
    c.arc(hx + 26 + Math.sin(t) * 4, hy + 8 - (t * 14 % 24), 4 + energy * 4, 0, Math.PI * 2);
    c.fill();

    c.restore();
  }

  /**
   * Рисует силуэт психолога в правом кресле с блокнотом.
   */
  function drawTherapist(c, x, y, t) {
    const sway = Math.sin(t * 0.9) * 1.5;
    c.save();
    c.translate(x, y);

    // Корпус психолога
    c.fillStyle = '#1c1518';
    c.strokeStyle = '#5c4034';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(36, 62);
    c.quadraticCurveTo(44, -6 + sway, 20, -34 + sway);
    c.quadraticCurveTo(-8, -40 + sway, -24, -14 + sway);
    c.quadraticCurveTo(-30, 24, -18, 62);
    c.closePath();
    c.fill();
    c.stroke();

    // Голова и очки
    c.fillStyle = '#b99b84';
    c.beginPath();
    c.ellipse(-8, -56 + sway, 17, 21, -0.1, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#2d2320';
    c.beginPath();
    c.arc(-6, -63 + sway, 18, Math.PI, Math.PI * 2.1);
    c.fill();
    // Блик очков
    c.strokeStyle = '#ffd59e';
    c.lineWidth = 1.6;
    c.strokeRect(-22, -60 + sway, 10, 6);

    // Блокнот на коленях
    c.fillStyle = '#e5dccb';
    c.fillRect(-46, 26, 30, 20);
    c.strokeStyle = '#382a22';
    c.lineWidth = 1.5;
    c.strokeRect(-46, 26, 30, 20);

    c.restore();
  }

  function room(c, t, energy, therapy) {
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
      for (let x = -600; x < 640; x += 45) rect(x, 420, 2, 130, '#100c0f');
      rect(-650, 550, 1300, 170, '#36231d');

      // Большое напольное/настенное зеркало в центре комнаты, в которое смотрит думер
      const mx = -96;
      const my = 152;
      const mw = 192;
      const mh = 296;

      // Рама зеркала
      rect(mx - 12, my - 12, mw + 24, mh + 24, '#241612');
      c.strokeStyle = '#8b5e3c';
      c.lineWidth = 4;
      c.strokeRect(mx - 10, my - 10, mw + 20, mh + 20);

      // Стекло зеркала с отражением думера (используем портрет ns.doomer + холодный блик стекла)
      c.save();
      c.beginPath();
      c.rect(mx, my, mw, mh);
      c.clip();
      const glassBg = c.createLinearGradient(mx, my, mx + mw, my + mh);
      glassBg.addColorStop(0, '#101822');
      glassBg.addColorStop(1, '#1d2b38');
      rect(mx, my, mw, mh, glassBg);

      if (ns.doomer && ns.doomer.naturalWidth) {
        const sc = Math.max(mw / ns.doomer.naturalWidth, mh / ns.doomer.naturalHeight);
        const dw = ns.doomer.naturalWidth * sc;
        const dh = ns.doomer.naturalHeight * sc;
        c.save();
        c.globalAlpha = 0.72 + Math.min(0.2, energy * 0.25);
        // Отзеркаливаем портрет по горизонтали, как настоящее отражение
        c.translate(mx + mw / 2, my + mh / 2 + Math.sin(t * 1.6) * 2);
        c.scale(-1, 1);
        c.drawImage(ns.doomer, -dw / 2, -dh / 2, dw, dh);
        c.restore();
      } else {
        // Если картинка ещё не прогрузилась — рисуем отражение силуэта думера
        drawSeatedDoomer(c, mx + mw * 0.5, my + mh * 0.78, t, energy);
      }

      // Холодный зеркальный блеск и диагональные блики на стекле
      c.restore();
      c.save();
      c.beginPath();
      c.rect(mx, my, mw, mh);
      c.clip();
      c.fillStyle = 'rgba(130, 175, 210, 0.12)';
      c.fillRect(mx, my, mw, mh);
      c.fillStyle = 'rgba(255, 240, 215, 0.09)';
      c.beginPath();
      c.moveTo(mx - 20, my + 80);
      c.lineTo(mx + mw + 20, my - 10);
      c.lineTo(mx + mw + 20, my + 48);
      c.lineTo(mx - 20, my + 138);
      c.closePath();
      c.fill();
      glow(0, my + mh * 0.45, 130 + energy * 30, '#ffae5228');
      c.restore();

      // Два кресла
      for (const side of [-1, 1]) {
        c.save();
        c.scale(side, 1);
        path('M112 666L117 488Q123 451 188 449L214 309Q218 271 331 290Q374 298 367 375L367 658Z', '#170f13', '#875644', 4);
        path('M131 545Q135 490 202 487L330 490L348 578L142 578Z', '#57302a', '#ad7151', 3);
        path('M193 547L205 380Q220 341 247 378L252 544Z', '#321b1c', '#86533d', 3);
        c.restore();
      }

      // Думер сидит в левом кресле и смотрит на своё отражение в зеркале
      drawSeatedDoomer(c, -238, 466, t, energy);
      // Психолог сидит напротив в правом кресле
      drawTherapist(c, 238, 468, t);

      // Тёплая лампа сверху
      rect(-4, 0, 8, 92, '#1f1316');
      glow(0, 128, 250 + energy * 35, '#ffac4e88');
      path('M-46 74H46L78 138H-78Z', '#ffc77c');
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

  ns.moods = new Set(['yard', 'portrait', 'therapy', 'anxiety', 'diner']);
  ns.drawMood = function (c, w, h, t, energy, type) {
    if (type === 'yard') return drawYard(c, w, h, t, energy);
    c.save();
    c.fillStyle = '#07080b';
    c.fillRect(0, 0, w, h);
    if (type === 'portrait') {
      const img = ns.doomer;
      if (img.naturalWidth) {
        const s = Math.min(w / img.naturalWidth, h / img.naturalHeight);
        const a = img.naturalWidth * s, b = img.naturalHeight * s;
        c.drawImage(img, (w - a) / 2, (h - b) / 2, a, b);
      }
    } else {
      c.translate(w / 2, 0);
      c.scale(h / 720, h / 720);
      if (type === 'anxiety') corridor(c, t, energy);
      else room(c, t, energy, type === 'therapy');
      const shade = c.createRadialGradient(0, 340, 90, 0, 340, 690);
      shade.addColorStop(0, 'transparent');
      shade.addColorStop(1, '#030612cf');
      c.fillStyle = shade;
      c.fillRect(-650, 0, 1300, 720);
    }
    c.restore();
  };
})(window.Audio3D);
