// Brain point cloud for the opening screen. Replaces the template's computer
// point cloud while keeping the same exports, so the loader and journey work
// unchanged. Brain surface: NIH 3D Print Exchange 3DPX-002739, Nevit Dilmen, CC BY.
import * as THREE from './vendor/three.module.js';

const canvas = document.querySelector('#cloud');
const status = document.querySelector('#status');
const home = document.querySelector('.homepage');
const greeting = document.querySelector('#greeting');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const ACCENTS = ['#2340d8', '#c4470f', '#1f9e8a', '#b08a1e'].map(hex => new THREE.Color(hex));
const REST = new THREE.Color('#8c8c86');
const stats = { ready: false, loadingProgress: 0, introProgress: 1, errors: [] };
const frameListeners = new Set();
const pointer = { x: 0, y: 0, on: false, t: -1e9, px: null, py: null, speed: 0 };
let renderer, scene, camera, cloud, material, geometry;
let count = 0, rest, offset, velocity, position, colour, accent, heat;
let width = 1, height = 1, baseZ = 5.2, baseX = .55, baseY = -.1;
let flight = 0, yaw = -.35, last = performance.now(), frame = 0, fadeIn = 1;
let homeVisible = true, presentationVisible = true, contextLost = false;
let clone, cloneDirty = true;

window.__pointcloud = { getState: () => ({ ...stats, points: count, flight, homeVisible, presentationVisible }) };

function resize() {
  if (!renderer) return;
  width = canvas.clientWidth || innerWidth; height = canvas.clientHeight || innerHeight;
  renderer.setSize(width, height, false);
  const narrow = width < 700;
  baseZ = narrow ? 6.0 : 3.6; baseX = narrow ? .28 : .2; baseY = narrow ? -.55 : -.1;
  camera.aspect = width / height; camera.updateProjectionMatrix();
}

function sync() {
  const active = homeVisible && presentationVisible && stats.ready && !document.hidden && !contextLost;
  if (!active) { cancelAnimationFrame(frame); frame = 0; }
  else if (!frame) { last = performance.now(); frame = requestAnimationFrame(loop); }
}
new IntersectionObserver(([entry]) => { homeVisible = entry.isIntersecting; sync(); }, { threshold: .01 }).observe(home);
document.addEventListener('visibilitychange', sync);

export function setPointcloudVisible(visible) {
  if (presentationVisible === visible) return;
  presentationVisible = visible; sync();
}
export function onPointcloudFrame(listener) { frameListeners.add(listener); return () => frameListeners.delete(listener); }
export function capturePointcloud() { return false; }
// 0 at rest, 1 when the camera has flown into the brain.
export function setFlight(value) { flight = value; if (stats.ready && !frame) render(performance.now(), 0); }

addEventListener('pointermove', event => {
  if (event.pointerType === 'touch') return;
  const box = canvas.getBoundingClientRect();
  const x = event.clientX - box.left, y = event.clientY - box.top;
  if (pointer.px != null) pointer.speed = Math.min(60, Math.hypot(x - pointer.px, y - pointer.py));
  Object.assign(pointer, { px: x, py: y, x, y, on: true, t: performance.now() });
}, { passive: true });
addEventListener('pointerout', event => { if (!event.relatedTarget) { pointer.on = false; pointer.px = null; } });
// Fingers: pointer events stop once the browser starts scrolling, so follow the
// raw touches instead. A swipe across the brain pushes points like the cursor does.
const follow = touch => {
  const box = canvas.getBoundingClientRect();
  const x = touch.clientX - box.left, y = touch.clientY - box.top;
  if (pointer.px != null) pointer.speed = Math.min(60, Math.hypot(x - pointer.px, y - pointer.py) * 1.4);
  Object.assign(pointer, { px: x, py: y, x, y, on: true, t: performance.now() });
};
addEventListener('touchstart', event => { pointer.px = null; follow(event.touches[0]); }, { passive: true });
addEventListener('touchmove', event => follow(event.touches[0]), { passive: true });
addEventListener('touchend', () => { pointer.on = false; pointer.px = null; }, { passive: true });
addEventListener('touchcancel', () => { pointer.on = false; pointer.px = null; }, { passive: true });

