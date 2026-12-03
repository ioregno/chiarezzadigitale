// Studio di fisioterapia (inventato) — ricostruito in 3D dalle immagini Gemini (F1 = riferimento).
// Unita': metri. Pavimento y=0.
// x: 0 = parete del lettino (terracotta + poster), SALA.W = parete dello specchio e della spalliera.
// z: 0 = parete della finestra, cresce verso la porta d'ingresso (SALA.D = fondo della nicchia della porta).
import * as THREE from './lib/three.module.min.js';
import { Reflector } from './lib/Reflector.js';
import { RectAreaLightUniformsLib } from './lib/RectAreaLightUniformsLib.js';

export const SALA = {
  W: 4.41, D: 5.5, Dblocchi: 5.1, H: 2.7,
  nicchia: { x0: 1.8, x1: 3.2 },                 // rientranza della porta
  tappeto: { x0: 1.96, x1: 4.41, z0: 0.5, z1: 3.74 },   // gomma grigia: 2,43 x 3,24 m (piastrelle da 81 cm)
  esercizi: { x: 3.15, y: 0.02, z: 2.35 },          // CENTRO ZONA ESERCIZI (piedi del personaggio, sopra il tappeto)
  lettino: { x: 1.27, z: 2.17, lung: 2.0, larg: 0.66, alt: 0.76 },
  finestra: { x0: 1.26, x1: 3.44, y0: 0.9, y1: 2.35 },
  specchio: { z0: 2.0, z1: 4.7, y0: 0.3, y1: 2.02 },
  centro: [2.2, 1.0, 2.6]
};

// Inquadrature. yaw/pitch in radianti (yaw 0 = guarda la finestra, positivo = verso la parete del lettino).
// shiftY = decentramento verticale dell'obiettivo (come un obiettivo da architettura: verticali dritte).
export const VISTE = {
  'f1':        { pos: [3.512, 1.128, 4.726], yaw: 0.454, pitch: 0, fov: 67.2, shiftY: 0.1358, aspect: 2752 / 1536 },
  'esercizi':  { pos: [2.95, 1.47, 5.42], yaw: 0.0, pitch: 0, fov: 99.0, shiftY: 0.066, aspect: 9 / 16 },
  'personaggio': { pos: [3.05, 1.25, 5.45], yaw: -0.02, pitch: 0, fov: 62, shiftY: 0.02, aspect: 9 / 16 },
  'alto':      { pos: [2.2, 13, 4.25], target: [2.2, 0, 2.62], fov: 44.5, aspect: 9 / 16 },
  'lettino':   { pos: [3.6, 1.3, 3.6], target: [1.2, 0.7, 2.0], fov: 55, aspect: 9 / 16 },
  'controcampo': { pos: [3.9, 1.3, 0.5], target: [1.6, 0.9, 4.6], fov: 75, aspect: 16 / 9 }
};

export function applicaVista(camera, v, aspect) {
  camera.fov = v.fov; camera.aspect = aspect || v.aspect; camera.near = 0.05; camera.far = 60;
  camera.position.set(...v.pos);
  if (v.target) camera.lookAt(...v.target);
  else { camera.rotation.order = 'YXZ'; camera.rotation.set(v.pitch || 0, v.yaw || 0, 0); }
  camera.updateProjectionMatrix();
  if (v.shiftY) { camera.projectionMatrix.elements[9] = -v.shiftY; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); }
  camera.updateMatrixWorld(true);
}

