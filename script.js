const tracks = [];

// DOM-элементы
const playerEl = document.getElementById('player');
const audio = document.getElementById('audio');
const cover = document.getElementById('cover');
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

const playlistEl = document.getElementById('playlist');
const fileInput = document.getElementById('fileInput');
const searchInput = document.getElementById('searchInput');

// FX / Эквалайзер / Скорость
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

// Дизайн / Кастомизация
const colorAccent1 = document.getElementById('colorAccent1');
const colorAccent2 = document.getElementById('colorAccent2');
const colorBg = document.getElementById('colorBg');
const radiusSlider = document.getElementById('radiusSlider');
const radiusVal = document.getElementById('radiusVal');
const glassSlider = document.getElementById('glassSlider');
const glassVal = document.getElementById('glassVal');
const dynamicBgToggle = document.getElementById('dynamicBgToggle');
const visualizerToggle = document.getElementById('visualizerToggle');
const resetDesignBtn = document.getElementById('resetDesignBtn');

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
  visualizer: true
};

let design = { ...DEFAULT_DESIGN };

// Состояние плеера
let currentIndex = 0;
let isShuffle = false;
let isRepeat = false;
let isBassBoost = false;
let lastVolume = 0.7;
let playbackSpeed = 1.0;
let draggedIndex = null;
let pendingSeekTime = null;
let lastSavedTimeSec = -1;

// Web Audio API
let audioCtx = null;
let analyser = null;
let bassFilter = null;
let midFilter = null;
let trebleFilter = null;
let boostFilter = null;
let dataArray = null;

// --- IndexedDB ---
const DB_NAME = 'MusicPlayerDB';
const STORE_NAME = 'tracks';

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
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

function saveTrackOrder() {
  const ids = tracks.map((t) => t.dbId).filter((id) => id != null);
  localStorage.setItem('player_order', JSON.stringify(ids));
}

function saveLastPlayedState(forceTime = null) {
  const track = tracks[currentIndex];
  if (!track || track.dbId == null) return;
  localStorage.setItem('player_last_track_id', String(track.dbId));
  const sec = forceTime !== null ? forceTime : audio.currentTime;
  if (!isNaN(sec)) {
    localStorage.setItem('player_last_time', String(Math.floor(sec)));
  }
}

// --- Цвет верхней панели (PWA / theme-color) ---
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

// --- Кастомизация дизайна ---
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
  radiusSlider.value = design.radius;
  radiusVal.textContent = `${design.radius}px`;
  glassSlider.value = design.glass;
  glassVal.textContent = `${Math.round(design.glass * 100)}%`;
  dynamicBgToggle.checked = design.dynamicBg;
  visualizerToggle.checked = design.visualizer;

  updateSliderFill(radiusSlider);
  updateSliderFill(glassSlider);

  visualizerCanvas.classList.toggle('hidden', !design.visualizer);

  if (design.dynamicBg && cover.classList.contains('visible')) {
    updateDynamicGlow(cover);
  } else {
    glow1.style.background = design.accent1;
    glow2.style.background = design.accent2;
    setTitleBarColor(design.bg);
  }

  localStorage.setItem('player_design', JSON.stringify(design));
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

radiusSlider.addEventListener('input', () => {
  design.radius = parseInt(radiusSlider.value, 10);
  applyDesign();
});

glassSlider.addEventListener('input', () => {
  design.glass = parseFloat(glassSlider.value);
  applyDesign();
});

dynamicBgToggle.addEventListener('change', () => {
  design.dynamicBg = dynamicBgToggle.checked;
  applyDesign();
});

visualizerToggle.addEventListener('change', () => {
  design.visualizer = visualizerToggle.checked;
  applyDesign();
});

resetDesignBtn.addEventListener('click', () => {
  design = { ...DEFAULT_DESIGN };
  applyDesign();
});

// --- Web Audio API: Визуализатор + Эквалайзер ---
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
  analyser.fftSize = 128;
  dataArray = new Uint8Array(analyser.frequencyBinCount);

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

  if (!design.visualizer || !analyser || audio.paused) return;

  analyser.getByteFrequencyData(dataArray);
  const bars = 36;
  const gap = 3;
  const barWidth = (w - gap * (bars - 1)) / bars;

  const grad = visCtx.createLinearGradient(0, h, 0, 0);
  grad.addColorStop(0, design.accent1);
  grad.addColorStop(1, design.accent2);
  visCtx.fillStyle = grad;

  for (let i = 0; i < bars; i++) {
    const val = dataArray[i] / 255;
    const barH = Math.max(3, val * (h - 10));
    const x = i * (barWidth + gap);
    const y = h - barH;

    visCtx.beginPath();
    visCtx.roundRect(x, y, barWidth, barH, [3, 3, 0, 0]);
    visCtx.fill();
  }
}

