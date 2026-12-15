// 3D "print your own parts" viewer on car/#print. The truck (from our Blender model) is shown ghosted, the
// printable parts solid; click a part to download its STL. Data: car/print/car.glb + car/print/parts.json,
// both made by C:/Users/micah/mt14r-parts/tools/site_export.py.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const box = document.getElementById('p3d');
if (box) init(box).catch(e => {
  console.error(e);
  box.querySelector('.p3d-msg').textContent = 'The 3D view could not load. Try reloading, or ask a Level 3 for the files.';
});

async function init(box) {
  const base = box.dataset.base || 'print/';
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const view = box.querySelector('.p3d-view'), tip = box.querySelector('.p3d-tip'), card = box.querySelector('.p3d-card');
  const msg = box.querySelector('.p3d-msg');

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  view.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(32, 1, 5, 5000);
  cam.up.set(0, 0, 1);                                   // the model is Z-up, millimetres
  cam.position.set(250, 225, 170);
  const ctl = new OrbitControls(cam, renderer.domElement);
  ctl.target.set(0, 0, 55); ctl.enableDamping = true; ctl.minDistance = 90; ctl.maxDistance = 1200;
  scene.add(new THREE.HemisphereLight(0xfff8ee, 0x6b5a4c, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(200, 120, 400); scene.add(sun);
  const fill = new THREE.DirectionalLight(0xffffff, 0.5); fill.position.set(-300, -200, 120); scene.add(fill);
  const grid = new THREE.GridHelper(520, 26, 0x9c8c7c, 0xc9bcac); grid.rotation.x = Math.PI / 2;
  grid.material.transparent = true; grid.material.opacity = 0.35; scene.add(grid);

  const [info, gltf] = await Promise.all([
    fetch(base + 'parts.json?v=20261215').then(r => r.json()),
    new GLTFLoader().loadAsync(base + 'car.glb?v=20261215'),
  ]);
  scene.add(gltf.scene);
  msg.remove();

  const partMeshes = [], carMeshes = [];
  const colTPU = new THREE.Color(css('--red') || '#d3282b'), colPETG = new THREE.Color(css('--sea') || '#2c6aa6');
  gltf.scene.traverse(o => {
    if (!o.isMesh) return;
    // node names arrive as "part<id>" / "car<group>" (GLTFLoader strips the ':' the exporter writes)
    const n = (o.name || o.parent?.name || '').replace(':', '');
    if (!o.geometry.attributes.normal) o.geometry = toCreasedNormals(o.geometry, 0.6);   // smooth curves, crisp edges
    const id = n.startsWith('part') ? n.slice(4) : null;
    if (id && info.instances[id]) {
      const key = info.instances[id], p = info.parts[key];
      o.userData = { kind: 'part', id, key };
      o.material = new THREE.MeshStandardMaterial({ color: p.main === 'PETG' ? colPETG : colTPU, roughness: 0.55, metalness: 0.05 });
      partMeshes.push(o);
    } else {
      const g = n.replace(/^car/, '');
      o.userData = { kind: 'car', label: info.groups[g] || g };
      const c = new THREE.Color(info.groupColors[g] || '#8f8a84');
      o.material = new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, transparent: true, opacity: 0.32, depthWrite: false });
      carMeshes.push(o);
    }
  });

  // car display: ghost / solid / hidden
  const modes = ['ghost', 'solid', 'hidden']; let mode = 0;
  const modeBtn = box.querySelector('[data-p3d=car]');
  const applyMode = () => {
    for (const m of carMeshes) {
      m.visible = modes[mode] !== 'hidden';
      m.material.opacity = modes[mode] === 'solid' ? 1 : 0.32;
      m.material.transparent = modes[mode] !== 'solid'; m.material.depthWrite = modes[mode] === 'solid';
    }
    modeBtn.textContent = 'Car: ' + modes[mode];
  };
  modeBtn.addEventListener('click', () => { mode = (mode + 1) % 3; applyMode(); });
  applyMode();
  box.querySelector('[data-p3d=reset]').addEventListener('click', () => {
    cam.position.set(250, 225, 170); ctl.target.set(0, 0, 55);
  });

  // hover + click
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  let hover = null, picked = null, downAt = null;
  const pick = ev => {
    const r = renderer.domElement.getBoundingClientRect();
    ptr.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, cam);
    const hit = ray.intersectObjects(partMeshes, false)[0];
    if (hit) return hit.object;
    if (modes[mode] === 'hidden') return null;
    const h2 = ray.intersectObjects(carMeshes, false)[0];
    return h2 ? h2.object : null;
  };
  const glow = (m, on) => { if (m && m.userData.kind === 'part') m.material.emissive.setHex(on ? 0x442010 : 0x000000); };
  renderer.domElement.addEventListener('pointermove', ev => {
    const m = pick(ev);
    if (m !== hover) { if (hover !== picked) glow(hover, false); hover = m; glow(hover, true); }
    if (!m) { tip.hidden = true; renderer.domElement.style.cursor = ''; return; }
    const r = view.getBoundingClientRect();
    tip.hidden = false; tip.style.left = (ev.clientX - r.left + 14) + 'px'; tip.style.top = (ev.clientY - r.top + 10) + 'px';
    if (m.userData.kind === 'part') {
      const p = info.parts[m.userData.key];
      tip.className = 'p3d-tip part'; tip.textContent = `${p.label} · ${p.pn} · click to download`;
      renderer.domElement.style.cursor = 'pointer';
    } else {
      tip.className = 'p3d-tip car'; tip.textContent = m.userData.label + ' (stock, not printable)';
      renderer.domElement.style.cursor = '';
    }
  });
  renderer.domElement.addEventListener('pointerleave', () => { tip.hidden = true; });
  renderer.domElement.addEventListener('pointerdown', ev => { downAt = [ev.clientX, ev.clientY]; });
  renderer.domElement.addEventListener('pointerup', ev => {
    if (!downAt || Math.hypot(ev.clientX - downAt[0], ev.clientY - downAt[1]) > 5) return;   // it was a drag
    const m = pick(ev);
    if (!m || m.userData.kind !== 'part') return;
    glow(picked, false); picked = m; glow(picked, true);
    showCard(m.userData.key);
  });

  function showCard(key) {
    const p = info.parts[key];
    const dl = Object.entries(p.files).map(([mat, f]) =>
      `<a class="btn${mat === p.main ? ' primary' : ''}" href="${base}${f}" download>${mat} STL</a>`).join(' ');
    card.innerHTML = `<button class="p3d-x" aria-label="Close">×</button>
      <h3>${p.label}</h3><p class="p3d-pn">Part ${p.pn} · print ${p.qty}</p>
      <p>${p.note}</p><p class="p3d-dl">${dl}</p>`;
    card.hidden = false;
    card.querySelector('.p3d-x').onclick = () => { card.hidden = true; glow(picked, false); picked = null; };
  }

  const fit = () => {
    const w = view.clientWidth, h = view.clientHeight;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  };
  new ResizeObserver(fit).observe(view); fit();
  let running = false;
  const loop = () => { ctl.update(); renderer.render(scene, cam); if (running) requestAnimationFrame(loop); };
  new IntersectionObserver(es => {
    const vis = es[0].isIntersecting;
    if (vis && !running) { running = true; requestAnimationFrame(loop); } else if (!vis) running = false;
  }).observe(view);
  renderer.render(scene, cam);
}
