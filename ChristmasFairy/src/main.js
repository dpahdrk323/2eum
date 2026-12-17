const stage = document.querySelector('#stage');
const canvas = document.querySelector('#art');
const ctx = canvas.getContext('2d');
const video = document.querySelector('#camera');
const preview = document.querySelector('#preview');
const previewOverlay = document.querySelector('#previewOverlay');
const previewCtx = previewOverlay.getContext('2d');
const stageCamWrap = document.querySelector('#stageCamWrap');
const stageCam = document.querySelector('#stageCam');
const stageCamOverlay = document.querySelector('#stageCamOverlay');
const stageCamCtx = stageCamOverlay ? stageCamOverlay.getContext('2d') : null;
const visitorGuide = document.querySelector('#visitorGuide');
const guideMain = document.querySelector('#guideMain');
const guideSub = document.querySelector('#guideSub');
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
let minFaceSize = 0.12;
let cameraZoom = 1;
const detectCanvas = document.createElement('canvas');
const detectCtx = detectCanvas.getContext('2d');
let crowdGuardEnabled = true;
const CROWD_DWELL_MS = 480;
const CROWD_LOST_GRACE_MS = 650;
let trackedPersonSlots = [];
let nextPersonId = 1;
let autoBlink = true;
let cameraEnabled = true;
let trackingOverlayEnabled = true;
let stageCamEnabled = false;
let stageCamSize = 220;
const VALID_GUIDE_POSITIONS = ['top', 'bottom', 'off'];
let guidePosition = 'top';
let guideScale = 1;
let guideDuration = 5;
let lastFaceSeenAt = 0;
let activeTrackingStartedAt = 0;
let lastActiveCount = 0;
let lastActiveRoles = [];
const CAMERA_QUALITY_PRESETS = {
  '480p': { width: { ideal: 640 }, height: { ideal: 480 } },
  '720p': { width: { ideal: 1280 }, height: { ideal: 720 } },
  '1080p': { width: { ideal: 1920 }, height: { ideal: 1080 } },
  max: { width: { ideal: 4096 }, height: { ideal: 2160 } },
};
let cameraQuality = '1080p';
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
const OFFLINE_SETTINGS_STORAGE_KEY = 'christmasFairy.offlineSettings';
const VALID_ROTATIONS = [0, 90, 180, 270];
const isOfflineMode = (
  window.location.hostname === '127.0.0.1'
  || window.location.hostname === 'localhost'
  || window.location.protocol === 'file:'
);
let screenRotation = loadInitialRotation();

function normalizeRotation(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;
  const normalized = ((Math.round(numeric / 90) * 90) % 360 + 360) % 360;
  return VALID_ROTATIONS.includes(normalized) ? normalized : 0;
}

function loadInitialRotation() {
  const params = new URLSearchParams(window.location.search);
  const queryValue = params.get('rotate');
  if (queryValue !== null && queryValue !== '') {
    return normalizeRotation(queryValue);
  }
  return 0;
}

function getViewportSize() {
  const swapped = screenRotation === 90 || screenRotation === 270;
  return {
    viewW: swapped ? canvas.height : canvas.width,
    viewH: swapped ? canvas.width : canvas.height,
  };
}

function applyViewportTransform(viewW, viewH) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (screenRotation !== 0) {
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((screenRotation * Math.PI) / 180);
    ctx.translate(-viewW / 2, -viewH / 2);
  }
}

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

