window.Audio3D = window.Audio3D || {};

window.Audio3D.installWorld = function (ns) {
  'use strict';

  const makeCanvas = () => typeof document === 'undefined' ? new OffscreenCanvas(1,1) : document.createElement('canvas');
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
    const c = makeCanvas();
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

      this.renderer = new THREE.WebGLRenderer({ canvas: makeCanvas(), antialias: true, preserveDrawingBuffer: true });
      this.renderer.setSize(width, height, false);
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
      this._cityTransform = new THREE.Object3D();
      this._tunnelTransform = new THREE.Object3D();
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
      const mat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.46, transparent: true, opacity: 0.78 });
      this.stars = new THREE.Points(geo, mat);
      this.scene.add(this.stars);
    }

    _clearWorld() {
      while (this.worldGroup.children.length > 0) {
        const ch = this.worldGroup.children.pop();
        ch.traverse((o) => {
          if (o.isInstancedMesh) o.dispose();
          if (o.material?.map) o.material.map.dispose();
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

      // Повторяемые кварталы без пересечений. Один набор матриц на слой.
      const buildings = [];
      const spanZ = 336;
      let seed = 391;
      const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
      for (let row = 0; row < 24; row++) {
        for (let lane = 0; lane < 8; lane++) {
          for (const side of [-1, 1]) {
            const landmark = random() < 0.18;
            buildings.push({
              x: side * (18 + lane * 14 + random() * 2),
              z: 28 - row * 14, w: 7 + random() * 5, d: 7 + random() * 5,
              height: 9 + random() * 22 + lane * 6 + (landmark ? 34 : 0),
              delay: lane * .085 + Math.min(row, 24-row) * .019 + random() * .075,
              band: Math.floor(random() * 3), landmark
            });
          }
        }
      }

      const layer = (material, count = buildings.length) => {
        const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), material, count);
        mesh.frustumCulled = false;
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        this.worldGroup.add(mesh);
        return mesh;
      };
      // Координаты этажей считаются в метрах, чтобы окна не растягивались при росте.
      const towers = layer(new THREE.ShaderMaterial({
        uniforms: { haze: { value: new THREE.Color(p.fog) } },
        vertexShader: `
          varying vec3 wall, tint;
          varying float distanceZ;
          void main(){
            vec4 pos = instanceMatrix * vec4(position,1.);
            wall = vec3(uv.x * (abs(normal.z) > .5 ? instanceMatrix[0].x : instanceMatrix[2].z),
                        pos.y, abs(normal.y));
            tint = instanceColor;
            vec4 view = modelViewMatrix * pos;
            distanceZ = -view.z;
            gl_Position = projectionMatrix * view;
          }`,
        fragmentShader: `
          varying vec3 wall, tint;
          varying float distanceZ;
          uniform vec3 haze;
          void main(){
            vec2 tile = wall.xy * vec2(1.45, .92);
            vec2 cell = floor(tile);
            float light = fract(sin(dot(cell,vec2(12.9898,78.233))) * 43758.54);
            vec2 edge = abs(fract(tile)-.5);
            vec2 mask = 1.-smoothstep(vec2(.29,.12),vec2(.42,.28),edge);
            float windows = mask.x * mask.y * step(.56,light);
            float strip = 1.-smoothstep(.06,.18,abs(wall.x-.42));
            vec3 color = vec3(.005,.009,.027) + tint * (.018 + windows * light + strip);
            if(wall.z > .5) color = vec3(.016,.022,.054);
            gl_FragColor = vec4(mix(haze,color,exp(-.000045*distanceZ*distanceZ)),1.);
            #include <encodings_fragment>
          }`
      }));
      const neon = layer(new THREE.MeshBasicMaterial());
      const spires = layer(new THREE.MeshBasicMaterial());
      const traffic = layer(new THREE.MeshBasicMaterial(), 96);
      const colors = [p.primary, p.secondary, p.accent].map(hex => new THREE.Color(hex));
      buildings.forEach((b,i) => {
        neon.setColorAt(i, colors[b.band]);
        spires.setColorAt(i, colors[(b.band+1)%3]);
      });
      for (let i=0; i<traffic.count; i++) traffic.setColorAt(i, colors[i%2]);

      // Световой ореол за диском солнца
      const canvas = makeCanvas();
      canvas.width = canvas.height = 256;
      const ctx = canvas.getContext('2d');
      const glow = ctx.createRadialGradient(128,128,0,128,128,128);
      glow.addColorStop(0, p.sunTop);
      glow.addColorStop(.4, p.sunTop + '68');
      glow.addColorStop(1, p.sunTop + '00');
      ctx.fillStyle = glow;
      ctx.fillRect(0,0,256,256);
      const halo = new THREE.Mesh(new THREE.PlaneGeometry(340,340),
        new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(canvas), transparent:true,
          blending:THREE.AdditiveBlending, depthWrite:false, fog:false}));
      halo.position.set(0,44,-232);
      this.worldGroup.add(halo);
      this._cityData = { sunMesh, grid, buildings, towers, neon, spires, traffic, colors, spanZ };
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
      const react = (opts.react ?? 1.2);
      const shake = (opts.shake ?? 0.6);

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
        this._updateCity(opts, bass, mid, high, beat);
      } else if (this.worldType === 'terrain' && this._terrainData) {
        this._updateTerrain(dt, speed, bass, mid, high, beat, metrics.bins);
      } else if (this.worldType === 'tunnel' && this._tunnelData) {
        this._updateTunnel(dt, speed, bass, mid, high, beat);
      }

      this.renderer.render(this.scene, this.camera);
    }

    _updateCity(opts, bass, mid, high, beat) {
      const {sunMesh, grid, buildings, towers, neon, spires, traffic, colors, spanZ} = this._cityData;
      const t = opts.trackTime;
      const progress = opts.preview ? 1 : opts.build;
      const travel = t * opts.speed * 10;
      const smooth = x => {
        x = Math.max(0, Math.min(1, x));
        return x*x*(3-2*x);
      };
      const lift = smooth(progress * 1.4) * (1-smooth((progress-.62)/.48));
      this.camera.position.y += lift * 51;
      this.camera.lookAt(0, 10 + lift * 7, -78);
      sunMesh.scale.setScalar(1 + bass * .09 + beat * .04);
      grid.position.z = travel % (320/48) - 120;
      const d = this._cityTransform;
      const place = (mesh,i,x,y,z,w,h,depth) => {
        d.position.set(x,h && depth ? y : -10,z);
        d.scale.set(w,h,depth);
        d.updateMatrix();
        mesh.setMatrixAt(i,d.matrix);
      };
      const levels = [bass,mid,high];
      buildings.forEach((b,i) => {
        const z = 32 - ((32-b.z-travel%spanZ+spanZ)%spanZ);
        const growth = smooth((progress-b.delay)/.11);
        const h = b.height * growth;
        const level = levels[b.band];
        towers.setColorAt(i,this._tmpCol.copy(colors[b.band]).multiplyScalar(.34+level*1.6));
        place(towers,i,b.x,h/2,z,b.w,h,b.d);
        place(neon,i,b.x,h,z,b.w+.14,growth*(.24+beat*.55),b.d+.14);
        const mast = growth * (b.landmark ? 11 : 1.3);
        place(spires,i,b.x,h+mast/2,z,.17,mast,.17);
      });
      towers.instanceColor.needsUpdate = true;
      for (let i=0; i<traffic.count; i++) {
        const side = i%2 ? 1 : -1;
        const z = 30 - ((i*73 + t*(48+side*22)*opts.speed)%280);
        const x = side*(2.5 + (i%7)*1.25);
        place(traffic,i,x,i%5 ? .22 : 6+i%13,z,.13,.09,(3+high*10)*smooth(progress*5));
      }
      for (const mesh of [towers,neon,spires,traffic]) mesh.instanceMatrix.needsUpdate = true;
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

      const d = this._tunnelTransform;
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
};
window.Audio3D.installWorld(window.Audio3D);
