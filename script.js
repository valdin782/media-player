let allTracks = [];
let playlists = []; // [{ id, name, trackIds: [] }]
let playNextQueue = []; // [dbId, ...]

// DOM-елементи
const playerEl = document.getElementById('player');
const audio = document.getElementById('audio');
const coverBox = document.getElementById('coverBox');
const cover = document.getElementById('cover');
const customBgEl = document.getElementById('customBg');
const customBgDimEl = document.getElementById('customBgDim');
const glow1 = document.getElementById('glow1');
const glow2 = document.getElementById('glow2');
const visualizerCanvas = document.getElementById('visualizer');
const visCtx = visualizerCanvas.getContext('2d');

const titleEl = document.getElementById('title');
const artistEl = document.getElementById('artist');
const playBtn = document.getElementById('playBtn');
const playIcon = document.getElementById('playIcon');
const pauseIcon = document.getElementById('pauseIcon');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const shuffleBtn = document.getElementById('shuffleBtn');
const repeatBtn = document.getElementById('repeatBtn');

const progress = document.getElementById('progress');
const currentEl = document.getElementById('current');
const durationEl = document.getElementById('duration');
const volumeSlider = document.getElementById('volume');
const muteBtn = document.getElementById('muteBtn');
const volIcon = document.getElementById('volIcon');
const muteIcon = document.getElementById('muteIcon');
const pipBtn = document.getElementById('pipBtn');

const playlistEl = document.getElementById('playlist');
const fileInput = document.getElementById('fileInput');
const searchInput = document.getElementById('searchInput');

// Черга
const queueBox = document.getElementById('queueBox');
const queueTitle = document.getElementById('queueTitle');
const queueList = document.getElementById('queueList');
const clearQueueBtn = document.getElementById('clearQueueBtn');

// Плейлисти
const playlistsListEl = document.getElementById('playlistsList');
const addPlaylistBtn = document.getElementById('addPlaylistBtn');
const newPlaylistForm = document.getElementById('newPlaylistForm');
const newPlaylistInput = document.getElementById('newPlaylistInput');
const savePlaylistBtn = document.getElementById('savePlaylistBtn');
const cancelPlaylistBtn = document.getElementById('cancelPlaylistBtn');
const playlistMenu = document.getElementById('playlistMenu');

// Текст пісні
const lyricsSearchInput = document.getElementById('lyricsSearchInput');
const lyricsSearchBtn = document.getElementById('lyricsSearchBtn');
const lyricsStatus = document.getElementById('lyricsStatus');
const lyricsContainer = document.getElementById('lyricsContainer');

// FX / Еквалайзер / Швидкість
const eqBassSlider = document.getElementById('eqBass');
const eqMidSlider = document.getElementById('eqMid');
const eqTrebleSlider = document.getElementById('eqTreble');
const eqBassVal = document.getElementById('eqBassVal');
const eqMidVal = document.getElementById('eqMidVal');
const eqTrebleVal = document.getElementById('eqTrebleVal');
const bassBoostBtn = document.getElementById('bassBoostBtn');
const resetEqBtn = document.getElementById('resetEqBtn');
const speedSlider = document.getElementById('speedSlider');
const speedVal = document.getElementById('speedVal');
const speedPresetBtns = document.querySelectorAll('.speed-presets .pill-btn');

// Дизайн / Кастомізація
const colorAccent1 = document.getElementById('colorAccent1');
const colorAccent2 = document.getElementById('colorAccent2');
const colorBg = document.getElementById('colorBg');
const bgFileInput = document.getElementById('bgFileInput');
const clearBgBtn = document.getElementById('clearBgBtn');
const bgBlurSlider = document.getElementById('bgBlurSlider');
const bgBlurVal = document.getElementById('bgBlurVal');
const bgDimSlider = document.getElementById('bgDimSlider');
const bgDimVal = document.getElementById('bgDimVal');
const radiusSlider = document.getElementById('radiusSlider');
const radiusVal = document.getElementById('radiusVal');
const glassSlider = document.getElementById('glassSlider');
const glassVal = document.getElementById('glassVal');
const dynamicBgToggle = document.getElementById('dynamicBgToggle');
const visualizerToggle = document.getElementById('visualizerToggle');
const visStyleBtns = document.querySelectorAll('.vis-style-btns .pill-btn');
const resetDesignBtn = document.getElementById('resetDesignBtn');

// Редактор треку
const editModal = document.getElementById('editModal');
const closeEditModalBtn = document.getElementById('closeEditModal');
const cancelEditBtn = document.getElementById('cancelEditBtn');
const saveEditBtn = document.getElementById('saveEditBtn');
const editCoverPreview = document.getElementById('editCoverPreview');
const editCoverInput = document.getElementById('editCoverInput');
const removeEditCoverBtn = document.getElementById('removeEditCoverBtn');
const editTitleInput = document.getElementById('editTitleInput');
const editArtistInput = document.getElementById('editArtistInput');

const toastEl = document.getElementById('toast');

const THEME_PRESETS = {
  cyber:   { accent1: '#8b5cf6', accent2: '#06b6d4', bg: '#0b0d17' },
  crimson: { accent1: '#ef4444', accent2: '#f97316', bg: '#13090b' },
  matrix:  { accent1: '#10b981', accent2: '#84cc16', bg: '#07120e' },
  sunset:  { accent1: '#ec4899', accent2: '#f59e0b', bg: '#140a14' }
};

const DEFAULT_DESIGN = {
  accent1: '#8b5cf6',
  accent2: '#06b6d4',
  bg: '#0b0d17',
  radius: 28,
  glass: 0.05,
  dynamicBg: true,
  visualizer: true,
  visStyle: 'bars', // 'bars' | 'wave' | 'pulse'
  bgBlur: 6,
  bgDim: 0.45
};

let design = { ...DEFAULT_DESIGN };

// Стан плеєра
let viewPlaylistId = 'all';
let playingPlaylistId = 'all';
let currentTrackId = null;
let isShuffle = false;
let isRepeat = false;
let isBassBoost = false;
let lastVolume = 0.7;
let playbackSpeed = 1.0;
let draggedTrackId = null;
let pendingSeekTime = null;
let lastSavedTimeSec = -1;
let customBgUrl = null;
let toastTimer = null;

// Стан тексту пісні
let syncedLyrics = []; // [{ time, text }]
let activeLyricIndex = -1;
let lyricsRequestId = 0;

// Стан редактора треку
let editingTrackId = null;
let pendingCoverBlob = undefined; // undefined = не змінювалось, null = видалити, Blob = нова обкладинка
let pendingCoverPreviewUrl = null;

// Стан PiP
let pipWindow = null;

// Web Audio API
let audioCtx = null;
let analyser = null;
let bassFilter = null;
let midFilter = null;
let trebleFilter = null;
let boostFilter = null;
let freqData = null;
let timeData = null;
let smoothPulse = 0;

// --- IndexedDB (v2: tracks + assets для кастомних шпалер) ---
const DB_NAME = 'MusicPlayerDB';
const DB_VERSION = 2;
const STORE_NAME = 'tracks';
const ASSETS_STORE = 'assets';

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
      }
      if (!db.objectStoreNames.contains(ASSETS_STORE)) {
        db.createObjectStore(ASSETS_STORE, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveTrackToDB(record) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const req = tx.objectStore(STORE_NAME).add(record);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function updateTrackInDB(id, { title, artist, coverBlob }) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const getReq = store.get(id);
    getReq.onsuccess = () => {
      const rec = getReq.result;
      if (!rec) return resolve();
      rec.title = title;
      rec.artist = artist;
      if (coverBlob !== undefined) rec.coverBlob = coverBlob;
      const putReq = store.put(rec);
      putReq.onsuccess = () => resolve();
      putReq.onerror = () => reject(putReq.error);
    };
    getReq.onerror = () => reject(getReq.error);
  });
}

async function getAllTracksFromDB() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function deleteTrackFromDB(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const req = tx.objectStore(STORE_NAME).delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

async function saveAssetToDB(key, blob) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(ASSETS_STORE, 'readwrite');
    const req = tx.objectStore(ASSETS_STORE).put({ key, blob });
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

async function getAssetFromDB(key) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(ASSETS_STORE, 'readonly');
    const req = tx.objectStore(ASSETS_STORE).get(key);
    req.onsuccess = () => resolve(req.result?.blob || null);
    req.onerror = () => reject(req.error);
  });
}

