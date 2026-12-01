// PUBLICA AFFAIRES — INDEX · V21 MARCO DOBLE / EMBOSS INTEGRADO
const projects = [
  { title: 'El origen', image: 'assets/origen.jpg' },
  { title: 'Liet Launch', image: 'assets/liet.jpg' },
  { title: 'Sand and Solace', image: 'assets/sand.jpg' },
  { title: 'Dune', image: 'assets/dune.jpg' }
];

// 1. PORTADA — linterna interactiva
const hero = document.querySelector('.hero');
const photo = document.getElementById('heroPhoto');
const cursorWord = document.getElementById('cursorWord');
const heroLogo = document.getElementById('heroLogo');
let lightX = 50, lightY = 50, targetX = 50, targetY = 50;
let overHero = false;
const touchMode = matchMedia('(hover: none), (pointer: coarse)').matches;
let frame = 0;
function renderLight() {
  lightX += (targetX - lightX) * .19;
  lightY += (targetY - lightY) * .19;
  const radius = touchMode ? Math.min(170, Math.max(100, window.innerWidth * .32)) : Math.min(250, Math.max(135, window.innerWidth * .12));
  const mask = `radial-gradient(circle ${radius}px at ${lightX}% ${lightY}%, black 0%, black 28%, rgba(0,0,0,.65) 62%, transparent 100%)`;
  photo.style.maskImage = mask;
  photo.style.webkitMaskImage = mask;
  cursorWord.style.left = lightX + '%';
  cursorWord.style.top = lightY + '%';
  frame = requestAnimationFrame(renderLight);
}
frame = requestAnimationFrame(renderLight);
hero.addEventListener('pointermove', (e) => {
  if (touchMode) return;
  const r = hero.getBoundingClientRect();
  targetX = ((e.clientX - r.left) / r.width) * 100;
  targetY = ((e.clientY - r.top) / r.height) * 100;
  overHero = true;
});
hero.addEventListener('pointerdown', e => {
  if (!touchMode || e.pointerType === 'mouse') return;
  const r = hero.getBoundingClientRect();
  targetX = Math.max(0, Math.min(100, ((e.clientX-r.left)/r.width)*100));
  targetY = Math.max(0, Math.min(100, ((e.clientY-r.top)/r.height)*100));
});
hero.addEventListener('pointerleave', () => { overHero = false; cursorWord.style.opacity = '0'; });
setInterval(() => { if (overHero) cursorWord.style.opacity = cursorWord.style.opacity === '1' ? '0' : '1'; }, 2300);
const logoFilters = [
  'brightness(0) invert(1)',
  'brightness(0) saturate(100%) invert(73%) sepia(13%) saturate(588%) hue-rotate(175deg)',
  'brightness(0) saturate(100%) invert(74%) sepia(18%) saturate(304%) hue-rotate(336deg)'
];
let logoColor = 0;
setInterval(() => { heroLogo.style.filter = logoFilters[++logoColor % logoFilters.length]; }, 3200);

document.querySelectorAll('[data-inactive]').forEach(a => a.addEventListener('click', e => e.preventDefault()));