function drawSnow(time, near, fullScreen = false, areaW = canvas.width, areaH = canvas.height) {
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
    const areaWidth = fullScreen ? areaW : width;
    const areaHeight = fullScreen ? areaH : height;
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
  const { viewW, viewH } = getViewportSize();
  const scale = Math.min(viewW / width, viewH / height);
  const ox = (viewW - width * scale) / 2;
  const oy = (viewH - height * scale) / 2;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#eae898';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  applyViewportTransform(viewW, viewH);
  if (images.bg_extended) {
    // Keep the largest background size reached so far. A smaller window crops
    // the centered image; a larger window grows it to the new viewport size.
    backgroundWidth = Math.max(backgroundWidth, viewW);
    backgroundHeight = Math.max(backgroundHeight, viewH);
    ctx.globalAlpha = 1;
    ctx.drawImage(
      images.bg_extended,
      (viewW - backgroundWidth) / 2,
      (viewH - backgroundHeight) / 2,
      backgroundWidth,
      backgroundHeight,
    );
  }
  // Keep the original figure size. On portrait screens, move the registered
  // foreground down by the letterboxed space below the artwork, then add a
  // proportional bottom bleed so body rotation cannot expose the cut edge.
  const portrait = viewH > viewW;
  const portraitBottomBleed = height * 0.06;
  const portraitShift = portrait
    ? Math.max(0, (viewH - (oy + height * scale)) / scale) + portraitBottomBleed
    : 0;
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);
  ctx.translate(0, portrait ? portraitShift : 38);
  drawActor('rudolph', time);
  drawActor('cat', time);
  ctx.restore();
  applyViewportTransform(viewW, viewH);
  drawSnow(time, false, true, viewW, viewH);
  drawSnow(time, true, true, viewW, viewH);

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
const rotateQuickButton = document.querySelector('#rotateQuick');
const rotateButtons = Array.from(document.querySelectorAll('[data-rotate]'));
function updateRotationUI() {
  if (stage) stage.dataset.rotation = String(screenRotation);
  for (const button of rotateButtons) {
    const active = Number(button.dataset.rotate) === screenRotation;
    button.setAttribute('aria-pressed', String(active));
  }
  if (rotateQuickButton) {
    rotateQuickButton.title = `화면 회전 (R) · 현재 ${screenRotation}°`;
    rotateQuickButton.setAttribute('aria-label', `화면 90도 회전 (현재 ${screenRotation}도)`);
  }
}
function setScreenRotation(nextRotation) {
  screenRotation = normalizeRotation(nextRotation);
  backgroundWidth = 0;
  backgroundHeight = 0;
  updateRotationUI();
}
if (rotateQuickButton) {
  rotateQuickButton.onclick = () => setScreenRotation(screenRotation + 90);
}
for (const button of rotateButtons) {
  button.addEventListener('click', () => setScreenRotation(Number(button.dataset.rotate)));
}
updateRotationUI();

addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const key = event.key.toLowerCase();
  if (key === 'h') togglePanel();
  else if (key === 'r') setScreenRotation(screenRotation + 90);
});
const settingFormatters = {
  threshold: (value) => `${Math.round(value * 100)}%`,
  blinkDuration: (value) => `${value.toFixed(2)} s`,
  minFaceSize: (value) => `${Math.round(value * 100)}%`,
  cameraZoom: (value) => `${value.toFixed(1)}×`,
  snowSize: (value) => `${value.toFixed(2)}×`,
  snow: (value) => `${Math.round(value)}`,
  sway: (value) => `${value.toFixed(1)}×`,
  ambientFreq: (value) => `${value.toFixed(2)} Hz`,
  ambientAmp: (value) => `${Math.round(value)}%`,
  guideScale: (value) => `${Math.round(value * 100)}%`,
  guideDuration: (value) => (value <= 0 ? '계속' : `${Math.round(value)}초`),
  stageCamSize: (value) => `${Math.round(value)} px`,
};
for (const [id, format] of Object.entries(settingFormatters)) {
  const input = document.getElementById(id);
  const output = document.querySelector(`[data-value-for="${id}"]`);
  const update = () => { output.textContent = format(Number(input.value)); };
  input.addEventListener('input', update);
  update();
}
document.querySelector('#threshold').oninput = (event) => { threshold = Number(event.target.value); };
document.querySelector('#minFaceSize').oninput = (event) => { minFaceSize = Number(event.target.value); };
function updateCameraZoomUI() {
  if (stage) stage.style.setProperty('--cam-zoom', String(cameraZoom));
}
document.querySelector('#cameraZoom').oninput = (event) => {
  cameraZoom = Number(event.target.value);
  updateCameraZoomUI();
};
updateCameraZoomUI();
document.querySelector('#ambientFreq').oninput = (event) => { ambientFreq = Number(event.target.value); };
document.querySelector('#ambientAmp').oninput = (event) => { ambientAmp = Number(event.target.value) / 100; };
const crowdGuardButton = document.querySelector('#crowdGuardToggle');
function updateCrowdGuardButton() {
  if (!crowdGuardButton) return;
  crowdGuardButton.textContent = `지나감 방해 방지: ${crowdGuardEnabled ? '켬' : '끔'}`;
  crowdGuardButton.setAttribute('aria-pressed', String(crowdGuardEnabled));
}
if (crowdGuardButton) {
  crowdGuardButton.onclick = () => {
    crowdGuardEnabled = !crowdGuardEnabled;
    trackedPersonSlots = [];
    updateCrowdGuardButton();
  };
}
updateCrowdGuardButton();
const qualityButtons = Array.from(document.querySelectorAll('[data-quality]'));
const cameraResolutionInfo = document.querySelector('#cameraResolutionInfo');
function updateCameraQualityUI() {
  for (const button of qualityButtons) {
    const active = button.dataset.quality === cameraQuality;
    button.setAttribute('aria-pressed', String(active));
  }
}
function updateCameraResolutionInfo(text) {
  const w = video.videoWidth;
  const h = video.videoHeight;
  if (stageCamWrap && w && h) {
    stageCamWrap.style.setProperty('--stage-cam-ratio', `${w} / ${h}`);
  }
  if (!cameraResolutionInfo) return;
  if (typeof text === 'string') {
    cameraResolutionInfo.textContent = text;
    return;
  }
  cameraResolutionInfo.textContent = w && h ? `실제 ${w}×${h}` : '대기 중';
}
video.addEventListener('loadedmetadata', () => updateCameraResolutionInfo());
video.addEventListener('resize', () => updateCameraResolutionInfo());

