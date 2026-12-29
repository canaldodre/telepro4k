(() => {
  "use strict";

  const STORAGE_KEYS = {
    script: "telepro4k_script",
    presets: "telepro4k_presets",
    settings: "telepro4k_settings",
    localQuota: "telepro4k_local_quota",
  };

  const DEFAULT_SCRIPT = [
    "Bem-vindo ao TELEPRO4K!",
    "Este é o seu estúdio de teleprompter com gravação em até 4K UHD (3840 × 2160).",
    "Posicione seus olhos na linha azul logo acima para manter contato visual natural com a lente da câmera.",
    "Você pode gravar até 50 vídeos por dia com duração máxima de 5 minutos cada.",
    "Depois de atingir 50 vídeos no mesmo dia, o modo limite é ativado automaticamente e novos vídeos podem ser salvos com até 30 segundos cada.",
    "Abra o botão Roteiro para colar seu texto, ajuste a velocidade e pressione Espaço para rolar ou R para começar a gravar!",
  ].join("\n\n");

  const RES_PRESETS = {
    "4k": { label: "4K UHD", width: 3840, height: 2160, bitrate: 25_000_000 },
    "1080p": { label: "1080p", width: 1920, height: 1080, bitrate: 10_000_000 },
    "720p": { label: "720p", width: 1280, height: 720, bitrate: 5_000_000 },
  };

  const DEFAULT_SETTINGS = {
    resolution: "4k",
    fontSize: 42,
    speed: 56,
    opacity: 52,
    width: 72,
    countdown: true,
    autoScroll: true,
    mirrorText: false,
    mirrorCam: true,
    grid: false,
    cameraId: "",
    micId: "",
    facingMode: "user",
  };

  const state = {
    settings: loadSettings(),
    quota: {
      date: "",
      count_today: 0,
      limited_count_today: 0,
      daily_full_limit: 50,
      remaining_full: 50,
      limit_reached: false,
      max_duration_seconds: 300,
      normal_max_seconds: 300,
      limited_max_seconds: 30,
      videos_dir: "",
    },
    videos: [],
    stream: null,
    audioCtx: null,
    analyser: null,
    vuRaf: null,
    scrollRaf: null,
    isScrolling: false,
    scrollPos: 0,
    lastFrameTs: 0,
    mediaRecorder: null,
    recordedChunks: [],
    isRecording: false,
    isPaused: false,
    isCountingDown: false,
    countdownTimer: null,
    recTickTimer: null,
    recSegmentStart: 0,
    recAccumulatedMs: 0,
    recMaxSeconds: 300,
    chosenMimeType: "",
    toastTimer: null,
    lastSavedBlob: null,
    lastSavedFilename: "",
    standaloneMode: location.hostname.endsWith(".github.io") || location.hostname.endsWith(".pages.dev") || location.hostname.endsWith(".vercel.app") || location.hostname.endsWith(".netlify.app"),
  };

  const el = {
    cameraPreview: document.getElementById("cameraPreview"),
    cameraPrompt: document.getElementById("cameraPrompt"),
    cameraPromptText: document.getElementById("cameraPromptText"),
    btnStartCamera: document.getElementById("btnStartCamera"),
    actualResBadge: document.getElementById("actualResBadge"),
    quotaPill: document.getElementById("quotaPill"),
    quotaText: document.getElementById("quotaText"),
    limitBanner: document.getElementById("limitBanner"),
    recBadge: document.getElementById("recBadge"),
    recStateLabel: document.getElementById("recStateLabel"),
    recTimer: document.getElementById("recTimer"),
    recMaxTimer: document.getElementById("recMaxTimer"),
    dockTimer: document.getElementById("dockTimer"),
    dockLimit: document.getElementById("dockLimit"),
    progressFill: document.getElementById("progressFill"),
    framingGrid: document.getElementById("framingGrid"),
    prompterOverlay: document.getElementById("prompterOverlay"),
    prompterViewport: document.getElementById("prompterViewport"),
    prompterTrack: document.getElementById("prompterTrack"),
    countdownOverlay: document.getElementById("countdownOverlay"),
    countdownNumber: document.getElementById("countdownNumber"),
    savingOverlay: document.getElementById("savingOverlay"),
    savingTitle: document.getElementById("savingTitle"),
    savingSubtitle: document.getElementById("savingSubtitle"),
    btnPlayPause: document.getElementById("btnPlayPause"),
    playPauseIcon: document.getElementById("playPauseIcon"),
    playPauseLabel: document.getElementById("playPauseLabel"),
    btnResetScroll: document.getElementById("btnResetScroll"),
    speedSliderQuick: document.getElementById("speedSliderQuick"),
    speedValueQuick: document.getElementById("speedValueQuick"),
    btnRecord: document.getElementById("btnRecord"),
    btnPauseRec: document.getElementById("btnPauseRec"),
    pauseRecIcon: document.getElementById("pauseRecIcon"),
    vuFill: document.getElementById("vuFill"),
    resolutionQuick: document.getElementById("resolutionQuick"),
    btnFlipCam: document.getElementById("btnFlipCam"),
    btnMirrorCam: document.getElementById("btnMirrorCam"),
    btnToggleScript: document.getElementById("btnToggleScript"),
    btnToggleSettings: document.getElementById("btnToggleSettings"),
    btnToggleGallery: document.getElementById("btnToggleGallery"),
    galleryCount: document.getElementById("galleryCount"),
    scriptDrawer: document.getElementById("scriptDrawer"),
    settingsDrawer: document.getElementById("settingsDrawer"),
    galleryDrawer: document.getElementById("galleryDrawer"),
    scriptInput: document.getElementById("scriptInput"),
    statWords: document.getElementById("statWords"),
    statDuration: document.getElementById("statDuration"),
    importScriptInput: document.getElementById("importScriptInput"),
    btnSaveScriptPreset: document.getElementById("btnSaveScriptPreset"),
    btnClearScript: document.getElementById("btnClearScript"),
    savedScriptsList: document.getElementById("savedScriptsList"),
    cameraSelect: document.getElementById("cameraSelect"),
    micSelect: document.getElementById("micSelect"),
    resolutionSelect: document.getElementById("resolutionSelect"),
    fontSizeSlider: document.getElementById("fontSizeSlider"),
    fontSizeValue: document.getElementById("fontSizeValue"),
    speedSlider: document.getElementById("speedSlider"),
    speedValue: document.getElementById("speedValue"),
    opacitySlider: document.getElementById("opacitySlider"),
    opacityValue: document.getElementById("opacityValue"),
    widthSlider: document.getElementById("widthSlider"),
    widthValue: document.getElementById("widthValue"),
    chkCountdown: document.getElementById("chkCountdown"),
    chkAutoScroll: document.getElementById("chkAutoScroll"),
    chkMirrorText: document.getElementById("chkMirrorText"),
    chkMirrorCam: document.getElementById("chkMirrorCam"),
    chkGrid: document.getElementById("chkGrid"),
    btnOpenFolder: document.getElementById("btnOpenFolder"),
    btnRefreshGallery: document.getElementById("btnRefreshGallery"),
    galleryList: document.getElementById("galleryList"),
    previewModal: document.getElementById("previewModal"),
    previewTitle: document.getElementById("previewTitle"),
    previewVideo: document.getElementById("previewVideo"),
    previewMeta: document.getElementById("previewMeta"),
    btnShareSaved: document.getElementById("btnShareSaved"),
    btnDownloadSaved: document.getElementById("btnDownloadSaved"),
    btnClosePreview: document.getElementById("btnClosePreview"),
    btnPreviewOpenFolder: document.getElementById("btnPreviewOpenFolder"),
    btnRecordAnother: document.getElementById("btnRecordAnother"),
    quotaModal: document.getElementById("quotaModal"),
    btnCloseQuota: document.getElementById("btnCloseQuota"),
    quotaStatsGrid: document.getElementById("quotaStatsGrid"),
    toast: document.getElementById("toast"),
  };

  function loadSettings() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.settings) || "{}");
      return { ...DEFAULT_SETTINGS, ...saved };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(state.settings));
    } catch {
      // ignora erro de storage
    }
  }

  function formatMMSS(totalSeconds) {
    const s = Math.max(0, Math.floor(totalSeconds));
    const mm = String(Math.floor(s / 60)).padStart(2, "0");
    const ss = String(s % 60).padStart(2, "0");
    return `${mm}:${ss}`;
  }

  function formatBytes(bytes) {
    if (!bytes || bytes <= 0) return "0 MB";
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  }

  function showToast(msg, duration = 3200) {
    el.toast.textContent = msg;
    el.toast.classList.remove("hidden");
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      el.toast.classList.add("hidden");
    }, duration);
  }

  // ---- Script & Teleprompter Rendering ----
  function loadScript() {
    const saved = localStorage.getItem(STORAGE_KEYS.script);
    return saved !== null && saved.length > 0 ? saved : DEFAULT_SCRIPT;
  }

  function renderScript() {
    const raw = el.scriptInput.value;
    localStorage.setItem(STORAGE_KEYS.script, raw);

    el.prompterTrack.textContent = "";
    const paragraphs = raw.split(/\n+/).map((p) => p.trim()).filter(Boolean);
    if (paragraphs.length === 0) {
      const p = document.createElement("p");
      p.textContent = "Adicione seu roteiro no botão 'Roteiro' para começar.";
      el.prompterTrack.appendChild(p);
    } else {
      for (const text of paragraphs) {
        const p = document.createElement("p");
        p.textContent = text;
        el.prompterTrack.appendChild(p);
      }
    }

    const words = raw.trim() ? raw.trim().split(/\s+/).length : 0;
    const estSeconds = Math.round((words / 135) * 60);
    el.statWords.textContent = `${words} palavra${words === 1 ? "" : "s"}`;
    el.statDuration.textContent = `Tempo est.: ${formatMMSS(estSeconds)}`;
  }

  function loadPresets() {
    try {
      const list = JSON.parse(localStorage.getItem(STORAGE_KEYS.presets) || "[]");
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }

  function renderPresets() {
    const presets = loadPresets();
    el.savedScriptsList.textContent = "";
    if (presets.length === 0) {
      const empty = document.createElement("div");
      empty.className = "field-hint";
      empty.textContent = "Nenhum rascunho salvo ainda.";
      el.savedScriptsList.appendChild(empty);
      return;
    }
    presets.forEach((item, idx) => {
      const row = document.createElement("div");
      row.className = "saved-script-item";

      const loadBtn = document.createElement("button");
      loadBtn.type = "button";
      loadBtn.className = "load-btn";
      loadBtn.textContent = item.title;
      loadBtn.addEventListener("click", () => {
        el.scriptInput.value = item.content;
        renderScript();
        resetScroll();
        showToast("Roteiro carregado!");
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "del-btn";
      delBtn.textContent = "✕";
      delBtn.title = "Remover rascunho";
      delBtn.addEventListener("click", () => {
        const next = loadPresets().filter((_, i) => i !== idx);
        localStorage.setItem(STORAGE_KEYS.presets, JSON.stringify(next));
        renderPresets();
      });

      row.appendChild(loadBtn);
      row.appendChild(delBtn);
      el.savedScriptsList.appendChild(row);
    });
  }

  function applySettingsToUI() {
    const s = state.settings;
    el.prompterOverlay.style.setProperty("--prompter-font-size", `${s.fontSize}px`);
    el.prompterOverlay.style.setProperty("--prompter-opacity", String(s.opacity / 100));
    el.prompterOverlay.style.setProperty("--prompter-width", `${s.width}%`);
    el.prompterTrack.classList.toggle("mirrored", s.mirrorText);
    el.cameraPreview.classList.toggle("mirrored", s.mirrorCam);
    el.btnMirrorCam.classList.toggle("active", s.mirrorCam);
    el.framingGrid.classList.toggle("hidden", !s.grid);

    el.fontSizeSlider.value = s.fontSize;
    el.fontSizeValue.textContent = `${s.fontSize} px`;
    el.speedSlider.value = s.speed;
    el.speedSliderQuick.value = s.speed;
    el.speedValue.textContent = `${s.speed} px/s`;
    el.speedValueQuick.textContent = String(s.speed);
    el.opacitySlider.value = s.opacity;
    el.opacityValue.textContent = `${s.opacity}%`;
    el.widthSlider.value = s.width;
    el.widthValue.textContent = `${s.width}%`;
    el.resolutionSelect.value = s.resolution;
    el.resolutionQuick.value = s.resolution;
    el.chkCountdown.checked = s.countdown;
    el.chkAutoScroll.checked = s.autoScroll;
    el.chkMirrorText.checked = s.mirrorText;
    el.chkMirrorCam.checked = s.mirrorCam;
    el.chkGrid.checked = s.grid;
  }

  // ---- Teleprompter Scrolling ----
  function updatePlayPauseUI() {
    el.playPauseIcon.textContent = state.isScrolling ? "❚❚" : "▶";
    el.playPauseLabel.textContent = state.isScrolling ? "Pausar" : "Rolar";
    el.btnPlayPause.classList.toggle("active", state.isScrolling);
  }

  function stepScroll(ts) {
    if (!state.isScrolling) return;
    if (!state.lastFrameTs) state.lastFrameTs = ts;
    const dt = Math.min(0.1, (ts - state.lastFrameTs) / 1000);
    state.lastFrameTs = ts;

    state.scrollPos += state.settings.speed * dt;
    const maxScroll = Math.max(0, el.prompterViewport.scrollHeight - el.prompterViewport.clientHeight);
    if (state.scrollPos >= maxScroll) {
      state.scrollPos = maxScroll;
      el.prompterViewport.scrollTop = maxScroll;
      stopScroll();
      return;
    }
    el.prompterViewport.scrollTop = state.scrollPos;
    state.scrollRaf = requestAnimationFrame(stepScroll);
  }

  function startScroll() {
    if (state.isScrolling) return;
    state.isScrolling = true;
    state.scrollPos = el.prompterViewport.scrollTop;
    state.lastFrameTs = 0;
    updatePlayPauseUI();
    state.scrollRaf = requestAnimationFrame(stepScroll);
  }

  function stopScroll() {
    state.isScrolling = false;
    if (state.scrollRaf) {
      cancelAnimationFrame(state.scrollRaf);
      state.scrollRaf = null;
    }
    updatePlayPauseUI();
  }

  function toggleScroll() {
    if (state.isScrolling) stopScroll();
    else startScroll();
  }

  function resetScroll() {
    stopScroll();
    state.scrollPos = 0;
    el.prompterViewport.scrollTop = 0;
  }

  // ---- Camera & Audio ----
  function pickSupportedMimeType() {
    const candidates = [
      "video/mp4;codecs=avc1.640033,mp4a.40.2",
      "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
      "video/mp4",
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm",
    ];
    for (const mime of candidates) {
      if (window.MediaRecorder && MediaRecorder.isTypeSupported(mime)) {
        return mime;
      }
    }
    return "";
  }

  async function populateDevices() {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const cams = devices.filter((d) => d.kind === "videoinput");
      const mics = devices.filter((d) => d.kind === "audioinput");

      el.cameraSelect.textContent = "";
      cams.forEach((cam, i) => {
        const opt = document.createElement("option");
        opt.value = cam.deviceId;
        opt.textContent = cam.label || `Câmera ${i + 1}`;
        el.cameraSelect.appendChild(opt);
      });
      if (state.settings.cameraId && cams.some((c) => c.deviceId === state.settings.cameraId)) {
        el.cameraSelect.value = state.settings.cameraId;
      }

      el.micSelect.textContent = "";
      mics.forEach((mic, i) => {
        const opt = document.createElement("option");
        opt.value = mic.deviceId;
        opt.textContent = mic.label || `Microfone ${i + 1}`;
        el.micSelect.appendChild(opt);
      });
      if (state.settings.micId && mics.some((m) => m.deviceId === state.settings.micId)) {
        el.micSelect.value = state.settings.micId;
      }
    } catch (err) {
      console.warn("enumerateDevices falhou:", err);
    }
  }

  function startVuMeter(stream) {
    try {
      if (state.vuRaf) cancelAnimationFrame(state.vuRaf);
      if (state.audioCtx) state.audioCtx.close().catch(() => {});

      const audioTracks = stream.getAudioTracks();
      if (!audioTracks.length) return;

      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      state.audioCtx = ctx;
      state.analyser = analyser;

      const data = new Uint8Array(analyser.frequencyBinCount);
      const loop = () => {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const avg = sum / data.length;
        const pct = Math.min(100, Math.round((avg / 120) * 100));
        el.vuFill.style.width = `${pct}%`;
        state.vuRaf = requestAnimationFrame(loop);
      };
      state.vuRaf = requestAnimationFrame(loop);
    } catch (err) {
      console.warn("VU meter indisponível:", err);
    }
  }

  function stopCurrentStream() {
    if (state.stream) {
      state.stream.getTracks().forEach((t) => t.stop());
      state.stream = null;
    }
  }

  function updateActualResolutionBadge() {
    const track = state.stream?.getVideoTracks()[0];
    if (!track) {
      el.actualResBadge.textContent = "Sem câmera";
      return;
    }
    const settings = track.getSettings();
    const w = settings.width || 0;
    const h = settings.height || 0;
    const fps = settings.frameRate ? ` ${Math.round(settings.frameRate)}fps` : "";
    const preset = RES_PRESETS[state.settings.resolution] || RES_PRESETS["4k"];

    if (w >= 3800 || h >= 2100) {
      el.actualResBadge.textContent = `4K ${w}×${h}${fps}`;
      el.actualResBadge.classList.remove("fallback");
    } else if (w > 0 && h > 0) {
      el.actualResBadge.textContent = `${w}×${h}${fps}`;
      el.actualResBadge.classList.toggle("fallback", state.settings.resolution === "4k" && w < 3800);
      if (state.settings.resolution === "4k" && w < 3800) {
        el.actualResBadge.title = `Solicitado ${preset.width}×${preset.height}, câmera entregou ${w}×${h}`;
      }
    } else {
      el.actualResBadge.textContent = preset.label;
    }
  }

  async function initCamera() {
    const preset = RES_PRESETS[state.settings.resolution] || RES_PRESETS["4k"];
    const videoConstraints = {
      width: { ideal: preset.width },
      height: { ideal: preset.height },
      frameRate: { ideal: 30, max: 60 },
    };
    if (state.settings.cameraId) {
      videoConstraints.deviceId = { exact: state.settings.cameraId };
    } else {
      videoConstraints.facingMode = state.settings.facingMode || "user";
    }
    const audioConstraints = {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    };
    if (state.settings.micId) {
      audioConstraints.deviceId = { exact: state.settings.micId };
    }

    try {
      stopCurrentStream();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: videoConstraints,
        audio: audioConstraints,
      });
      state.stream = stream;
      el.cameraPreview.srcObject = stream;
      el.cameraPrompt.classList.add("hidden");
      await populateDevices();
      updateActualResolutionBadge();
      startVuMeter(stream);
    } catch (err) {
      console.error("Erro ao iniciar câmera:", err);
      el.cameraPrompt.classList.remove("hidden");
      el.cameraPromptText.textContent =
        "Não foi possível acessar a câmera/microfone. Verifique as permissões do Google Chrome em Ajustes do Sistema > Privacidade e Segurança.";
      showToast("Erro ao acessar câmera/microfone.", 4500);
    }
  }

  // ---- Quota & API (com fallback local standalone para PWA no iPhone) ----
  function localTodayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function readLocalQuota() {
    const day = localTodayKey();
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.localQuota) || "{}");
      const entry = raw[day] || { count: 0, limited_count: 0 };
      const count = Number(entry.count || 0);
      const limitedCount = Number(entry.limited_count || 0);
      const limitReached = count >= 50;
      return {
        date: day,
        count_today: count,
        limited_count_today: limitedCount,
        daily_full_limit: 50,
        remaining_full: Math.max(0, 50 - count),
        limit_reached: limitReached,
        max_duration_seconds: limitReached ? 30 : 300,
        normal_max_seconds: 300,
        limited_max_seconds: 30,
        ffmpeg_available: false,
        videos_dir: "Salvo no dispositivo",
      };
    } catch {
      return {
        date: day,
        count_today: 0,
        limited_count_today: 0,
        daily_full_limit: 50,
        remaining_full: 50,
        limit_reached: false,
        max_duration_seconds: 300,
        normal_max_seconds: 300,
        limited_max_seconds: 30,
        ffmpeg_available: false,
        videos_dir: "Salvo no dispositivo",
      };
    }
  }

  function bumpLocalQuota() {
    const day = localTodayKey();
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.localQuota) || "{}");
      const entry = raw[day] || { count: 0, limited_count: 0 };
      const wasLimited = Number(entry.count || 0) >= 50;
      entry.count = Number(entry.count || 0) + 1;
      if (wasLimited) entry.limited_count = Number(entry.limited_count || 0) + 1;
      raw[day] = entry;
      localStorage.setItem(STORAGE_KEYS.localQuota, JSON.stringify(raw));
    } catch {
      // ignora erro de storage
    }
    return readLocalQuota();
  }

  async function fetchQuota() {
    if (state.standaloneMode) {
      state.quota = readLocalQuota();
      updateQuotaUI();
      return;
    }
    try {
      const res = await fetch("/api/quota", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      state.standaloneMode = false;
      state.quota = await res.json();
      updateQuotaUI();
    } catch {
      state.standaloneMode = true;
      state.quota = readLocalQuota();
      updateQuotaUI();
    }
  }

  async function fetchVideos() {
    if (state.standaloneMode) {
      state.quota = readLocalQuota();
      state.videos = [];
      updateQuotaUI();
      renderGallery();
      return;
    }
    try {
      const res = await fetch("/api/videos", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      state.standaloneMode = false;
      state.videos = data.videos || [];
      if (data.quota) state.quota = data.quota;
      updateQuotaUI();
      renderGallery();
    } catch {
      state.standaloneMode = true;
      state.quota = readLocalQuota();
      state.videos = [];
      updateQuotaUI();
      renderGallery();
    }
  }

  function updateQuotaUI() {
    const q = state.quota;
    const maxSec = q.max_duration_seconds || 300;
    const maxLabel = formatMMSS(maxSec);

    el.quotaPill.classList.remove("warning", "limited");
    if (q.limit_reached) {
      el.quotaPill.classList.add("limited");
      el.quotaText.textContent = `Limite ${q.count_today}/${q.daily_full_limit} · Máx: ${maxLabel}`;
      el.limitBanner.classList.remove("hidden");
    } else if (q.remaining_full <= 5) {
      el.quotaPill.classList.add("warning");
      el.quotaText.textContent = `Hoje: ${q.count_today}/${q.daily_full_limit} (${q.remaining_full} rest.) · Máx: ${maxLabel}`;
      el.limitBanner.classList.add("hidden");
    } else {
      el.quotaText.textContent = `Hoje: ${q.count_today}/${q.daily_full_limit} · Máx: ${maxLabel}`;
      el.limitBanner.classList.add("hidden");
    }

    if (!state.isRecording) {
      el.dockLimit.textContent = `/ ${maxLabel}`;
      el.recMaxTimer.textContent = maxLabel;
    }

    el.galleryCount.textContent = String(state.videos.length);
  }

  function renderQuotaModal() {
    const q = state.quota;
    el.quotaStatsGrid.textContent = "";
    const stats = [
      ["Data local", q.date || "—"],
      ["Vídeos salvos hoje", `${q.count_today} / ${q.daily_full_limit}`],
      ["Restantes em 5:00", String(q.remaining_full)],
      ["Duração máx. agora", formatMMSS(q.max_duration_seconds)],
      ["Salvos no modo 30s hoje", String(q.limited_count_today || 0)],
      ["Modo", state.standaloneMode ? "Offline (App)" : (q.ffmpeg_available ? "Mac + FFmpeg" : "Local")],
    ];
    for (const [label, value] of stats) {
      const box = document.createElement("div");
      box.className = "quota-stat-box";
      const sp = document.createElement("span");
      sp.textContent = label;
      const st = document.createElement("strong");
      st.textContent = value;
      box.appendChild(sp);
      box.appendChild(st);
      el.quotaStatsGrid.appendChild(box);
    }
  }

  function renderGallery() {
    el.galleryList.textContent = "";
    el.btnOpenFolder.classList.toggle("hidden", state.standaloneMode);
    if (state.standaloneMode) {
      const info = document.createElement("p");
      info.className = "field-hint";
      info.textContent = "Modo app independente: após cada gravação, use 'Salvar no Fotos / Compartilhar' ou 'Baixar MP4' para guardar o vídeo direto no seu iPhone ou computador.";
      el.galleryList.appendChild(info);
      return;
    }
    if (!state.videos.length) {
      const empty = document.createElement("p");
      empty.className = "field-hint";
      empty.textContent = "Nenhum vídeo salvo ainda.";
      el.galleryList.appendChild(empty);
      return;
    }

    for (const v of state.videos) {
      const card = document.createElement("div");
      card.className = "video-card";

      const player = document.createElement("video");
      player.src = v.url;
      player.controls = true;
      player.preload = "metadata";

      const meta = document.createElement("div");
      meta.className = "video-card-meta";

      const modeTag = document.createElement("span");
      modeTag.className = `tag ${v.limited_mode ? "limit" : "full"}`;
      modeTag.textContent = v.limited_mode ? "Modo 30s" : "Até 5 min";

      const durTag = document.createElement("span");
      durTag.className = "tag";
      durTag.textContent = formatMMSS(v.duration_seconds || 0);

      const resTag = document.createElement("span");
      resTag.className = "tag";
      resTag.textContent = v.width && v.height ? `${v.width}×${v.height}` : v.requested_res || "Vídeo";

      const sizeTag = document.createElement("span");
      sizeTag.className = "tag";
      sizeTag.textContent = formatBytes(v.size_bytes);

      meta.append(modeTag, durTag, resTag, sizeTag);

      const name = document.createElement("div");
      name.className = "field-hint";
      name.textContent = `${v.filename} · ${v.created_at.replace("T", " ")}`;

      const actions = document.createElement("div");
      actions.className = "video-card-actions";

      const dl = document.createElement("a");
      dl.href = v.download_url;
      dl.download = v.filename;
      dl.className = "subtle-btn";
      dl.textContent = "Baixar";

      const del = document.createElement("button");
      del.type = "button";
      del.className = "subtle-btn danger-btn";
      del.textContent = "Excluir";
      del.addEventListener("click", async () => {
        if (!confirm("Excluir este vídeo do disco? A cota diária usada não será estornada.")) return;
        try {
          const r = await fetch(`/api/videos/${encodeURIComponent(v.filename)}`, { method: "DELETE" });
          if (r.ok) {
            showToast("Vídeo excluído.");
            fetchVideos();
          }
        } catch {
          showToast("Erro ao excluir vídeo.");
        }
      });

      actions.append(dl, del);
      card.append(player, name, meta, actions);
      el.galleryList.appendChild(card);
    }
  }

  // ---- Recording ----
  function getActiveElapsedMs() {
    if (!state.isRecording) return 0;
    if (state.isPaused) return state.recAccumulatedMs;
    return state.recAccumulatedMs + (performance.now() - state.recSegmentStart);
  }

  function updateRecordingTimerUI() {
    const elapsedSec = getActiveElapsedMs() / 1000;
    const maxSec = state.recMaxSeconds;
    const clampedSec = Math.min(elapsedSec, maxSec);
    const pct = Math.min(100, (clampedSec / maxSec) * 100);

    el.recTimer.textContent = formatMMSS(clampedSec);
    el.dockTimer.textContent = formatMMSS(clampedSec);
    el.progressFill.style.width = `${pct}%`;

    const remaining = maxSec - elapsedSec;
    el.progressFill.classList.remove("warning", "critical");
    if (remaining <= 5) {
      el.progressFill.classList.add("critical");
    } else if (remaining <= 10) {
      el.progressFill.classList.add("warning");
    }

    if (elapsedSec >= maxSec && state.isRecording) {
      showToast(
        state.quota.limit_reached
          ? "Limite de 30 segundos atingido — salvando vídeo!"
          : "Limite de 5 minutos atingido — salvando vídeo!",
        4200
      );
      stopRecording();
    }
  }

  async function beginCountdownThenRecord() {
    if (state.isRecording || state.isCountingDown) return;
    if (!state.stream) {
      await initCamera();
      if (!state.stream) return;
    }

    await fetchQuota();
    state.recMaxSeconds = state.quota.max_duration_seconds || 300;
    el.recMaxTimer.textContent = formatMMSS(state.recMaxSeconds);
    el.dockLimit.textContent = `/ ${formatMMSS(state.recMaxSeconds)}`;

    if (!state.settings.countdown) {
      startRecordingNow();
      return;
    }

    state.isCountingDown = true;
    let count = 3;
    el.countdownNumber.textContent = String(count);
    el.countdownOverlay.classList.remove("hidden");

    const tick = () => {
      count -= 1;
      if (count <= 0) {
        el.countdownOverlay.classList.add("hidden");
        state.isCountingDown = false;
        startRecordingNow();
        return;
      }
      el.countdownNumber.textContent = String(count);
      // Reinicia animação CSS
      el.countdownNumber.style.animation = "none";
      void el.countdownNumber.offsetWidth;
      el.countdownNumber.style.animation = "";
      state.countdownTimer = setTimeout(tick, 1000);
    };
    state.countdownTimer = setTimeout(tick, 1000);
  }

  function startRecordingNow() {
    if (!state.stream || state.isRecording) return;

    const preset = RES_PRESETS[state.settings.resolution] || RES_PRESETS["4k"];
    const mimeType = pickSupportedMimeType();
    state.chosenMimeType = mimeType;

    const options = {
      videoBitsPerSecond: preset.bitrate,
      audioBitsPerSecond: 192_000,
    };
    if (mimeType) options.mimeType = mimeType;

    let recorder;
    try {
      recorder = new MediaRecorder(state.stream, options);
    } catch {
      recorder = new MediaRecorder(state.stream);
      state.chosenMimeType = recorder.mimeType || "video/webm";
    }

    state.recordedChunks = [];
    state.mediaRecorder = recorder;
    state.isRecording = true;
    state.isPaused = false;
    state.recAccumulatedMs = 0;
    state.recSegmentStart = performance.now();

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        state.recordedChunks.push(ev.data);
      }
    };

    recorder.onstop = handleRecordingStopped;

    recorder.start(1000);

    el.btnRecord.classList.add("recording");
    el.btnPauseRec.classList.remove("hidden");
    el.pauseRecIcon.textContent = "❚❚";
    el.recBadge.classList.remove("hidden", "paused");
    el.recStateLabel.textContent = state.quota.limit_reached ? "REC · 30s" : "REC";
    el.progressFill.style.width = "0%";

    state.recTickTimer = setInterval(updateRecordingTimerUI, 200);
    updateRecordingTimerUI();

    if (state.settings.autoScroll) {
      startScroll();
    }
  }

  function togglePauseRecording() {
    if (!state.isRecording || !state.mediaRecorder) return;
    if (!state.isPaused) {
      state.recAccumulatedMs += performance.now() - state.recSegmentStart;
      state.isPaused = true;
      state.mediaRecorder.pause();
      stopScroll();
      el.pauseRecIcon.textContent = "▶";
      el.recBadge.classList.add("paused");
      el.recStateLabel.textContent = "PAUSADO";
    } else {
      state.recSegmentStart = performance.now();
      state.isPaused = false;
      state.mediaRecorder.resume();
      if (state.settings.autoScroll) startScroll();
      el.pauseRecIcon.textContent = "❚❚";
      el.recBadge.classList.remove("paused");
      el.recStateLabel.textContent = state.quota.limit_reached ? "REC · 30s" : "REC";
    }
  }

  function stopRecording() {
    if (state.isCountingDown) {
      clearTimeout(state.countdownTimer);
      state.isCountingDown = false;
      el.countdownOverlay.classList.add("hidden");
      return;
    }
    if (!state.isRecording || !state.mediaRecorder) return;

    const finalElapsedMs = getActiveElapsedMs();
    state.recAccumulatedMs = finalElapsedMs;
    state.isRecording = false;
    state.isPaused = false;

    clearInterval(state.recTickTimer);
    state.recTickTimer = null;
    stopScroll();

    el.btnRecord.classList.remove("recording");
    el.btnPauseRec.classList.add("hidden");
    el.recBadge.classList.add("hidden");
    el.recBadge.classList.remove("paused");

    if (state.mediaRecorder.state !== "inactive") {
      state.mediaRecorder.stop();
    }
  }

  async function handleRecordingStopped() {
    const durationSec = Math.round((state.recAccumulatedMs / 1000) * 100) / 100;
    const mime = state.chosenMimeType || state.recordedChunks[0]?.type || "video/webm";
    const blob = new Blob(state.recordedChunks, { type: mime });
    state.recordedChunks = [];

    if (blob.size === 0) {
      showToast("Nenhum dado de vídeo capturado.");
      return;
    }

    if (state.standaloneMode) {
      const ext = mime.includes("mp4") ? "mp4" : "webm";
      const fname = `TELEPRO4K_${Date.now()}.${ext}`;
      const wasLimited = state.quota.limit_reached;
      const localQuota = bumpLocalQuota();
      state.quota = localQuota;
      state.lastSavedBlob = blob;
      state.lastSavedFilename = fname;
      const localUrl = URL.createObjectURL(blob);
      openPreviewModal({
        filename: fname,
        url: localUrl,
        download_url: localUrl,
        duration_seconds: Math.min(durationSec, wasLimited ? 30 : 300),
        limited_mode: wasLimited,
        trimmed_to_limit: durationSec > (wasLimited ? 30.5 : 300.5),
        width: state.stream?.getVideoTracks()[0]?.getSettings().width || null,
        height: state.stream?.getVideoTracks()[0]?.getSettings().height || null,
        requested_res: state.settings.resolution.toUpperCase(),
        size_bytes: blob.size,
      });
      el.progressFill.style.width = "0%";
      el.dockTimer.textContent = "00:00";
      el.recTimer.textContent = "00:00";
      updateQuotaUI();
      showToast("Vídeo pronto! Toque em 'Salvar no Fotos' ou 'Baixar MP4'.", 4200);
      return;
    }

    el.savingOverlay.classList.remove("hidden");
    el.savingTitle.textContent = "Salvando vídeo...";
    el.savingSubtitle.textContent =
      state.quota.limit_reached
        ? "Modo limite (30s): verificando duração e gerando MP4..."
        : "Verificando limite de 5 min e otimizando MP4...";

    try {
      const res = await fetch("/api/save", {
        method: "POST",
        headers: {
          "Content-Type": mime,
          "X-Filename": "TELEPRO4K",
          "X-Duration-Seconds": String(durationSec),
          "X-Requested-Res": state.settings.resolution.toUpperCase(),
        },
        body: blob,
      });
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        throw new Error(payload.error || `HTTP ${res.status}`);
      }

      state.quota = payload.quota;
      state.lastSavedBlob = blob;
      state.lastSavedFilename = payload.video.filename;
      updateQuotaUI();
      await fetchVideos();
      openPreviewModal(payload.video);
    } catch (err) {
      console.warn("Modo local no dispositivo:", err);
      const ext = mime.includes("mp4") ? "mp4" : "webm";
      const fname = `TELEPRO4K_${Date.now()}.${ext}`;
      const wasLimited = state.quota.limit_reached;
      const localQuota = bumpLocalQuota();
      state.quota = localQuota;
      state.lastSavedBlob = blob;
      state.lastSavedFilename = fname;
      const localUrl = URL.createObjectURL(blob);
      openPreviewModal({
        filename: fname,
        url: localUrl,
        download_url: localUrl,
        duration_seconds: Math.min(durationSec, wasLimited ? 30 : 300),
        limited_mode: wasLimited,
        trimmed_to_limit: durationSec > (wasLimited ? 30.5 : 300.5),
        width: state.stream?.getVideoTracks()[0]?.getSettings().width || null,
        height: state.stream?.getVideoTracks()[0]?.getSettings().height || null,
        requested_res: state.settings.resolution.toUpperCase(),
        size_bytes: blob.size,
      });
      showToast("Vídeo pronto! Toque em 'Salvar no Fotos' ou 'Baixar'.", 4200);
    } finally {
      el.savingOverlay.classList.add("hidden");
      el.progressFill.style.width = "0%";
      el.dockTimer.textContent = "00:00";
      el.recTimer.textContent = "00:00";
      updateQuotaUI();
    }
  }

  function openPreviewModal(video) {
    el.previewTitle.textContent = video.trimmed_to_limit
      ? "Vídeo salvo (cortado no limite)"
      : "Vídeo salvo com sucesso";
    el.previewVideo.src = video.url;
    el.btnDownloadSaved.href = video.download_url;
    el.btnDownloadSaved.download = video.filename;

    // Botão nativo de salvar no Fotos / Compartilhar (iPhone Safari)
    let canShareFiles = false;
    if (state.lastSavedBlob && navigator.canShare) {
      try {
        const testFile = new File([state.lastSavedBlob], video.filename, {
          type: state.lastSavedBlob.type || "video/mp4",
        });
        canShareFiles = navigator.canShare({ files: [testFile] });
      } catch {
        canShareFiles = false;
      }
    }
    el.btnShareSaved.classList.toggle("hidden", !canShareFiles);
    el.btnPreviewOpenFolder.classList.toggle("hidden", state.standaloneMode);

    el.previewMeta.textContent = "";
    const pills = [
      video.limited_mode ? "Modo Limite (máx. 30s)" : "Modo Completo (máx. 5:00)",
      `Duração: ${formatMMSS(video.duration_seconds)}`,
      video.width && video.height ? `Resolução: ${video.width}×${video.height}` : `Alvo: ${video.requested_res}`,
      `Tamanho: ${formatBytes(video.size_bytes)}`,
      `Hoje: ${state.quota.count_today}/${state.quota.daily_full_limit}`,
    ];
    for (const txt of pills) {
      const sp = document.createElement("span");
      sp.className = "tag";
      sp.textContent = txt;
      el.previewMeta.appendChild(sp);
    }
    el.previewModal.classList.remove("hidden");
  }

  function closePreviewModal() {
    el.previewVideo.pause();
    el.previewVideo.removeAttribute("src");
    el.previewVideo.load();
    el.previewModal.classList.add("hidden");
  }

  // ---- Drawers ----
  function toggleDrawer(targetId) {
    const ids = ["scriptDrawer", "settingsDrawer", "galleryDrawer"];
    const buttons = {
      scriptDrawer: el.btnToggleScript,
      settingsDrawer: el.btnToggleSettings,
      galleryDrawer: el.btnToggleGallery,
    };
    const isOpening = document.getElementById(targetId).classList.contains("hidden");
    for (const id of ids) {
      document.getElementById(id).classList.add("hidden");
      buttons[id].classList.remove("active");
    }
    if (isOpening) {
      document.getElementById(targetId).classList.remove("hidden");
      buttons[targetId].classList.add("active");
      if (targetId === "galleryDrawer") fetchVideos();
    }
  }

  async function openVideosFolder() {
    try {
      await fetch("/api/open-folder", { method: "POST" });
      showToast("Pasta de vídeos aberta no Finder.");
    } catch {
      showToast("Não foi possível abrir a pasta.");
    }
  }

  // ---- Event Wiring ----
  function wireEvents() {
    el.btnStartCamera.addEventListener("click", initCamera);
    el.btnPlayPause.addEventListener("click", toggleScroll);
    el.btnResetScroll.addEventListener("click", resetScroll);
    el.btnRecord.addEventListener("click", () => {
      if (state.isRecording || state.isCountingDown) stopRecording();
      else beginCountdownThenRecord();
    });
    el.btnPauseRec.addEventListener("click", togglePauseRecording);

    el.btnFlipCam.addEventListener("click", async () => {
      state.settings.cameraId = "";
      state.settings.facingMode = state.settings.facingMode === "user" ? "environment" : "user";
      state.settings.mirrorCam = state.settings.facingMode === "user";
      saveSettings();
      applySettingsToUI();
      if (!state.isRecording) await initCamera();
      showToast(state.settings.facingMode === "user" ? "Câmera frontal" : "Câmera traseira");
    });

    el.btnShareSaved.addEventListener("click", async () => {
      if (!state.lastSavedBlob) return;
      const fname = state.lastSavedFilename || `TELEPRO4K_${Date.now()}.mp4`;
      const file = new File([state.lastSavedBlob], fname, {
        type: state.lastSavedBlob.type || "video/mp4",
      });
      try {
        await navigator.share({
          files: [file],
          title: "TELEPRO4K",
        });
      } catch (err) {
        if (err?.name !== "AbortError") {
          showToast("Use 'Baixar MP4' para salvar nos Arquivos.");
        }
      }
    });

    el.btnMirrorCam.addEventListener("click", () => {
      state.settings.mirrorCam = !state.settings.mirrorCam;
      saveSettings();
      applySettingsToUI();
    });

    el.btnToggleScript.addEventListener("click", () => toggleDrawer("scriptDrawer"));
    el.btnToggleSettings.addEventListener("click", () => toggleDrawer("settingsDrawer"));
    el.btnToggleGallery.addEventListener("click", () => toggleDrawer("galleryDrawer"));

    document.querySelectorAll("[data-close]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-close");
        document.getElementById(id)?.classList.add("hidden");
        el.btnToggleScript.classList.remove("active");
        el.btnToggleSettings.classList.remove("active");
        el.btnToggleGallery.classList.remove("active");
      });
    });

    el.quotaPill.addEventListener("click", () => {
      fetchQuota().then(() => {
        renderQuotaModal();
        el.quotaModal.classList.remove("hidden");
      });
    });
    el.btnCloseQuota.addEventListener("click", () => el.quotaModal.classList.add("hidden"));
    el.quotaModal.addEventListener("click", (e) => {
      if (e.target === el.quotaModal) el.quotaModal.classList.add("hidden");
    });

    el.btnClosePreview.addEventListener("click", closePreviewModal);
    el.btnRecordAnother.addEventListener("click", () => {
      closePreviewModal();
      resetScroll();
    });
    el.btnPreviewOpenFolder.addEventListener("click", openVideosFolder);
    el.btnOpenFolder.addEventListener("click", openVideosFolder);
    el.btnRefreshGallery.addEventListener("click", fetchVideos);

    el.scriptInput.addEventListener("input", renderScript);
    el.btnClearScript.addEventListener("click", () => {
      el.scriptInput.value = "";
      renderScript();
      resetScroll();
    });
    el.btnSaveScriptPreset.addEventListener("click", () => {
      const content = el.scriptInput.value.trim();
      if (!content) {
        showToast("Digite um roteiro antes de salvar.");
        return;
      }
      const defaultTitle = content.split(/\n/)[0].slice(0, 36) || "Roteiro";
      const title = prompt("Nome do roteiro:", defaultTitle);
      if (!title) return;
      const list = loadPresets();
      list.unshift({ title: title.trim(), content });
      localStorage.setItem(STORAGE_KEYS.presets, JSON.stringify(list.slice(0, 20)));
      renderPresets();
      showToast("Roteiro salvo!");
    });

    el.importScriptInput.addEventListener("change", async (ev) => {
      const file = ev.target.files?.[0];
      if (!file) return;
      const text = await file.text();
      el.scriptInput.value = text;
      renderScript();
      resetScroll();
      ev.target.value = "";
      showToast(`Importado: ${file.name}`);
    });

    const syncSpeed = (val) => {
      state.settings.speed = Number(val);
      saveSettings();
      applySettingsToUI();
    };
    el.speedSlider.addEventListener("input", (e) => syncSpeed(e.target.value));
    el.speedSliderQuick.addEventListener("input", (e) => syncSpeed(e.target.value));

    el.fontSizeSlider.addEventListener("input", (e) => {
      state.settings.fontSize = Number(e.target.value);
      saveSettings();
      applySettingsToUI();
    });
    el.opacitySlider.addEventListener("input", (e) => {
      state.settings.opacity = Number(e.target.value);
      saveSettings();
      applySettingsToUI();
    });
    el.widthSlider.addEventListener("input", (e) => {
      state.settings.width = Number(e.target.value);
      saveSettings();
      applySettingsToUI();
    });

    const syncResolution = async (val) => {
      state.settings.resolution = val;
      saveSettings();
      applySettingsToUI();
      if (state.stream && !state.isRecording) {
        await initCamera();
      }
    };
    el.resolutionSelect.addEventListener("change", (e) => syncResolution(e.target.value));
    el.resolutionQuick.addEventListener("change", (e) => syncResolution(e.target.value));

    el.cameraSelect.addEventListener("change", async (e) => {
      state.settings.cameraId = e.target.value;
      saveSettings();
      if (!state.isRecording) await initCamera();
    });
    el.micSelect.addEventListener("change", async (e) => {
      state.settings.micId = e.target.value;
      saveSettings();
      if (!state.isRecording) await initCamera();
    });

    el.chkCountdown.addEventListener("change", (e) => {
      state.settings.countdown = e.target.checked;
      saveSettings();
    });
    el.chkAutoScroll.addEventListener("change", (e) => {
      state.settings.autoScroll = e.target.checked;
      saveSettings();
    });
    el.chkMirrorText.addEventListener("change", (e) => {
      state.settings.mirrorText = e.target.checked;
      saveSettings();
      applySettingsToUI();
    });
    el.chkMirrorCam.addEventListener("change", (e) => {
      state.settings.mirrorCam = e.target.checked;
      saveSettings();
      applySettingsToUI();
    });
    el.chkGrid.addEventListener("change", (e) => {
      state.settings.grid = e.target.checked;
      saveSettings();
      applySettingsToUI();
    });

    // Atalhos de teclado
    window.addEventListener("keydown", (e) => {
      const tag = (e.target?.tagName || "").toLowerCase();
      const typing = tag === "textarea" || tag === "input" || tag === "select";

      if (e.key === "Escape") {
        if (!el.previewModal.classList.contains("hidden")) closePreviewModal();
        else if (!el.quotaModal.classList.contains("hidden")) el.quotaModal.classList.add("hidden");
        else if (state.isCountingDown) stopRecording();
        else {
          ["scriptDrawer", "settingsDrawer", "galleryDrawer"].forEach((id) =>
            document.getElementById(id).classList.add("hidden")
          );
          el.btnToggleScript.classList.remove("active");
          el.btnToggleSettings.classList.remove("active");
          el.btnToggleGallery.classList.remove("active");
        }
        return;
      }

      if (typing) return;

      if (e.code === "Space") {
        e.preventDefault();
        toggleScroll();
      } else if (e.key.toLowerCase() === "r") {
        e.preventDefault();
        if (state.isRecording || state.isCountingDown) stopRecording();
        else beginCountdownThenRecord();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        syncSpeed(Math.min(220, state.settings.speed + 6));
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        syncSpeed(Math.max(10, state.settings.speed - 6));
      }
    });

    // Sincroniza rolagem manual (wheel/scroll) com a posição do loop
    el.prompterViewport.addEventListener("scroll", () => {
      if (!state.isScrolling) {
        state.scrollPos = el.prompterViewport.scrollTop;
      }
    });
  }

  // ---- Offline / Local quota hard guard in UI ----
  function initServiceWorker() {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
  }
  async function init() {
    el.scriptInput.value = loadScript();
    renderScript();
    renderPresets();
    applySettingsToUI();
    wireEvents();
    await fetchVideos();
    // Tenta iniciar a câmera automaticamente (caso permissão já esteja concedida)
    if (navigator.mediaDevices?.getUserMedia) {
      initCamera();
    } else {
      el.cameraPromptText.textContent =
        "Seu navegador não expôs a câmera neste endereço. Abra em http://127.0.0.1:8765 no Google Chrome.";
    }
    // Registra Service Worker para instalação como app (PWA no iPhone)
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
    // Atualiza cota periodicamente (detecta virada da meia-noite)
    setInterval(fetchQuota, 30_000);
  }

  init();
})();
