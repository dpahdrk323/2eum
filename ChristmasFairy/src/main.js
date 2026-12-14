const canvas = document.querySelector('#art');
const ctx = canvas.getContext('2d');
const video = document.querySelector('#camera');
const preview = document.querySelector('#preview');
const previewOverlay = document.querySelector('#previewOverlay');
const previewCtx = previewOverlay.getContext('2d');
const status = document.querySelector('#status');
const names = [
  'bg_extended', 'cat_body', 'cat_head', 'cat_hat',
  'cat_eyes_open', 'cat_eyes_half', 'cat_eyes_closed', 'reindeer_body',
  'reindeer_head', 'reindeer_antlers', 'reindeer_scarf', 'reindeer_eyes_open',
  'reindeer_eyes_half', 'reindeer_eyes_closed',
];
const images = {};
const actors = {
  cat: { blink: 0, target: 0, trackingBlink: false, demo: 0, next: 8, bodyAngle: 0, headAngle: 0, trimAngle: 0, trimVelocity: 0, targetBodyAngle: 0, targetHeadAngle: 0 },
  rudolph: { blink: 0, target: 0, trackingBlink: false, demo: 0, next: 7, bodyAngle: 0, headAngle: 0, scarfAngle: 0, scarfVelocity: 0, scarfShift: 0, scarfShiftVelocity: 0, trimAngle: 0, trimVelocity: 0, targetBodyAngle: 0, targetHeadAngle: 0, targetScarfAngle: 0, targetScarfShift: 0 },
};
let width = 1600;
let height = 1868;
let landmarker = null;
let threshold = 0.48;
let autoBlink = true;
let cameraEnabled = true;
let trackingOverlayEnabled = true;
let cameraSessionId = 0;
let trackFrameId = 0;
let ambientPhase = 0;
let ambientFreq = 0.2;
let ambientAmp = 0.12;
let lastDetection = 0;
let previousFrameTime = 0;
let frameDelta = 1 / 60;
let backgroundWidth = 0;
let backgroundHeight = 0;

function loadImage(name) {
  const tryPath = (path) => new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = path;
  });
  return tryPath(`dist/layers/${name}.png`).then((image) => (
    image || tryPath(`layers/${name}.png`)
  ));
}

const eyeLayerNames = new Set([
  'cat_eyes_open', 'cat_eyes_half', 'cat_eyes_closed',
  'reindeer_eyes_open', 'reindeer_eyes_half', 'reindeer_eyes_closed',
]);

function applyEyeTexture(source) {
  const textured = document.createElement('canvas');
  textured.width = source.naturalWidth;
  textured.height = source.naturalHeight;
  const eyeContext = textured.getContext('2d', { willReadFrequently: true });
  eyeContext.drawImage(source, 0, 0);
  const imageData = eyeContext.getImageData(0, 0, textured.width, textured.height);
  for (let y = 0; y < textured.height; y += 1) {
    for (let x = 0; x < textured.width; x += 1) {
      const i = (y * textured.width + x) * 4;
      if (imageData.data[i + 3] === 0) continue;
      const grain = Math.round(2 * Math.sin(x * 0.11 + y * 0.07) * Math.sin(x * 0.027 - y * 0.04));
      imageData.data[i] = Math.max(0, Math.min(255, imageData.data[i] + grain));
      imageData.data[i + 1] = Math.max(0, Math.min(255, imageData.data[i + 1] + grain));
      imageData.data[i + 2] = Math.max(0, Math.min(255, imageData.data[i + 2] + grain));
    }
  }
  eyeContext.putImageData(imageData, 0, 0);
  return textured;
}

// Load illustration layers asynchronously so the stage, snow, and idle sway
// appear immediately even if camera or MediaPipe CDN is unavailable or slow.
Promise.all(names.map(async (name) => {
  const image = await loadImage(name);
  if (!image) return;
  if (name === 'cat_body') {
    width = image.naturalWidth;
    height = image.naturalHeight;
  }
  images[name] = eyeLayerNames.has(name) ? applyEyeTexture(image) : image;
})).then(() => {
  const missingLayers = names.filter((name) => !images[name]);
  if (missingLayers.length) {
    console.error('레이어 파일을 읽지 못했습니다:', missingLayers);
    status.textContent = `레이어 파일을 찾지 못했습니다 · ${missingLayers.join(', ')}`;
    status.dataset.state = 'error';
  }
});