async function deleteAssetFromDB(key) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(ASSETS_STORE, 'readwrite');
    const req = tx.objectStore(ASSETS_STORE).delete(key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

// --- Toast ---
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2200);
}

// --- Збереження списків і стану ---
function saveTrackOrder() {
  const ids = allTracks.map((t) => t.dbId).filter((id) => id != null);
  localStorage.setItem('player_order', JSON.stringify(ids));
}

function savePlaylists() {
  localStorage.setItem('player_playlists', JSON.stringify(playlists));
}

function saveLastPlayedState(forceTime = null) {
  if (currentTrackId == null) return;
  localStorage.setItem('player_last_track_id', String(currentTrackId));
  localStorage.setItem('player_last_playlist_id', playingPlaylistId);
  const sec = forceTime !== null ? forceTime : audio.currentTime;
  if (!isNaN(sec)) {
    localStorage.setItem('player_last_time', String(Math.floor(sec)));
  }
}

function getTracksForPlaylist(plId) {
  if (plId === 'all') return allTracks;
  const pl = playlists.find((p) => p.id === plId);
  if (!pl) return allTracks;
  const map = new Map(allTracks.map((t) => [t.dbId, t]));
  return pl.trackIds.map((id) => map.get(id)).filter(Boolean);
}

// --- Колір верхньої панелі (PWA / theme-color) ---
function setTitleBarColor(color) {
  let meta = document.getElementById('themeColorMeta');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.id = 'themeColorMeta';
    document.head.appendChild(meta);
  }
  meta.content = color;
}

// --- Кастомний фон (Картинка / GIF) ---
function applyCustomBgUI() {
  if (customBgUrl) {
    customBgEl.style.backgroundImage = `url("${customBgUrl}")`;
    customBgEl.style.filter = `blur(${design.bgBlur}px)`;
    customBgEl.classList.add('active');
    customBgDimEl.style.background = `rgba(0, 0, 0, ${design.bgDim})`;
    customBgDimEl.classList.add('active');
    glow1.style.opacity = '0.2';
    glow2.style.opacity = '0.2';
  } else {
    customBgEl.style.backgroundImage = '';
    customBgEl.classList.remove('active');
    customBgDimEl.classList.remove('active');
    glow1.style.opacity = '0.45';
    glow2.style.opacity = '0.45';
  }
}

bgFileInput.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  bgFileInput.value = '';
  if (!file || !file.type.startsWith('image/')) return;

  await saveAssetToDB('custom_bg', file);
  if (customBgUrl) URL.revokeObjectURL(customBgUrl);
  customBgUrl = URL.createObjectURL(file);
  applyCustomBgUI();
  showToast('Фон оновлено');
});

clearBgBtn.addEventListener('click', async () => {
  await deleteAssetFromDB('custom_bg');
  if (customBgUrl) {
    URL.revokeObjectURL(customBgUrl);
    customBgUrl = null;
  }
  applyCustomBgUI();
  showToast('Фон прибрано');
});

// --- Кастомізація дизайну ---
function hexToRgbString(hex) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16) || 0;
  const g = parseInt(clean.substring(2, 4), 16) || 0;
  const b = parseInt(clean.substring(4, 6), 16) || 0;
  return `${r}, ${g}, ${b}`;
}

function applyDesign() {
  const root = document.documentElement;
  root.style.setProperty('--accent1', design.accent1);
  root.style.setProperty('--accent2', design.accent2);
  root.style.setProperty('--accent1-rgb', hexToRgbString(design.accent1));
  root.style.setProperty('--accent2-rgb', hexToRgbString(design.accent2));
  root.style.setProperty('--bg-color', design.bg);
  root.style.setProperty('--radius', `${design.radius}px`);
  root.style.setProperty('--glass-alpha', design.glass);

  colorAccent1.value = design.accent1;
  colorAccent2.value = design.accent2;
  colorBg.value = design.bg;

  bgBlurSlider.value = design.bgBlur;
  bgBlurVal.textContent = `${design.bgBlur}px`;
  bgDimSlider.value = design.bgDim;
  bgDimVal.textContent = `${Math.round(design.bgDim * 100)}%`;

  radiusSlider.value = design.radius;
  radiusVal.textContent = `${design.radius}px`;
  glassSlider.value = design.glass;
  glassVal.textContent = `${Math.round(design.glass * 100)}%`;

  dynamicBgToggle.checked = design.dynamicBg;
  visualizerToggle.checked = design.visualizer;

  visStyleBtns.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.vis === design.visStyle);
  });

  updateSliderFill(bgBlurSlider);
  updateSliderFill(bgDimSlider);
  updateSliderFill(radiusSlider);
  updateSliderFill(glassSlider);

  const showCanvas = design.visualizer && design.visStyle !== 'pulse';
  visualizerCanvas.classList.toggle('hidden', !showCanvas);
  if (!design.visualizer || design.visStyle !== 'pulse') {
    coverBox.style.transform = '';
    coverBox.style.boxShadow = '';
  }

  applyCustomBgUI();

  if (design.dynamicBg && cover.classList.contains('visible')) {
    updateDynamicGlow(cover);
  } else {
    glow1.style.background = design.accent1;
    glow2.style.background = design.accent2;
    setTitleBarColor(design.bg);
  }

  localStorage.setItem('player_design', JSON.stringify(design));
  syncPipUI();
}

document.querySelectorAll('.preset-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const p = THEME_PRESETS[btn.dataset.preset];
    if (!p) return;
    design.accent1 = p.accent1;
    design.accent2 = p.accent2;
    design.bg = p.bg;
    applyDesign();
  });
});

colorAccent1.addEventListener('input', () => { design.accent1 = colorAccent1.value; applyDesign(); });
colorAccent2.addEventListener('input', () => { design.accent2 = colorAccent2.value; applyDesign(); });
colorBg.addEventListener('input', () => { design.bg = colorBg.value; applyDesign(); });

bgBlurSlider.addEventListener('input', () => { design.bgBlur = parseInt(bgBlurSlider.value, 10); applyDesign(); });
bgDimSlider.addEventListener('input', () => { design.bgDim = parseFloat(bgDimSlider.value); applyDesign(); });
radiusSlider.addEventListener('input', () => { design.radius = parseInt(radiusSlider.value, 10); applyDesign(); });
glassSlider.addEventListener('input', () => { design.glass = parseFloat(glassSlider.value); applyDesign(); });

dynamicBgToggle.addEventListener('change', () => { design.dynamicBg = dynamicBgToggle.checked; applyDesign(); });
visualizerToggle.addEventListener('change', () => { design.visualizer = visualizerToggle.checked; applyDesign(); });

visStyleBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    design.visStyle = btn.dataset.vis;
    applyDesign();
  });
});

resetDesignBtn.addEventListener('click', () => {
  design = { ...DEFAULT_DESIGN };
  applyDesign();
});

// --- Web Audio API: Візуалізатор (3 стилі) + Еквалайзер ---
function initAudioEngine() {
  if (audioCtx) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return;
  }

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  audioCtx = new AudioContextClass();

  const source = audioCtx.createMediaElementSource(audio);

  boostFilter = audioCtx.createBiquadFilter();
  boostFilter.type = 'lowshelf';
  boostFilter.frequency.value = 85;
  boostFilter.gain.value = isBassBoost ? 8 : 0;

  bassFilter = audioCtx.createBiquadFilter();
  bassFilter.type = 'lowshelf';
  bassFilter.frequency.value = 120;
  bassFilter.gain.value = parseFloat(eqBassSlider.value);

  midFilter = audioCtx.createBiquadFilter();
  midFilter.type = 'peaking';
  midFilter.frequency.value = 1000;
  midFilter.Q.value = 1;
  midFilter.gain.value = parseFloat(eqMidSlider.value);

  trebleFilter = audioCtx.createBiquadFilter();
  trebleFilter.type = 'highshelf';
  trebleFilter.frequency.value = 5000;
  trebleFilter.gain.value = parseFloat(eqTrebleSlider.value);

  analyser = audioCtx.createAnalyser();
  analyser.fftSize = 256;
  freqData = new Uint8Array(analyser.frequencyBinCount);
  timeData = new Uint8Array(analyser.fftSize);

  source
    .connect(boostFilter)
    .connect(bassFilter)
    .connect(midFilter)
    .connect(trebleFilter)
    .connect(analyser)
    .connect(audioCtx.destination);

  drawVisualizer();
}

