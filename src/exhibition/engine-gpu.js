// The Three.js engine. The state of each particle lives in textures the graphics card
// updates on every frame (position + presence, velocity + heat).
// The research behind these choices is in docs/particles.md.
import * as THREE from 'three';
import { GPUComputationRenderer } from 'three/addons/misc/GPUComputationRenderer.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { MAX, createCast } from './cast.js';
import * as glsl from './shaders.js';

const STEP = 1 / 60,
  FOV = 50;
// One tint per chapter for the dark behind, taken from the card stocks of the rooms.
// Linear RGB, and very faint: the light belongs to the pieces.
const [CREAM, YELLOW, SALMON, BLUE, GREEN, MANILA] = [
  [0.021, 0.02, 0.018],
  [0.026, 0.02, 0.008],
  [0.028, 0.012, 0.008],
  [0.009, 0.016, 0.028],
  [0.009, 0.02, 0.012],
  [0.026, 0.017, 0.008],
];
const TINTS = [
  CREAM,
  YELLOW,
  MANILA,
  SALMON,
  GREEN,
  SALMON,
  BLUE,
  CREAM,
  GREEN,
  MANILA,
  BLUE,
  GREEN,
  MANILA,
  YELLOW,
  CREAM,
];
const VOID = [0.007, 0.007, 0.01];