// Text that overlaps the brain is drawn a second time in blue, clipped to the
// brain's screen outline. The copy follows the scramble effect through a MutationObserver.
function makeClone() {
  clone = greeting.cloneNode(true);
  clone.removeAttribute('id'); clone.classList.add('greeting-overlap'); clone.setAttribute('aria-hidden', 'true');
  clone.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
  greeting.after(clone);
  new MutationObserver(() => { cloneDirty = true; }).observe(greeting, { subtree: true, childList: true, characterData: true, attributes: true });
}

const v = new THREE.Vector3(), mvp = new THREE.Matrix4(), inverse = new THREE.Matrix4(), right = new THREE.Vector3(), up = new THREE.Vector3();
const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);

function render(now, dt) {
  if (!reducedMotion.matches) yaw += dt * .12;
  const e = flight;
  camera.position.z = baseZ - (baseZ - .3) * e;
  cloud.position.set(baseX * (1 - e), baseY * (1 - e), 0);
  cloud.rotation.set(.08, Math.sin(yaw) * .7 - .2, 0);
  material.opacity = .9 * fadeIn * (1 - Math.max(0, Math.min(1, (e - .8) / .2)));
  cloud.updateMatrixWorld();
  mvp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(cloud.matrixWorld);
  inverse.copy(cloud.matrixWorld).invert();
  right.set(1, 0, 0).transformDirection(inverse); up.set(0, 1, 0).transformDirection(inverse);
  const moving = pointer.on && now - pointer.t < 120 && e < .05;
  const radius = Math.max(60, Math.min(width, height) * .13), r2 = radius * radius;
  const push = moving ? .6 + pointer.speed / 25 : 0;
  pointer.speed *= .85;
  for (let i = 0; i < count; i++) {
    const k = i * 3;
    if (push) {
      v.set(position[k], position[k + 1], position[k + 2]).applyMatrix4(mvp);
      const dx = (v.x * .5 + .5) * width - pointer.x, dy = (-v.y * .5 + .5) * height - pointer.y, d2 = dx * dx + dy * dy;
      if (d2 < r2) {
        const d = Math.sqrt(d2) || 1, f = (1 - d / radius) * push * .0032, nx = dx / d, ny = -dy / d;
        velocity[k] += (right.x * nx + up.x * ny) * f;
        velocity[k + 1] += (right.y * nx + up.y * ny) * f;
        velocity[k + 2] += (right.z * nx + up.z * ny) * f + (Math.random() - .5) * f * .6;
        heat[i] = 1;
      }
    }
    let energy = 0;
    for (let a = 0; a < 3; a++) {
      velocity[k + a] = (velocity[k + a] - offset[k + a] * .045) * .88;
      offset[k + a] += velocity[k + a];
      position[k + a] = rest[k + a] + offset[k + a];
      energy += Math.abs(offset[k + a]);
    }
    heat[i] *= .985;
    const t = Math.min(1, Math.max(heat[i], energy * 30));
    colour[k] = REST.r + (accent[k] - REST.r) * t;
    colour[k + 1] = REST.g + (accent[k + 1] - REST.g) * t;
    colour[k + 2] = REST.b + (accent[k + 2] - REST.b) * t;
  }
  geometry.attributes.position.needsUpdate = true;
  geometry.attributes.color.needsUpdate = true;
  if (clone) {
    if (cloneDirty) { clone.innerHTML = greeting.innerHTML.replace(/ id="[^"]*"/g, ''); cloneDirty = false; }
    clone.style.opacity = greeting.style.opacity; clone.style.translate = greeting.style.translate;
    const canvasBox = canvas.getBoundingClientRect(), textBox = greeting.getBoundingClientRect();
    const ox = canvasBox.left - textBox.left, oy = canvasBox.top - textBox.top, points = [];
    for (let i = 0; i < count; i += 6) {
      const k = i * 3;
      v.set(position[k], position[k + 1], position[k + 2]).applyMatrix4(mvp);
      points.push([(v.x * .5 + .5) * width + ox, (-v.y * .5 + .5) * height + oy]);
    }
    points.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const lower = [], upper = [];
    for (const p of points) { while (lower.length > 1 && cross(lower.at(-2), lower.at(-1), p) <= 0) lower.pop(); lower.push(p); }
    for (let i = points.length - 1; i >= 0; i--) { const p = points[i]; while (upper.length > 1 && cross(upper.at(-2), upper.at(-1), p) <= 0) upper.pop(); upper.push(p); }
    const hull = lower.slice(0, -1).concat(upper.slice(0, -1));
    clone.style.clipPath = 'polygon(' + hull.map(p => p[0].toFixed(1) + 'px ' + p[1].toFixed(1) + 'px').join(',') + ')';
  }
  renderer.render(scene, camera);
  for (const listener of frameListeners) listener(canvas);
}

function loop(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  render(now, dt);
  frame = requestAnimationFrame(loop);
}

async function init() {
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); contextLost = true; sync(); });
    canvas.addEventListener('webglcontextrestored', () => { contextLost = false; sync(); });
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(32, 1, .1, 50);
    camera.position.set(0, 0, 5.2);
    stats.loadingProgress = .3;
    const { default: encoded } = await import('./assets/brain-points.js');
    const binary = atob(encoded), bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const quantized = new Int16Array(bytes.buffer);
    count = quantized.length / 3;
    rest = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      rest[i * 3] = quantized[i * 3] / 32767;
      rest[i * 3 + 1] = quantized[i * 3 + 2] / 32767;
      rest[i * 3 + 2] = quantized[i * 3 + 1] / 32767;
    }
    offset = new Float32Array(count * 3); velocity = new Float32Array(count * 3);
    position = new Float32Array(rest); colour = new Float32Array(count * 3);
    accent = new Float32Array(count * 3); heat = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const c = ACCENTS[(Math.random() * ACCENTS.length) | 0];
      accent.set([c.r, c.g, c.b], i * 3);
      colour.set([REST.r, REST.g, REST.b], i * 3);
    }
    geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colour, 3));
    const dot = document.createElement('canvas'); dot.width = dot.height = 64;
    const paint = dot.getContext('2d'); paint.fillStyle = '#fff'; paint.beginPath(); paint.arc(32, 32, 30, 0, Math.PI * 2); paint.fill();
    material = new THREE.PointsMaterial({ map: new THREE.CanvasTexture(dot), alphaTest: .4, size: .015, vertexColors: true,
      sizeAttenuation: true, transparent: true, opacity: .9, depthWrite: false });
    cloud = new THREE.Points(geometry, material);
    scene.add(cloud);
    new ResizeObserver(resize).observe(canvas);
    resize();
    makeClone();
    stats.loadingProgress = 1; stats.ready = true;
    status?.remove();
    render(performance.now(), 0);
    sync();
  } catch (error) {
    stats.errors.push(String(error));
    if (status) status.textContent = 'The brain model could not load. Please refresh.';
    throw error;
  }
}
export const pointcloudReady = init();
pointcloudReady.catch(() => {});

// The loader number fades while the brain fades in, then the greeting rises.
export function revealFromNumber(number, onText) {
  if (reducedMotion.matches) { onText(); return Promise.resolve(); }
  fadeIn = 0;
  const start = performance.now();
  return new Promise(resolve => {
    let textStarted = false;
    const step = now => {
      const t = Math.min(1, (now - start) / 1100);
      fadeIn = t * t * (3 - 2 * t);
      number.style.opacity = String(1 - Math.min(1, t * 2.5));
      if (!textStarted && t > .25) { textStarted = true; onText(); }
      if (t < 1) requestAnimationFrame(step); else resolve();
    };
    requestAnimationFrame(step);
  });
}