function drawVisualizer() {
  requestAnimationFrame(drawVisualizer);

  const w = visualizerCanvas.width = visualizerCanvas.clientWidth;
  const h = visualizerCanvas.height = visualizerCanvas.clientHeight;
  visCtx.clearRect(0, 0, w, h);

  if (!design.visualizer || !analyser || audio.paused) {
    if (smoothPulse > 0.001) {
      smoothPulse *= 0.85;
      coverBox.style.transform = smoothPulse > 0.002 ? `scale(${1 + smoothPulse})` : '';
      if (smoothPulse <= 0.002) coverBox.style.boxShadow = '';
    }
    return;
  }

  if (design.visStyle === 'pulse') {
    analyser.getByteFrequencyData(freqData);
    let bassSum = 0;
    for (let i = 0; i < 8; i++) bassSum += freqData[i];
    const bassNorm = bassSum / (8 * 255);
    const target = Math.pow(bassNorm, 1.6) * 0.065;
    smoothPulse += (target - smoothPulse) * 0.35;

    coverBox.style.transform = `scale(${(1 + smoothPulse).toFixed(4)})`;
    const glowSize = Math.round(18 + bassNorm * 34);
    const glowAlpha = (0.2 + bassNorm * 0.45).toFixed(2);
    coverBox.style.boxShadow = `0 12px ${glowSize}px rgba(${hexToRgbString(design.accent2)}, ${glowAlpha})`;
    return;
  }

  if (design.visStyle === 'wave') {
    analyser.getByteTimeDomainData(timeData);
    const grad = visCtx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, design.accent1);
    grad.addColorStop(1, design.accent2);

    visCtx.lineWidth = 2.5;
    visCtx.strokeStyle = grad;
    visCtx.shadowColor = design.accent2;
    visCtx.shadowBlur = 10;
    visCtx.beginPath();

    const slice = w / timeData.length;
    for (let i = 0; i < timeData.length; i++) {
      const v = timeData[i] / 128.0;
      const y = (v * h) / 2;
      const x = i * slice;
      if (i === 0) visCtx.moveTo(x, y);
      else visCtx.lineTo(x, y);
    }
    visCtx.stroke();
    visCtx.shadowBlur = 0;
    return;
  }

  // Класичні стовпчики
  analyser.getByteFrequencyData(freqData);
  const bars = 36;
  const gap = 3;
  const barWidth = (w - gap * (bars - 1)) / bars;

  const grad = visCtx.createLinearGradient(0, h, 0, 0);
  grad.addColorStop(0, design.accent1);
  grad.addColorStop(1, design.accent2);
  visCtx.fillStyle = grad;

  for (let i = 0; i < bars; i++) {
    const val = freqData[i] / 255;
    const barH = Math.max(3, val * (h - 10));
    const x = i * (barWidth + gap);
    const y = h - barH;

    visCtx.beginPath();
    visCtx.roundRect(x, y, barWidth, barH, [3, 3, 0, 0]);
    visCtx.fill();
  }
}

// --- Динамічний фон з обкладинки ---
function updateDynamicGlow(imgEl) {
  if (!design.dynamicBg || !imgEl || !imgEl.naturalWidth) {
    glow1.style.background = design.accent1;
    glow2.style.background = design.accent2;
    setTitleBarColor(design.bg);
    return;
  }

  try {
    const c = document.createElement('canvas');
    c.width = 4;
    c.height = 4;
    const ctx = c.getContext('2d');
    ctx.drawImage(imgEl, 0, 0, 4, 4);
    const d = ctx.getImageData(0, 0, 4, 4).data;

    const r1 = d[0], g1 = d[1], b1 = d[2];
    const idx2 = 15 * 4;
    const r2 = d[idx2], g2 = d[idx2 + 1], b2 = d[idx2 + 2];

    glow1.style.background = `rgb(${r1}, ${g1}, ${b1})`;
    glow2.style.background = `rgb(${r2}, ${g2}, ${b2})`;
    setTitleBarColor(design.bg);
  } catch {
    glow1.style.background = design.accent1;
    glow2.style.background = design.accent2;
    setTitleBarColor(design.bg);
  }
}

// --- Синхронні тексти пісень (LRCLIB) ---
function parseLRC(lrcText) {
  const lines = [];
  const regex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\](.*)/;
  lrcText.split('\n').forEach((raw) => {
    const m = raw.match(regex);
    if (!m) return;
    const min = parseInt(m[1], 10);
    const sec = parseInt(m[2], 10);
    const msStr = m[3] || '0';
    const ms = parseInt(msStr.padEnd(3, '0'), 10) / 1000;
    const text = m[4].trim();
    if (text) lines.push({ time: min * 60 + sec + ms, text });
  });
  return lines.sort((a, b) => a.time - b.time);
}

function renderLyricsUI(parsedLines, plainText = null) {
  lyricsContainer.innerHTML = '';
  syncedLyrics = parsedLines || [];
  activeLyricIndex = -1;

  if (syncedLyrics.length) {
    lyricsStatus.classList.add('hidden');
    syncedLyrics.forEach((line, i) => {
      const div = document.createElement('div');
      div.className = 'lyric-line';
      div.dataset.index = i;
      div.textContent = line.text;
      div.addEventListener('click', () => {
        if (audio.duration) {
          audio.currentTime = line.time;
          if (audio.paused) playTrack();
        }
      });
      lyricsContainer.appendChild(div);
    });
    syncActiveLyric();
  } else if (plainText) {
    lyricsStatus.textContent = 'Звичайний текст (без таймкодів)';
    lyricsStatus.classList.remove('hidden');
    const div = document.createElement('div');
    div.className = 'lyric-plain';
    div.textContent = plainText;
    lyricsContainer.appendChild(div);
  } else {
    lyricsStatus.textContent = 'Текст не знайдено. Спробуй ввести назву вручну зверху.';
    lyricsStatus.classList.remove('hidden');
  }
}

function syncActiveLyric() {
  if (!syncedLyrics.length) return;
  const now = audio.currentTime + 0.15;
  let idx = -1;
  for (let i = 0; i < syncedLyrics.length; i++) {
    if (syncedLyrics[i].time <= now) idx = i;
    else break;
  }

  if (idx !== activeLyricIndex) {
    activeLyricIndex = idx;
    const nodes = lyricsContainer.querySelectorAll('.lyric-line');
    nodes.forEach((el, i) => el.classList.toggle('active', i === idx));

    const isLyricsTabOpen = document.getElementById('lyricsTab').classList.contains('active');
    if (idx >= 0 && nodes[idx] && isLyricsTabOpen) {
      nodes[idx].scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }
}

async function fetchLyrics(customQuery = null) {
  const track = allTracks.find((t) => t.dbId === currentTrackId);
  if (!track && !customQuery) {
    syncedLyrics = [];
    lyricsContainer.innerHTML = '';
    lyricsStatus.textContent = 'Увімкни трек, щоб завантажити текст';
    lyricsStatus.classList.remove('hidden');
    return;
  }

  const reqId = ++lyricsRequestId;
  syncedLyrics = [];
  lyricsContainer.innerHTML = '';
  lyricsStatus.textContent = 'Шукаю текст пісні...';
  lyricsStatus.classList.remove('hidden');

  const isUnknownArtist = !track?.artist || /невідомий|неизвестный|unknown/i.test(track.artist);
  const query = customQuery || (isUnknownArtist ? track.title : `${track.artist} ${track.title}`);
  if (!customQuery) lyricsSearchInput.value = query;

  try {
    const res = await fetch(`https://lrclib.net/api/search?q=${encodeURIComponent(query)}`);
    if (!res.ok) throw new Error('LRCLIB error');
    const data = await res.json();
    if (reqId !== lyricsRequestId) return;

    if (!Array.isArray(data) || !data.length) {
      renderLyricsUI([], null);
      return;
    }

    const withSynced = data.find((item) => item.syncedLyrics);
    if (withSynced) {
      renderLyricsUI(parseLRC(withSynced.syncedLyrics), withSynced.plainLyrics);
      return;
    }

    const withPlain = data.find((item) => item.plainLyrics);
    renderLyricsUI([], withPlain ? withPlain.plainLyrics : null);
  } catch {
    if (reqId !== lyricsRequestId) return;
    lyricsStatus.textContent = 'Не вдалося завантажити текст (перевір інтернет)';
    lyricsStatus.classList.remove('hidden');
  }
}

lyricsSearchBtn.addEventListener('click', () => {
  const q = lyricsSearchInput.value.trim();
  if (q) fetchLyrics(q);
});

lyricsSearchInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const q = lyricsSearchInput.value.trim();
    if (q) fetchLyrics(q);
  }
});