export function create(canvas, view, root) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    powerPreference: 'high-performance',
    failIfMajorPerformanceCaveat: true,
  });
  // positions in pixels need 32 bits: with 16 the particles move in jumps
  if (!renderer.extensions.has('EXT_color_buffer_float')) {
    renderer.dispose();
    throw new Error('no 32-bit textures');
  }
  const phone = Math.min(innerWidth, innerHeight) < 700,
    SIDE = phone ? 112 : 208,
    N = SIDE * SIDE;

  // ---------- simulation ----------
  const gpu = new GPUComputationRenderer(SIDE, SIDE, renderer);
  const texture = () => {
    const t = new THREE.DataTexture(new Float32Array(N * 4), SIDE, SIDE, THREE.RGBAFormat, THREE.FloatType);
    t.needsUpdate = true;
    return t;
  };
  const cast = createCast(N),
    target = new THREE.DataTexture(cast.A, SIDE, SIDE, THREE.RGBAFormat, THREE.FloatType),
    pieces = new THREE.DataTexture(cast.T, MAX, 3, THREE.RGBAFormat, THREE.FloatType),
    seed = texture(),
    pos0 = gpu.createTexture(),
    vel0 = gpu.createTexture();
  for (let i = 0; i < N * 4; i++) seed.image.data[i] = Math.random();
  for (let i = 0; i < N; i++) {
    const z = -900 + Math.random() * 1300,
      a = (900 - z) / 900;
    pos0.image.data.set([(Math.random() - 0.5) * 1500 * a, (Math.random() - 0.5) * 1000 * a, z, 0], i * 4);
  }
  // uniforms shared by the simulation and the drawing
  const U = {
    uT: { value: 0 },
    uDt: { value: STEP },
    uScale: { value: 1 },
    uHand: { value: 0 }, // 1 when there really is a cursor on screen
    uX0: { value: 0 },
    uY0: { value: 0 },
    uD: { value: 900 },
    uTravel: { value: 0 },
    uGust: { value: 0 },
    uView: { value: new THREE.Vector2(1, 1) },
    uStretch: { value: new THREE.Vector2(1, 1) }, // for one step, when the screen changes size
    uMouse: { value: new THREE.Vector3(0, 0, 130) },
    uRipple: { value: new THREE.Vector4(0, 0, 0, 0) },
    tTarget: { value: target },
    tPieces: { value: pieces },
    tSeed: { value: seed },
  };
  const vVel = gpu.addVariable('tVel', glsl.velocity, vel0),
    vPos = gpu.addVariable('tPos', glsl.position, pos0);
  for (const v of [vVel, vPos]) {
    gpu.setVariableDependencies(v, [vVel, vPos]);
    Object.assign(v.material.uniforms, U);
  }
  const error = gpu.init();
  if (error) throw new Error(error);

  // ---------- drawing ----------
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(FOV, 1, 5, 6000);
  const geo = new THREE.BufferGeometry(),
    ref = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) ref.set([((i % SIDE) + 0.5) / SIDE, (((i / SIDE) | 0) + 0.5) / SIDE], i * 2);
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  geo.setAttribute('ref', new THREE.BufferAttribute(ref, 2));
  const mat = new THREE.ShaderMaterial({
    vertexShader: glsl.vertex,
    fragmentShader: glsl.fragment,
    uniforms: {
      ...U,
      tPos: { value: null },
      tVel: { value: null },
      uDpr: { value: 1 },
      uQuiet: { value: new THREE.Vector4() },
      uHush: { value: 0 },
      uDust: { value: phone ? 0.055 : 0.048 },
    },
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    depthTest: false,
    depthWrite: false,
    transparent: true,
  });
  const cloud = new THREE.Points(geo, mat);
  cloud.frustumCulled = false;
  const backdrop = new THREE.Mesh(
    new THREE.BufferGeometry().setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3),
    ),
    new THREE.ShaderMaterial({
      vertexShader: glsl.backdropV,
      fragmentShader: glsl.backdropF,
      uniforms: {
        uT: U.uT,
        uView: U.uView,
        uEye: { value: new THREE.Vector2() },
        uColorA: { value: new THREE.Vector3(...TINTS[0]) },
        uColorB: { value: new THREE.Vector3(...VOID) },
      },
      depthTest: false,
      depthWrite: false,
    }),
  );
  backdrop.frustumCulled = false;
  backdrop.renderOrder = -1;
  // threads between neighbouring particles; the pairs come from the cast
  const MAXL = Math.floor(N / 5) * 2,
    threads = new THREE.BufferGeometry(),
    aRef = new THREE.BufferAttribute(new Float32Array(MAXL * 2), 2),
    aPair = new THREE.BufferAttribute(new Float32Array(MAXL * 2), 2);
  threads.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAXL * 3), 3));
  threads.setAttribute('ref', aRef);
  threads.setAttribute('pair', aPair);
  threads.setDrawRange(0, 0);
  const threadMat = new THREE.ShaderMaterial({
    vertexShader: glsl.threadV,
    fragmentShader: glsl.threadF,
    uniforms: { ...U, tPos: mat.uniforms.tPos, tVel: mat.uniforms.tVel },
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    depthTest: false,
    depthWrite: false,
    transparent: true,
  });
  const web = new THREE.LineSegments(threads, threadMat);
  web.frustumCulled = false;
  function weave() {
    const f = cast.links,
      n = Math.min(f.length, MAXL),
      uv = (a, i, p) => a.setXY(i, ref[p * 2], ref[p * 2 + 1]);
    for (let i = 0; i < n; i++) {
      uv(aRef, i, f[i]);
      uv(aPair, i, f[i ^ 1]);
    }
    aRef.needsUpdate = aPair.needsUpdate = true;
    threads.setDrawRange(0, n);
    cast.linksChanged = false;
  }
  scene.add(backdrop, web, cloud);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(
    new THREE.Vector2(Math.max(256, innerWidth * 0.5), Math.max(256, innerHeight * 0.5)),
    0.24,
    0,
    0.48,
  ); // strength, radius, threshold
  // the glow stays close to what shines. The two widest blurs lit half the screen, like the
  // backlight of a cheap monitor
  bloom.compositeMaterial.uniforms.bloomFactors.value = [1, 0.75, 0.4, 0.08, 0];
  composer.addPass(bloom);
  const develop = new ShaderPass(glsl.developing);
  composer.addPass(develop);

  // ---------- gestures ----------
  let travel = null,
    wave = null,
    mood = TINTS[0];
  const gust = (f) => (U.uGust.value += f * 34);
  const ripple = (x, y, force = 1) => {
    wave = 0;
    U.uRipple.value.set(U.uX0.value + x * view.scale, U.uY0.value - y * view.scale, 0, 2600 * force);
  };
  const flyThrough = (ms = 1800) => (travel = { t: 0, dur: ms / 1000 });
  const tint = (i) => (mood = TINTS[i % TINTS.length]);
  const mouse = { x: 0, y: 0, inside: false },
    eye = new THREE.Vector2();
  root.addEventListener('pointermove', (e) => {
    mouse.x = e.clientX - view.W / 2;
    mouse.y = view.H / 2 - e.clientY;
    mouse.inside = true;
  });
  root.addEventListener('pointerleave', () => (mouse.inside = false));
  root.addEventListener('pointerup', (e) => {
    if (e.pointerType == 'touch') mouse.inside = false;
  });

  function advance(dt) {
    const t = (U.uT.value += dt);
    U.uDt.value = dt;
    U.uY0.value = view.H / 2 - view.cy; // compose.js slides the stage
    cast.advance(dt, dt * view.pace);
    cast.write(view.scale);
    pieces.needsUpdate = true;
    if (cast.changed) {
      target.needsUpdate = true;
      cast.changed = false;
    }
    if (cast.linksChanged) weave();
    // the ring chases the cursor slowly; without one it wanders and breathes
    U.uHand.value = mouse.inside ? 1 : 0;
    const r = U.uMouse.value,
      toX = mouse.inside ? mouse.x : Math.sin(t * 0.23) * view.W * 0.34,
      toY = mouse.inside ? mouse.y : Math.sin(t * 0.31 + 1) * view.H * 0.3,
      k = 1 - Math.exp(-dt * (mouse.inside ? 5 : 0.8));
    r.x += (toX - r.x) * k;
    r.y += (toY - r.y) * k;
    r.z = 125 + Math.sin(t) * 16 + Math.cos(t * 3) * 8;
    if (travel) {
      travel.t += dt * view.pace;
      const p = Math.min(1, travel.t / travel.dur);
      U.uTravel.value = Math.sin(Math.PI * p ** 0.8) ** 2 * 2100;
      if (p >= 1) {
        travel = null;
        U.uTravel.value = 0;
      }
    }
    if (wave !== null) {
      wave += dt;
      U.uRipple.value.z = wave * 620;
      U.uRipple.value.w *= Math.exp(-dt * 1.7);
      if (wave > 1.8) {
        wave = null;
        U.uRipple.value.w = 0;
      }
    }
    gpu.compute();
    U.uStretch.value.set(1, 1);
    U.uGust.value = 0;
  }
  function draw(dt) {
    const q = 1 - Math.exp(-dt * 2.5);
    eye.x += ((mouse.inside ? mouse.x / view.W : 0) - eye.x) * q;
    eye.y += ((mouse.inside ? mouse.y / view.H : 0) - eye.y) * q;
    const D = U.uD.value,
      y0 = U.uY0.value;
    // the camera orbits the centre of the shape, whose plane hardly moves
    camera.position.set(eye.x * D * 0.09, eye.y * D * 0.07, D);
    camera.lookAt(0, y0 * (1 - Math.cos(eye.y * 0.07)), 0);
    backdrop.material.uniforms.uEye.value.copy(eye);
    const m = 1 - Math.exp(-dt * 0.9);
    for (const [u, c] of [
      ['uColorA', mood],
      ['uColorB', VOID],
    ]) {
      const v = backdrop.material.uniforms[u].value;
      v.set(v.x + (c[0] - v.x) * m, v.y + (c[1] - v.y) * m, v.z + (c[2] - v.z) * m);
    }
    const { quiet } = view,
      hush = mat.uniforms.uHush;
    if (quiet) {
      const [l, t, r, b] = quiet;
      mat.uniforms.uQuiet.value.set(
        (l + r) / 2 + view.cx - view.W / 2,
        view.H / 2 - view.cy - (t + b) / 2,
        (r - l) / 2,
        (b - t) / 2,
      );
    }
    hush.value += ((quiet ? 0.92 : 0) - hush.value) * (1 - Math.exp(-dt * 2));
    mat.uniforms.tPos.value = gpu.getCurrentRenderTarget(vPos).texture;
    mat.uniforms.tVel.value = gpu.getCurrentRenderTarget(vVel).texture;
    develop.uniforms.uTravel.value = U.uTravel.value / 2100;
    develop.uniforms.uAspect.value = camera.aspect;
    develop.uniforms.uT.value = U.uT.value;
    composer.render(dt);
  }

  // ---------- pace and quality ----------
  let running = false,
    frame = 0,
    before = 0,
    rest = 0,
    level = 0,
    sum = 0,
    count = 0;
  // if the machine can't keep up, lower the resolution first and the amount of light later
  function watch(dt) {
    if (dt > 0.2) return;
    sum += dt;
    if (++count < 90) return;
    const mean = sum / count;
    sum = count = 0;
    if (mean < 0.024 || level > 2) return;
    level++;
    if (level == 3) geo.setDrawRange(0, N >> 1);
    measure();
  }
  function loop(now) {
    if (!running) return;
    const dt = Math.min(0.1, (now - before) / 1000 || STEP);
    watch((now - before) / 1000);
    before = now;
    for (rest += dt; rest >= STEP; rest -= STEP) advance(STEP);
    draw(dt);
    view.onFrame?.();
    frame = requestAnimationFrame(loop);
  }
  function measure() {
    const { W, H, scale } = view;
    if (!W || !H) return;
    const dpr = Math.min(devicePixelRatio || 1, [2, 1.5, 1, 0.8][level]);
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    composer.setPixelRatio(dpr);
    composer.setSize(W, H);
    bloom.resolution.set(Math.max(256, W * dpr * 0.5), Math.max(256, H * dpr * 0.5));
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    U.uD.value = H / 2 / Math.tan((FOV * Math.PI) / 360);
    U.uX0.value = view.cx - W / 2;
    U.uY0.value = H / 2 - view.cy;
    U.uScale.value = scale;
    const old = U.uView.value;
    if (old.x > 1) U.uStretch.value.multiply(new THREE.Vector2(W / old.x, H / old.y));
    old.set(W, H);
    mat.uniforms.uDpr.value = dpr;
  }
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());

  if (import.meta.env.DEV)
    window.__engine = {
      renderer,
      N,
      level: () => level,
      jump(s) {
        for (let i = 0; i < s * 60; i++) advance(STEP);
        draw(s);
        view.onFrame?.();
      },
    };
  return {
    cast,
    gust,
    ripple,
    flyThrough,
    tint,
    measure,
    wake() {
      running = true;
      cast.clear();
      before = performance.now();
      frame = requestAnimationFrame(loop);
    },
    shut() {
      running = false;
      cancelAnimationFrame(frame);
    },
  };
}