function resize() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = innerWidth * dpr;
  canvas.height = innerHeight * dpr;
  canvas.style.width = `${innerWidth}px`;
  canvas.style.height = `${innerHeight}px`;
}
addEventListener('resize', resize);
resize();

function drawImage(name, alpha = 1) {
  const image = images[name];
  if (!image) return;
  ctx.globalAlpha = alpha;
  ctx.drawImage(image, 0, 0, width, height);
  ctx.globalAlpha = 1;
}

const flakes = Array.from({ length: 140 }, () => ({
  x: Math.random(), y: Math.random(), r: 0.7 + Math.random() * 2.4,
  v: (0.012 + Math.random() * 0.04) / 4, p: Math.random() * 7, depth: Math.random(),
}));

function drawSnow(time, near, fullScreen = false) {
  const max = Number(document.querySelector('#snow').value);
  const size = Number(document.querySelector('#snowSize').value);
  const intensity = Number(document.querySelector('#sway').value);
  ctx.save();
  for (let i = 0; i < max; i += 1) {
    const flake = flakes[i];
    if ((flake.depth > 0.5) !== near) continue;
    const y = (flake.y + time * flake.v * 0.025) % 1;
    const x = (flake.x + Math.sin(time * 0.0007 + flake.p + y * 8) * 0.008 * intensity + 1) % 1;
    ctx.globalAlpha = 0.25 + flake.depth * 0.55;
    const areaWidth = fullScreen ? canvas.width : width;
    const areaHeight = fullScreen ? canvas.height : height;
    drawPaintedFlake(
      x * areaWidth,
      y * areaHeight,
      flake.r * (near ? 4 : 3) * size,
      flake.p,
    );
  }
  ctx.restore();
}