// --- Плаваючий міні-плеєр (Document Picture-in-Picture) ---
function syncPipUI() {
  if (!pipWindow || pipWindow.closed) return;
  const doc = pipWindow.document;
  const track = allTracks.find((t) => t.dbId === currentTrackId);

  doc.documentElement.style.setProperty('--accent1', design.accent1);
  doc.documentElement.style.setProperty('--accent2', design.accent2);
  doc.documentElement.style.setProperty('--bg', design.bg);

  const img = doc.getElementById('pipCover');
  const title = doc.getElementById('pipTitle');
  const artist = doc.getElementById('pipArtist');
  const playIco = doc.getElementById('pipPlayIcon');
  const pauseIco = doc.getElementById('pipPauseIcon');
  const bar = doc.getElementById('pipProgress');

  if (title) title.textContent = track ? track.title : 'Немає треку';
  if (artist) artist.textContent = track ? track.artist : '—';
  if (img) {
    if (track?.cover) {
      img.src = track.cover;
      img.style.display = 'block';
    } else {
      img.style.display = 'none';
    }
  }
  if (playIco && pauseIco) {
    playIco.style.display = audio.paused ? 'block' : 'none';
    pauseIco.style.display = audio.paused ? 'none' : 'block';
  }
  if (bar && audio.duration) {
    bar.style.width = `${(audio.currentTime / audio.duration) * 100}%`;
  }
}

async function togglePip() {
  if (pipWindow && !pipWindow.closed) {
    pipWindow.close();
    return;
  }

  if (!('documentPictureInPicture' in window)) {
    showToast('Міні-плеєр підтримується лише в Chrome / Edge');
    return;
  }

  try {
    pipWindow = await window.documentPictureInPicture.requestWindow({
      width: 350,
      height: 126,
      preferInitialWindowPlacement: true
    });
  } catch {
    return;
  }

  pipBtn.classList.add('active');
  const doc = pipWindow.document;
  doc.title = 'Міні-плеєр';

  const style = doc.createElement('style');
  style.textContent = `
    :root { --accent1: ${design.accent1}; --accent2: ${design.accent2}; --bg: ${design.bg}; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: var(--bg);
      color: #f3f4f6;
      font-family: 'Segoe UI', system-ui, sans-serif;
      height: 100vh;
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 10px;
      padding: 12px 14px;
      overflow: hidden;
      user-select: none;
    }
    .row { display: flex; align-items: center; gap: 12px; min-width: 0; }
    .cover-wrap {
      width: 64px; height: 64px; border-radius: 12px; overflow: hidden; flex-shrink: 0;
      background: linear-gradient(135deg, var(--accent1), var(--accent2));
      display: flex; align-items: center; justify-content: center;
    }
    .cover-wrap img { width: 100%; height: 100%; object-fit: cover; }
    .meta { flex: 1; min-width: 0; }
    .t { font-size: 15px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .a { font-size: 12px; color: #9ca3af; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 2px; }
    .btns { display: flex; align-items: center; gap: 6px; margin-top: 8px; }
    button {
      background: rgba(255,255,255,0.08); border: none; color: #fff;
      width: 30px; height: 30px; border-radius: 50%; cursor: pointer;
      display: flex; align-items: center; justify-content: center;
    }
    button:hover { background: rgba(255,255,255,0.18); }
    button.main { background: linear-gradient(135deg, var(--accent1), var(--accent2)); width: 34px; height: 34px; }
    button svg { width: 16px; height: 16px; }
    .prog-track {
      height: 5px; background: rgba(255,255,255,0.14); border-radius: 999px;
      overflow: hidden; cursor: pointer; margin-top: 10px;
    }
    .prog-fill {
      height: 100%; width: 0%;
      background: linear-gradient(to right, var(--accent1), var(--accent2));
    }
  `;
  doc.head.appendChild(style);

  doc.body.innerHTML = `
    <div class="row">
      <div class="cover-wrap"><img id="pipCover" alt=""></div>
      <div class="meta">
        <div class="t" id="pipTitle">—</div>
        <div class="a" id="pipArtist">—</div>
        <div class="btns">
          <button id="pipPrev" title="Попередній"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/></svg></button>
          <button id="pipPlay" class="main" title="Грати / Пауза">
            <svg id="pipPlayIcon" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
            <svg id="pipPauseIcon" style="display:none" viewBox="0 0 24 24" fill="currentColor"><path d="M6 19h4V5H6zm8-14v14h4V5z"/></svg>
          </button>
          <button id="pipNext" title="Наступний"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg></button>
        </div>
      </div>
    </div>
    <div class="prog-track" id="pipProgTrack"><div class="prog-fill" id="pipProgress"></div></div>
  `;

  doc.getElementById('pipPrev').addEventListener('click', () => prevBtn.click());
  doc.getElementById('pipNext').addEventListener('click', () => nextBtn.click());
  doc.getElementById('pipPlay').addEventListener('click', () => playBtn.click());
  doc.getElementById('pipProgTrack').addEventListener('click', (e) => {
    if (!audio.duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    audio.currentTime = ratio * audio.duration;
    syncPipUI();
  });

  pipWindow.addEventListener('pagehide', () => {
    pipWindow = null;
    pipBtn.classList.remove('active');
  });

  syncPipUI();
}

pipBtn.addEventListener('click', togglePip);

// --- Черга "Грати наступним" ---
function addToQueue(dbId) {
  playNextQueue.push(dbId);
  renderQueue();
  const tr = allTracks.find((t) => t.dbId === dbId);
  showToast(`У черзі: ${tr ? tr.title : 'трек'}`);
}

function renderQueue() {
  playNextQueue = playNextQueue.filter((id) => allTracks.some((t) => t.dbId === id));
  if (!playNextQueue.length) {
    queueBox.classList.add('hidden');
    return;
  }

  queueBox.classList.remove('hidden');
  queueTitle.textContent = `Грати наступним (${playNextQueue.length})`;
  queueList.innerHTML = '';

  playNextQueue.forEach((id, idx) => {
    const tr = allTracks.find((t) => t.dbId === id);
    if (!tr) return;

    const chip = document.createElement('div');
    chip.className = 'queue-chip';

    const span = document.createElement('span');
    span.textContent = `${idx + 1}. ${tr.title}`;

    const btn = document.createElement('button');
    btn.textContent = '×';
    btn.title = 'Прибрати з черги';
    btn.addEventListener('click', () => {
      playNextQueue.splice(idx, 1);
      renderQueue();
    });

    chip.appendChild(span);
    chip.appendChild(btn);
    queueList.appendChild(chip);
  });
}

clearQueueBtn.addEventListener('click', () => {
  playNextQueue = [];
  renderQueue();
});

// --- Редактор треку ---
function openEditModal(track) {
  editingTrackId = track.dbId;
  pendingCoverBlob = undefined;
  if (pendingCoverPreviewUrl) {
    URL.revokeObjectURL(pendingCoverPreviewUrl);
    pendingCoverPreviewUrl = null;
  }

  editTitleInput.value = track.title;
  editArtistInput.value = track.artist;
  editCoverPreview.src = track.cover || '';
  editModal.classList.remove('hidden');
  editTitleInput.focus();
}

function closeEditModal() {
  editModal.classList.add('hidden');
  editingTrackId = null;
  pendingCoverBlob = undefined;
  if (pendingCoverPreviewUrl) {
    URL.revokeObjectURL(pendingCoverPreviewUrl);
    pendingCoverPreviewUrl = null;
  }
}

editCoverInput.addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  editCoverInput.value = '';
  if (!file || !file.type.startsWith('image/')) return;
  pendingCoverBlob = file;
  if (pendingCoverPreviewUrl) URL.revokeObjectURL(pendingCoverPreviewUrl);
  pendingCoverPreviewUrl = URL.createObjectURL(file);
  editCoverPreview.src = pendingCoverPreviewUrl;
});

removeEditCoverBtn.addEventListener('click', () => {
  pendingCoverBlob = null;
  editCoverPreview.removeAttribute('src');
});