const guideButtons = Array.from(document.querySelectorAll('[data-guide]'));
function updateGuidePositionUI() {
  if (stage) stage.dataset.guidePos = guidePosition;
  if (visitorGuide) visitorGuide.style.setProperty('--guide-scale', String(guideScale));
  for (const button of guideButtons) {
    const active = button.dataset.guide === guidePosition;
    button.setAttribute('aria-pressed', String(active));
  }
}
document.querySelector('#guideScale').oninput = (event) => {
  guideScale = Number(event.target.value);
  updateGuidePositionUI();
};
document.querySelector('#guideDuration').oninput = (event) => {
  guideDuration = Number(event.target.value);
  if (activeTrackingStartedAt > 0) activeTrackingStartedAt = performance.now();
  if (visitorGuide) visitorGuide.classList.remove('is-hidden');
};
for (const button of guideButtons) {
  button.addEventListener('click', () => {
    const nextPos = button.dataset.guide;
    if (!VALID_GUIDE_POSITIONS.includes(nextPos)) return;
    guidePosition = nextPos;
    updateGuidePositionUI();
  });
}
updateGuidePositionUI();

function updateVisitorGuide(activeFaces, allFaces = activeFaces, now = performance.now()) {
  if (!visitorGuide || !guideMain || !guideSub) return;
  if (!cameraEnabled) {
    visitorGuide.dataset.mode = 'idle';
    visitorGuide.classList.remove('is-hidden');
    guideMain.textContent = '크리스마스 요정과 함께하는 겨울';
    guideSub.textContent = '눈 내리는 겨울 풍경을 감상해 보세요';
    return;
  }

  const hasActive = activeFaces.length > 0;
  const hasPasserby = !hasActive && allFaces.length > 0;

  if (hasActive) {
    if (activeTrackingStartedAt === 0 || activeFaces.length > lastActiveCount) {
      activeTrackingStartedAt = now;
    }
    lastFaceSeenAt = now;
    lastActiveCount = activeFaces.length;
    lastActiveRoles = activeFaces.map((f) => f.side).filter(Boolean);
  } else if (hasPasserby) {
    // Visitor is too far for reliable blink detection: politely ask them to step closer
    activeTrackingStartedAt = 0;
    lastActiveCount = 0;
    visitorGuide.dataset.mode = 'idle';
    visitorGuide.classList.remove('is-hidden');
    guideMain.textContent = '조금 더 가까이 서 주세요';
    guideSub.textContent = '적당한 거리에서 루돌프와 고양이가 눈을 맞춰요';
    return;
  }

  const isRecentlyActive = hasActive || (lastFaceSeenAt > 0 && now - lastFaceSeenAt < 1400);
  if (isRecentlyActive) {
    visitorGuide.dataset.mode = 'active';
    guideMain.textContent = '눈을 깜빡이거나 고개를 갸웃해 보세요';
    const hasRudolph = lastActiveRoles.includes('rudolph');
    const hasCat = lastActiveRoles.includes('cat');
    if (hasRudolph && hasCat) {
      guideSub.textContent = '지금 루돌프와 고양이가 함께 반응하고 있어요';
    } else if (hasRudolph) {
      guideSub.textContent = '지금 루돌프가 관람객을 따라 반응하고 있어요';
    } else if (hasCat) {
      guideSub.textContent = '지금 고양이가 관람객을 따라 반응하고 있어요';
    } else {
      guideSub.textContent = '지금 작품이 관람객을 따라 반응하고 있어요';
    }
    const shouldAutoHide = guideDuration > 0 && activeTrackingStartedAt > 0 && (now - activeTrackingStartedAt) >= guideDuration * 1000;
    visitorGuide.classList.toggle('is-hidden', shouldAutoHide);
  } else {
    activeTrackingStartedAt = 0;
    lastActiveCount = 0;
    visitorGuide.dataset.mode = 'idle';
    visitorGuide.classList.remove('is-hidden');
    guideMain.textContent = '화면 앞에 서 보세요';
    guideSub.textContent = '루돌프와 고양이가 관람객의 눈을 따라 깜빡입니다';
  }
}
for (const button of qualityButtons) {
  button.addEventListener('click', () => {
    const nextQuality = button.dataset.quality;
    if (!CAMERA_QUALITY_PRESETS[nextQuality] || nextQuality === cameraQuality) return;
    cameraQuality = nextQuality;
    updateCameraQualityUI();
    if (cameraEnabled) {
      stopCameraStream();
      startCamera();
    }
  });
}
updateCameraQualityUI();