// Soft, uneven brush dabs echo the hand-painted white areas in the source
// illustration. The small deterministic pigment gaps keep the flakes from
// reading as uniform UI dots while avoiding edits to the supplied artwork.
function drawPaintedFlake(x, y, radius, seed) {
  const points = 14;
  const start = seed * 0.37;
  ctx.beginPath();
  for (let i = 0; i < points; i += 1) {
    const angle = start + (i / points) * Math.PI * 2;
    const wobble = 0.82 + 0.13 * Math.sin(i * 2.17 + seed) + 0.06 * Math.cos(i * 3.71 - seed);
    const px = x + Math.cos(angle) * radius * wobble;
    const py = y + Math.sin(angle) * radius * wobble * (0.88 + 0.12 * Math.sin(seed));
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = '#fffef4';
  ctx.fill();

  // A few faint, irregular pigment flecks add the paper-and-paint texture.
  ctx.save();
  ctx.globalAlpha *= 0.16;
  ctx.fillStyle = '#e5dfa8';
  for (let i = 0; i < 3; i += 1) {
    const angle = seed + i * 2.4;
    const distance = radius * (0.18 + 0.38 * (((Math.sin(seed * 7 + i * 5) + 1) / 2)));
    const dab = radius * (0.07 + 0.04 * ((Math.cos(seed * 3 + i * 4) + 1) / 2));
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(angle) * distance, y + Math.sin(angle) * distance, dab, dab * 0.62, angle, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawEyeLayer(name, alpha, actor) {
  if (alpha <= 0) return;
  drawImage(name, alpha);
}

function drawBlink(actor) {
  const blink = actors[actor].blink;
  const prefix = actor === 'rudolph' ? 'reindeer' : 'cat';
  if (!images[`${prefix}_eyes_open`]) return;
  const smooth = (value) => { const t = Math.max(0, Math.min(1, value)); return t * t * (3 - 2 * t); };
  const toHalf = smooth(blink / 0.42);
  const toClosed = smooth((blink - 0.52) / 0.30);
  drawEyeLayer(`${prefix}_eyes_open`, 1 - toHalf, actor);
  drawEyeLayer(`${prefix}_eyes_half`, toHalf * (1 - toClosed), actor);
  drawEyeLayer(`${prefix}_eyes_closed`, toClosed, actor);
}

function render(time) {
  frameDelta = previousFrameTime ? Math.min((time - previousFrameTime) / 1000, 0.05) : 1 / 60;
  previousFrameTime = time;
  ambientPhase += frameDelta * ambientFreq * Math.PI * 2;
  const scale = Math.min(canvas.width / width, canvas.height / height);
  const ox = (canvas.width - width * scale) / 2;
  const oy = (canvas.height - height * scale) / 2;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#eae898';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (images.bg_extended) {
    // Keep the largest background size reached so far. A smaller window crops
    // the centered image; a larger window grows it to the new viewport size.
    backgroundWidth = Math.max(backgroundWidth, canvas.width);
    backgroundHeight = Math.max(backgroundHeight, canvas.height);
    ctx.globalAlpha = 1;
    ctx.drawImage(
      images.bg_extended,
      (canvas.width - backgroundWidth) / 2,
      (canvas.height - backgroundHeight) / 2,
      backgroundWidth,
      backgroundHeight,
    );
  }
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
  // Keep the original figure size. On portrait screens, move the registered
  // foreground down by the letterboxed space below the artwork, then add a
  // proportional bottom bleed so body rotation cannot expose the cut edge.
  const portrait = canvas.height > canvas.width;
  const portraitBottomBleed = height * 0.06;
  const portraitShift = portrait
    ? Math.max(0, (canvas.height - (oy + height * scale)) / scale) + portraitBottomBleed
    : 0;
  ctx.save();
  ctx.translate(0, portrait ? portraitShift : 38);
  drawActor('rudolph', time);
  drawActor('cat', time);
  ctx.restore();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  drawSnow(time, false, true);
  drawSnow(time, true, true);

  const blinkDuration = Number(document.querySelector('#blinkDuration').value);
  const blinkStep = frameDelta / blinkDuration;
  for (const actor of Object.values(actors)) {
    const blinkDifference = actor.target - actor.blink;
    actor.blink = Math.abs(blinkDifference) <= blinkStep
      ? actor.target
      : actor.blink + Math.sign(blinkDifference) * blinkStep;
    if (actor.demo > 0) {
      actor.target = Math.max(actor.target, actor.demo);
      actor.demo -= 0.025;
      if (actor.demo <= 0) actor.target = 0;
    }
    if (autoBlink && time / 1000 > actor.next && actor.target < 0.03) {
      actor.target = 1;
      actor.next = time / 1000 + 8 + Math.random() * 2;
      actor.autoUntil = time + blinkDuration * 1000 + 100;
    }
    if (actor.autoUntil && time > actor.autoUntil) {
      actor.target = 0;
      actor.autoUntil = 0;
    }
  }
  requestAnimationFrame(render);
}

const DEG_TO_RAD = Math.PI / 180;
const AMBIENT_WAVE = (t, freqA, phaseA, freqB, phaseB) => (
  0.7 * Math.sin(t * freqA + phaseA) + 0.3 * Math.sin(t * freqB + phaseB)
);

function getAmbientOffsets(actorName) {
  if (ambientAmp <= 0) {
    return { bodyAngle: 0, headAngle: 0, trimAngle: 0, scarfAngle: 0, scarfShift: 0 };
  }
  const phase = ambientPhase;
  // LFO-controlled baseline sway scaled relative to the face-tracking limits.
  if (actorName === 'cat') {
    return {
      bodyAngle: AMBIENT_WAVE(phase, 0.85, 0.4, 1.45, 1.9) * (3 * DEG_TO_RAD * ambientAmp),
      headAngle: AMBIENT_WAVE(phase, 1.05, 1.5, 1.7, 0.2) * (3 * DEG_TO_RAD * ambientAmp),
      trimAngle: AMBIENT_WAVE(phase, 1.25, 2.6, 1.95, 1.1) * (2.2 * DEG_TO_RAD * ambientAmp),
      scarfAngle: 0,
      scarfShift: 0,
    };
  }
  return {
    bodyAngle: AMBIENT_WAVE(phase, 0.78, 2.1, 1.35, 0.6) * (3 * DEG_TO_RAD * ambientAmp),
    headAngle: AMBIENT_WAVE(phase, 0.98, 3.4, 1.6, 2.3) * (3 * DEG_TO_RAD * ambientAmp),
    trimAngle: AMBIENT_WAVE(phase, 1.2, 4.1, 1.9, 0.5) * (1.7 * DEG_TO_RAD * ambientAmp),
    scarfAngle: AMBIENT_WAVE(phase, 1.15, 0.9, 1.85, 2.8) * (3.5 * DEG_TO_RAD * ambientAmp),
    scarfShift: AMBIENT_WAVE(phase, 1.15, 0.9, 1.85, 2.8) * (4 * ambientAmp),
  };
}

function drawActor(actorName, time) {
  const actor = actors[actorName];
  const ambient = getAmbientOffsets(actorName);
  actor.bodyAngle += ((actor.targetBodyAngle + ambient.bodyAngle) - actor.bodyAngle) * 0.1;
  actor.headAngle += ((actor.targetHeadAngle + ambient.headAngle) - actor.headAngle) * 0.08;
  const trimLimit = (actorName === 'cat' ? 2.2 : 1.7) * DEG_TO_RAD;
  const trimResponse = actorName === 'cat' ? 0.7 : 0.65;
  const trim = spring(actor.trimAngle, actor.trimVelocity, actor.headAngle * trimResponse + ambient.trimAngle, frameDelta, 42, 8, -trimLimit, trimLimit);
  actor.trimAngle = trim.position;
  actor.trimVelocity = trim.velocity;
  const pivot = actorName === 'cat' ? { x: 1120, y: 1280 } : { x: 420, y: 1280 };
  ctx.save();
  ctx.translate(pivot.x, pivot.y);
  ctx.rotate(actor.bodyAngle);
  ctx.translate(-pivot.x, -pivot.y);
  if (actorName === 'cat') {
    drawImage('cat_body');
    rotateHead(actor.headAngle, { x: 1120, y: 730 }, () => {
    drawImage('cat_head');
    rotateHead(actor.trimAngle, { x: 1120, y: 525 }, () => drawImage('cat_hat'));
    drawBlink('cat', time);
    });
  } else {
    const scarf = spring(actor.scarfAngle, actor.scarfVelocity, actor.targetScarfAngle + ambient.scarfAngle, frameDelta, 44, 10, -3.5 * DEG_TO_RAD, 3.5 * DEG_TO_RAD);
    actor.scarfAngle = scarf.position;
    actor.scarfVelocity = scarf.velocity;
    const scarfShift = spring(actor.scarfShift, actor.scarfShiftVelocity, actor.targetScarfShift + ambient.scarfShift, frameDelta, 40, 10, -4, 4);
    actor.scarfShift = scarfShift.position;
    actor.scarfShiftVelocity = scarfShift.velocity;
    drawImage('reindeer_body');
    ctx.save();
    ctx.translate(actor.scarfShift, 0);
    rotateHead(actor.scarfAngle, { x: 440, y: 960 }, () => drawImage('reindeer_scarf'));
    ctx.restore();
    rotateHead(actor.headAngle, { x: 440, y: 730 }, () => {
    drawImage('reindeer_head');
    drawBlink('rudolph', time);
    rotateHead(actor.trimAngle, { x: 440, y: 535 }, () => drawImage('reindeer_antlers'));
    });
  }
  ctx.restore();
}

function spring(position, velocity, target, delta, stiffness, damping, min, max) {
  const acceleration = (target - position) * stiffness - velocity * damping;
  velocity += acceleration * delta;
  position += velocity * delta;
  if (position < min) return { position: min, velocity: Math.max(0, velocity) };
  if (position > max) return { position: max, velocity: Math.min(0, velocity) };
  return { position, velocity };
}

function rotateHead(angle, pivot, draw) {
  ctx.save();
  ctx.translate(pivot.x, pivot.y);
  ctx.rotate(angle);
  ctx.translate(-pivot.x, -pivot.y);
  draw();
  ctx.restore();
}
requestAnimationFrame(render);

const panel = document.querySelector('#panel');
function togglePanel() { panel.hidden = !panel.hidden; }
document.querySelector('#settings').onclick = togglePanel;
document.querySelector('#close').onclick = togglePanel;
const fullscreenButton = document.querySelector('#fullscreen');
fullscreenButton.onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.querySelector('#stage').requestFullscreen();
  } catch (error) {
    status.textContent = `전체 화면을 사용할 수 없어요 · ${error.message}`;
    status.dataset.state = 'error';
  }
};
document.addEventListener('fullscreenchange', () => {
  const active = Boolean(document.fullscreenElement);
  fullscreenButton.setAttribute('aria-label', active ? '전체 화면 해제' : '전체 화면');
  fullscreenButton.title = active ? '전체 화면 해제 (Esc)' : '전체 화면';
  if (active) panel.hidden = true;
  resize();
});
addEventListener('keydown', (event) => { if (event.key.toLowerCase() === 'h') togglePanel(); });
const settingFormatters = {
  threshold: (value) => `${Math.round(value * 100)}%`,
  blinkDuration: (value) => `${value.toFixed(2)} s`,
  snowSize: (value) => `${value.toFixed(2)}×`,
  snow: (value) => `${Math.round(value)}`,
  sway: (value) => `${value.toFixed(1)}×`,
  ambientFreq: (value) => `${value.toFixed(2)} Hz`,
  ambientAmp: (value) => `${Math.round(value)}%`,
};
for (const [id, format] of Object.entries(settingFormatters)) {
  const input = document.getElementById(id);
  const output = document.querySelector(`[data-value-for="${id}"]`);
  const update = () => { output.textContent = format(Number(input.value)); };
  input.addEventListener('input', update);
  update();
}
document.querySelector('#threshold').oninput = (event) => { threshold = Number(event.target.value); };
document.querySelector('#ambientFreq').oninput = (event) => { ambientFreq = Number(event.target.value); };
document.querySelector('#ambientAmp').oninput = (event) => { ambientAmp = Number(event.target.value) / 100; };
const cameraToggleButton = document.querySelector('#cameraToggle');
const trackingOverlayButton = document.querySelector('#trackingOverlayToggle');
function updateCameraButton() {
  cameraToggleButton.textContent = `카메라: ${cameraEnabled ? '켬' : '끔'}`;
}
function updateTrackingOverlayButton() {
  trackingOverlayButton.textContent = `트래킹 표시: ${trackingOverlayEnabled ? '켬' : '끔'}`;
}
function clearPreviewOverlay() {
  if (previewOverlay.width && previewOverlay.height) {
    previewCtx.clearRect(0, 0, previewOverlay.width, previewOverlay.height);
  }
}
cameraToggleButton.onclick = () => {
  if (cameraEnabled) stopCamera();
  else startCamera();
};
trackingOverlayButton.onclick = () => {
  trackingOverlayEnabled = !trackingOverlayEnabled;
  updateTrackingOverlayButton();
  if (!trackingOverlayEnabled) clearPreviewOverlay();
};
document.querySelector('#auto').onclick = (event) => {
  autoBlink = !autoBlink;
  event.currentTarget.textContent = `자발적 깜빡임: ${autoBlink ? '켬' : '끔'}`;
};
document.querySelectorAll('[data-demo]').forEach((button) => button.addEventListener('click', () => {
  const actor = actors[button.dataset.demo];
  actor.demo = 1;
  actor.target = 1;
  const duration = Number(document.querySelector('#blinkDuration').value);
  setTimeout(() => { actor.demo = 0; actor.target = 0; }, duration * 2000);
}));