saveEditBtn.addEventListener('click', async () => {
  const track = allTracks.find((t) => t.dbId === editingTrackId);
  if (!track) return closeEditModal();

  const newTitle = editTitleInput.value.trim() || track.title;
  const newArtist = editArtistInput.value.trim() || 'Невідомий виконавець';

  await updateTrackInDB(track.dbId, {
    title: newTitle,
    artist: newArtist,
    coverBlob: pendingCoverBlob
  });

  track.title = newTitle;
  track.artist = newArtist;

  if (pendingCoverBlob !== undefined) {
    if (track.cover?.startsWith('blob:')) URL.revokeObjectURL(track.cover);
    track.cover = pendingCoverBlob ? URL.createObjectURL(pendingCoverBlob) : null;
  }

  if (track.dbId === currentTrackId) {
    titleEl.textContent = track.title;
    artistEl.textContent = track.artist;
    setCover(track.cover);
    updateMediaSession(track);
    syncPipUI();
    fetchLyrics();
  }

  renderPlaylist();
  renderQueue();
  closeEditModal();
  showToast('Трек збережено');
});

closeEditModalBtn.addEventListener('click', closeEditModal);
cancelEditBtn.addEventListener('click', closeEditModal);
editModal.addEventListener('click', (e) => {
  if (e.target === editModal) closeEditModal();
});

// --- Утиліти ---
function formatTime(sec) {
  if (isNaN(sec)) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

function updateSliderFill(slider) {
  const min = parseFloat(slider.min) || 0;
  const max = parseFloat(slider.max) || 100;
  const val = ((slider.value - min) / (max - min)) * 100;
  slider.style.setProperty('--val', `${val}%`);
}

function setCover(coverUrl) {
  if (!coverUrl) {
    cover.classList.remove('visible');
    cover.removeAttribute('src');
    updateDynamicGlow(null);
    return;
  }
  if (cover.getAttribute('src') === coverUrl && cover.complete && cover.naturalWidth > 0) {
    cover.classList.add('visible');
    updateDynamicGlow(cover);
    return;
  }
  cover.classList.remove('visible');
  cover.src = coverUrl;
}

cover.addEventListener('load', () => {
  cover.classList.add('visible');
  updateDynamicGlow(cover);
});

cover.addEventListener('error', () => {
  cover.classList.remove('visible');
  updateDynamicGlow(null);
});

function applyPlaybackSpeed() {
  audio.playbackRate = playbackSpeed;
  if ('preservesPitch' in audio) audio.preservesPitch = false;
  if ('mozPreservesPitch' in audio) audio.mozPreservesPitch = false;
  if ('webkitPreservesPitch' in audio) audio.webkitPreservesPitch = false;
}

function updateMediaSession(track) {
  if (!('mediaSession' in navigator) || !track) return;
  navigator.mediaSession.metadata = new MediaMetadata({
    title: track.title,
    artist: track.artist,
    artwork: track.cover ? [{ src: track.cover, sizes: '512x512', type: 'image/png' }] : []
  });
}

function resetPlayerUI() {
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
  currentTrackId = null;
  setCover(null);
  titleEl.textContent = 'Завантаж треки';
  artistEl.textContent = 'Перетягни MP3 сюди або натисни кнопку праворуч';
  progress.value = 0;
  updateSliderFill(progress);
  currentEl.textContent = '0:00';
  durationEl.textContent = '0:00';
  playIcon.classList.remove('hidden');
  pauseIcon.classList.add('hidden');
  localStorage.removeItem('player_last_track_id');
  localStorage.removeItem('player_last_time');
  fetchLyrics();
  syncPipUI();
}

// --- Керування плейлистами ---
function renderPlaylistsBar() {
  playlistsListEl.innerHTML = '';

  const items = [
    { id: 'all', name: 'Усі треки', count: allTracks.length, custom: false },
    ...playlists.map((pl) => ({
      id: pl.id,
      name: pl.name,
      count: getTracksForPlaylist(pl.id).length,
      custom: true
    }))
  ];

  items.forEach((item) => {
    const chip = document.createElement('div');
    chip.className = 'playlist-chip' + (item.id === viewPlaylistId ? ' active' : '');

    const nameSpan = document.createElement('span');
    nameSpan.textContent = item.name;

    const countSpan = document.createElement('span');
    countSpan.className = 'pl-chip-count';
    countSpan.textContent = item.count;

    chip.appendChild(nameSpan);
    chip.appendChild(countSpan);

    if (item.custom) {
      const delBtn = document.createElement('button');
      delBtn.className = 'pl-chip-del';
      delBtn.title = 'Видалити плейлист';
      delBtn.textContent = '×';
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        deletePlaylist(item.id);
      });
      chip.appendChild(delBtn);
    }

    chip.addEventListener('click', () => {
      viewPlaylistId = item.id;
      localStorage.setItem('player_view_playlist', viewPlaylistId);
      renderPlaylistsBar();
      renderPlaylist();
    });

    playlistsListEl.appendChild(chip);
  });
}

function createPlaylist(name) {
  const trimmed = name.trim();
  if (!trimmed) return;
  const newPl = { id: 'pl_' + Date.now(), name: trimmed, trackIds: [] };
  playlists.push(newPl);
  savePlaylists();
  viewPlaylistId = newPl.id;
  localStorage.setItem('player_view_playlist', viewPlaylistId);
  renderPlaylistsBar();
  renderPlaylist();
}

function deletePlaylist(plId) {
  playlists = playlists.filter((p) => p.id !== plId);
  savePlaylists();
  if (viewPlaylistId === plId) {
    viewPlaylistId = 'all';
    localStorage.setItem('player_view_playlist', 'all');
  }
  if (playingPlaylistId === plId) playingPlaylistId = 'all';
  renderPlaylistsBar();
  renderPlaylist();
}

function openNewPlaylistForm() {
  newPlaylistForm.classList.remove('hidden');
  newPlaylistInput.value = '';
  newPlaylistInput.focus();
}

function closeNewPlaylistForm() {
  newPlaylistForm.classList.add('hidden');
  newPlaylistInput.value = '';
}

addPlaylistBtn.addEventListener('click', openNewPlaylistForm);
cancelPlaylistBtn.addEventListener('click', closeNewPlaylistForm);

savePlaylistBtn.addEventListener('click', () => {
  createPlaylist(newPlaylistInput.value);
  closeNewPlaylistForm();
});

newPlaylistInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    createPlaylist(newPlaylistInput.value);
    closeNewPlaylistForm();
  } else if (e.key === 'Escape') {
    closeNewPlaylistForm();
  }
});

function openPlaylistMenu(track, anchorBtn) {
  playlistMenu.innerHTML = '';

  const title = document.createElement('div');
  title.className = 'playlist-menu-title';
  title.textContent = 'Додати в плейлист';
  playlistMenu.appendChild(title);

  if (!playlists.length) {
    const empty = document.createElement('div');
    empty.className = 'playlist-menu-empty';
    empty.textContent = 'Поки немає плейлистів';
    playlistMenu.appendChild(empty);

    const createBtn = document.createElement('button');
    createBtn.className = 'pill-btn active';
    createBtn.textContent = '+ Створити плейлист';
    createBtn.addEventListener('click', () => {
      playlistMenu.classList.add('hidden');
      openNewPlaylistForm();
    });
    playlistMenu.appendChild(createBtn);
  } else {
    playlists.forEach((pl) => {
      const label = document.createElement('label');
      label.className = 'playlist-menu-item';

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = pl.trackIds.includes(track.dbId);
      cb.addEventListener('change', () => {
        if (cb.checked) {
          if (!pl.trackIds.includes(track.dbId)) pl.trackIds.push(track.dbId);
        } else {
          pl.trackIds = pl.trackIds.filter((id) => id !== track.dbId);
        }
        savePlaylists();
        renderPlaylistsBar();
        if (viewPlaylistId === pl.id) renderPlaylist();
      });

      const span = document.createElement('span');
      span.textContent = pl.name;

      label.appendChild(cb);
      label.appendChild(span);
      playlistMenu.appendChild(label);
    });
  }

  playlistMenu.classList.remove('hidden');

  const rect = anchorBtn.getBoundingClientRect();
  const menuW = playlistMenu.offsetWidth;
  const menuH = playlistMenu.offsetHeight;
  let left = rect.right - menuW;
  let top = rect.bottom + 6;

  if (left < 12) left = 12;
  if (top + menuH > window.innerHeight - 12) top = rect.top - menuH - 6;

  playlistMenu.style.left = `${left}px`;
  playlistMenu.style.top = `${top}px`;
}