const stageCamToggleButton = document.querySelector('#stageCamToggle');
const cameraToggleButton = document.querySelector('#cameraToggle');
const trackingOverlayButton = document.querySelector('#trackingOverlayToggle');
function clearCanvasOverlay(targetCanvas, targetCtx) {
  if (targetCanvas && targetCtx && targetCanvas.width && targetCanvas.height) {
    targetCtx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
  }
}
function clearPreviewOverlay() {
  clearCanvasOverlay(previewOverlay, previewCtx);
  clearCanvasOverlay(stageCamOverlay, stageCamCtx);
}
function updateStageCamUI() {
  if (stageCamWrap) {
    stageCamWrap.style.setProperty('--stage-cam-w', `${stageCamSize}px`);
    stageCamWrap.hidden = !stageCamEnabled || !cameraEnabled;
    if (stageCamWrap.hidden) clearCanvasOverlay(stageCamOverlay, stageCamCtx);
  }
  if (stageCamToggleButton) {
    stageCamToggleButton.textContent = `좌상단 웹캠: ${stageCamEnabled ? '켬' : '끔'}`;
    stageCamToggleButton.setAttribute('aria-pressed', String(stageCamEnabled));
  }
}
document.querySelector('#stageCamSize').oninput = (event) => {
  stageCamSize = Number(event.target.value);
  updateStageCamUI();
};
if (stageCamToggleButton) {
  stageCamToggleButton.onclick = () => {
    stageCamEnabled = !stageCamEnabled;
    updateStageCamUI();
  };
}
function updateCameraButton() {
  cameraToggleButton.textContent = `카메라: ${cameraEnabled ? '켬' : '끔'}`;
  cameraToggleButton.setAttribute('aria-pressed', String(cameraEnabled));
  updateStageCamUI();
}
function updateTrackingOverlayButton() {
  trackingOverlayButton.textContent = `트래킹 표시: ${trackingOverlayEnabled ? '켬' : '끔'}`;
  trackingOverlayButton.setAttribute('aria-pressed', String(trackingOverlayEnabled));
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
const autoButton = document.querySelector('#auto');
function updateAutoButton() {
  autoButton.textContent = `자발적 깜빡임: ${autoBlink ? '켬' : '끔'}`;
  autoButton.setAttribute('aria-pressed', String(autoBlink));
}
autoButton.onclick = () => {
  autoBlink = !autoBlink;
  updateAutoButton();
};
updateStageCamUI();
updateCameraButton();
updateTrackingOverlayButton();
updateAutoButton();
document.querySelectorAll('[data-demo]').forEach((button) => button.addEventListener('click', () => {
  const actor = actors[button.dataset.demo];
  actor.demo = 1;
  actor.target = 1;
  const duration = Number(document.querySelector('#blinkDuration').value);
  setTimeout(() => { actor.demo = 0; actor.target = 0; }, duration * 2000);
}));

const offlineSaveRow = document.querySelector('#offlineSaveRow');
const saveSettingsButton = document.querySelector('#saveSettings');
const saveFeedback = document.querySelector('#saveFeedback');
let saveFeedbackTimer = 0;

function showSaveFeedback(message, isError = false) {
  if (!saveFeedback) return;
  saveFeedback.textContent = message;
  saveFeedback.style.color = isError ? '#8a402d' : '#356345';
  clearTimeout(saveFeedbackTimer);
  saveFeedbackTimer = setTimeout(() => {
    saveFeedback.textContent = '';
  }, 3200);
}

function collectCurrentSettings() {
  return {
    threshold: Number(document.getElementById('threshold').value),
    blinkDuration: Number(document.getElementById('blinkDuration').value),
    minFaceSize: Number(document.getElementById('minFaceSize').value),
    cameraZoom: Number(document.getElementById('cameraZoom').value),
    crowdGuardEnabled,
    snowSize: Number(document.getElementById('snowSize').value),
    snow: Number(document.getElementById('snow').value),
    sway: Number(document.getElementById('sway').value),
    ambientFreq: Number(document.getElementById('ambientFreq').value),
    ambientAmp: Number(document.getElementById('ambientAmp').value),
    stageCamSize: Number(document.getElementById('stageCamSize').value),
    stageCamEnabled,
    cameraQuality,
    guidePosition,
    guideScale: Number(document.getElementById('guideScale').value),
    guideDuration: Number(document.getElementById('guideDuration').value),
    screenRotation,
    cameraEnabled,
    trackingOverlayEnabled,
    autoBlink,
  };
}

function applySavedSettings(saved, { syncCamera = false } = {}) {
  if (!saved || typeof saved !== 'object') return;
  const rangeIds = ['threshold', 'blinkDuration', 'minFaceSize', 'cameraZoom', 'snowSize', 'snow', 'sway', 'ambientFreq', 'ambientAmp', 'guideScale', 'guideDuration', 'stageCamSize'];
  for (const id of rangeIds) {
    if (typeof saved[id] !== 'number' || !Number.isFinite(saved[id])) continue;
    const input = document.getElementById(id);
    if (!input) continue;
    input.value = String(saved[id]);
    const output = document.querySelector(`[data-value-for="${id}"]`);
    if (output && settingFormatters[id]) {
      output.textContent = settingFormatters[id](saved[id]);
    }
  }
  threshold = Number(document.getElementById('threshold').value);
  minFaceSize = Number(document.getElementById('minFaceSize').value);
  cameraZoom = Number(document.getElementById('cameraZoom').value);
  updateCameraZoomUI();
  if (typeof saved.crowdGuardEnabled === 'boolean') {
    crowdGuardEnabled = saved.crowdGuardEnabled;
    updateCrowdGuardButton();
  }
  ambientFreq = Number(document.getElementById('ambientFreq').value);
  ambientAmp = Number(document.getElementById('ambientAmp').value) / 100;
  guideScale = Number(document.getElementById('guideScale').value);
  guideDuration = Number(document.getElementById('guideDuration').value);
  stageCamSize = Number(document.getElementById('stageCamSize').value);

  const hasRotateParam = new URLSearchParams(window.location.search).has('rotate');
  if (!hasRotateParam && typeof saved.screenRotation === 'number') {
    setScreenRotation(saved.screenRotation);
  }
  if (typeof saved.stageCamEnabled === 'boolean') {
    stageCamEnabled = saved.stageCamEnabled;
  }
  if (typeof saved.cameraQuality === 'string' && CAMERA_QUALITY_PRESETS[saved.cameraQuality]) {
    cameraQuality = saved.cameraQuality;
    updateCameraQualityUI();
  }
  if (typeof saved.guidePosition === 'string' && VALID_GUIDE_POSITIONS.includes(saved.guidePosition)) {
    guidePosition = saved.guidePosition;
    updateGuidePositionUI();
  }
  updateStageCamUI();
  if (typeof saved.trackingOverlayEnabled === 'boolean') {
    trackingOverlayEnabled = saved.trackingOverlayEnabled;
    updateTrackingOverlayButton();
    if (!trackingOverlayEnabled) clearPreviewOverlay();
  }
  if (typeof saved.autoBlink === 'boolean') {
    autoBlink = saved.autoBlink;
    updateAutoButton();
  }
  if (typeof saved.cameraEnabled === 'boolean') {
    const desiredCamera = saved.cameraEnabled;
    if (syncCamera) {
      if (desiredCamera && !cameraEnabled) startCamera();
      else if (!desiredCamera && cameraEnabled) stopCamera();
    } else {
      cameraEnabled = desiredCamera;
      updateCameraButton();
    }
  }
}

function readOfflineLocalStorage() {
  try {
    const raw = window.localStorage.getItem(OFFLINE_SETTINGS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

async function saveOfflineSettings() {
  if (!isOfflineMode) return;
  const payload = collectCurrentSettings();
  let savedToLocal = false;
  try {
    window.localStorage.setItem(OFFLINE_SETTINGS_STORAGE_KEY, JSON.stringify(payload));
    savedToLocal = true;
  } catch {
    // Ignore storage errors and rely on offline server disk save.
  }
  let savedToDisk = false;
  if (window.location.protocol.startsWith('http')) {
    try {
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (response.ok) {
        const result = await response.json();
        savedToDisk = Boolean(result?.ok);
      }
    } catch {
      // Fallback to localStorage when running via python http.server.
    }
  }
  if (savedToDisk) {
    showSaveFeedback('저장됨 ✓ (오프라인 재실행 시 자동 적용)');
  } else if (savedToLocal) {
    showSaveFeedback('브라우저에 저장됨 ✓');
  } else {
    showSaveFeedback('저장에 실패했어요', true);
  }
}

if (isOfflineMode && offlineSaveRow && saveSettingsButton) {
  offlineSaveRow.hidden = false;
  saveSettingsButton.addEventListener('click', saveOfflineSettings);
  const localSaved = readOfflineLocalStorage();
  if (localSaved) applySavedSettings(localSaved, { syncCamera: false });
}

function resetTrackingTargets() {
  trackedPersonSlots = [];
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
  for (const element of [video, preview, stageCam].filter(Boolean)) {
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
  updateCameraResolutionInfo('꺼짐');
  lastFaceSeenAt = 0;
  activeTrackingStartedAt = 0;
  lastActiveCount = 0;
  lastActiveRoles = [];
  updateVisitorGuide([], []);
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
  updateCameraResolutionInfo('연결 중…');
  try {
    const preset = CAMERA_QUALITY_PRESETS[cameraQuality] || CAMERA_QUALITY_PRESETS['1080p'];
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', ...preset }, audio: false,
    });
    if (sessionId !== cameraSessionId || !cameraEnabled) {
      stream.getTracks().forEach((trackItem) => trackItem.stop());
      return;
    }
    video.srcObject = stream;
    preview.srcObject = stream;
    if (stageCam) stageCam.srcObject = stream;
    await video.play();
    if (sessionId !== cameraSessionId || !cameraEnabled) {
      stopCameraStream();
      return;
    }
    updateCameraResolutionInfo();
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
        runningMode: 'VIDEO',
        numFaces: 8,
        outputFaceBlendshapes: true,
        minFaceDetectionConfidence: 0.55,
        minFacePresenceConfidence: 0.55,
        minTrackingConfidence: 0.55,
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

async function initStartup() {
  if (isOfflineMode && window.location.protocol.startsWith('http')) {
    try {
      const response = await fetch('/api/settings', { cache: 'no-store' });
      if (response.ok) {
        const result = await response.json();
        if (result?.settings) {
          applySavedSettings(result.settings, { syncCamera: false });
        }
      }
    } catch {
      // Offline disk server not available; localStorage settings (if any) remain active.
    }
  }
  if (cameraEnabled) startCamera();
  else stopCamera({ updateStatus: true });
}

initStartup();

const LEFT_EYE_LOOP = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246];
const RIGHT_EYE_LOOP = [362, 382, 381, 380, 374, 373, 390, 249, 263, 466, 388, 387, 386, 385, 384, 398];

function drawEyeContour(targetCtx, landmarks, indices, toScreen, color) {
  targetCtx.beginPath();
  let started = false;
  for (const idx of indices) {
    const point = landmarks[idx];
    if (!point) continue;
    const pos = toScreen(point.x, point.y);
    if (!started) {
      targetCtx.moveTo(pos.x, pos.y);
      started = true;
    } else {
      targetCtx.lineTo(pos.x, pos.y);
    }
  }
  if (!started) return;
  targetCtx.closePath();
  targetCtx.strokeStyle = color;
  targetCtx.lineWidth = 1.3;
  targetCtx.stroke();
}

function drawTrackingOverlayOn(targetCanvas, targetCtx, allFaces, activeCount, { showEyeMarkers = true } = {}) {
  if (!targetCanvas || !targetCtx) return;
  const viewW = targetCanvas.clientWidth;
  const viewH = targetCanvas.clientHeight;
  if (!viewW || !viewH) return;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const targetW = Math.round(viewW * dpr);
  const targetH = Math.round(viewH * dpr);
  if (targetCanvas.width !== targetW || targetCanvas.height !== targetH) {
    targetCanvas.width = targetW;
    targetCanvas.height = targetH;
  }
  targetCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  targetCtx.clearRect(0, 0, viewW, viewH);

  const videoW = video.videoWidth || 640;
  const videoH = video.videoHeight || 480;
  const scale = Math.max(viewW / videoW, viewH / videoH);
  const drawW = videoW * scale;
  const drawH = videoH * scale;
  const offsetX = (viewW - drawW) / 2;
  const offsetY = (viewH - drawH) / 2;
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

    targetCtx.save();
    if (!isActive) targetCtx.setLineDash([4, 3]);
    targetCtx.strokeStyle = color;
    targetCtx.lineWidth = isActive ? 1.8 : 1;
    targetCtx.strokeRect(topLeft.x, topLeft.y, boxW, boxH);
    targetCtx.restore();

    if (isActive && showEyeMarkers) {
      drawEyeContour(targetCtx, face.landmarks, LEFT_EYE_LOOP, toScreen, '#fff8c4');
      drawEyeContour(targetCtx, face.landmarks, RIGHT_EYE_LOOP, toScreen, '#fff8c4');
      const leftCorner = toScreen(face.landmarks[33].x, face.landmarks[33].y);
      const rightCorner = toScreen(face.landmarks[263].x, face.landmarks[263].y);
      targetCtx.beginPath();
      targetCtx.moveTo(leftCorner.x, leftCorner.y);
      targetCtx.lineTo(rightCorner.x, rightCorner.y);
      targetCtx.strokeStyle = 'rgba(255, 248, 196, 0.55)';
      targetCtx.lineWidth = 1;
      targetCtx.stroke();
      for (const corner of [leftCorner, rightCorner]) {
        targetCtx.beginPath();
        targetCtx.arc(corner.x, corner.y, 2.3, 0, Math.PI * 2);
        targetCtx.fillStyle = color;
        targetCtx.fill();
      }
    }

    const roleLabel = face.side === 'rudolph'
      ? '루돌프'
      : (face.side === 'cat'
        ? '고양이'
        : (face.box.h < minFaceSize ? '멀음' : (face.pending ? '확인 중' : '대기')));
    const blinkPct = Math.round(face.score * 100);
    const rollDeg = (face.roll * 180) / Math.PI;
    const sizePct = Math.round(face.box.h * 100);
    const line1 = `${roleLabel} · 눈 ${blinkPct}%${face.blinking ? ' (감김)' : ''}`;
    const line2 = `기울기 ${rollDeg >= 0 ? '+' : ''}${rollDeg.toFixed(1)}° · 크기 ${sizePct}%`;

    targetCtx.font = '600 10px "DM Sans", sans-serif';
    const textW = Math.max(targetCtx.measureText(line1).width, targetCtx.measureText(line2).width) + 10;
    const labelH = isActive ? 28 : 15;
    const labelX = Math.max(4, Math.min(viewW - textW - 4, topLeft.x));
    const labelY = topLeft.y - labelH - 3 >= 20 ? topLeft.y - labelH - 3 : Math.min(viewH - labelH - 4, bottomRight.y + 3);

    targetCtx.fillStyle = isActive ? 'rgba(32, 30, 20, 0.78)' : 'rgba(32, 30, 20, 0.58)';
    targetCtx.beginPath();
    targetCtx.roundRect(labelX, labelY, textW, labelH, 5);
    targetCtx.fill();

    targetCtx.fillStyle = face.blinking ? '#ffd97d' : '#fffef4';
    targetCtx.fillText(line1, labelX + 5, labelY + 11);
    if (isActive) {
      targetCtx.fillStyle = 'rgba(255, 254, 244, 0.85)';
      targetCtx.fillText(line2, labelX + 5, labelY + 23);
    }
  }

  const summary = `감지 ${allFaces.length}명 · 반영 ${activeCount}명 · 거리 ${Math.round(minFaceSize * 100)}%${cameraZoom > 1.01 ? ` · ${cameraZoom.toFixed(1)}×` : ''}`;
  targetCtx.font = '600 10px "DM Sans", sans-serif';
  const summaryW = targetCtx.measureText(summary).width + 12;
  targetCtx.fillStyle = 'rgba(255, 254, 244, 0.86)';
  targetCtx.beginPath();
  targetCtx.roundRect(6, 6, summaryW, 16, 99);
  targetCtx.fill();
  targetCtx.fillStyle = '#28271f';
  targetCtx.fillText(summary, 12, 17);
}

function drawPreviewOverlay(allFaces, activeCount) {
  if (!trackingOverlayEnabled || !cameraEnabled) {
    clearPreviewOverlay();
    return;
  }
  if (!panel.hidden) {
    drawTrackingOverlayOn(previewOverlay, previewCtx, allFaces, activeCount, { showEyeMarkers: true });
  } else {
    clearCanvasOverlay(previewOverlay, previewCtx);
  }
  if (stageCamEnabled && stageCamWrap && !stageCamWrap.hidden) {
    drawTrackingOverlayOn(stageCamOverlay, stageCamCtx, allFaces, activeCount, { showEyeMarkers: false });
  } else {
    clearCanvasOverlay(stageCamOverlay, stageCamCtx);
  }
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
    let detectionSource = video;
    if (cameraZoom > 1.01 && video.videoWidth && video.videoHeight) {
      const vw = video.videoWidth;
      const vh = video.videoHeight;
      const cropW = vw / cameraZoom;
      const cropH = vh / cameraZoom;
      const cropX = (vw - cropW) / 2;
      const cropY = (vh - cropH) / 2;
      const targetW = Math.min(960, Math.round(cropW));
      const targetH = Math.max(1, Math.round((targetW * vh) / vw));
      if (detectCanvas.width !== targetW || detectCanvas.height !== targetH) {
        detectCanvas.width = targetW;
        detectCanvas.height = targetH;
      }
      detectCtx.drawImage(video, cropX, cropY, cropW, cropH, 0, 0, targetW, targetH);
      detectionSource = detectCanvas;
    }
    const result = landmarker.detectForVideo(detectionSource, now);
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
      return { landmarks, box, score, area: box.w * box.h, cx: 1 - (box.x + box.w / 2), cy: box.y + box.h / 2, roll, side: null, blinking: false, pending: false };
    });

    const eligible = allFaces.filter((face) => face.box.h >= minFaceSize);
    let faces = [];

    if (crowdGuardEnabled) {
      // Match eligible faces to persistent slots so brief passersby don't hijack active viewers
      const matchedSlots = new Set();
      const matchedFaces = new Set();
      const pairs = [];
      for (const slot of trackedPersonSlots) {
        for (const face of eligible) {
          const dist = Math.hypot(face.cx - slot.cx, face.cy - slot.cy);
          if (dist < 0.22) pairs.push({ slot, face, dist });
        }
      }
      pairs.sort((a, b) => a.dist - b.dist);
      for (const { slot, face } of pairs) {
        if (matchedSlots.has(slot) || matchedFaces.has(face)) continue;
        matchedSlots.add(slot);
        matchedFaces.add(face);
        slot.cx = face.cx;
        slot.cy = face.cy;
        slot.area = face.area;
        slot.lastSeen = now;
        slot.face = face;
      }
      for (const slot of trackedPersonSlots) {
        if (!matchedSlots.has(slot)) slot.face = null;
      }
      for (const face of eligible) {
        if (!matchedFaces.has(face)) {
          trackedPersonSlots.push({
            id: nextPersonId++,
            cx: face.cx,
            cy: face.cy,
            area: face.area,
            firstSeen: now,
            lastSeen: now,
            side: null,
            face,
          });
        }
      }
      trackedPersonSlots = trackedPersonSlots.filter((slot) => now - slot.lastSeen <= CROWD_LOST_GRACE_MS);

      // Mark newcomers still within dwell time as pending (prevents quick walk-by glitches)
      const steadySlots = [];
      for (const slot of trackedPersonSlots) {
        if (!slot.face) continue;
        const dwell = now - slot.firstSeen;
        if (slot.side || dwell >= CROWD_DWELL_MS) {
          steadySlots.push(slot);
        } else {
          slot.face.pending = true;
        }
      }

      // Prioritize already-locked viewers over newly steady faces, then largest (closest)
      steadySlots.sort((a, b) => {
        const aLocked = a.side ? 1 : 0;
        const bLocked = b.side ? 1 : 0;
        if (aLocked !== bLocked) return bLocked - aLocked;
        return b.area - a.area;
      });
      const chosenSlots = steadySlots.slice(0, 2);
      const usedSides = new Set();
      for (const slot of chosenSlots) {
        if (slot.side && !usedSides.has(slot.side)) {
          usedSides.add(slot.side);
        } else {
          slot.side = null;
        }
      }
      const unassigned = chosenSlots.filter((s) => !s.side).sort((a, b) => a.cx - b.cx);
      for (const slot of unassigned) {
        if (chosenSlots.length === 1) {
          slot.side = slot.cx < 0.5 ? 'rudolph' : 'cat';
        } else if (!usedSides.has('rudolph') && !usedSides.has('cat')) {
          slot.side = slot === unassigned[0] ? 'rudolph' : 'cat';
        } else {
          slot.side = usedSides.has('rudolph') ? 'cat' : 'rudolph';
        }
        usedSides.add(slot.side);
      }
      // Clear side on slots that lost priority
      for (const slot of trackedPersonSlots) {
        if (!chosenSlots.includes(slot) && !slot.face) {
          // Keep slot.side during short grace period only if fewer than 2 others took it
          if (usedSides.has(slot.side)) slot.side = null;
        } else if (!chosenSlots.includes(slot)) {
          slot.side = null;
        }
      }
      faces = chosenSlots.map((slot) => {
        slot.face.side = slot.side;
        return slot.face;
      });
    } else {
      faces = eligible
        .sort((a, b) => b.area - a.area)
        .slice(0, 2)
        .sort((a, b) => a.cx - b.cx);
      faces.forEach((face, index) => {
        face.side = faces.length === 1 ? (face.cx < 0.5 ? 'rudolph' : 'cat') : (index === 0 ? 'rudolph' : 'cat');
      });
    }

    const seenActors = new Set();
    for (const actor of Object.values(actors)) {
      actor.targetBodyAngle = 0;
      actor.targetHeadAngle = 0;
      actor.targetScarfAngle = 0;
      actor.targetScarfShift = 0;
    }
    faces.forEach((face) => {
      const side = face.side;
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
    updateVisitorGuide(faces, allFaces, now);
    status.textContent = faces.length
      ? `카메라 연결됨 · 얼굴 ${faces.length}명 감지 · 깜빡임을 그림에 반영 중`
      : '카메라 연결됨 · 화면 앞에서 얼굴을 찾는 중';
  }
  trackFrameId = requestAnimationFrame(track);
}