function resetTrackingTargets() {
  for (const actor of Object.values(actors)) {
    actor.trackingBlink = false;
    actor.target = 0;
    actor.targetBodyAngle = 0;
    actor.targetHeadAngle = 0;
    actor.targetScarfAngle = 0;
    actor.targetScarfShift = 0;
  }
}

function stopCameraStream() {
  for (const element of [video, preview]) {
    const stream = element.srcObject;
    if (stream && typeof stream.getTracks === 'function') {
      stream.getTracks().forEach((trackItem) => trackItem.stop());
    }
    element.srcObject = null;
  }
}

function stopCamera({ updateStatus = true } = {}) {
  cameraEnabled = false;
  cameraSessionId += 1;
  if (trackFrameId) {
    cancelAnimationFrame(trackFrameId);
    trackFrameId = 0;
  }
  stopCameraStream();
  clearPreviewOverlay();
  resetTrackingTargets();
  updateCameraButton();
  if (updateStatus) {
    status.textContent = '카메라 꺼짐 · 자발적 움직임으로 실행 중';
    status.dataset.state = 'loading';
  }
}

function readableCameraError(error) {
  if (!navigator.mediaDevices?.getUserMedia) {
    return '카메라 연결 불가 · HTTPS 또는 localhost 주소에서 열어 주세요.';
  }
  if (error?.name === 'NotAllowedError' || error?.name === 'SecurityError') {
    return '카메라 권한이 거부됐어요 · 브라우저 주소창에서 권한을 허용해 주세요.';
  }
  if (error?.name === 'NotFoundError' || error?.name === 'DevicesNotFoundError') {
    return '사용 가능한 카메라를 찾지 못했어요 · 카메라 연결을 확인해 주세요.';
  }
  if (error?.name === 'NotReadableError' || error?.name === 'TrackStartError') {
    return '카메라를 열지 못했어요 · 다른 앱이 카메라를 사용 중인지 확인해 주세요.';
  }
  return `카메라 연결에 실패했어요 · ${error?.message || '브라우저 권한과 장치를 확인해 주세요.'}`;
}