// --- Динамический фон из обложки ---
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

// --- Утилиты ---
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
  setCover(null);
  titleEl.textContent = 'Загрузи треки';
  artistEl.textContent = 'Перетащи MP3 сюда или нажми кнопку справа';
  progress.value = 0;
  updateSliderFill(progress);
  currentEl.textContent = '0:00';
  durationEl.textContent = '0:00';
  playIcon.classList.remove('hidden');
  pauseIcon.classList.add('hidden');
  localStorage.removeItem('player_last_track_id');
  localStorage.removeItem('player_last_time');
}

// --- Плейлист, поиск и сортировка мышкой ---
function renderPlaylist() {
  const query = searchInput.value.trim().toLowerCase();
  playlistEl.innerHTML = '';

  tracks.forEach((track, index) => {
    if (query && !track.title.toLowerCase().includes(query) && !track.artist.toLowerCase().includes(query)) {
      return;
    }

    const li = document.createElement('li');
    if (index === currentIndex) li.classList.add('active');
    li.draggable = !query;

    const handle = document.createElement('span');
    handle.className = 'drag-handle';
    handle.textContent = '⋮⋮';
    handle.title = 'Перетащи, чтобы изменить порядок';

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

    const delBtn = document.createElement('button');
    delBtn.className = 'delete-btn';
    delBtn.title = 'Удалить трек';
    delBtn.textContent = '×';
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      removeTrack(index);
    });

    li.appendChild(handle);
    li.appendChild(infoDiv);
    li.appendChild(delBtn);

    li.addEventListener('click', () => {
      loadTrack(index);
      playTrack();
    });

    li.addEventListener('dragstart', (e) => {
      draggedIndex = index;
      li.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
    });

    li.addEventListener('dragend', () => {
      draggedIndex = null;
      li.classList.remove('dragging');
      document.querySelectorAll('.playlist li.drag-over').forEach((el) => el.classList.remove('drag-over'));
    });

    li.addEventListener('dragover', (e) => {
      if (draggedIndex === null || draggedIndex === index) return;
      e.preventDefault();
      li.classList.add('drag-over');
    });

    li.addEventListener('dragleave', () => {
      li.classList.remove('drag-over');
    });

    li.addEventListener('drop', (e) => {
      if (draggedIndex === null || draggedIndex === index) return;
      e.preventDefault();
      e.stopPropagation();

      const currentTrackObj = tracks[currentIndex];
      const [moved] = tracks.splice(draggedIndex, 1);
      tracks.splice(index, 0, moved);
      currentIndex = tracks.indexOf(currentTrackObj);

      saveTrackOrder();
      renderPlaylist();
    });

    playlistEl.appendChild(li);
  });
}

async function removeTrack(index) {
  const track = tracks[index];
  if (!track) return;

  if (track.dbId != null) await deleteTrackFromDB(track.dbId);
  if (track.src?.startsWith('blob:')) URL.revokeObjectURL(track.src);
  if (track.cover?.startsWith('blob:')) URL.revokeObjectURL(track.cover);

  tracks.splice(index, 1);
  saveTrackOrder();

  if (tracks.length === 0) {
    currentIndex = 0;
    resetPlayerUI();
    renderPlaylist();
    return;
  }

  if (index === currentIndex) {
    const wasPlaying = !audio.paused;
    if (currentIndex >= tracks.length) currentIndex = 0;
    loadTrack(currentIndex);
    wasPlaying ? playTrack() : pauseTrack();
  } else {
    if (index < currentIndex) currentIndex--;
    renderPlaylist();
  }
}

function loadTrack(index, restoreTime = null) {
  if (!tracks.length) return;
  currentIndex = index;
  pendingSeekTime = restoreTime;
  lastSavedTimeSec = -1;

  const track = tracks[currentIndex];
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

  if (restoreTime === null) {
    saveLastPlayedState(0);
  }
}

function playTrack() {
  if (!tracks.length) return;
  initAudioEngine();
  applyPlaybackSpeed();
  audio.play();
}

function pauseTrack() {
  audio.pause();
}

function getNextIndex() {
  if (isShuffle && tracks.length > 1) {
    let rand;
    do {
      rand = Math.floor(Math.random() * tracks.length);
    } while (rand === currentIndex);
    return rand;
  }
  return (currentIndex + 1) % tracks.length;
}