document.addEventListener('click', (e) => {
  if (!playlistMenu.classList.contains('hidden') && !playlistMenu.contains(e.target)) {
    playlistMenu.classList.add('hidden');
  }
});

// --- Рендер списку треків ---
function renderPlaylist() {
  const query = searchInput.value.trim().toLowerCase();
  const visibleTracks = getTracksForPlaylist(viewPlaylistId);
  playlistEl.innerHTML = '';

  visibleTracks.forEach((track) => {
    if (query && !track.title.toLowerCase().includes(query) && !track.artist.toLowerCase().includes(query)) {
      return;
    }

    const li = document.createElement('li');
    if (track.dbId === currentTrackId) li.classList.add('active');
    li.draggable = !query;

    const handle = document.createElement('span');
    handle.className = 'drag-handle';
    handle.textContent = '⋮⋮';
    handle.title = 'Перетягни, щоб змінити порядок';

    const infoDiv = document.createElement('div');
    infoDiv.className = 'pl-info';

    const titleSpan = document.createElement('span');
    titleSpan.className = 'pl-title';
    titleSpan.textContent = track.title;

    const artistSpan = document.createElement('span');
    artistSpan.className = 'pl-artist';
    artistSpan.textContent = track.artist;

    infoDiv.appendChild(titleSpan);
    infoDiv.appendChild(artistSpan);

    const actionsDiv = document.createElement('div');
    actionsDiv.className = 'pl-actions';

    // Грати наступним
    const qBtn = document.createElement('button');
    qBtn.className = 'track-action-btn';
    qBtn.title = 'Грати наступним';
    qBtn.textContent = '⏭';
    qBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      addToQueue(track.dbId);
    });

    // Редагувати трек
    const editBtn = document.createElement('button');
    editBtn.className = 'track-action-btn';
    editBtn.title = 'Редагувати трек';
    editBtn.textContent = '✎';
    editBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openEditModal(track);
    });

    // Додати в плейлист
    const addBtn = document.createElement('button');
    addBtn.className = 'track-action-btn';
    addBtn.title = 'Додати в плейлист';
    addBtn.textContent = '+';
    addBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openPlaylistMenu(track, addBtn);
    });

    // Видалити
    const delBtn = document.createElement('button');
    delBtn.className = 'track-action-btn delete-btn';
    delBtn.title = viewPlaylistId === 'all' ? 'Видалити трек назавжди' : 'Прибрати з цього плейлиста';
    delBtn.textContent = '×';
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      removeTrack(track.dbId);
    });

    actionsDiv.appendChild(qBtn);
    actionsDiv.appendChild(editBtn);
    actionsDiv.appendChild(addBtn);
    actionsDiv.appendChild(delBtn);

    li.appendChild(handle);
    li.appendChild(infoDiv);
    li.appendChild(actionsDiv);

    li.addEventListener('click', () => {
      loadTrackById(track.dbId, viewPlaylistId);
      playTrack();
    });

    li.addEventListener('dragstart', (e) => {
      draggedTrackId = track.dbId;
      li.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
    });

    li.addEventListener('dragend', () => {
      draggedTrackId = null;
      li.classList.remove('dragging');
      document.querySelectorAll('.playlist li.drag-over').forEach((el) => el.classList.remove('drag-over'));
    });

    li.addEventListener('dragover', (e) => {
      if (draggedTrackId === null || draggedTrackId === track.dbId) return;
      e.preventDefault();
      li.classList.add('drag-over');
    });

    li.addEventListener('dragleave', () => li.classList.remove('drag-over'));

    li.addEventListener('drop', (e) => {
      if (draggedTrackId === null || draggedTrackId === track.dbId) return;
      e.preventDefault();
      e.stopPropagation();

      if (viewPlaylistId === 'all') {
        const fromIdx = allTracks.findIndex((t) => t.dbId === draggedTrackId);
        const toIdx = allTracks.findIndex((t) => t.dbId === track.dbId);
        if (fromIdx !== -1 && toIdx !== -1) {
          const [moved] = allTracks.splice(fromIdx, 1);
          allTracks.splice(toIdx, 0, moved);
          saveTrackOrder();
        }
      } else {
        const pl = playlists.find((p) => p.id === viewPlaylistId);
        if (pl) {
          const fromIdx = pl.trackIds.indexOf(draggedTrackId);
          const toIdx = pl.trackIds.indexOf(track.dbId);
          if (fromIdx !== -1 && toIdx !== -1) {
            const [moved] = pl.trackIds.splice(fromIdx, 1);
            pl.trackIds.splice(toIdx, 0, moved);
            savePlaylists();
          }
        }
      }

      renderPlaylist();
    });

    playlistEl.appendChild(li);
  });
}

async function removeTrack(dbId) {
  if (viewPlaylistId !== 'all') {
    const pl = playlists.find((p) => p.id === viewPlaylistId);
    if (pl) {
      pl.trackIds = pl.trackIds.filter((id) => id !== dbId);
      savePlaylists();
      renderPlaylistsBar();
      renderPlaylist();
    }
    return;
  }

  const idx = allTracks.findIndex((t) => t.dbId === dbId);
  if (idx === -1) return;
  const track = allTracks[idx];

  await deleteTrackFromDB(dbId);
  if (track.src?.startsWith('blob:')) URL.revokeObjectURL(track.src);
  if (track.cover?.startsWith('blob:')) URL.revokeObjectURL(track.cover);

  allTracks.splice(idx, 1);
  playlists.forEach((pl) => {
    pl.trackIds = pl.trackIds.filter((id) => id !== dbId);
  });
  playNextQueue = playNextQueue.filter((id) => id !== dbId);

  saveTrackOrder();
  savePlaylists();
  renderPlaylistsBar();
  renderQueue();

  if (allTracks.length === 0) {
    resetPlayerUI();
    renderPlaylist();
    return;
  }

  if (dbId === currentTrackId) {
    const wasPlaying = !audio.paused;
    const queue = getTracksForPlaylist(playingPlaylistId);
    const nextTrack = queue[0] || allTracks[0];
    loadTrackById(nextTrack.dbId, queue.length ? playingPlaylistId : 'all');
    wasPlaying ? playTrack() : pauseTrack();
  } else {
    renderPlaylist();
  }
}

function loadTrackById(dbId, plId = viewPlaylistId, restoreTime = null) {
  const track = allTracks.find((t) => t.dbId === dbId);
  if (!track) return;

  currentTrackId = dbId;
  playingPlaylistId = plId;
  pendingSeekTime = restoreTime;
  lastSavedTimeSec = -1;

  audio.src = track.src;
  applyPlaybackSpeed();
  titleEl.textContent = track.title;
  artistEl.textContent = track.artist;
  setCover(track.cover);
  updateMediaSession(track);

  progress.value = 0;
  updateSliderFill(progress);
  currentEl.textContent = '0:00';
  durationEl.textContent = '0:00';
  renderPlaylist();
  fetchLyrics();
  syncPipUI();

  if (restoreTime === null) {
    saveLastPlayedState(0);
  }
}

function playTrack() {
  if (!allTracks.length) return;
  if (currentTrackId == null) {
    const list = getTracksForPlaylist(viewPlaylistId);
    const first = list[0] || allTracks[0];
    if (first) loadTrackById(first.dbId, list.length ? viewPlaylistId : 'all');
  }
  initAudioEngine();
  applyPlaybackSpeed();
  audio.play();
}

function pauseTrack() {
  audio.pause();
}

function getAdjacentTrack(direction) {
  // Спочатку беремо з черги "Грати наступним"
  if (direction === 1 && playNextQueue.length > 0) {
    while (playNextQueue.length > 0) {
      const nextId = playNextQueue.shift();
      const queuedTrack = allTracks.find((t) => t.dbId === nextId);
      if (queuedTrack) {
        renderQueue();
        return queuedTrack;
      }
    }
    renderQueue();
  }

  let queue = getTracksForPlaylist(playingPlaylistId);
  if (!queue.length) {
    playingPlaylistId = 'all';
    queue = allTracks;
  }
  if (!queue.length) return null;

  const idx = queue.findIndex((t) => t.dbId === currentTrackId);

  if (direction === 1 && isShuffle && queue.length > 1) {
    let rand;
    do {
      rand = Math.floor(Math.random() * queue.length);
    } while (rand === idx);
    return queue[rand];
  }

  const nextIdx = idx === -1 ? 0 : (idx + direction + queue.length) % queue.length;
  return queue[nextIdx];
}