async function startCamera() {
  const sessionId = ++cameraSessionId;
  cameraEnabled = true;
  updateCameraButton();
  if (!navigator.mediaDevices?.getUserMedia) {
    cameraEnabled = false;
    updateCameraButton();
    status.textContent = readableCameraError();
    status.dataset.state = 'error';
    return;
  }
  status.textContent = '카메라 권한을 기다리는 중…';
  status.dataset.state = 'loading';
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: 640, height: 480 }, audio: false,
    });
    if (sessionId !== cameraSessionId || !cameraEnabled) {
      stream.getTracks().forEach((trackItem) => trackItem.stop());
      return;
    }
    video.srcObject = stream;
    preview.srcObject = stream;
    await video.play();
    if (sessionId !== cameraSessionId || !cameraEnabled) {
      stopCameraStream();
      return;
    }
    status.textContent = '카메라 연결됨 · 관람객의 얼굴을 찾는 중';
    status.dataset.state = 'connected';
    if (!landmarker) {
      const mediapipeBase = new URL('vendor/mediapipe/', document.baseURI).href;
      const { FaceLandmarker, FilesetResolver } = await import(/* @vite-ignore */ `${mediapipeBase}vision_bundle.mjs`);
      const vision = await FilesetResolver.forVisionTasks(`${mediapipeBase}wasm`);
      const createdLandmarker = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: `${mediapipeBase}face_landmarker.task`,
          delegate: 'GPU',
        },
        runningMode: 'VIDEO', numFaces: 8, outputFaceBlendshapes: true,
      });
      if (sessionId !== cameraSessionId || !cameraEnabled) return;
      landmarker = createdLandmarker;
    }
    status.textContent = '카메라 연결됨 · 관람객의 깜빡임을 기다리는 중';
    track();
  } catch (error) {
    if (sessionId !== cameraSessionId) return;
    console.error('카메라 또는 얼굴 추적 초기화 실패:', error);
    cameraEnabled = false;
    updateCameraButton();
    status.textContent = readableCameraError(error);
    status.dataset.state = 'error';
  }
}