export function creaStanza(opz = {}) {
  const base = opz.texBase || new URL('./tex/', import.meta.url).href;
  const specchioVero = opz.specchio !== false;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x6f6a66);
  const S = SALA, W = S.W, D = S.D, DB = S.Dblocchi, H = S.H;
  RectAreaLightUniformsLib.init();

  // ---------- texture ----------
  let risolvi; const pronta = new Promise(r => (risolvi = r));
  const mgr = new THREE.LoadingManager();
  let finito = false; const fine = () => { if (!finito) { finito = true; risolvi(); } };
  mgr.onLoad = fine; mgr.onError = () => {}; setTimeout(fine, 15000);
  const loader = new THREE.TextureLoader(mgr);
  const tex = n => { const t = loader.load(base + n); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const canvasTex = (w, h, disegna, srgb = true) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; disegna(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  };
  let seme = 20241; const rnd = () => (seme = (seme * 16807) % 2147483647) / 2147483647;
  const rr = (a, b) => a + rnd() * (b - a);

  // ---------- materiali ----------
  const M = (color, rough = 0.8, metal = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
  const texLegno = (c1, c2, righe = 260) => canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = c1; c.fillRect(0, 0, w, h);
    for (let k = 0; k < righe; k++) {
      const x = rnd() * w, a = 0.04 + rnd() * 0.10; c.strokeStyle = rnd() > 0.5 ? `rgba(${c2},${a})` : `rgba(255,240,215,${a})`; c.lineWidth = 0.5 + rnd() * 2.5;
      c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + rr(-8, 8), h * 0.3, x + rr(-8, 8), h * 0.7, x + rr(-5, 5), h); c.stroke();
    }
  });
  const tFaggio = texLegno('#d9b98c', '120,80,40'); tFaggio.wrapS = tFaggio.wrapT = THREE.RepeatWrapping;
  const tPorta = texLegno('#a9713f', '70,40,15', 340);
  const tRovereCh = texLegno('#dcc6a2', '130,100,60', 200);
  const mat = {
    muro: M(0xf3f0ea, 0.93), soffitto: M(0xf8f7f4, 0.95), terracotta: M(0xd3a584, 0.92),
    bianco: M(0xf4f3ef, 0.35), biancoOpaco: M(0xf2f0ea, 0.7), pvc: M(0xf7f7f5, 0.4),
    pelle: M(0x484b50, 0.5, 0, { envMapIntensity: 1.25 }), pelleSgabello: M(0x55585d, 0.5),
    telaio: M(0x27292c, 0.45, 0.35), neroOpaco: M(0x1c1d1f, 0.85), neroGomma: M(0x232426, 0.7),
    cromo: M(0xd5d8dc, 0.18, 1.0), alluminio: M(0xaab0b6, 0.4, 0.8),
    carta: M(0xf7f4ec, 0.85, 0, { side: THREE.DoubleSide }),
    faggio: M(0xffffff, 0.55, 0, { map: tFaggio }), porta: M(0xffffff, 0.5, 0, { map: tPorta }), rovereCh: M(0xffffff, 0.55, 0, { map: tRovereCh }),
    osso: M(0xeadcc0, 0.6), disco: M(0x9fa8a6, 0.7),
    rack: M(0x7c8b92, 0.45, 0.4), ghisa: M(0x1d1e20, 0.55, 0.2),
    vaso: M(0xf3f1ec, 0.3), terra: M(0x3a2c20, 1), stelo: M(0x4e7a35, 0.7),
    pietra: M(0xd9cdb8, 0.6)
  };

  // ---------- aiutanti ----------
  const add = (m, parent = scene) => { parent.add(m); return m; };
  const ombre = (o, cast = true, rec = true) => { o.castShadow = cast; o.receiveShadow = rec; return o; };
  const box = (w, h, d, m, x, y, z, parent = scene) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); ombre(o); return add(o, parent); };
  const cil = (r, h, m, x, y, z, parent = scene, seg = 28, r2 = r) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, h, seg), m); o.position.set(x, y, z); ombre(o); return add(o, parent); };
  const rboxGeo = (w, h, d, r) => {
    const b = Math.min(r, h / 2 - 0.0005), s = new THREE.Shape(), x = w / 2 - b, z = d / 2 - b, q = Math.max(0.001, r - b + 0.012);
    s.moveTo(-x + q, -z); s.lineTo(x - q, -z); s.quadraticCurveTo(x, -z, x, -z + q); s.lineTo(x, z - q); s.quadraticCurveTo(x, z, x - q, z);
    s.lineTo(-x + q, z); s.quadraticCurveTo(-x, z, -x, z - q); s.lineTo(-x, -z + q); s.quadraticCurveTo(-x, -z, -x + q, -z);
    const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 5, curveSegments: 8 });
    g.rotateX(Math.PI / 2); g.translate(0, h / 2 - b, 0); return g;
  };
  const rbox = (w, h, d, r, m, x, y, z, parent = scene) => { const o = new THREE.Mesh(rboxGeo(w, h, d, r), m); o.position.set(x, y, z); ombre(o); return add(o, parent); };
  const tubo = (punti, r, m, parent = scene, chiuso = false, seg = 64, rs = 10) => {
    const c = new THREE.CatmullRomCurve3(punti.map(p => new THREE.Vector3(...p)), chiuso, 'catmullrom', 0.5);
    return add(ombre(new THREE.Mesh(new THREE.TubeGeometry(c, seg, r, rs, chiuso), m)), parent);
  };
  const asta = (a, b, r, m, parent = scene, seg = 14) => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), d = vb.clone().sub(va);
    const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), seg), m);
    o.position.copy(va).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); ombre(o); return add(o, parent);
  };
  const trave = (a, b, w, h, m, parent = scene) => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), d = vb.clone().sub(va);
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, d.length(), h), m);
    o.position.copy(va).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); ombre(o); return add(o, parent);
  };
  const gruppo = (x, y, z, rotY = 0, parent = scene) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; return add(g, parent); };
  const piano = (w, h, m) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);

  // ombre di contatto morbide (finta occlusione ambientale, costa zero)
  const texOmbra = canvasTex(128, 128, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.5, 'rgba(0,0,0,0.6)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  });
  let nOmbra = 0;
  const ombra = (x, z, w, d, a = 0.35, y = 0.002, rot = 0, parent = scene) => {
    const o = piano(w, d, new THREE.MeshBasicMaterial({ map: texOmbra, transparent: true, opacity: a, depthWrite: false, color: 0x241a10 }));
    o.rotation.x = -Math.PI / 2; o.rotation.z = rot; o.position.set(x, y + (nOmbra++ % 40) * 0.00008, z); o.renderOrder = 2; return add(o, parent);
  };
  const ombraMuro = (x, y, z, rotY, w, h, a = 0.2, parent = scene) => {
    const o = piano(w, h, new THREE.MeshBasicMaterial({ map: texOmbra, transparent: true, opacity: a, depthWrite: false, color: 0x2a2010 }));
    o.position.set(x, y, z); o.rotation.y = rotY; o.renderOrder = 2; return add(o, parent);
  };

  // gruppi che spariscono quando la camera li guarda da fuori (vista dall'alto / spaccato)
  const G = { soffitto: new THREE.Group(), finestra: new THREE.Group(), lettino: new THREE.Group(), specchio: new THREE.Group(), porta: new THREE.Group() };
  Object.values(G).forEach(g => scene.add(g));

  // ---------- pavimento: parquet rovere chiaro nodato, listoni lungo z ----------
  // texture ricavata dal parquet in primo piano di A1 (raddrizzato e ricomposto a listoni da 20 cm): 2,0 x 4,0 m
  const texPav = tex('parquet.jpg');
  texPav.wrapS = texPav.wrapT = THREE.RepeatWrapping; texPav.repeat.set(W / 2.0, D / 4.0); texPav.offset.set(0.13, 0.2); texPav.anisotropy = 16;
  const pav = piano(W, D, M(0xfbf7f2, 0.36, 0, { map: texPav, envMapIntensity: 0.9 }));
  pav.rotation.x = -Math.PI / 2; pav.position.set(W / 2, 0, D / 2); pav.receiveShadow = true; add(pav);

  // ---------- tappeto in gomma grigia a incastro ----------
  const T = S.tappeto, nTx = 3, nTz = 4;
  const disegnaGomma = (c, w, h, bump) => {
    c.fillStyle = bump ? '#808080' : '#5f646b'; c.fillRect(0, 0, w, h);
    const im = c.getImageData(0, 0, w, h), d = im.data;
    for (let i = 0; i < d.length; i += 4) { const n = (rnd() - 0.5) * (bump ? 60 : 16); d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    c.putImageData(im, 0, 0);
    // giunto a incastro sul bordo della piastrella
    c.strokeStyle = bump ? '#5a5a5a' : 'rgba(60,64,70,0.6)'; c.lineWidth = bump ? 3 : 2; const p = w / 24, a = 4;
    for (const vert of [0, 1]) { c.beginPath(); for (let k = 0; k <= 24; k++) { const t = k * p, o = (k % 2 ? a : -a) + 1.5;
      if (vert) { if (k === 0) c.moveTo(o, 0); c.lineTo(o, t); c.lineTo(-o + 3, t); } else { if (k === 0) c.moveTo(0, o); c.lineTo(t, o); c.lineTo(t, -o + 3); } } c.stroke(); }
    c.strokeRect(0, 0, w, h);
  };
  seme = 777; const tGomma = canvasTex(512, 512, (c, w, h) => disegnaGomma(c, w, h, false));
  seme = 777; const tGommaB = canvasTex(512, 512, (c, w, h) => disegnaGomma(c, w, h, true), false);
  for (const t of [tGomma, tGommaB]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(nTx, nTz); }
  const mGomma = M(0xffffff, 0.86, 0, { map: tGomma, bumpMap: tGommaB, bumpScale: 0.6, envMapIntensity: 0.6 });
  const tap = new THREE.Mesh(new THREE.BoxGeometry(T.x1 - T.x0, 0.02, T.z1 - T.z0), [M(0x6a6d72, 0.9), M(0x6a6d72, 0.9), mGomma, M(0x6a6d72, 0.9), M(0x6a6d72, 0.9), M(0x6a6d72, 0.9)]);
  tap.position.set((T.x0 + T.x1) / 2, 0.01, (T.z0 + T.z1) / 2); tap.receiveShadow = true; add(tap);
  ombra(T.x0 - 0.01, (T.z0 + T.z1) / 2, 0.10, T.z1 - T.z0, 0.28); ombra((T.x0 + T.x1) / 2, T.z1 + 0.01, T.x1 - T.x0, 0.10, 0.28);

  // ---------- muri ----------
  const SP = 0.2;  // spessore
  const muro = (x0, x1, y0, y1, z0, z1, g, m = mat.muro) => { const o = box(x1 - x0, y1 - y0, z1 - z0, m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, g); o.castShadow = false; o.receiveShadow = false; return o; };   // (con le ombre VSM chi riceve ombra la proietta anche: i muri no)
  const zocc = (x0, x1, z0, z1, g) => { const o = box(Math.max(0.014, x1 - x0), 0.08, Math.max(0.014, z1 - z0), mat.pvc, (x0 + x1) / 2, 0.04, (z0 + z1) / 2, g); o.castShadow = false; o.receiveShadow = false; return o; };
  // parete lettino (x=0)
  muro(-SP, 0, 0, H, -SP, D + SP, G.lettino);
  const terr = piano(2.36, 2.56, mat.terracotta); terr.rotation.y = Math.PI / 2; terr.position.set(0.004, 1.28, 1.18); add(terr, G.lettino);
  muro(0, 0.08, 0, H, 2.36, 2.8, G.lettino);   // lesena
  zocc(0, 0.014, 0, 2.36, G.lettino); zocc(0.08, 0.094, 2.36, 2.8, G.lettino); zocc(0, 0.094, 2.8, 2.814, G.lettino); zocc(0, 0.094, 2.346, 2.36, G.lettino); zocc(0, 0.014, 2.8, DB, G.lettino);
  // parete finestra (z=0) con apertura
  const F = S.finestra, PR = 0.24;  // profondita' della spalletta
  muro(-SP, F.x0, 0, H, -PR, 0, G.finestra); muro(F.x1, W + SP, 0, H, -PR, 0, G.finestra);
  muro(F.x0, F.x1, 0, F.y0, -PR, 0, G.finestra); muro(F.x0, F.x1, F.y1, H, -PR, 0, G.finestra);
  zocc(0, W, 0, 0.014, G.finestra);
  // parete specchio (x=W)
  muro(W, W + SP, 0, H, -SP, D + SP, G.specchio); zocc(W - 0.014, W, 0, DB, G.specchio);
  // parete porta: due blocchi sporgenti (z=DB) e nicchia (z=D)
  const N = S.nicchia;
  muro(-SP, N.x0, 0, H, DB, D + SP, G.porta); muro(N.x1, W + SP, 0, H, DB, D + SP, G.porta); muro(N.x0, N.x1, 0, H, D, D + SP, G.porta);
  zocc(0, N.x0, DB - 0.014, DB, G.porta); zocc(N.x1, W, DB - 0.014, DB, G.porta); zocc(N.x0, N.x1, D - 0.014, D, G.porta);
  zocc(N.x0, N.x0 + 0.014, DB, D, G.porta); zocc(N.x1 - 0.014, N.x1, DB, D, G.porta);
  // soffitto + faretti incassati
  const sof = piano(W + 0.02, D + 0.02, mat.soffitto); sof.rotation.x = Math.PI / 2; sof.position.set(W / 2, H, D / 2); add(sof, G.soffitto);
  const mFar = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.96, 0.86).multiplyScalar(3.2) }), mGhiera = M(0xfafafa, 0.3, 0.2);
  const faretti = [];
  for (const fx of [0.75, 2.2, 3.65]) for (const fz of [0.8, 2.2, 3.6, 4.85]) {
    const gh = new THREE.Mesh(new THREE.RingGeometry(0.036, 0.052, 28), mGhiera); gh.rotation.x = Math.PI / 2; gh.position.set(fx, H - 0.002, fz); add(gh, G.soffitto);
    const lu = new THREE.Mesh(new THREE.CircleGeometry(0.036, 24), mFar); lu.rotation.x = Math.PI / 2; lu.position.set(fx, H - 0.003, fz); add(lu, G.soffitto);
    const al = piano(0.5, 0.5, new THREE.MeshBasicMaterial({ map: texOmbra, transparent: true, opacity: 0.22, color: 0xfff4dc, blending: THREE.AdditiveBlending, depthWrite: false }));
    al.rotation.x = Math.PI / 2; al.position.set(fx, H - 0.004, fz); add(al, G.soffitto);
    faretti.push([fx, fz]);
  }

  // ---------- finestra ----------
  {
    const g = G.finestra, zf = -0.13, fw = F.x1 - F.x0, fh = F.y1 - F.y0;
    // esterno sfocato: cielo chiaro, case, verde
    const tFuori = canvasTex(512, 256, (c, w, h) => {
      const sky = c.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#f4f7fa'); sky.addColorStop(0.55, '#eef1f2'); sky.addColorStop(1, '#dfe3df'); c.fillStyle = sky; c.fillRect(0, 0, w, h);
      c.filter = 'blur(5px)';
      const casa = (x, y, ww, hh, col, tet) => { c.fillStyle = col; c.fillRect(x, y, ww, hh); c.fillStyle = tet; c.beginPath(); c.moveTo(x - 8, y); c.lineTo(x + ww / 2, y - hh * 0.22); c.lineTo(x + ww + 8, y); c.fill();
        c.fillStyle = 'rgba(120,125,130,0.55)'; for (let k = 0; k < 3; k++) c.fillRect(x + ww * (0.15 + k * 0.28), y + hh * 0.25, ww * 0.12, hh * 0.3); };
      casa(40, 150, 130, 110, '#e6e3dc', '#c4bab0'); casa(210, 165, 110, 100, '#ebe5da', '#bdb4ab'); casa(370, 140, 150, 120, '#e3e4e1', '#c0b8af');
      c.fillStyle = '#8fa583'; for (const [x, y, r] of [[185, 215, 34], [345, 225, 30], [20, 235, 30], [330, 250, 40], [150, 250, 30]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
      c.filter = 'none';
    });
    const fuori = piano(7, 3.5, new THREE.MeshBasicMaterial({ map: tFuori, color: new THREE.Color(2.9, 2.9, 2.9) })); fuori.position.set((F.x0 + F.x1) / 2, 1.75, -2.2); add(fuori, g); fuori.name = 'fuori';
    // telaio fisso + 3 ante
    const t = 0.055, pv = mat.pvc, cx = (F.x0 + F.x1) / 2;
    box(fw, t, 0.07, pv, cx, F.y0 + t / 2, zf, g); box(fw, t, 0.07, pv, cx, F.y1 - t / 2, zf, g);
    box(t, fh, 0.07, pv, F.x0 + t / 2, (F.y0 + F.y1) / 2, zf, g); box(t, fh, 0.07, pv, F.x1 - t / 2, (F.y0 + F.y1) / 2, zf, g);
    const aw = (fw - 2 * t) / 3;
    for (let i = 0; i < 3; i++) {
      const ax = F.x0 + t + aw * (i + 0.5), s = 0.05, y0 = F.y0 + t, y1 = F.y1 - t, ym = (y0 + y1) / 2, ah = y1 - y0;
      box(aw - 0.006, s, 0.06, pv, ax, y0 + s / 2, zf + 0.02, g); box(aw - 0.006, s, 0.06, pv, ax, y1 - s / 2, zf + 0.02, g);
      box(s, ah, 0.06, pv, ax - aw / 2 + s / 2 + 0.003, ym, zf + 0.02, g); box(s, ah, 0.06, pv, ax + aw / 2 - s / 2 - 0.003, ym, zf + 0.02, g);
      const vetro = piano(aw - 2 * s, ah - 2 * s, new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.10, roughness: 0.05, metalness: 0 })); vetro.position.set(ax, ym, zf + 0.02); add(vetro, g);
      if (i > 0) { box(0.014, 0.11, 0.012, mat.alluminio, ax - aw / 2 + 0.028, F.y0 + 0.55, zf + 0.075, g).castShadow = false; }
    }
    // spallette e davanzale in pietra
    box(fw + 0.26, 0.035, PR + 0.05, mat.pietra, cx, F.y0 - 0.0175, -PR / 2 + 0.035, g);
    // tende a rullo (due teli), tessuto bianco che lascia passare la luce
    const mTenda = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, transparent: true, opacity: 0.8, emissive: 0xffffff, emissiveIntensity: 1.25, side: THREE.DoubleSide });
    const yT = 2.64, yB = 1.56, zt = 0.045;
    for (const [x0, x1] of [[1.05, 2.335], [2.365, 3.55]]) {
      const tl = piano(x1 - x0, yT - yB, mTenda); tl.position.set((x0 + x1) / 2, (yT + yB) / 2, zt); add(tl, g);
      const rl = cil(0.022, x1 - x0, mat.pvc, (x0 + x1) / 2, yT + 0.01, zt, g, 16); rl.rotation.z = Math.PI / 2;
      box(x1 - x0, 0.022, 0.014, mat.pvc, (x0 + x1) / 2, yB, zt, g);
      for (const xs of [x0 - 0.008, x1 + 0.008]) box(0.012, 0.07, 0.05, mat.alluminio, xs, yT + 0.01, zt - 0.005, g).castShadow = false;
    }
    g.traverse(o => { o.castShadow = false; o.receiveShadow = false; });
    asta([1.035, yT, zt], [1.035, 1.0, zt], 0.004, mat.pvc, g, 6).castShadow = false; asta([3.565, yT, zt], [3.565, 1.0, zt], 0.004, mat.pvc, g, 6).castShadow = false;
  }

  // ---------- specchio grande ----------
  let specchio = null;
  {
    const Q = S.specchio, w = Q.z1 - Q.z0, h = Q.y1 - Q.y0, g = G.specchio;
    box(0.012, h + 0.016, w + 0.016, M(0xc9ccce, 0.3, 0.6), W - 0.006, (Q.y0 + Q.y1) / 2, (Q.z0 + Q.z1) / 2, g).castShadow = false;
    if (specchioVero) {
      specchio = new Reflector(new THREE.PlaneGeometry(w, h), { textureWidth: opz.specchioRis || 1024, textureHeight: opz.specchioRis || 1024, color: 0xbababa, clipBias: 0.003, multisample: 4 });
    } else specchio = piano(w, h, M(0xdfe6e8, 0.05, 1.0));
    specchio.rotation.y = -Math.PI / 2; specchio.position.set(W - 0.0135, (Q.y0 + Q.y1) / 2, (Q.z0 + Q.z1) / 2); add(specchio, g);
  }

  // ---------- spalliera svedese ----------
  {
    const g = gruppo(W, 0, 1.5, 0, G.specchio), z0 = -0.40, z1 = 0.40, m = mat.faggio; g.scale.y = 0.89;
    for (const z of [z0, z1]) {
      box(0.13, 2.02, 0.036, m, -0.085, 1.06, z, g);                // montante
      box(0.23, 0.32, 0.036, m, -0.135, 2.23, z, g);                 // testa sporgente
      box(0.02, 0.05, 0.05, mat.alluminio, -0.012, 2.2, z + (z < 0 ? 0.04 : -0.04), g); box(0.02, 0.05, 0.05, mat.alluminio, -0.012, 0.25, z + (z < 0 ? 0.04 : -0.04), g);
    }
    for (let k = 0; k < 10; k++) asta([-0.105, 0.22 + k * 0.185, z0], [-0.105, 0.22 + k * 0.185, z1], 0.017, m, g, 16);
    asta([-0.215, 2.30, z0], [-0.215, 2.30, z1], 0.019, m, g, 16);
    asta([-0.07, 2.12, z0], [-0.07, 2.12, z1], 0.017, m, g, 16);
    ombraMuro(W - 0.003, 1.1, 1.5, -Math.PI / 2, 1.15, 2.4, 0.16, G.specchio); ombra(W - 0.1, 1.5, 0.3, 1.0, 0.3, 0.022);
  }

  // ---------- lettino elettrico antracite a 3 sezioni ----------
  {
    const L = S.lettino, g = gruppo(L.x, 0, L.z, 0), tl = mat.telaio;   // locale: +z = verso la camera (lato rotolo), -z = testa (verso la finestra)
    // basamento
    for (const x of [-0.24, 0.24]) { box(0.05, 0.075, 1.5, tl, x, 0.165, 0, g); for (const z of [-0.72, 0.72]) { box(0.06, 0.2, 0.06, tl, x, 0.10, z, g); } }
    box(0.53, 0.075, 0.05, tl, 0, 0.165, -0.72, g); box(0.53, 0.075, 0.05, tl, 0, 0.165, 0.72, g); box(0.40, 0.02, 1.38, tl, 0, 0.14, 0, g);
    for (const x of [-0.30, 0.30]) for (const z of [-0.62, 0.62]) { const r = cil(0.038, 0.028, mat.neroGomma, x, 0.038, z, g, 18); r.rotation.z = Math.PI / 2; box(0.035, 0.07, 0.03, mat.alluminio, x, 0.10, z, g); }
    box(0.16, 0.16, 0.34, tl, 0, 0.24, 0.05, g);   // motore
    asta([0, 0.27, 0.2], [0, 0.52, -0.38], 0.022, mat.alluminio, g);   // attuatore
    // bracci a pantografo
    for (const x of [-0.2, 0.2]) { trave([x, 0.2, 0.18], [x, 0.60, 0.66], 0.05, 0.035, tl, g); trave([x, 0.2, -0.18], [x, 0.60, -0.66], 0.05, 0.035, tl, g); }
    for (const z of [0.18, -0.18, 0.66, -0.66]) asta([-0.23, z > 0.5 || z < -0.5 ? 0.60 : 0.2, z], [0.23, z > 0.5 || z < -0.5 ? 0.60 : 0.2, z], 0.014, mat.alluminio, g);
    // telaio superiore
    for (const x of [-0.2, 0.2]) box(0.045, 0.045, 1.78, tl, x, 0.635, 0.0, g);
    for (const z of [-0.85, -0.3, 0.3, 0.85]) box(0.44, 0.04, 0.045, tl, 0, 0.635, z, g);
    // cuscini: lungo (schiena+gambe), centrale, testa con foro
    const yC = 0.655, sp = 0.1;
    rbox(L.larg, sp, 0.97, 0.03, mat.pelle, 0, yC, 0.515, g);
    rbox(L.larg, sp, 0.49, 0.03, mat.pelle, 0, yC, -0.235, g);
    rbox(L.larg - 0.04, sp, 0.49, 0.03, mat.pelle, 0, yC, -0.745, g);
    const foro = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.12, 6, 16), M(0x121315, 0.9)); foro.rotation.x = Math.PI / 2; foro.scale.y = 1; foro.position.set(0, yC + sp - 0.027, -0.80); foro.scale.set(1, 1, 0.35); add(foro, g);
    for (const x of [-0.36, 0.36]) { asta([x * 0.6, 0.62, -0.74], [x, 0.60, -0.74], 0.01, mat.alluminio, g, 8); }
    // rotolo di carta + telo che scende
    const yR = 0.705, zR = 1.065;
    const rot = cil(0.058, 0.52, mat.carta, 0, yR, zR, g, 28); rot.rotation.z = Math.PI / 2;
    const tSpir = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#f4f0e6'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(150,140,120,0.5)'; c.lineWidth = 1; for (let r = 14; r < 62; r += 3.2) { c.beginPath(); c.arc(64, 64, r, 0, 7); c.stroke(); } c.fillStyle = '#8f8676'; c.beginPath(); c.arc(64, 64, 13, 0, 7); c.fill(); });
    for (const sx of [-1, 1]) { const tp = new THREE.Mesh(new THREE.CircleGeometry(0.058, 28), M(0xffffff, 0.9, 0, { map: tSpir })); tp.rotation.y = sx * Math.PI / 2; tp.position.set(sx * 0.261, yR, zR); add(tp, g); }
    asta([-0.30, yR, zR], [0.30, yR, zR], 0.008, mat.alluminio, g, 8);
    for (const x of [-0.29, 0.29]) trave([x, 0.635, 0.86], [x, yR, zR], 0.012, 0.03, tl, g);
    // telo: superficie curva dal rotolo in giu'
    const prof = [[zR + 0.0, yR + 0.058], [zR + 0.05, yR + 0.03], [zR + 0.075, yR - 0.06], [zR + 0.085, yR - 0.16], [zR + 0.08, yR - 0.25], [zR + 0.055, yR - 0.31]];
    const cv = new THREE.CatmullRomCurve3(prof.map(p => new THREE.Vector3(0, p[1], p[0])));
    const pg = new THREE.PlaneGeometry(0.5, 1, 1, 20), pp = pg.attributes.position;
    for (let i = 0; i < pp.count; i++) { const v = cv.getPoint(0.5 - pp.getY(i)); pp.setXYZ(i, pp.getX(i), v.y, v.z); }
    pg.computeVertexNormals(); add(ombre(new THREE.Mesh(pg, mat.carta)), g);
    const rot2 = cil(0.04, 0.5, mat.carta, 0, yR - 0.33, zR + 0.022, g, 24); rot2.rotation.z = Math.PI / 2;
    for (const sx of [-1, 1]) { const tp = new THREE.Mesh(new THREE.CircleGeometry(0.04, 24), M(0xffffff, 0.9, 0, { map: tSpir })); tp.rotation.y = sx * Math.PI / 2; tp.position.set(sx * 0.251, yR - 0.33, zR + 0.022); add(tp, g); }
    ombra(L.x, L.z, 1.05, 2.3, 0.5); ombra(L.x, L.z, 0.75, 1.8, 0.35);
  }

  // ---------- sgabello ----------
  const sgabello = (x, z) => {
    const g = gruppo(x, 0, z);
    rbox(0.36, 0.075, 0.36, 0.18, mat.pelleSgabello, 0, 0.50, 0, g);
    cil(0.1, 0.02, mat.neroOpaco, 0, 0.49, 0, g); cil(0.017, 0.3, mat.cromo, 0, 0.33, 0, g, 14); cil(0.028, 0.16, mat.cromo, 0, 0.16, 0, g, 14);
    const an = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.008, 8, 36), mat.cromo); an.rotation.x = Math.PI / 2; an.position.y = 0.2; add(ombre(an), g);
    for (let k = 0; k < 5; k++) { const a = k * Math.PI * 2 / 5 + 0.3, cx = Math.cos(a), cz = Math.sin(a);
      trave([0, 0.085, 0], [cx * 0.27, 0.07, cz * 0.27], 0.03, 0.022, mat.cromo, g); asta([cx * 0.14, 0.2, cz * 0.14], [cx * 0.14, 0.085, cz * 0.14], 0.005, mat.cromo, g, 6);
      const r = cil(0.026, 0.035, mat.neroGomma, cx * 0.27, 0.026, cz * 0.27, g, 14); r.rotation.z = Math.PI / 2; r.rotation.y = -a; }
    ombra(x, z, 0.75, 0.75, 0.3);
  };
  sgabello(1.68, 1.27);

  // ---------- monstera ----------
  {
    const g = gruppo(0.44, 0, 0.44);
    cil(0.115, 0.3, mat.vaso, 0, 0.15, 0, g, 32, 0.15); cil(0.14, 0.01, mat.terra, 0, 0.292, 0, g, 24).castShadow = false;
    // foglia: due meta' (destra/sinistra) con i tagli tipici, in geometria vera
    const meta = lato => {
      const bordo = t => 0.5 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.93 + 0.07)), 0.55) * (1 - 0.25 * t), P = [[0, 0.06]];
      const tagli = [0.2, 0.36, 0.52, 0.68, 0.82];
      for (let k = 0; k <= 60; k++) {
        const t = k / 60, y = 0.02 + t * 0.98, w = bordo(t);
        const tg = tagli.find(q => Math.abs(q - t) < 0.008);
        if (tg !== undefined) { P.push([w, y - 0.022]); P.push([w * 0.28, y - 0.07]); P.push([w * 0.32, y - 0.035]); P.push([w * 1.02, y + 0.034]); }
        else P.push([w, y]);
      }
      P.push([0, 1]);
      const sh = new THREE.Shape(); sh.moveTo(0, 0.06); for (const [x, y] of P.slice(1)) sh.lineTo(lato * x, y); for (let k = 12; k >= 1; k--) sh.lineTo(0, 0.06 + (0.94 * k) / 13);
      return new THREE.ShapeGeometry(sh);
    };
    const fogliaGeo = (() => { const a = meta(1), b = meta(-1); const pa = a.attributes.position, pb = b.attributes.position; const n = pa.count + pb.count, pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = [];
      const metti = (p, off) => { for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); pos.set([x, y, 0.42 * Math.abs(x) - 0.55 * x * x - 0.3 * y * y], (off + i) * 3); uv.set([x + 0.5, y], (off + i) * 2); } };
      metti(pa, 0); metti(pb, pa.count); for (const v of a.index.array) idx.push(v); const ib = b.index.array; for (let i = 0; i < ib.length; i += 3) idx.push(ib[i] + pa.count, ib[i + 1] + pa.count, ib[i + 2] + pa.count);
      const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g2.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g2.setIndex(idx); g2.computeVertexNormals(); return g2; })();
    const tFoglia = canvasTex(256, 256, (c, w, h) => {
      const gr = c.createLinearGradient(0, h, w, 0); gr.addColorStop(0, '#3f8f45'); gr.addColorStop(1, '#2a7034'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(175,220,150,0.8)'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(128, 256); c.lineTo(128, 0); c.stroke();
      c.lineWidth = 1.4; c.strokeStyle = 'rgba(160,210,140,0.55)'; for (const s of [-1, 1]) for (let k = 0; k < 7; k++) { const y = 235 - k * 34; c.beginPath(); c.moveTo(128, y); c.quadraticCurveTo(128 + s * 50, y - 20, 128 + s * 125, y - 46); c.stroke(); }
    });
    const mFoglia = new THREE.MeshStandardMaterial({ map: tFoglia, side: THREE.DoubleSide, roughness: 0.42, envMapIntensity: 0.9 });
    const foglie = [[0.9, 0.98, 0.33, 0.36], [2.2, 1.14, 0.28, 0.34], [3.5, 0.92, 0.35, 0.36], [4.6, 1.06, 0.27, 0.33], [5.6, 0.84, 0.37, 0.34], [0.2, 0.74, 0.42, 0.3], [1.6, 0.76, 0.43, 0.3], [2.9, 0.68, 0.4, 0.28], [4.1, 0.72, 0.45, 0.3], [5.1, 1.24, 0.15, 0.3], [3.0, 1.3, 0.11, 0.28], [1.2, 1.2, 0.2, 0.3], [5.9, 0.56, 0.42, 0.26], [2.5, 0.9, 0.2, 0.3], [0.5, 1.08, 0.24, 0.3], [4.0, 0.95, 0.3, 0.3], [1.9, 0.58, 0.44, 0.26]];
    for (const [a, hh, r, s] of foglie) {
      const cx = Math.cos(a), cz = Math.sin(a), px = cx * r, pz = cz * r;
      tubo([[cx * 0.03, 0.29, cz * 0.03], [cx * r * 0.25, hh * 0.55, cz * r * 0.25], [px * 0.8, hh * 0.98, pz * 0.8], [px, hh, pz]], 0.007, mat.stelo, g, false, 14, 6);
      const lf = new THREE.Mesh(fogliaGeo, mFoglia); lf.scale.set(s * 1.1, s * 1.2, s * 1.1); lf.position.set(px, hh, pz);
      lf.rotation.order = 'YXZ'; lf.rotation.y = -a + Math.PI / 2; lf.rotation.x = 0.75 + 0.55 * (r / 0.46) + rr(-0.15, 0.15); lf.rotation.z = rr(-0.25, 0.25); lf.castShadow = true; lf.receiveShadow = true; add(lf, g);
    }
    ombra(0.44, 0.44, 0.75, 0.75, 0.4);
  }

  // ---------- rastrelliera con manubri e kettlebell ----------
  const manubrio = (g, x, y, z, r, len, m, esag = false) => {
    const seg = esag ? 6 : 20, t = len * 0.34;
    for (const s of [-1, 1]) { const c = cil(r, t, m, x, y, z + s * (len / 2 - t / 2), g, seg); c.rotation.x = Math.PI / 2; if (esag) c.rotation.z = Math.PI / 6; }
    const h = cil(r * 0.36, len * 0.4, esag ? mat.cromo : m, x, y, z, g, 12); h.rotation.x = Math.PI / 2;
  };
  const kettlebell = (g, x, z, r, m, etichetta) => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), m); s.scale.y = 0.92; s.position.set(x, r * 0.9, z); add(ombre(s), g);
    cil(r * 0.62, 0.012, m, x, 0.006, z, g, 20);
    const ma = new THREE.Mesh(new THREE.TorusGeometry(r * 0.62, r * 0.17, 10, 28, Math.PI * 1.25), m); ma.position.set(x, r * 1.72, z); ma.rotation.z = -Math.PI * 0.125; add(ombre(ma), g);
    if (etichetta) { const e = new THREE.Mesh(new THREE.CircleGeometry(r * 0.5, 24), M(etichetta, 0.6)); e.position.set(x, r * 0.9, z + r * 1.005); add(e, g); }
  };
  {
    const g = gruppo(3.07, 0, 0.30, 0), m = mat.rack;
    for (const x of [-0.37, 0.37]) { box(0.035, 0.42, 0.035, m, x, 0.21, -0.12, g); box(0.035, 0.36, 0.035, m, x, 0.18, 0.12, g); box(0.035, 0.035, 0.34, m, x, 0.0175, 0, g); trave([x, 0.41, -0.12], [x, 0.35, 0.12], 0.035, 0.035, m, g); }
    for (const [z, y] of [[-0.09, 0.405], [0.09, 0.36]]) box(0.78, 0.03, 0.045, m, 0, y, z, g);
    box(0.78, 0.03, 0.03, m, 0, 0.08, -0.12, g);
    const G2 = gruppo(0, 0.445, 0, 0, g); G2.rotation.x = 0.245;
    const col = [[0x63b7b3, 0.055, 0.2, false], [0x63b7b3, 0.055, 0.2, false], [0xd8679f, 0.043, 0.17, false], [0xd8679f, 0.043, 0.17, false], [0x1e1f21, 0.042, 0.17, true], [0x1e1f21, 0.042, 0.17, true]];
    let xx = -0.33; for (const [c, r, len, es] of col) { xx += r; manubrio(G2, xx, r - 0.012, 0, r, len, M(c, es ? 0.5 : 0.75), es); xx += r + 0.012; }
    kettlebell(g, -0.21, 0.02, 0.085, M(0x6f7378, 0.5, 0.2), 0xd8679f); kettlebell(g, 0.03, 0.03, 0.068, mat.ghisa); kettlebell(g, 0.24, 0.03, 0.068, mat.ghisa);
    // maniglie per piegamenti accanto alla rastrelliera
    for (const z of [-0.05, 0.07]) { box(0.2, 0.025, 0.035, mat.neroOpaco, -0.56, 0.0125, z, g); const h = cil(0.016, 0.16, z < 0 ? M(0x2c5fa8, 0.6) : mat.neroGomma, -0.56, 0.085, z, g, 12); h.rotation.z = Math.PI / 2; for (const x of [-0.07, 0.07]) box(0.012, 0.075, 0.025, mat.neroOpaco, -0.56 + x, 0.05, z, g); }
    ombra(3.07, 0.30, 1.0, 0.6, 0.42, 0.022); ombra(2.51, 0.31, 0.36, 0.34, 0.3, 0.022);
  }

  // ---------- bande elastiche appese ----------
  {
    const g = G.finestra, zb = 0.03;
    const anello = (x, yTop, yBot, larg, c, sp = 0.028, dz = 0) => {   // fascia piatta appesa (anello schiacciato visto di fronte)
      const sh = new THREE.Shape(), r = larg / 2; sh.absarc(0, yTop - r, r, 0, Math.PI, false); sh.lineTo(-r * 0.8, yBot + r); sh.absarc(0, yBot + r * 0.8, r * 0.8, Math.PI, 0, false); sh.lineTo(r, yTop - r);
      const o = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: sp, bevelEnabled: false, curveSegments: 14 }), M(c, 0.78)); o.position.set(x, 0, zb + dz); ombre(o); add(o, g);
    };
    const gancio = x => { box(0.03, 0.09, 0.006, mat.alluminio, x, 1.70, 0.004, g); asta([x, 1.68, 0.004], [x, 1.675, 0.075], 0.006, mat.alluminio, g, 8); };
    // 1: rossa + petrolio + grigia con maniglie
    gancio(3.77); anello(3.77, 1.69, 0.86, 0.105, 0xb5324a, 0.012, 0.0); anello(3.775, 1.66, 0.88, 0.066, 0x2e8f96, 0.012, 0.012); anello(3.768, 1.63, 0.9, 0.03, 0x6a6f78, 0.012, 0.024);
    for (const s of [-1, 1]) { const x = 3.77 + s * 0.035; asta([x, 0.9, 0.05], [x - 0.045, 0.66, 0.05], 0.005, mat.neroOpaco, g, 6); asta([x, 0.9, 0.05], [x + 0.045, 0.66, 0.05], 0.005, mat.neroOpaco, g, 6); const h = asta([x - 0.05, 0.655, 0.05], [x + 0.05, 0.655, 0.05], 0.014, mat.neroGomma, g, 10); }
    // 2: verde + gialla
    gancio(3.96); anello(3.96, 1.69, 0.80, 0.12, 0x2f9a45, 0.014, 0); anello(3.96, 1.655, 0.84, 0.062, 0xe2c331, 0.014, 0.014);
    // 3: blu + verde
    gancio(4.14); anello(4.14, 1.69, 0.77, 0.095, 0x2757b0, 0.014, 0); anello(4.145, 1.655, 1.0, 0.04, 0x2f9a45, 0.014, 0.014);
    ombraMuro(3.96, 1.2, 0.003, 0, 0.75, 1.5, 0.12, g);
  }

  // ---------- foam roller, tappetino arrotolato, bosu, cassone ----------
  {
    cil(0.075, 0.6, M(0x1b1c1e, 0.9), 4.03, 0.32, 0.115); ombra(4.03, 0.13, 0.3, 0.3, 0.35, 0.022);
    const tSp = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#2c6f7d'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(15,45,55,0.8)'; c.lineWidth = 1.6; c.beginPath(); for (let a = 0; a < 44; a += 0.1) { const r = 6 + a * 1.25; c.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } c.stroke(); });
    const mTp = M(0x2c6f7d, 0.85);
    const ym = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.62, 28), [mTp, M(0xffffff, 0.85, 0, { map: tSp }), mTp]); ym.position.set(4.255, 0.33, 0.125); ombre(ym); add(ym);
    ombra(4.25, 0.14, 0.32, 0.32, 0.35, 0.022);
    // bosu
    const gb = gruppo(3.70, 0.02, 0.68);
    cil(0.315, 0.035, M(0x9a9da0, 0.5), 0, 0.0175, 0, gb, 40);
    const cup = new THREE.Mesh(new THREE.SphereGeometry(0.30, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), M(0x4b4e53, 0.38, 0, { envMapIntensity: 1.3 })); cup.scale.y = 0.62; cup.position.y = 0.035; add(ombre(cup), gb);
    for (const rr2 of [0.07, 0.13, 0.19, 0.25]) { const t = new THREE.Mesh(new THREE.TorusGeometry(rr2, 0.0025, 6, 48), M(0x3a3d41, 0.5)); t.rotation.x = Math.PI / 2; t.position.y = 0.035 + 0.62 * Math.sqrt(0.09 - rr2 * rr2) + 0.0005; add(t, gb); }
    ombra(3.70, 0.68, 0.85, 0.85, 0.4, 0.022);
    // cassone in legno con piano nero
    const gc = gruppo(4.13, 0.02, 0.86);
    const tC = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#d6b282'; c.fillRect(0, 0, w, h); for (let k = 0; k < 90; k++) { c.strokeStyle = `rgba(120,80,40,${0.05 + rnd() * 0.1})`; c.lineWidth = 0.6 + rnd() * 1.6; const y = rnd() * h; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * 0.3, y + rr(-4, 4), w * 0.7, y + rr(-4, 4), w, y + rr(-3, 3)); c.stroke(); }
      c.fillStyle = 'rgba(120,85,50,0.55)'; for (let k = 0; k < 6; k++) { c.fillRect(0, 6 + k * 21, 9, 9); c.fillRect(w - 9, 6 + k * 21, 9, 9); } });
    box(0.44, 0.24, 0.38, M(0xffffff, 0.6, 0, { map: tC }), 0, 0.12, 0, gc); box(0.445, 0.035, 0.385, mat.neroOpaco, 0, 0.2575, 0, gc);
    const asola = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.09, 4, 12), M(0x20140a, 0.9)); asola.rotation.z = Math.PI / 2; asola.scale.z = 0.2; asola.position.set(0, 0.14, 0.191); add(asola, gc);
    const asola2 = asola.clone(); asola2.rotation.y = Math.PI / 2; asola2.position.set(-0.221, 0.14, 0); add(asola2, gc);
    ombra(4.13, 0.86, 0.66, 0.6, 0.42, 0.022);
  }

  // ---------- mobile basso bianco, asciugamani, colonna vertebrale ----------
  const colonna = (parent, x, y, z, rotY = 0, k = 1) => {
    const g = gruppo(x, y, z, rotY, parent); g.scale.setScalar(k);   // +x locale = davanti del modello
    tubo([[-0.12, 0.004, -0.1], [0.1, 0.004, 0], [-0.12, 0.004, 0.1]], 0.004, mat.cromo, g, true, 24, 6);
    asta([-0.095, 0.004, 0], [-0.095, 0.80, 0], 0.004, mat.cromo, g, 8); asta([-0.095, 0.80, 0], [-0.03, 0.815, 0], 0.004, mat.cromo, g, 8);
    // bacino
    for (const s of [-1, 1]) {
      const ala = new THREE.Mesh(new THREE.SphereGeometry(0.095, 24, 16), mat.osso); ala.scale.set(0.16, 0.72, 0.9); ala.position.set(-0.012, 0.225, s * 0.085); ala.rotation.order = 'YXZ'; ala.rotation.y = -s * 0.6; ala.rotation.x = s * 0.45; add(ombre(ala), g);
      const isc = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.011, 8, 20), mat.osso); isc.position.set(0.03, 0.125, s * 0.045); isc.rotation.y = Math.PI / 2 - s * 0.9; add(ombre(isc), g);
    }
    const sac = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 12), mat.osso); sac.rotation.x = Math.PI; sac.rotation.z = 0.25; sac.scale.x = 0.45; sac.position.set(-0.04, 0.195, 0); add(ombre(sac), g);
    box(0.016, 0.03, 0.03, mat.osso, 0.045, 0.108, 0, g);
    // vertebre: 5 lombari, 12 toraciche, 7 cervicali lungo la curva a S
    let yy = 0.262, i = 0; const n = 24;
    for (const [quante, r0, r1, h, gap] of [[5, 0.029, 0.026, 0.021, 0.0065], [12, 0.024, 0.016, 0.0165, 0.005], [7, 0.0145, 0.0115, 0.0105, 0.004]]) {
      for (let q = 0; q < quante; q++, i++) {
        const t = i / (n - 1), r = r0 + (r1 - r0) * q / Math.max(1, quante - 1), xx = -0.012 + 0.026 * Math.cos(t * Math.PI * 2.35 - 0.5) * (1 - 0.35 * t);
        const v = cil(r, h, mat.osso, xx, yy + h / 2, 0, g, 14); v.scale.z = 1.18;
        const d = cil(r * 0.93, gap, mat.disco, xx, yy + h + gap / 2, 0, g, 12); d.scale.z = 1.18; d.castShadow = false;
        const arco = cil(r * 0.55, h * 0.8, mat.osso, xx - r * 1.25, yy + h / 2, 0, g, 8);
        const sp = box(r * 1.5, h * 0.5, r * 0.4, mat.osso, xx - r * 2.2, yy + h * 0.25, 0, g); sp.rotation.z = 0.5;
        box(r * 0.55, h * 0.5, r * 4.4, mat.osso, xx - r * 1.1, yy + h * 0.55, 0, g);
        yy += h + gap;
      }
    }
    const tp = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 8), mat.osso); tp.position.set(-0.02, yy + 0.008, 0); add(tp, g);
    return g;
  };
  {
    const z0 = 2.83, nA = 3, la = 0.55, pr = 0.42, g = G.lettino;
    box(pr, 0.54, nA * la, mat.bianco, pr / 2, 0.37, z0 + nA * la / 2, g);
    box(pr + 0.004, 0.018, nA * la + 0.004, mat.bianco, pr / 2, 0.649, z0 + nA * la / 2, g);
    for (let i = 1; i < nA; i++) box(0.004, 0.535, 0.006, M(0x8a8a86, 0.8), pr + 0.0005, 0.37, z0 + i * la, g).castShadow = false;
    for (let i = 0; i <= nA; i++) for (const x of [0.05, pr - 0.05]) box(0.04, 0.1, 0.04, mat.bianco, x, 0.05, z0 + Math.min(nA * la - 0.03, Math.max(0.03, i * la)), g);
    ombra(pr / 2 + 0.04, z0 + nA * la / 2, pr + 0.4, nA * la + 0.25, 0.5);
    // asciugamani arrotolati
    const tSpA = col => canvasTex(128, 128, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(40,30,20,0.2)'; c.lineWidth = 3.2; c.beginPath(); for (let a = 0; a < 32; a += 0.1) { const r = 3 + a * 1.9; c.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } c.stroke(); });
    const asc = (y, z, col, hex) => { const m0 = M(hex, 1), mc = M(0xffffff, 1, 0, { map: tSpA(col) }); const o = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.27, 24), [m0, mc, mc]); o.rotation.z = Math.PI / 2; o.scale.set(1, 1, 1.12); o.position.set(0.21, y, z); ombre(o); add(o, g); };
    asc(0.726, 3.70, '#b9a48e', 0xb9a48e); asc(0.726, 3.855, '#bda892', 0xbda892); asc(0.842, 3.78, '#807c78', 0x807c78);
    ombra(0.21, 3.78, 0.4, 0.42, 0.3, 0.66);
    colonna(g, 0.22, 0.658, 3.15, -0.6, 0.92);
  }

  // ---------- poster anatomico ----------
  {
    const g = G.lettino, pw = 0.56, ph = 0.78, zc = 3.485, yc = 1.495;
    box(0.022, ph + 0.036, pw + 0.036, M(0x151515, 0.5), 0.011, yc, zc, g);
    const p = piano(pw, ph, M(0xffffff, 0.35, 0, { map: tex('poster.jpg'), envMapIntensity: 0.5 })); p.rotation.y = Math.PI / 2; p.position.set(0.0225, yc, zc); add(p, g);
    ombraMuro(0.002, yc - 0.02, zc + 0.01, Math.PI / 2, pw + 0.22, ph + 0.22, 0.2, g);
  }

  // ---------- parete della porta: porta in legno, scrivania con laptop, sedia ----------
  {
    const g = G.porta, px = 2.5;
    box(0.9, 2.1, 0.045, mat.porta, px, 1.05, D - 0.0225, g);
    for (const s of [-1, 1]) box(0.05, 2.13, 0.06, M(0x4a3020, 0.6), px + s * 0.475, 1.065, D - 0.03, g); box(1.0, 0.05, 0.06, M(0x4a3020, 0.6), px, 2.125, D - 0.03, g);
    box(0.03, 0.14, 0.012, M(0xc9a54a, 0.3, 0.9), px + 0.36, 1.02, D - 0.05, g); asta([px + 0.36, 1.05, D - 0.055], [px + 0.36, 1.05, D - 0.095], 0.008, M(0xc9a54a, 0.3, 0.9), g, 8); asta([px + 0.36, 1.05, D - 0.095], [px + 0.25, 1.05, D - 0.095], 0.009, M(0xc9a54a, 0.3, 0.9), g, 8);
    box(0.09, 0.12, 0.015, mat.bianco, 3.45, 1.45, DB - 0.0075, g);   // termostato
    // scrivania
    const sx = 1.02, sz = DB - 0.29; let gs;
    { const g = scene;
    box(1.0, 0.03, 0.55, mat.rovereCh, sx, 0.735, sz, g);
    for (const dx of [-0.46, 0.46]) for (const dz of [-0.24, 0.24]) cil(0.018, 0.72, mat.alluminio, sx + dx, 0.36, sz + dz, g, 12);
    box(0.33, 0.014, 0.23, M(0x9a9da1, 0.4, 0.8), sx, 0.757, sz - 0.02, g);
    const sc = box(0.33, 0.215, 0.008, M(0x9a9da1, 0.4, 0.8), sx, 0.86, sz + 0.125, g); sc.rotation.x = 0.22;
    const dsp = piano(0.31, 0.195, M(0x0c0d10, 0.15)); dsp.rotation.y = Math.PI; dsp.rotation.x = -0.22; dsp.position.set(sx, 0.861, sz + 0.1195); add(dsp, g);
    ombra(sx, sz, 1.4, 0.9, 0.35);
    // sedia
    gs = gruppo(sx + 0.02, 0, sz - 0.36, 0, g); const mS = M(0xe6d9cc, 0.6);
    rbox(0.42, 0.04, 0.42, 0.06, mS, 0, 0.44, 0, gs); const sch = rbox(0.40, 0.36, 0.035, 0.05, mS, 0, 0.5, -0.2, gs); sch.rotation.x = -0.14;
    for (const dx of [-0.17, 0.17]) for (const dz of [-0.17, 0.17]) asta([dx * 0.8, 0.44, dz * 0.8], [dx * 1.15, 0, dz * 1.15], 0.014, mat.rovereCh, gs, 10);
    ombra(sx + 0.02, sz - 0.36, 0.7, 0.7, 0.3); }
  }

  // ---------- luci ----------
  const luci = {};
  luci.emi = new THREE.HemisphereLight(0xffffff, 0xf1ece4, 0.8); scene.add(luci.emi);
  // luce del giorno: grande pannello morbido alla finestra + direzionale per le ombre
  const F2 = S.finestra;
  luci.finestra = new THREE.RectAreaLight(0xf6f9ff, 5.5, F2.x1 - F2.x0, F2.y1 - F2.y0); luci.finestra.position.set((F2.x0 + F2.x1) / 2, (F2.y0 + F2.y1) / 2, 0.06); luci.finestra.lookAt((F2.x0 + F2.x1) / 2, 1.2, 5); scene.add(luci.finestra);
  luci.giorno = new THREE.DirectionalLight(0xfdfbf6, 1.15); luci.giorno.position.set(2.0, 5.2, -3.4); luci.giorno.target.position.set(2.3, 0, 2.9); scene.add(luci.giorno, luci.giorno.target);
  luci.giorno.castShadow = true; const sh = luci.giorno.shadow; sh.mapSize.set(1024, 1024); sh.camera.left = -3.6; sh.camera.right = 3.6; sh.camera.top = 4.2; sh.camera.bottom = -4.2; sh.camera.near = 0.5; sh.camera.far = 14; sh.bias = -0.0004; sh.normalBias = 0.03; sh.radius = 9; sh.blurSamples = 24;
  // faretti: luci puntiformi calde, senza ombre
  luci.faretti = [];
  for (const [fx, fz] of [[2.2, 1.5], [1.2, 3.6], [3.3, 3.9]]) { const p = new THREE.PointLight(0xfff3e2, 1.5, 0, 2); p.position.set(fx, 1.95, fz); scene.add(p); luci.faretti.push(p); }

  // ---------- ambiente (riflessi e luce diffusa): fotografato dalla stanza stessa ----------
  function preparaAmbiente(renderer) {
    const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType });
    const cc = new THREE.CubeCamera(0.05, 40, rt); cc.position.set(2.3, 1.25, 2.7);
    const vis = specchio.visible; specchio.visible = false; const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping;
    Object.values(G).forEach(g => (g.visible = true));
    cc.update(renderer, scene);
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromCubemap(rt.texture).texture; scene.environmentIntensity = opz.ambiente ?? 0.75;
    specchio.visible = vis; renderer.toneMapping = tm; rt.dispose(); pm.dispose();
  }

  // nasconde le pareti (con le loro cose) quando la camera e' fuori dalla stanza
  function visibili(cam) {
    const p = cam.position;
    G.soffitto.visible = p.y < H; const fu = scene.getObjectByName('fuori'); if (fu) fu.visible = p.y < H; G.finestra.visible = p.z > 0; G.lettino.visible = p.x > 0; G.specchio.visible = p.x < W; G.porta.visible = p.z < D && !(p.y > H && p.z > DB - 0.4);
  }

  // manichino di prova (1,75 m) per controllare la scala nella zona esercizi
  function manichino(on = true) {
    let m = scene.getObjectByName('manichino');
    if (!m) { m = new THREE.Group(); m.name = 'manichino'; const mm = M(0x9aa3ad, 0.7);
      const E = S.esercizi; m.position.set(E.x, E.y, E.z);
      const c = (r, h, y, x = 0) => { const o = new THREE.Mesh(new THREE.CapsuleGeometry(r, h, 6, 16), mm); o.position.set(x, y, 0); ombre(o); m.add(o); return o; };
      c(0.075, 0.72, 0.44, -0.1); c(0.075, 0.72, 0.44, 0.1); c(0.16, 0.36, 1.16).scale.z = 0.65; c(0.05, 0.56, 1.1, -0.24); c(0.05, 0.56, 1.1, 0.24);
      const t = new THREE.Mesh(new THREE.SphereGeometry(0.105, 20, 16), mm); t.position.y = 1.645; ombre(t); m.add(t); scene.add(m); }
    m.visible = on; return m;
  }

  return { scene, pronta, SALA, VISTE, luci, gruppi: G, specchio, preparaAmbiente, visibili, manichino };
}