async function startGallery() {
  const container = document.getElementById('galleryView');
  const fallback = document.getElementById('galleryFallback');
  const section = document.getElementById('galeria');
  let THREE;
  try {
    THREE = await import('https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js');
  } catch (e) {
    console.warn('Three.js no cargó. Se muestra la galería HTML.', e);
    return;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    console.warn('WebGL no disponible', e);
    return;
  }

  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.setSize(container.clientWidth, container.clientHeight);
  container.prepend(renderer.domElement);
  fallback.hidden = true;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#14090a');
  const camera = new THREE.PerspectiveCamera(65, 1, .08, 60);
  const loader = new THREE.TextureLoader();
  const load = (url, srgb=false) => new Promise(resolve => {
    loader.load(url, t => {
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      resolve(t);
    }, undefined, () => {
      console.warn('No se encontró', url);
      resolve(null);
    });
  });

  const base = 'assets/textures/velvet/';
  const [color, normal, rough, blue] = await Promise.all([
    load(base + 'velvet_color.jpg', true),
    load(base + 'velvet_normal.jpg'),
    load(base + 'velvet_roughness.jpg'),
    load(base + 'velvet_blue_2k.jpg', true)
  ]);

  for (const t of [color, normal, rough, blue]) if (t) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1.12, .9);
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  }

  const wallMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: color || null,
    normalMap: normal || null,
    normalScale: new THREE.Vector2(.52, .52),
    roughnessMap: rough || null,
    roughness: 1,
    metalness: 0,
    sheen: 1,
    sheenColor: new THREE.Color('#c78981'),
    sheenRoughness: .55,
    side: THREE.DoubleSide
  });

  const floorMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: blue || null,
    roughness: 1,
    metalness: 0,
    sheen: .82,
    sheenColor: new THREE.Color('#4852b2'),
    sheenRoughness: .92,
    side: THREE.DoubleSide
  });

  const plane = (w, h, m, x, y, z, ry = 0, rx = 0) => {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    o.position.set(x, y, z);
    o.rotation.set(rx, ry, 0);
    scene.add(o);
    return o;
  };

  plane(12, 6, wallMat, 0, 3, -8);
  plane(14, 6, wallMat, -6, 3, -1, Math.PI / 2);
  plane(14, 6, wallMat, 6, 3, -1, -Math.PI / 2);
  plane(12, 14, floorMat, 0, 0, -1, 0, -Math.PI / 2);
  plane(12, 14, wallMat, 0, 6, -1, 0, Math.PI / 2);

  // Iluminación uniforme: sin halo detrás de las obras, sólo lectura suave del terciopelo.
  scene.add(new THREE.AmbientLight('#efe0d7', .92));
  const hemi = new THREE.HemisphereLight('#e9d5c9', '#1d1830', .78);
  scene.add(hemi);
  const key = new THREE.DirectionalLight('#fff3e6', .92);
  key.position.set(0, 7, 5);
  scene.add(key);
  const fillL = new THREE.DirectionalLight('#c7b1aa', .26);
  fillL.position.set(-6, 3, 1);
  scene.add(fillL);
  const fillR = new THREE.DirectionalLight('#c7b1aa', .26);
  fillR.position.set(6, 3, 1);
  scene.add(fillR);

  const projects3D = [
    { title:'El origen', top:'EL', bottom:'ORIGEN', year:'2026', location:'Paris, Francia', image:'assets/origen.jpg', href:'el-origen.html', num:1 },
    { title:'Liet Launch', top:'LIET', bottom:'LAUNCH', year:'2026', location:'Paris, Francia', image:'assets/liet.jpg', href:'liet-launch.html', num:2 },
    { title:'Sand and Solace', top:'SAND', bottom:'SOLACE', year:'2026', location:'Paris, Francia', image:'assets/sand.jpg', href:'sand-and-solace.html', num:3 },
    { title:'Dune', top:'', bottom:'DUNE', year:'2026', location:'Paris, Francia', image:'assets/dune.jpg', href:'dune.html', num:4 }
  ];

  const placements = [
    { p:[-1.65,3,-7.84], r:0 },
    { p:[ 1.65,3,-7.84], r:0 },
    { p:[-5.84,3,-5.2], r:Math.PI/2 },
    { p:[ 5.84,3,-5.2], r:-Math.PI/2 }
  ];

  // V22 — las cuatro obras se montan como fotografía oval y doble incisión.
  // Los títulos están COMPLETAMENTE DEBAJO de la imagen: nunca la pisan.
  // No hay panel Bordeaux; la transparencia revela el terciopelo de la pared.
  const COMPOSITION = { width: 2.36, height: 3.64, canvasW: 1200, canvasH: 1860 };
  const ART = { cx: 600, cy: 705, rx: 360, ry: 490 };

  function fitText(ctx, text, baseSize, maxWidth, italic = false) {
    let size = baseSize;
    do {
      ctx.font = `${italic ? 'italic ' : ''}${size}px Georgia, 'Times New Roman', serif`;
      if (ctx.measureText(text).width <= maxWidth) break;
      size -= 3;
    } while (size > 22);
    return size;
  }

  function makeEngravingCanvas(p) {
    const canvas = document.createElement('canvas');
    canvas.width = COMPOSITION.canvasW;
    canvas.height = COMPOSITION.canvasH;
    const ctx = canvas.getContext('2d');
    // Las líneas doble óvalo comparten la tonalidad del muro.
    function ring(rx, ry, thickness) {
      const cx = ART.cx, cy = ART.cy;
      ctx.lineWidth = thickness;
      ctx.beginPath(); ctx.ellipse(cx + 2.0, cy + 2.1, rx, ry, 0, 0, 2 * Math.PI);
      ctx.strokeStyle = 'rgba(29, 11, 13, .73)'; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(cx - 1.6, cy - 1.7, rx, ry, 0, 0, 2 * Math.PI);
      ctx.strokeStyle = 'rgba(195, 139, 128, .65)'; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, 2 * Math.PI);
      ctx.strokeStyle = 'rgba(93, 56, 53, .63)'; ctx.stroke();
    }
    ring(396, 523, 10);
    ring(378, 505, 8);

    // Misma trama del muro aplicada al cuerpo de las letras (no un color liso).
    const wallImage = color?.image;
    let textilePattern = null;
    if (wallImage) {
      const tile = document.createElement('canvas');
      tile.width = tile.height = 512;
      const t = tile.getContext('2d');
      t.drawImage(wallImage, 0, 0, 512, 512);
      textilePattern = ctx.createPattern(tile, 'repeat');
    }
    function engravedLine(text, y, size, italic = false, max = 1090) {
      if (!text) return;
      const fs = fitText(ctx, text, size, max, italic);
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.font = `${italic ? 'italic ' : ''}${fs}px Georgia, 'Times New Roman', serif`;
      ctx.fillStyle = 'rgba(24, 10, 11, .69)'; ctx.fillText(text, 602, y + 2.8);
      ctx.fillStyle = 'rgba(187, 132, 122, .63)'; ctx.fillText(text, 598, y - 2.0);
      ctx.globalAlpha = .87;
      ctx.fillStyle = textilePattern || '#5f3836';
      ctx.fillText(text, 600, y);
      ctx.restore();
    }
    // Comienza después del borde exterior del óvalo, con aire real entre elementos.
    engravedLine(p.title.toUpperCase(), 1418, 143, false, 1100);
    engravedLine(`${p.year}  /  ${p.location}`, 1574, 64, true, 1040);
    engravedLine(`SERIE ${String(p.num).padStart(2, '0')} / 04  ·  FOTOGRAFÍA`, 1660, 33, false, 1040);
    return canvas;
  }

  function makeOvalPhotoCanvas(image) {
    const canvas = document.createElement('canvas');
    canvas.width = COMPOSITION.canvasW;
    canvas.height = COMPOSITION.canvasH;
    const ctx = canvas.getContext('2d');
    if (!image) return canvas;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(ART.cx, ART.cy, ART.rx, ART.ry, 0, 0, 2 * Math.PI);
    ctx.clip();
    // object-fit: cover dentro del óvalo; archivo original intacto.
    const boxW = ART.rx * 2, boxH = ART.ry * 2;
    const scale = Math.max(boxW / image.width, boxH / image.height);
    const drawW = image.width * scale, drawH = image.height * scale;
    ctx.drawImage(image, ART.cx - drawW / 2, ART.cy - drawH / 2, drawW, drawH);
    ctx.restore();
    return canvas;
  }

  const selectable = [];
  await Promise.all(projects3D.map(async (p, i) => {
    const group = new THREE.Group();
    group.position.set(...placements[i].p);
    group.rotation.y = placements[i].r;
    scene.add(group);

    const img = await new Promise(resolve => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => { console.warn('Foto no encontrada', p.image); resolve(null); };
      im.src = p.image;
    });

    const photoTex = new THREE.CanvasTexture(makeOvalPhotoCanvas(img));
    photoTex.colorSpace = THREE.SRGBColorSpace;
    photoTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const photo = new THREE.Mesh(
      new THREE.PlaneGeometry(COMPOSITION.width, COMPOSITION.height),
      new THREE.MeshBasicMaterial({ map: photoTex, transparent: true, depthWrite: false, side: THREE.DoubleSide })
    );
    photo.position.z = .022;
    photo.renderOrder = 10;
    group.add(photo);

    const engraveTex = new THREE.CanvasTexture(makeEngravingCanvas(p));
    engraveTex.colorSpace = THREE.SRGBColorSpace;
    engraveTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const engraving = new THREE.Mesh(
      new THREE.PlaneGeometry(COMPOSITION.width, COMPOSITION.height),
      new THREE.MeshBasicMaterial({ map: engraveTex, transparent: true, depthWrite: false, side: THREE.DoubleSide })
    );
    engraving.position.z = .029;
    engraving.renderOrder = 11;
    group.add(engraving);

    const hit = new THREE.Mesh(
      new THREE.PlaneGeometry(COMPOSITION.width, COMPOSITION.height),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })
    );
    hit.position.z = .05;
    hit.userData = { href: p.href, index: i };
    group.add(hit);
    selectable.push(hit);
  }));

  let scrollProgress = 0, yawTarget = 0, pitchTarget = 0;
  let yaw = 0, pitch = 0;
  const pointer = new THREE.Vector2();
  const raycaster = new THREE.Raycaster();

  function updateScroll() {
    const range = Math.max(1, section.offsetHeight - window.innerHeight);
    scrollProgress = THREE.MathUtils.clamp(-section.getBoundingClientRect().top / range, 0, 1);
  }
  window.addEventListener('scroll', updateScroll, { passive: true });
  updateScroll();

  function lookFrom(clientX, clientY) {
    const r = container.getBoundingClientRect();
    const nx = THREE.MathUtils.clamp((clientX - r.left) / r.width * 2 - 1, -1, 1);
    const ny = THREE.MathUtils.clamp((clientY - r.top) / r.height * 2 - 1, -1, 1);
    pointer.set(nx, -ny);
    yawTarget = nx * 1.35;
    pitchTarget = -ny * .19;
  }

  let touchX = null, touchY = null, dragged = false;
  container.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') {
      lookFrom(e.clientX, e.clientY);
    } else if (touchX !== null) {
      const dx = e.clientX - touchX;
      const dy = e.clientY - touchY;
      if (Math.abs(dx) > 8 || Math.abs(dy) > 8) dragged = true;
      if (Math.abs(dx) > Math.abs(dy)) yawTarget = THREE.MathUtils.clamp(yawTarget - dx * .006, -1.45, 1.45);
      touchX = e.clientX; touchY = e.clientY;
    }
  });
  container.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse') { touchX = e.clientX; touchY = e.clientY; dragged = false; }
    lookFrom(e.clientX, e.clientY);
  });
  container.addEventListener('pointerup', () => { touchX = null; touchY = null; });
  container.addEventListener('click', e => {
    if (dragged) { dragged = false; return; }
    const rect = container.getBoundingClientRect();
    pointer.set((e.clientX - rect.left) / rect.width * 2 - 1, -((e.clientY - rect.top) / rect.height * 2 - 1));
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(selectable);
    if (hits.length) window.location.href = hits[0].object.userData.href;
  });

  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  window.addEventListener('resize', resize);
  resize();

  let isVisible = true;
  const obs = new IntersectionObserver(e => { isVisible = e[0].isIntersecting; }, { threshold: .01 });
  obs.observe(section);
  camera.position.set(0, 2.7, 5.4);

  function animate() {
    requestAnimationFrame(animate);
    if (!isVisible) return;
    const dz = 5.4 - scrollProgress * 9.05;
    camera.position.z += (dz - camera.position.z) * .06;
    yaw += (yawTarget - yaw) * .075;
    pitch += (pitchTarget - pitch) * .075;
    const target = new THREE.Vector3(
      camera.position.x + Math.sin(yaw) * 10,
      camera.position.y + Math.sin(pitch) * 10,
      camera.position.z - Math.cos(yaw) * 10
    );
    camera.lookAt(target);
    renderer.render(scene, camera);
  }
  animate();
}

startGallery();