startCamera();

const LEFT_EYE_LOOP = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246];
const RIGHT_EYE_LOOP = [362, 382, 381, 380, 374, 373, 390, 249, 263, 466, 388, 387, 386, 385, 384, 398];

function drawEyeContour(landmarks, indices, toScreen, color) {
  previewCtx.beginPath();
  let started = false;
  for (const idx of indices) {
    const point = landmarks[idx];
    if (!point) continue;
    const pos = toScreen(point.x, point.y);
    if (!started) {
      previewCtx.moveTo(pos.x, pos.y);
      started = true;
    } else {
      previewCtx.lineTo(pos.x, pos.y);
    }
  }
  if (!started) return;
  previewCtx.closePath();
  previewCtx.strokeStyle = color;
  previewCtx.lineWidth = 1.3;
  previewCtx.stroke();
}

function drawPreviewOverlay(allFaces, activeCount) {
  if (!trackingOverlayEnabled || panel.hidden || !cameraEnabled) {
    clearPreviewOverlay();
    return;
  }
  const rect = previewOverlay.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const targetW = Math.round(rect.width * dpr);
  const targetH = Math.round(rect.height * dpr);
  if (previewOverlay.width !== targetW || previewOverlay.height !== targetH) {
    previewOverlay.width = targetW;
    previewOverlay.height = targetH;
  }
  previewCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  previewCtx.clearRect(0, 0, rect.width, rect.height);

  const videoW = video.videoWidth || 640;
  const videoH = video.videoHeight || 480;
  const scale = Math.max(rect.width / videoW, rect.height / videoH);
  const drawW = videoW * scale;
  const drawH = videoH * scale;
  const offsetX = (rect.width - drawW) / 2;
  const offsetY = (rect.height - drawH) / 2;
  const toScreen = (nx, ny) => ({
    x: offsetX + (1 - nx) * drawW,
    y: offsetY + ny * drawH,
  });

  for (const face of allFaces) {
    const topLeft = toScreen(face.box.x + face.box.w, face.box.y);
    const bottomRight = toScreen(face.box.x, face.box.y + face.box.h);
    const boxW = bottomRight.x - topLeft.x;
    const boxH = bottomRight.y - topLeft.y;
    const isActive = Boolean(face.side);
    const color = face.side === 'rudolph' ? '#d95f36' : (face.side === 'cat' ? '#2d7a4f' : 'rgba(255,255,255,0.65)');

    previewCtx.save();
    if (!isActive) previewCtx.setLineDash([4, 3]);
    previewCtx.strokeStyle = color;
    previewCtx.lineWidth = isActive ? 1.8 : 1;
    previewCtx.strokeRect(topLeft.x, topLeft.y, boxW, boxH);
    previewCtx.restore();

    if (isActive) {
      drawEyeContour(face.landmarks, LEFT_EYE_LOOP, toScreen, '#fff8c4');
      drawEyeContour(face.landmarks, RIGHT_EYE_LOOP, toScreen, '#fff8c4');
      const leftCorner = toScreen(face.landmarks[33].x, face.landmarks[33].y);
      const rightCorner = toScreen(face.landmarks[263].x, face.landmarks[263].y);
      previewCtx.beginPath();
      previewCtx.moveTo(leftCorner.x, leftCorner.y);
      previewCtx.lineTo(rightCorner.x, rightCorner.y);
      previewCtx.strokeStyle = 'rgba(255, 248, 196, 0.55)';
      previewCtx.lineWidth = 1;
      previewCtx.stroke();
      for (const corner of [leftCorner, rightCorner]) {
        previewCtx.beginPath();
        previewCtx.arc(corner.x, corner.y, 2.3, 0, Math.PI * 2);
        previewCtx.fillStyle = color;
        previewCtx.fill();
      }
    }

    const roleLabel = face.side === 'rudolph' ? '루돌프' : (face.side === 'cat' ? '고양이' : (face.box.h < 0.12 ? '작음' : '대기'));
    const blinkPct = Math.round(face.score * 100);
    const rollDeg = (face.roll * 180) / Math.PI;
    const sizePct = Math.round(face.box.h * 100);
    const line1 = `${roleLabel} · 눈 ${blinkPct}%${face.blinking ? ' (감김)' : ''}`;
    const line2 = `기울기 ${rollDeg >= 0 ? '+' : ''}${rollDeg.toFixed(1)}° · 크기 ${sizePct}%`;

    previewCtx.font = '600 10px "DM Sans", sans-serif';
    const textW = Math.max(previewCtx.measureText(line1).width, previewCtx.measureText(line2).width) + 10;
    const labelH = isActive ? 28 : 15;
    const labelX = Math.max(4, Math.min(rect.width - textW - 4, topLeft.x));
    const labelY = topLeft.y - labelH - 3 >= 20 ? topLeft.y - labelH - 3 : Math.min(rect.height - labelH - 4, bottomRight.y + 3);

    previewCtx.fillStyle = isActive ? 'rgba(32, 30, 20, 0.78)' : 'rgba(32, 30, 20, 0.58)';
    previewCtx.beginPath();
    previewCtx.roundRect(labelX, labelY, textW, labelH, 5);
    previewCtx.fill();

    previewCtx.fillStyle = face.blinking ? '#ffd97d' : '#fffef4';
    previewCtx.fillText(line1, labelX + 5, labelY + 11);
    if (isActive) {
      previewCtx.fillStyle = 'rgba(255, 254, 244, 0.85)';
      previewCtx.fillText(line2, labelX + 5, labelY + 23);
    }
  }

  const summary = `감지 ${allFaces.length}명 · 반영 ${activeCount}명 · 기준 ${Math.round(threshold * 100)}%`;
  previewCtx.font = '600 10px "DM Sans", sans-serif';
  const summaryW = previewCtx.measureText(summary).width + 12;
  previewCtx.fillStyle = 'rgba(255, 254, 244, 0.86)';
  previewCtx.beginPath();
  previewCtx.roundRect(6, 6, summaryW, 16, 99);
  previewCtx.fill();
  previewCtx.fillStyle = '#28271f';
  previewCtx.fillText(summary, 12, 17);
}

