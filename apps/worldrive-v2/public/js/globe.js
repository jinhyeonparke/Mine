// 3D 지구본 — 끌어서 360° 회전, 확대/축소, 나라 핀 선택
import * as THREE from '../vendor/three.module.min.js';

const D2R = Math.PI / 180;
const latLngToVec = (lat, lng) => new THREE.Vector3(
  Math.cos(lat * D2R) * Math.cos(lng * D2R), Math.sin(lat * D2R), -Math.cos(lat * D2R) * Math.sin(lng * D2R));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function createGlobe({ wrap, canvas, pinLayer, places, onSelect, onDeselect, onAnchor }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);

  const loader = new THREE.TextureLoader();
  const tex = (u, srgb) => { const t = loader.load(u); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(1, 96, 96),
    new THREE.MeshPhongMaterial({
      map: tex('img/earth/day.jpg', true), bumpMap: tex('img/earth/bump.jpg'), bumpScale: 0.035,
      specularMap: tex('img/earth/water.jpg'), specular: new THREE.Color(0x6688aa), shininess: 22,
    }));
  earth.rotation.order = 'XYZ';
  scene.add(earth);

  // 대기 빛
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(1.16, 64, 64), new THREE.ShaderMaterial({
    vertexShader: 'varying vec3 n; void main(){ n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'varying vec3 n; void main(){ float i = pow(0.72 - dot(n, vec3(0.,0.,1.)), 3.2); gl_FragColor = vec4(0.42,0.72,1.0,1.0) * i; }',
    blending: THREE.AdditiveBlending, side: THREE.BackSide, transparent: true, depthWrite: false,
  }));
  scene.add(atmo);
  const rim = new THREE.Mesh(new THREE.SphereGeometry(1.004, 64, 64), new THREE.ShaderMaterial({
    vertexShader: 'varying vec3 n; void main(){ n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'varying vec3 n; void main(){ float i = pow(1.0 - abs(dot(n, vec3(0.,0.,1.))), 2.6); gl_FragColor = vec4(0.5,0.78,1.0,1.0) * i * 0.9; }',
    blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
  }));
  scene.add(rim);

  // 별
  const starGeo = new THREE.BufferGeometry();
  const N = 1800, sp = new Float32Array(N * 3), sc = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const v = new THREE.Vector3().randomDirection().multiplyScalar(30 + Math.random() * 20);
    sp.set([v.x, v.y, v.z], i * 3);
    const b = 0.5 + Math.random() * 0.5, w = Math.random();
    sc.set([b, b * (0.85 + w * 0.15), b * (0.75 + (1 - w) * 0.25)], i * 3);
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(sc, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 1.7, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0.9 }));
  scene.add(stars);

  scene.add(new THREE.AmbientLight(0xffffff, 1.9));
  const sun = new THREE.DirectionalLight(0xfff3dd, 2.6); sun.position.set(-1.6, 1.4, 3); scene.add(sun);

  // 핀(HTML)
  const pins = places.map((p) => {
    const el = document.createElement('button');
    el.className = 'pin' + (p.polar ? ' polar' : ''); el.dataset.id = p.id;
    el.innerHTML = `<i></i><span>${p.name.split(' · ')[0].replace('(미국)', '').replace('(두바이)', '')}</span>`;
    el.addEventListener('click', (e) => { e.stopPropagation(); select(p.id); });
    pinLayer.appendChild(el);
    return { p, el, v: latLngToVec(p.lat, p.lng) };
  });

  // 상태
  let yaw = -90 * D2R - 127 * D2R, pitch = 28 * D2R, vy = 0, vp = 0;
  let dist = 4.1, distTarget = 4.1, shift = 0, shiftTarget = 0;
  let selected = null, tween = null, dragging = false, moved = 0, active = false, idleAt = 0, raf = 0;
  let W = 1, H = 1;
  const pointers = new Map(); let pinchStart = 0, pinchDist0 = 0;

  const isNarrow = () => W < 760;
  function resize() {
    W = wrap.clientWidth || 1; H = wrap.clientHeight || 1;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    const base = W / H < 0.8 ? 5.4 : W / H < 1.2 ? 4.6 : 4.1;
    maxDist = base + 1.6;
    if (!userZoomed) distTarget = base;
  }
  let minDist = 2.1, maxDist = 5.5, userZoomed = false;
  new ResizeObserver(resize).observe(wrap);

  function select(id, { silent } = {}) {
    const pin = pins.find((x) => x.p.id === id); if (!pin) return;
    selected = pin;
    pins.forEach((x) => x.el.classList.toggle('on', x === pin));
    const ty = -90 * D2R - pin.p.lng * D2R, tp = Math.max(-1.15, Math.min(1.15, pin.p.lat * D2R));
    let dy = (ty - yaw) % (2 * Math.PI); if (dy > Math.PI) dy -= 2 * Math.PI; if (dy < -Math.PI) dy += 2 * Math.PI;
    tween = { y0: yaw, p0: pitch, dy, dp: tp - pitch, t0: performance.now(), dur: 1100 };
    vy = vp = 0; shiftTarget = 1;
    if (!silent) onSelect?.(pin.p);
  }
  function deselect() {
    if (!selected) return;
    selected = null; shiftTarget = 0;
    pins.forEach((x) => x.el.classList.remove('on'));
    onDeselect?.();
  }

  // 조작
  wrap.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.pin')) return;
    pointers.set(e.pointerId, e); wrap.setPointerCapture(e.pointerId);
    dragging = true; moved = 0; tween = null; vy = vp = 0;
    if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinchStart = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); pinchDist0 = distTarget; }
  });
  wrap.addEventListener('pointermove', (e) => {
    const prev = pointers.get(e.pointerId); if (!prev) return;
    pointers.set(e.pointerId, e);
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      if (pinchStart) { distTarget = Math.max(minDist, Math.min(maxDist, pinchDist0 * pinchStart / d)); userZoomed = true; }
      moved += 10; return;
    }
    const dx = e.clientX - prev.clientX, dy = e.clientY - prev.clientY;
    moved += Math.abs(dx) + Math.abs(dy);
    const k = 0.0052 * (dist - 1) / 2.9 * (900 / Math.max(500, Math.min(W, H)));
    vy = dx * k; vp = dy * k;
    yaw += vy; pitch = Math.max(-1.35, Math.min(1.35, pitch + vp));
  });
  const up = (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId); if (pointers.size < 2) pinchStart = 0;
    if (pointers.size === 0) { dragging = false; idleAt = performance.now(); if (moved < 6) deselect(); }
  };
  wrap.addEventListener('pointerup', up); wrap.addEventListener('pointercancel', up);
  wrap.addEventListener('wheel', (e) => { e.preventDefault(); distTarget = Math.max(minDist, Math.min(maxDist, distTarget * (1 + e.deltaY * 0.0012))); userZoomed = true; }, { passive: false });

  const tmp = new THREE.Vector3(), camDir = new THREE.Vector3();
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (tween) {
      const t = Math.min(1, (now - tween.t0) / tween.dur), k = ease(t);
      yaw = tween.y0 + tween.dy * k; pitch = tween.p0 + tween.dp * k;
      if (t >= 1) tween = null;
    } else if (!dragging) {
      yaw += vy; pitch = Math.max(-1.35, Math.min(1.35, pitch + vp)); vy *= 0.94; vp *= 0.9;
      if (!selected && now - idleAt > 2500) yaw += 0.0009;
    }
    dist += (distTarget - dist) * 0.12; shift += (shiftTarget - shift) * 0.08;
    earth.rotation.set(pitch, yaw, 0);
    stars.rotation.set(pitch * 0.3, yaw * 0.3, 0);
    camera.position.set(0, 0, dist);
    if (isNarrow()) camera.setViewOffset(W, H, 0, H * 0.2 * shift, W, H);
    else camera.setViewOffset(W, H, W * 0.17 * shift, 0, W, H);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);

    earth.updateMatrixWorld();
    for (const pin of pins) {
      tmp.copy(pin.v).applyMatrix4(earth.matrixWorld);
      camDir.copy(camera.position).sub(tmp).normalize();
      const facing = tmp.clone().normalize().dot(camDir);
      const vis = facing > 0.12;
      tmp.project(camera);
      const x = (tmp.x * 0.5 + 0.5) * W, y = (-tmp.y * 0.5 + 0.5) * H;
      pin.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
      pin.el.style.opacity = vis ? Math.min(1, (facing - 0.12) * 6) : 0;
      pin.el.style.pointerEvents = vis ? 'auto' : 'none';
      pin.el.style.zIndex = pin === selected ? 5 : Math.round(facing * 3);
      if (pin === selected) onAnchor?.(x, y, vis, !!tween);
    }
  }

  resize();
  return {
    setActive(on) {
      if (on === active) return; active = on;
      if (on) { resize(); idleAt = performance.now(); raf = requestAnimationFrame(frame); } else cancelAnimationFrame(raf);
    },
    select, deselect,
    setVisited(ids) { pins.forEach((x) => x.el.classList.toggle('visited', ids.has(x.p.id))); },
  };
}