// --- Завантаження файлів і читання тегів ---
function parseFileName(fileName) {
  const cleanName = fileName.replace(/\.[^/.]+$/, '');
  const parts = cleanName.split(' - ');
  if (parts.length >= 2) {
    return { artist: parts[0].trim(), title: parts.slice(1).join(' - ').trim() };
  }
  return { artist: 'Невідомий виконавець', title: cleanName };
}

function readAudioTags(file) {
  return new Promise((resolve) => {
    const fallback = parseFileName(file.name);
    if (!window.jsmediatags) {
      resolve({ ...fallback, coverBlob: null });
      return;
    }

    window.jsmediatags.read(file, {
      onSuccess: (tag) => {
        const { title, artist, picture } = tag.tags;
        let coverBlob = null;
        if (picture) {
          coverBlob = new Blob([new Uint8Array(picture.data)], { type: picture.format });
        }
        resolve({
          title: title || fallback.title,
          artist: artist || fallback.artist,
          coverBlob
        });
      },
      onError: () => resolve({ ...fallback, coverBlob: null })
    });
  });
}

async function handleFiles(fileList) {
  const audioFiles = Array.from(fileList).filter((f) => f.type.startsWith('audio/'));
  if (!audioFiles.length) return;

  const wasEmpty = currentTrackId === null;
  let firstNewId = null;

  for (const file of audioFiles) {
    const meta = await readAudioTags(file);

    const existing = allTracks.find(
      (t) =>
        t.title.toLowerCase() === meta.title.toLowerCase() &&
        t.artist.toLowerCase() === meta.artist.toLowerCase()
    );

    let dbId;
    if (existing) {
      dbId = existing.dbId;
    } else {
      dbId = await saveTrackToDB({
        title: meta.title,
        artist: meta.artist,
        audioBlob: file,
        coverBlob: meta.coverBlob
      });

      allTracks.push({
        dbId,
        title: meta.title,
        artist: meta.artist,
        src: URL.createObjectURL(file),
        cover: meta.coverBlob ? URL.createObjectURL(meta.coverBlob) : null
      });
    }

    if (firstNewId === null) firstNewId = dbId;

    if (viewPlaylistId !== 'all') {
      const pl = playlists.find((p) => p.id === viewPlaylistId);
      if (pl && !pl.trackIds.includes(dbId)) {
        pl.trackIds.push(dbId);
      }
    }
  }

  saveTrackOrder();
  savePlaylists();
  renderPlaylistsBar();
  renderPlaylist();

  if (wasEmpty && firstNewId !== null) {
    loadTrackById(firstNewId, viewPlaylistId);
    playTrack();
  }
}

async function cleanupDuplicates() {
  const seen = new Map();
  const dupIds = new Set();
  const idRemap = new Map();

  for (const track of allTracks) {
    const key = `${track.title.trim().toLowerCase()}|||${track.artist.trim().toLowerCase()}`;
    if (seen.has(key)) {
      dupIds.add(track.dbId);
      idRemap.set(track.dbId, seen.get(key));
    } else {
      seen.set(key, track.dbId);
    }
  }

  let changed = false;

  if (dupIds.size > 0) {
    changed = true;
    for (const id of dupIds) await deleteTrackFromDB(id);
    allTracks = allTracks.filter((t) => {
      if (dupIds.has(t.dbId)) {
        if (t.src?.startsWith('blob:')) URL.revokeObjectURL(t.src);
        if (t.cover?.startsWith('blob:')) URL.revokeObjectURL(t.cover);
        return false;
      }
      return true;
    });
  }

  playlists.forEach((pl) => {
    const before = pl.trackIds.join(',');
    const unique = [];
    const set = new Set();
    for (const id of pl.trackIds) {
      const targetId = idRemap.get(id) ?? id;
      if (!set.has(targetId)) {
        set.add(targetId);
        unique.push(targetId);
      }
    }
    pl.trackIds = unique;
    if (pl.trackIds.join(',') !== before) changed = true;
  });

  if (changed) {
    saveTrackOrder();
    savePlaylists();
  }
}

fileInput.addEventListener('change', (e) => {
  handleFiles(e.target.files);
  fileInput.value = '';
});

searchInput.addEventListener('input', renderPlaylist);

playerEl.addEventListener('dragover', (e) => {
  if (draggedTrackId !== null) return;
  e.preventDefault();
  playerEl.classList.add('dragover');
});

playerEl.addEventListener('dragleave', () => playerEl.classList.remove('dragover'));

playerEl.addEventListener('drop', (e) => {
  if (draggedTrackId !== null) return;
  e.preventDefault();
  playerEl.classList.remove('dragover');
  if (e.dataTransfer.files?.length) handleFiles(e.dataTransfer.files);
});

// --- Кнопки плеєра ---
playBtn.addEventListener('click', () => {
  if (!allTracks.length) return;
  audio.paused ? playTrack() : pauseTrack();
});

prevBtn.addEventListener('click', () => {
  const prev = getAdjacentTrack(-1);
  if (!prev) return;
  loadTrackById(prev.dbId, playingPlaylistId);
  playTrack();
});

nextBtn.addEventListener('click', () => {
  const next = getAdjacentTrack(1);
  if (!next) return;
  loadTrackById(next.dbId, playingPlaylistId);
  playTrack();
});

shuffleBtn.addEventListener('click', () => {
  isShuffle = !isShuffle;
  shuffleBtn.classList.toggle('active', isShuffle);
  localStorage.setItem('player_shuffle', String(isShuffle));
});

repeatBtn.addEventListener('click', () => {
  isRepeat = !isRepeat;
  repeatBtn.classList.toggle('active', isRepeat);
  localStorage.setItem('player_repeat', String(isRepeat));
});

audio.addEventListener('play', () => {
  playIcon.classList.add('hidden');
  pauseIcon.classList.remove('hidden');
  syncPipUI();
});

audio.addEventListener('pause', () => {
  playIcon.classList.remove('hidden');
  pauseIcon.classList.add('hidden');
  saveLastPlayedState();
  syncPipUI();
});

audio.addEventListener('loadedmetadata', () => {
  durationEl.textContent = formatTime(audio.duration);
  applyPlaybackSpeed();

  if (pendingSeekTime !== null) {
    const safeTime = pendingSeekTime < audio.duration - 1 ? pendingSeekTime : 0;
    audio.currentTime = safeTime;
    progress.value = audio.duration ? (safeTime / audio.duration) * 100 : 0;
    updateSliderFill(progress);
    currentEl.textContent = formatTime(safeTime);
    pendingSeekTime = null;
  }
  syncPipUI();
});

audio.addEventListener('timeupdate', () => {
  if (audio.duration) {
    progress.value = (audio.currentTime / audio.duration) * 100;
    updateSliderFill(progress);
    currentEl.textContent = formatTime(audio.currentTime);
    syncActiveLyric();
    syncPipUI();

    const sec = Math.floor(audio.currentTime);
    if (sec !== lastSavedTimeSec) {
      lastSavedTimeSec = sec;
      saveLastPlayedState(sec);
    }
  }
});

progress.addEventListener('input', () => {
  if (audio.duration) {
    audio.currentTime = (progress.value / 100) * audio.duration;
    updateSliderFill(progress);
    saveLastPlayedState();
    syncActiveLyric();
    syncPipUI();
  }
});

audio.addEventListener('ended', () => {
  if (isRepeat) {
    audio.currentTime = 0;
    playTrack();
  } else {
    const next = getAdjacentTrack(1);
    if (next) {
      loadTrackById(next.dbId, playingPlaylistId);
      playTrack();
    }
  }
});

window.addEventListener('beforeunload', () => saveLastPlayedState());

// --- Гучність і Mute ---
function setVolume(val) {
  const clamped = Math.max(0, Math.min(1, val));
  audio.volume = clamped;
  volumeSlider.value = clamped;
  updateSliderFill(volumeSlider);
  localStorage.setItem('player_volume', clamped);

  const isMuted = clamped === 0;
  volIcon.classList.toggle('hidden', isMuted);
  muteIcon.classList.toggle('hidden', !isMuted);
  if (!isMuted) lastVolume = clamped;
}

