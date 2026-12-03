// studio.js - lo studio di fisioterapia in 3D da girare col dito (blocco della landing di Dottor Cut).
// Si carica solo dopo il tocco. Tutto da file locali accanto a questo (lib/, tex/, stanza.js): niente CDN.
import * as THREE from './lib/three.module.min.js';
import { OrbitControls } from './lib/OrbitControls.js';
import { creaStanza } from './stanza.js';

const CENTRO = [2.2, 1.25, 2.4];          // punto attorno a cui gira la camera (metri: la stanza e' 4,41 x 5,1 x 2,7)
const INIZIO = [3.75, 1.45, 4.65];        // camera di partenza: dall'angolo della porta verso finestra e lettino, come il fermo
const DIST = [1.2, 2.7];                  // zoom a due dita, limitato
const DENTRO = { x: [0.6, 3.95], y: [0.95, 2.2], z: [0.9, 4.95] };   // la camera vera viene sempre riportata qui dentro: mai oltre le pareti, mai dentro i mobili
const POLARE = [62, 92];                  // gradi: mai sotto il pavimento ne' sopra il soffitto (altezza camera tra 1,0 e 1,9 m)

// Ritorna {stato: 'ok' | 'lento', ferma()} . 'lento' = il telefono non ce la fa: chi chiama rimette l'immagine.
export async function avvia(box, opz = {}) {
  const canvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!opz.prova });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, opz.dpr || 1.5));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const ST = creaStanza({ specchioRis: 512 });
  await ST.pronta;
  const camera = new THREE.PerspectiveCamera(78, 1, 0.05, 60);
  const orbita = new THREE.PerspectiveCamera();     // camera "ideale" mossa da OrbitControls: quella vera la segue, ma fermata dalle pareti (scivola lungo i muri)
  const misura = () => { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); sporco = true; };
  let sporco = true;
  ST.preparaAmbiente(renderer);

  orbita.position.set(...INIZIO);
  const ctrl = new OrbitControls(orbita, canvas);
  ctrl.target.set(...CENTRO);
  ctrl.enablePan = false; ctrl.enableDamping = true; ctrl.dampingFactor = 0.08; ctrl.rotateSpeed = 0.55; ctrl.zoomSpeed = 0.6;
  ctrl.minDistance = DIST[0]; ctrl.maxDistance = DIST[1];
  ctrl.minPolarAngle = THREE.MathUtils.degToRad(POLARE[0]); ctrl.maxPolarAngle = THREE.MathUtils.degToRad(POLARE[1]);
  ctrl.autoRotate = !opz.fermo; ctrl.autoRotateSpeed = 0.45;                          // gira piano da solo...
  ctrl.addEventListener('start', () => { ctrl.autoRotate = false; });                 // ...finche' il medico non tocca
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y;cursor:grab';   // pan-y: col dito in verticale la pagina continua a scorrere
  canvas.setAttribute('aria-label', 'Studio di fisioterapia in 3D: trascini per girare');
  box.appendChild(canvas);
  canvas.style.touchAction = 'pan-y';
  misura();
  const ro = 'ResizeObserver' in window ? new ResizeObserver(misura) : null; if (ro) ro.observe(box);

  let vivo = true, visibile = true, tempi = [], ultimo = 0, esito = null;
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(e => { visibile = e[0].isIntersecting; }) : null; if (io) io.observe(box);
  const stringi = (v, [a, b]) => Math.min(b, Math.max(a, v));
  const disegna = () => { const p = orbita.position; camera.position.set(stringi(p.x, DENTRO.x), stringi(p.y, DENTRO.y), stringi(p.z, DENTRO.z)); camera.lookAt(ctrl.target);
    ST.visibili(camera); renderer.render(ST.scene, camera); };
  const ferma = () => { vivo = false; if (ro) ro.disconnect(); if (io) io.disconnect(); ctrl.dispose(); renderer.dispose(); renderer.forceContextLoss(); canvas.remove(); };
  const pronto = new Promise(ok => { esito = ok; });
  const giro = t => {
    if (!vivo) return; requestAnimationFrame(giro);
    if (!visibile || document.hidden) { ultimo = 0; return; }
    const mosso = ctrl.update();
    if (mosso || sporco || tempi.length < 14) {
      disegna(); sporco = false;
      if (tempi.length < 14) { if (ultimo) tempi.push(t - ultimo); ultimo = t;       // i primi fotogrammi servono a capire se il telefono ce la fa
        if (tempi.length === 14) { const m = tempi.slice(4).sort((a, b) => a - b)[5]; esito(m > (opz.sogliaMs || 90) ? 'lento' : 'ok'); } }
    }
  };
  requestAnimationFrame(giro);
  const stato = await pronto;
  if (stato === 'lento' && !opz.prova) ferma();
  return { stato, ferma, camera, ctrl, renderer, disegna };
}