// --- Загрузка файлов и чтение тегов ---
function parseFileName(fileName) {
  const cleanName = fileName.replace(/\.[^/.]+$/, '');
  const parts = cleanName.split(' - ');
  if (parts.length >= 2) {
    return { artist: parts[0].trim(), title: parts.slice(1).join(' - ').trim() };
  }
  return { artist: 'Неизвестный исполнитель', title: cleanName };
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

  const wasEmpty = tracks.length === 0;

  for (const file of audioFiles) {
    const meta = await readAudioTags(file);
    const dbId = await saveTrackToDB({
      title: meta.title,
      artist: meta.artist,
      audioBlob: file,
      coverBlob: meta.coverBlob
    });

    tracks.push({
      dbId,
      title: meta.title,
      artist: meta.artist,
      src: URL.createObjectURL(file),
      cover: meta.coverBlob ? URL.createObjectURL(meta.coverBlob) : null
    });
  }

  saveTrackOrder();
  renderPlaylist();

  if (wasEmpty) {
    loadTrack(0);
    playTrack();
  }
}

fileInput.addEventListener('change', (e) => {
  handleFiles(e.target.files);
  fileInput.value = '';
});

searchInput.addEventListener('input', renderPlaylist);

playerEl.addEventListener('dragover', (e) => {
  if (draggedIndex !== null) return;
  e.preventDefault();
  playerEl.classList.add('dragover');
});

playerEl.addEventListener('dragleave', () => {
  playerEl.classList.remove('dragover');
});

playerEl.addEventListener('drop', (e) => {
  if (draggedIndex !== null) return;
  e.preventDefault();
  playerEl.classList.remove('dragover');
  if (e.dataTransfer.files?.length) handleFiles(e.dataTransfer.files);
});

// --- Кнопки плеера ---
playBtn.addEventListener('click', () => {
  if (!tracks.length) return;
  audio.paused ? playTrack() : pauseTrack();
});

prevBtn.addEventListener('click', () => {
  if (!tracks.length) return;
  currentIndex = (currentIndex - 1 + tracks.length) % tracks.length;
  loadTrack(currentIndex);
  playTrack();
});

nextBtn.addEventListener('click', () => {
  if (!tracks.length) return;
  loadTrack(getNextIndex());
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

// Синхронизация иконок и сохранение позиции
audio.addEventListener('play', () => {
  playIcon.classList.add('hidden');
  pauseIcon.classList.remove('hidden');
});

audio.addEventListener('pause', () => {
  playIcon.classList.remove('hidden');
  pauseIcon.classList.add('hidden');
  saveLastPlayedState();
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
});

audio.addEventListener('timeupdate', () => {
  if (audio.duration) {
    progress.value = (audio.currentTime / audio.duration) * 100;
    updateSliderFill(progress);
    currentEl.textContent = formatTime(audio.currentTime);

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
  }
});

audio.addEventListener('ended', () => {
  if (isRepeat) {
    audio.currentTime = 0;
    playTrack();
  } else {
    loadTrack(getNextIndex());
    playTrack();
  }
});

window.addEventListener('beforeunload', () => saveLastPlayedState());

// --- Громкость и Mute ---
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
  });
});

// --- Эквалайзер, Bass Boost и Скорость ---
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

// --- Горячие клавиши на странице ---
document.addEventListener('keydown', (e) => {
  if (document.activeElement === searchInput) return;

  if (e.code === 'Space') {
    e.preventDefault();
    if (tracks.length) audio.paused ? playTrack() : pauseTrack();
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

// --- Старт ---
async function init() {
  try {
    const savedDesign = JSON.parse(localStorage.getItem('player_design'));
    if (savedDesign) design = { ...DEFAULT_DESIGN, ...savedDesign };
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
      tracks.push({
        dbId: rec.id,
        title: rec.title,
        artist: rec.artist,
        src: URL.createObjectURL(rec.audioBlob),
        cover: rec.coverBlob ? URL.createObjectURL(rec.coverBlob) : null
      });
    });
  } catch (err) {
    console.error('Ошибка чтения IndexedDB:', err);
  }

  if (tracks.length) {
    const lastId = parseInt(localStorage.getItem('player_last_track_id'), 10);
    const lastTime = parseFloat(localStorage.getItem('player_last_time'));
    const foundIndex = tracks.findIndex((t) => t.dbId === lastId);

    const startIndex = foundIndex !== -1 ? foundIndex : 0;
    const startTime = foundIndex !== -1 && !isNaN(lastTime) ? lastTime : null;
    loadTrack(startIndex, startTime);
  }
}

init();

// Регистрация PWA (работает на GitHub Pages)
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