function track() {
  if (!cameraEnabled) {
    trackFrameId = 0;
    return;
  }
  if (!landmarker || video.readyState < 2) {
    trackFrameId = requestAnimationFrame(track);
    return;
  }
  const now = performance.now();
  if (now - lastDetection > 45) {
    lastDetection = now;
    const result = landmarker.detectForVideo(video, now);
    const allFaces = (result.faceLandmarks || []).map((landmarks, index) => {
      const xs = landmarks.map((point) => point.x);
      const ys = landmarks.map((point) => point.y);
      const box = {
        x: Math.min(...xs), y: Math.min(...ys),
        w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys),
      };
      let score = 0;
      for (const category of result.faceBlendshapes?.[index]?.categories || []) {
        if (category.categoryName === 'eyeBlinkLeft' || category.categoryName === 'eyeBlinkRight') {
          score = Math.max(score, category.score);
        }
      }
      const leftEye = landmarks[33];
      const rightEye = landmarks[263];
      const rawRoll = Math.atan2(rightEye.y - leftEye.y, rightEye.x - leftEye.x);
      // Damp small webcam/head-pose noise so the assembled illustration stays
      // close to its source. Total body + head rotation remains below 5°.
      const roll = Math.max(-Math.PI / 18, Math.min(Math.PI / 18, -rawRoll));
      return { landmarks, box, score, area: box.w * box.h, cx: 1 - (box.x + box.w / 2), roll, side: null, blinking: false };
    });
    const faces = allFaces
      .filter((face) => face.box.h >= 0.12)
      .sort((a, b) => b.area - a.area)
      .slice(0, 2)
      .sort((a, b) => a.cx - b.cx);

    const seenActors = new Set();
    for (const actor of Object.values(actors)) {
      actor.targetBodyAngle = 0;
      actor.targetHeadAngle = 0;
      actor.targetScarfAngle = 0;
      actor.targetScarfShift = 0;
    }
    faces.forEach((face, index) => {
      const side = faces.length === 1 ? (face.cx < 0.5 ? 'rudolph' : 'cat') : (index === 0 ? 'rudolph' : 'cat');
      face.side = side;
      seenActors.add(side);
      const halfThreshold = threshold * 0.45;
      const actor = actors[side];
      if (face.score >= threshold) actor.trackingBlink = true;
      else if (face.score <= threshold * 0.35) actor.trackingBlink = false;
      face.blinking = actor.trackingBlink;
      actor.target = actor.trackingBlink
        ? 1
        : Math.max(0, Math.min(0.72, ((face.score - halfThreshold) / (threshold - halfThreshold)) * 0.72));
      actors[side].targetBodyAngle = Math.max(-3 * Math.PI / 180, Math.min(3 * Math.PI / 180, face.roll * 0.3));
      actors[side].targetHeadAngle = Math.max(-3 * Math.PI / 180, Math.min(3 * Math.PI / 180, face.roll * 0.3));
      actors[side].targetScarfAngle = Math.max(-3.5 * Math.PI / 180, Math.min(3.5 * Math.PI / 180, face.roll * 0.35));
      actors[side].targetScarfShift = Math.max(-4, Math.min(4, (face.roll / (10 * Math.PI / 180)) * 4));
    });
    for (const [name, actor] of Object.entries(actors)) {
      if (!seenActors.has(name)) {
        actor.trackingBlink = false;
        actor.target = 0;
      }
    }
    drawPreviewOverlay(allFaces, faces.length);
    status.textContent = faces.length
      ? `카메라 연결됨 · 얼굴 ${faces.length}명 감지 · 깜빡임을 그림에 반영 중`
      : '카메라 연결됨 · 화면 앞에서 얼굴을 찾는 중';
  }
  trackFrameId = requestAnimationFrame(track);
}