volumeSlider.addEventListener('input', () => setVolume(parseFloat(volumeSlider.value)));

muteBtn.addEventListener('click', () => {
  if (audio.volume > 0) {
    lastVolume = audio.volume;
    setVolume(0);
  } else {
    setVolume(lastVolume || 0.7);
  }
});

// --- Вкладки ---
document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach((c) => c.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(btn.dataset.tab).classList.add('active');
    if (btn.dataset.tab === 'lyricsTab') syncActiveLyric();
  });
});

// --- Еквалайзер, Bass Boost і Швидкість ---
function saveFxState() {
  localStorage.setItem('player_fx', JSON.stringify({
    bass: parseFloat(eqBassSlider.value),
    mid: parseFloat(eqMidSlider.value),
    treble: parseFloat(eqTrebleSlider.value),
    bassBoost: isBassBoost,
    speed: playbackSpeed
  }));
}

function updateEqUI() {
  eqBassVal.textContent = `${eqBassSlider.value > 0 ? '+' : ''}${eqBassSlider.value} dB`;
  eqMidVal.textContent = `${eqMidSlider.value > 0 ? '+' : ''}${eqMidSlider.value} dB`;
  eqTrebleVal.textContent = `${eqTrebleSlider.value > 0 ? '+' : ''}${eqTrebleSlider.value} dB`;
  updateSliderFill(eqBassSlider);
  updateSliderFill(eqMidSlider);
  updateSliderFill(eqTrebleSlider);

  if (bassFilter) bassFilter.gain.value = parseFloat(eqBassSlider.value);
  if (midFilter) midFilter.gain.value = parseFloat(eqMidSlider.value);
  if (trebleFilter) trebleFilter.gain.value = parseFloat(eqTrebleSlider.value);
  saveFxState();
}

[eqBassSlider, eqMidSlider, eqTrebleSlider].forEach((sl) => sl.addEventListener('input', updateEqUI));

bassBoostBtn.addEventListener('click', () => {
  isBassBoost = !isBassBoost;
  bassBoostBtn.classList.toggle('active', isBassBoost);
  if (boostFilter) boostFilter.gain.value = isBassBoost ? 8 : 0;
  saveFxState();
});

resetEqBtn.addEventListener('click', () => {
  eqBassSlider.value = 0;
  eqMidSlider.value = 0;
  eqTrebleSlider.value = 0;
  isBassBoost = false;
  bassBoostBtn.classList.remove('active');
  if (boostFilter) boostFilter.gain.value = 0;
  updateEqUI();
});

function setSpeed(val) {
  playbackSpeed = parseFloat(val);
  speedSlider.value = playbackSpeed;
  speedVal.textContent = `${playbackSpeed.toFixed(2)}x`;
  updateSliderFill(speedSlider);
  applyPlaybackSpeed();

  speedPresetBtns.forEach((btn) => {
    btn.classList.toggle('active', Math.abs(parseFloat(btn.dataset.speed) - playbackSpeed) < 0.01);
  });
  saveFxState();
}

speedSlider.addEventListener('input', () => setSpeed(speedSlider.value));
speedPresetBtns.forEach((btn) => btn.addEventListener('click', () => setSpeed(btn.dataset.speed)));

// --- Гарячі клавіші на сторінці ---
document.addEventListener('keydown', (e) => {
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;

  if (e.code === 'Space') {
    e.preventDefault();
    if (allTracks.length) audio.paused ? playTrack() : pauseTrack();
  } else if (e.code === 'ArrowRight') {
    if (audio.duration) audio.currentTime = Math.min(audio.duration, audio.currentTime + 5);
  } else if (e.code === 'ArrowLeft') {
    if (audio.duration) audio.currentTime = Math.max(0, audio.currentTime - 5);
  } else if (e.code === 'ArrowUp') {
    e.preventDefault();
    setVolume(audio.volume + 0.05);
  } else if (e.code === 'ArrowDown') {
    e.preventDefault();
    setVolume(audio.volume - 0.05);
  } else if (e.code === 'KeyM') {
    muteBtn.click();
  }
});

// --- Media Session API ---
if ('mediaSession' in navigator) {
  navigator.mediaSession.setActionHandler('play', () => playTrack());
  navigator.mediaSession.setActionHandler('pause', () => pauseTrack());
  navigator.mediaSession.setActionHandler('previoustrack', () => prevBtn.click());
  navigator.mediaSession.setActionHandler('nexttrack', () => nextBtn.click());
}

// Прокрутка списку плейлистів коліщатком миші
playlistsListEl.addEventListener('wheel', (e) => {
  if (e.deltaY !== 0) {
    e.preventDefault();
    playlistsListEl.scrollLeft += e.deltaY;
  }
}, { passive: false });

// --- Старт ---
async function init() {
  try {
    const savedDesign = JSON.parse(localStorage.getItem('player_design'));
    if (savedDesign) design = { ...DEFAULT_DESIGN, ...savedDesign };
  } catch {}

  try {
    const bgBlob = await getAssetFromDB('custom_bg');
    if (bgBlob) customBgUrl = URL.createObjectURL(bgBlob);
  } catch {}

  applyDesign();

  const savedVol = localStorage.getItem('player_volume');
  setVolume(savedVol !== null ? parseFloat(savedVol) : 0.7);

  isShuffle = localStorage.getItem('player_shuffle') === 'true';
  isRepeat = localStorage.getItem('player_repeat') === 'true';
  shuffleBtn.classList.toggle('active', isShuffle);
  repeatBtn.classList.toggle('active', isRepeat);

  try {
    const savedFx = JSON.parse(localStorage.getItem('player_fx'));
    if (savedFx) {
      if (savedFx.bass != null) eqBassSlider.value = savedFx.bass;
      if (savedFx.mid != null) eqMidSlider.value = savedFx.mid;
      if (savedFx.treble != null) eqTrebleSlider.value = savedFx.treble;
      isBassBoost = Boolean(savedFx.bassBoost);
      bassBoostBtn.classList.toggle('active', isBassBoost);
      playbackSpeed = savedFx.speed != null ? parseFloat(savedFx.speed) : 1.0;
    }
  } catch {}

  updateEqUI();
  setSpeed(playbackSpeed);

  try {
    const savedPls = JSON.parse(localStorage.getItem('player_playlists'));
    if (Array.isArray(savedPls)) playlists = savedPls;
  } catch {}

  const savedViewPl = localStorage.getItem('player_view_playlist');
  if (savedViewPl === 'all' || playlists.some((p) => p.id === savedViewPl)) {
    viewPlaylistId = savedViewPl;
  }

  try {
    const savedTracks = await getAllTracksFromDB();
    const savedOrder = JSON.parse(localStorage.getItem('player_order') || '[]');

    savedTracks.sort((a, b) => {
      const ia = savedOrder.indexOf(a.id);
      const ib = savedOrder.indexOf(b.id);
      if (ia === -1 && ib === -1) return a.id - b.id;
      if (ia === -1) return 1;
      if (ib === -1) return -1;
      return ia - ib;
    });

    savedTracks.forEach((rec) => {
      allTracks.push({
        dbId: rec.id,
        title: rec.title,
        artist: rec.artist,
        src: URL.createObjectURL(rec.audioBlob),
        cover: rec.coverBlob ? URL.createObjectURL(rec.coverBlob) : null
      });
    });
  } catch (err) {
    console.error('Помилка читання IndexedDB:', err);
  }

  await cleanupDuplicates();

  renderPlaylistsBar();
  renderPlaylist();
  renderQueue();

  if (allTracks.length) {
    const lastId = parseInt(localStorage.getItem('player_last_track_id'), 10);
    const lastTime = parseFloat(localStorage.getItem('player_last_time'));
    const lastPlId = localStorage.getItem('player_last_playlist_id') || 'all';
    const validPl = lastPlId === 'all' || playlists.some((p) => p.id === lastPlId) ? lastPlId : 'all';

    const foundTrack = allTracks.find((t) => t.dbId === lastId);
    const startTrack = foundTrack || allTracks[0];
    const startTime = foundTrack && !isNaN(lastTime) ? lastTime : null;

    loadTrackById(startTrack.dbId, validPl, startTime);
  }
}

init();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
