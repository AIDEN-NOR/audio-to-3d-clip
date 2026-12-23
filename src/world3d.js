window.Audio3D = window.Audio3D || {};

(function (ns) {
  'use strict';

  const PALETTES = {
    cyber: {
      bg: 0x070916,
      fog: 0x0b0f26,
      primary: 0x00e5ff,
      secondary: 0xff2a85,
      accent: 0x7c3aed,
      sunTop: '#ff2a85',
      sunBot: '#ffb800',
      cssPrimary: '#00e5ff',
      cssSecondary: '#ff2a85'
    },
    sunset: {
      bg: 0x120714,
      fog: 0x1f0b24,
      primary: 0xff7b00,
      secondary: 0xff007f,
      accent: 0xffd000,
      sunTop: '#ffe033',
      sunBot: '#ff006e',
      cssPrimary: '#ff8c00',
      cssSecondary: '#ff2a85'
    },
    matrix: {
      bg: 0x040f0c,
      fog: 0x071a14,
      primary: 0x00ff9d,
      secondary: 0x22c55e,
      accent: 0xa3e635,
      sunTop: '#a3e635',
      sunBot: '#059669',
      cssPrimary: '#00ff9d',
      cssSecondary: '#a3e635'
    },
    ice: {
      bg: 0x050b18,
      fog: 0x09162e,
      primary: 0x38bdf8,
      secondary: 0xe0f2fe,
      accent: 0x6366f1,
      sunTop: '#ffffff',
      sunBot: '#38bdf8',
      cssPrimary: '#38bdf8',
      cssSecondary: '#818cf8'
    }
  };

  function createSunTexture(topColor, botColor) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 30, 0, 480);
    g.addColorStop(0, topColor);
    g.addColorStop(1, botColor);

    ctx.beginPath();
    ctx.arc(256, 256, 230, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();

    // Ретро-полосы в нижней половине солнца
    ctx.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 6; i++) {
      const y = 278 + i * 32;
      const h = 4 + i * 2.8;
      ctx.fillRect(0, y, 512, h);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  class World3D {
    constructor(width, height) {
      this.width = width;
      this.height = height;
      this.worldType = 'city';
      this.paletteKey = 'cyber';
      this.palette = PALETTES.cyber;

      this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
      this.renderer.setSize(width, height);
      this.renderer.setPixelRatio(1);
      this.renderer.outputEncoding = THREE.sRGBEncoding;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.12;

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(62, width / height, 0.5, 600);
      this.camera.position.set(0, 12, 20);

      this.worldGroup = new THREE.Group();
      this.scene.add(this.worldGroup);

      // Освещение
      this.hemi = new THREE.HemisphereLight(0xffffff, 0x111122, 0.7);
      this.scene.add(this.hemi);

      this.keyLight = new THREE.DirectionalLight(0x00e5ff, 1.3);
      this.keyLight.position.set(30, 60, 40);
      this.scene.add(this.keyLight);

      this.rimLight = new THREE.DirectionalLight(0xff2a85, 1.1);
      this.rimLight.position.set(-40, 35, -60);
      this.scene.add(this.rimLight);

      // Общее звёздное поле
      this._buildStars();

      this.time = 0;
      this._dummy = new THREE.Object3D();
      this._tmpCol = new THREE.Color();

      this.setPalette('cyber');
      this.setWorld('city');
    }

    getCanvas() {
      return this.renderer.domElement;
    }

    getPalette() {
      return this.palette;
    }

    resize(w, h) {
      this.width = w;
      this.height = h;
      this.renderer.setSize(w, h);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }

    setPalette(key) {
      this.paletteKey = PALETTES[key] ? key : 'cyber';
      this.palette = PALETTES[this.paletteKey];
      this.scene.background = new THREE.Color(this.palette.bg);
      this.scene.fog = new THREE.FogExp2(this.palette.fog, 0.0062);
      this.keyLight.color.setHex(this.palette.primary);
      this.rimLight.color.setHex(this.palette.secondary);
      // Пересобираем активный мир с новыми цветами
      if (this.worldGroup.children.length > 0) {
        this.setWorld(this.worldType);
      }
    }

    _buildStars() {
      const count = 900;
      const pos = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        pos[i * 3] = (Math.random() - 0.5) * 380;
        pos[i * 3 + 1] = Math.random() * 140 + 4;
        pos[i * 3 + 2] = -Math.random() * 340 + 40;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const mat = new THREE.PointsMaterial({ color: 0xffffff, size: 1.1, transparent: true, opacity: 0.78 });
      this.stars = new THREE.Points(geo, mat);
      this.scene.add(this.stars);
    }

    _clearWorld() {
      while (this.worldGroup.children.length > 0) {
        const ch = this.worldGroup.children.pop();
        ch.traverse((o) => {
          if (o.geometry) o.geometry.dispose();
          if (o.material) {
            if (Array.isArray(o.material)) o.material.forEach(m => m.dispose());
            else o.material.dispose();
          }
        });
      }
      this._cityData = null;
      this._terrainData = null;
      this._tunnelData = null;
    }

    setWorld(type) {
      this.worldType = type;
      this._clearWorld();
      if (type === 'terrain') this._initTerrainWorld();
      else if (type === 'tunnel') this._initTunnelWorld();
      else this._initCityWorld();
    }

    // --- МИР 1: НЕОНОВЫЙ 3D-ГОРОД ---
    _initCityWorld() {
      const p = this.palette;

      // Солнце на горизонте
      const sunTex = createSunTexture(p.sunTop, p.sunBot);
      const sunMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(110, 110),
        new THREE.MeshBasicMaterial({ map: sunTex, transparent: true, fog: false })
      );
      sunMesh.position.set(0, 44, -230);
      this.worldGroup.add(sunMesh);

      // Дорога и неоновая сетка
      const roadGeo = new THREE.PlaneGeometry(24, 340);
      const roadMat = new THREE.MeshStandardMaterial({ color: 0x0b0f1b, roughness: 0.35, metalness: 0.5 });
      const road = new THREE.Mesh(roadGeo, roadMat);
      road.rotation.x = -Math.PI / 2;
      road.position.set(0, 0, -130);
      this.worldGroup.add(road);

      const grid = new THREE.GridHelper(320, 48, p.primary, p.secondary);
      grid.position.set(0, 0.05, -120);
      this.worldGroup.add(grid);

      // Небоскрёбы по обе стороны проспекта (InstancedMesh)
      const bCount = 240;
      const buildings = [];
      const spanZ = 280;
      for (let i = 0; i < bCount; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const lane = Math.floor(Math.random() * 4);
        const x = side * (16 + lane * 13 + Math.random() * 5);
        const z = -Math.random() * spanZ + 25;
        const w = 5.5 + Math.random() * 5.5;
        const d = 5.5 + Math.random() * 5.5;
        const baseH = 10 + Math.random() * 34 + lane * 7;
        const band = i % 3; // 0=bass, 1=mid, 2=high
        buildings.push({ x, z, w, d, baseH, band });
      }

      const bGeo = new THREE.BoxGeometry(1, 1, 1);
      const bMat = new THREE.MeshStandardMaterial({
        color: 0x10182b,
        roughness: 0.28,
        metalness: 0.72
      });
      const bMesh = new THREE.InstancedMesh(bGeo, bMat, bCount);
      this.worldGroup.add(bMesh);

      // Неоновые шапки/полосы на вершинах небоскрёбов
      const capGeo = new THREE.BoxGeometry(1.04, 0.75, 1.04);
      const capMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const capMesh = new THREE.InstancedMesh(capGeo, capMat, bCount);
      for (let i = 0; i < bCount; i++) {
        const colHex = i % 3 === 0 ? p.primary : (i % 3 === 1 ? p.secondary : p.accent);
        this._tmpCol.setHex(colHex);
        capMesh.setColorAt(i, this._tmpCol);
      }
      capMesh.instanceColor.needsUpdate = true;
      this.worldGroup.add(capMesh);

      // Светящиеся арки над проспектом
      const archCount = 12;
      const arches = [];
      const archGeo = new THREE.TorusGeometry(13.5, 0.22, 8, 24, Math.PI);
      const archMat = new THREE.MeshBasicMaterial({ color: p.primary });
      for (let i = 0; i < archCount; i++) {
        const m = new THREE.Mesh(archGeo, archMat);
        m.position.set(0, 0.2, -i * (spanZ / archCount) + 20);
        this.worldGroup.add(m);
        arches.push(m);
      }

      this._cityData = { sunMesh, grid, buildings, bMesh, capMesh, arches, spanZ };
    }

    // --- МИР 2: ВОЛНОВОЙ 3D-ЛАНДШАФТ (SYNTHWAVE TERRAIN) ---
    _initTerrainWorld() {
      const p = this.palette;

      const sunTex = createSunTexture(p.sunTop, p.sunBot);
      const sunMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(120, 120),
        new THREE.MeshBasicMaterial({ map: sunTex, transparent: true, fog: false })
      );
      sunMesh.position.set(0, 42, -210);
      this.worldGroup.add(sunMesh);

      const segX = 44;
      const segZ = 52;
      const geo = new THREE.PlaneGeometry(220, 260, segX, segZ);
      geo.rotateX(-Math.PI / 2);

      const solidMat = new THREE.MeshStandardMaterial({
        color: p.bg,
        roughness: 0.75,
        metalness: 0.35,
        flatShading: true
      });
      const solidMesh = new THREE.Mesh(geo, solidMat);
      solidMesh.position.set(0, 0, -105);
      this.worldGroup.add(solidMesh);

      const wireMat = new THREE.MeshBasicMaterial({
        color: p.primary,
        wireframe: true,
        transparent: true,
        opacity: 0.85
      });
      const wireMesh = new THREE.Mesh(geo, wireMat);
      wireMesh.position.set(0, 0.08, -105);
      this.worldGroup.add(wireMesh);

      // Центральная светящаяся дорожка
      const lineGeo = new THREE.PlaneGeometry(14, 260);
      lineGeo.rotateX(-Math.PI / 2);
      const lineMesh = new THREE.Mesh(
        lineGeo,
        new THREE.MeshBasicMaterial({ color: p.secondary, transparent: true, opacity: 0.22 })
      );
      lineMesh.position.set(0, 0.12, -105);
      this.worldGroup.add(lineMesh);

      // Буфер высот строк (segZ + 1) × (segX + 1)
      const cols = segX + 1;
      const rows = segZ + 1;
      const heightHistory = new Float32Array(rows * cols);

      this._terrainData = { sunMesh, geo, wireMat, cols, rows, heightHistory, scrollAcc: 0 };
    }

    // --- МИР 3: КОСМИЧЕСКИЙ 3D-ТОННЕЛЬ ---
    _initTunnelWorld() {
      const p = this.palette;
      const ringCount = 42;
      const spanZ = 250;
      const rings = [];
      const ringGeo = new THREE.TorusGeometry(15, 0.34, 8, 6); // 6-угольные неоновые арки

      for (let i = 0; i < ringCount; i++) {
        const colHex = i % 2 === 0 ? p.primary : p.secondary;
        const mat = new THREE.MeshBasicMaterial({ color: colHex });
        const m = new THREE.Mesh(ringGeo, mat);
        m.position.set(0, 10, -i * (spanZ / ringCount) + 18);
        m.rotation.z = i * 0.14;
        this.worldGroup.add(m);
        rings.push({ mesh: m, idx: i });
      }

      // Парящие энергетические кубы внутри тоннеля
      const cCount = 180;
      const cubes = [];
      for (let i = 0; i < cCount; i++) {
        const ang = Math.random() * Math.PI * 2;
        const rad = 6 + Math.random() * 14;
        cubes.push({
          ang,
          rad,
          z: -Math.random() * spanZ + 18,
          s: 0.45 + Math.random() * 0.9,
          rotSpd: (Math.random() - 0.5) * 3
        });
      }
      const cGeo = new THREE.BoxGeometry(1, 1, 1);
      const cMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: p.accent, emissiveIntensity: 0.7, roughness: 0.25 });
      const cMesh = new THREE.InstancedMesh(cGeo, cMat, cCount);
      for (let i = 0; i < cCount; i++) {
        this._tmpCol.setHex(i % 2 === 0 ? p.primary : p.secondary);
        cMesh.setColorAt(i, this._tmpCol);
      }
      cMesh.instanceColor.needsUpdate = true;
      this.worldGroup.add(cMesh);

      this._tunnelData = { rings, cubes, cMesh, spanZ };
    }

    /**
     * Обновляет 3D-мир и рендерит кадр по аудио-метрикам.
     */
    updateAndRender(dt, metrics, opts) {
      const speed = (opts.speed || 1.0);
      const react = (opts.react || 1.2);
      const shake = (opts.shake || 0.6);

      const bass = Math.min(1.5, metrics.bass * react);
      const mid = Math.min(1.5, metrics.mid * react);
      const high = Math.min(1.5, metrics.high * react);
      const beat = Math.min(1.5, metrics.beat * react);

      this.time += dt * speed;

      // Камера: динамичный FOV и лёгкое покачивание в такт басу
      const targetFov = 62 + bass * 9 + beat * 4;
      this.camera.fov += (targetFov - this.camera.fov) * 0.18;
      this.camera.updateProjectionMatrix();

      const swayX = Math.sin(this.time * 0.85) * 3.4 * shake + (Math.random() - 0.5) * beat * 0.7 * shake;
      const swayY = Math.cos(this.time * 1.15) * 1.1 * shake + beat * 0.65 * shake;
      this.camera.position.set(swayX, 11.5 + swayY, 20);
      this.camera.lookAt(swayX * 0.35, 10 + mid * 2.5, -80);

      // Звёзды летят на камеру
      const sPos = this.stars.geometry.attributes.position.array;
      const starVel = (24 + high * 65) * speed * dt;
      for (let i = 0; i < sPos.length; i += 3) {
        sPos[i + 2] += starVel;
        if (sPos[i + 2] > 40) sPos[i + 2] -= 340;
      }
      this.stars.geometry.attributes.position.needsUpdate = true;

      if (this.worldType === 'city' && this._cityData) {
        this._updateCity(dt, speed, bass, mid, high, beat);
      } else if (this.worldType === 'terrain' && this._terrainData) {
        this._updateTerrain(dt, speed, bass, mid, high, beat, metrics.bins);
      } else if (this.worldType === 'tunnel' && this._tunnelData) {
        this._updateTunnel(dt, speed, bass, mid, high, beat);
      }

      this.renderer.render(this.scene, this.camera);
    }

    _updateCity(dt, speed, bass, mid, high, beat) {
      const cd = this._cityData;
      const moveZ = (42 + bass * 38) * speed * dt;

      cd.sunMesh.scale.setScalar(1 + bass * 0.16 + beat * 0.08);
      cd.grid.position.z = ((cd.grid.position.z + moveZ) % (320 / 48)) - 120;

      const d = this._dummy;
      for (let i = 0; i < cd.buildings.length; i++) {
        const b = cd.buildings[i];
        b.z += moveZ;
        if (b.z > 30) b.z -= cd.spanZ;

        const lvl = b.band === 0 ? bass : (b.band === 1 ? mid : high);
        const h = b.baseH * (0.72 + lvl * 1.15);

        d.position.set(b.x, h * 0.5, b.z);
        d.rotation.set(0, 0, 0);
        d.scale.set(b.w, h, b.d);
        d.updateMatrix();
        cd.bMesh.setMatrixAt(i, d.matrix);

        d.position.set(b.x, h + 0.35, b.z);
        d.scale.set(b.w, 1 + beat * 0.8, b.d);
        d.updateMatrix();
        cd.capMesh.setMatrixAt(i, d.matrix);
      }
      cd.bMesh.instanceMatrix.needsUpdate = true;
      cd.capMesh.instanceMatrix.needsUpdate = true;

      cd.arches.forEach((m) => {
        m.position.z += moveZ;
        if (m.position.z > 28) m.position.z -= cd.spanZ;
        const sc = 1 + beat * 0.12 + bass * 0.06;
        m.scale.set(sc, sc, 1);
      });
    }

    _updateTerrain(dt, speed, bass, mid, high, beat, bins) {
      const td = this._terrainData;
      td.sunMesh.scale.setScalar(1 + bass * 0.18 + beat * 0.09);

      td.scrollAcc += dt * speed * (16 + bass * 14);
      const steps = Math.floor(td.scrollAcc);
      if (steps > 0) {
        td.scrollAcc -= steps;
        const { cols, rows, heightHistory } = td;
        // Сдвигаем строки ландшафта к камере
        for (let r = rows - 1; r >= steps; r--) {
          for (let c = 0; c < cols; c++) {
            heightHistory[r * cols + c] = heightHistory[(r - steps) * cols + c];
          }
        }
        // Генерируем новую строку у горизонта на основе реального FFT-спектра
        const midCol = (cols - 1) * 0.5;
        for (let r = 0; r < Math.min(steps, rows); r++) {
          for (let c = 0; c < cols; c++) {
            const distFromCenter = Math.abs(c - midCol) / midCol; // 0 в центре каньона, 1 по краям
            if (distFromCenter < 0.16) {
              heightHistory[r * cols + c] = 0;
            } else {
              const binIdx = Math.min(180, Math.floor(distFromCenter * 90));
              const specVal = bins ? (bins[binIdx] / 255) : (0.15 + 0.12 * Math.sin(this.time * 3 + c * 0.6));
              const ridge = Math.pow(distFromCenter, 1.45) * (8 + specVal * 34 + bass * 10);
              const wave = Math.sin(c * 0.7 + this.time * 2.2) * 2.5;
              heightHistory[r * cols + c] = Math.max(0, ridge + wave);
            }
          }
        }

        const pos = td.geo.attributes.position.array;
        for (let i = 0; i < rows * cols; i++) {
          pos[i * 3 + 1] = heightHistory[i];
        }
        td.geo.attributes.position.needsUpdate = true;
        td.geo.computeVertexNormals();
      }
    }

    _updateTunnel(dt, speed, bass, mid, high, beat) {
      const tn = this._tunnelData;
      const moveZ = (56 + bass * 48) * speed * dt;

      tn.rings.forEach((r) => {
        r.mesh.position.z += moveZ;
        if (r.mesh.position.z > 24) r.mesh.position.z -= tn.spanZ;
        const depthRatio = Math.max(0, -r.mesh.position.z / tn.spanZ);
        r.mesh.position.x = Math.sin(this.time * 1.4 + depthRatio * 5.0) * 8 * depthRatio;
        r.mesh.position.y = 11 + Math.cos(this.time * 1.1 + depthRatio * 4.0) * 5 * depthRatio;
        r.mesh.rotation.z += (0.35 + mid * 1.6) * dt * (r.idx % 2 === 0 ? 1 : -1);
        const s = 1 + bass * 0.22 + beat * 0.14;
        r.mesh.scale.set(s, s, 1);
      });

      const d = this._dummy;
      for (let i = 0; i < tn.cubes.length; i++) {
        const c = tn.cubes[i];
        c.z += moveZ * 1.25;
        if (c.z > 24) c.z -= tn.spanZ;
        c.ang += (0.5 + high * 1.5) * dt;
        const rad = c.rad * (1 + bass * 0.25);
        d.position.set(Math.cos(c.ang) * rad, 11 + Math.sin(c.ang) * rad, c.z);
        d.rotation.set(this.time * c.rotSpd, this.time * 0.8, 0);
        const sc = c.s * (0.8 + beat * 0.9);
        d.scale.set(sc, sc, sc);
        d.updateMatrix();
        tn.cMesh.setMatrixAt(i, d.matrix);
      }
      tn.cMesh.instanceMatrix.needsUpdate = true;
    }
  }

  ns.World3D = World3D;
  ns.PALETTES = PALETTES;
})(window.Audio3D);
