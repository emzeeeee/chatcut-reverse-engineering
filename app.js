/* ChatCut Studio — Interactive Web NLE Engine (Clean-Room Clone) */
(function () {
  const FPS = 30;

  // Built-in LUT & film presets matching ChatCut resources/film-looks & color-presets
  const LUT_PRESETS = [
    { id: "none", name: "None (Rec.709)", sub: "Standard neutral output", swatch: "linear-gradient(135deg,#666,#999)", filter: "" },
    { id: "dg-clean", name: "DG - Clean.cube", sub: "Crisp neutral contrast", swatch: "linear-gradient(135deg,#38bdf8,#e2e8f0)", filter: "contrast(1.08) saturate(1.06) brightness(1.02)" },
    { id: "dg-vintage", name: "DG - Vintage.cube", sub: "Warm halation & muted greens", swatch: "linear-gradient(135deg,#d97706,#78350f)", filter: "sepia(0.24) contrast(1.08) saturate(0.92) brightness(1.02)" },
    { id: "warm-nostalgia", name: "DG - WarmNostalgia.cube", sub: "Golden hour skin tones", swatch: "linear-gradient(135deg,#f59e0b,#be185d)", filter: "sepia(0.32) saturate(1.18) contrast(1.05)" },
    { id: "sf-moody", name: "SF-MOODY-STD.cube", sub: "Deep teal shadows, low key", swatch: "linear-gradient(135deg,#0f766e,#1e1b4b)", filter: "contrast(1.22) saturate(0.78) brightness(0.92) hue-rotate(-10deg)" },
    { id: "aces-cinematic", name: "film-look-cinematic.cube", sub: "ACES 2.0 cinema curve", swatch: "linear-gradient(135deg,#1d4ed8,#c2410c)", filter: "contrast(1.16) saturate(1.14) brightness(0.97)" },
    { id: "70s", name: "70s Film Preset", sub: "color-presets/70s.json", swatch: "linear-gradient(135deg,#eab308,#991b1b)", filter: "sepia(0.38) contrast(1.12) saturate(1.25) hue-rotate(-8deg)" },
    { id: "tx3200", name: "TX3200 B&W", sub: "High-contrast monochrome grain", swatch: "linear-gradient(135deg,#111,#e5e5e5)", filter: "grayscale(1) contrast(1.32) brightness(1.02)" },
  ];

  // Motion graphic templates matching Flux HTML/Remotion runtimes
  const MG_TEMPLATES = [
    { id: "mg-lower-third", name: "Lower Third — Modern", sub: "HTML/CSS · Animated bar", headline: "CHATCUT STUDIO", subtext: "AI-Native Non-Linear Editor", style: "lower-third" },
    { id: "mg-title-card", name: "Hero Title Card", sub: "Remotion · Full-frame kinetic", headline: "BUILD FASTER", subtext: "Flux Engine · 103 MCP Tools", style: "title-card" },
    { id: "mg-kpi-badge", name: "KPI Stat Callout", sub: "HTML/Canvas · Data overlay", headline: "4.2× FASTER", subtext: "On-Device ONNX + DirectML", style: "kpi" },
    { id: "mg-subscribe", name: "End-Card CTA Pill", sub: "Remotion · Social outro", headline: "EXPORT IN 1 CLICK", subtext: "WebM · 30fps · Live Compositor", style: "cta" },
  ];

  // Workflow Skills for Home view
  const SKILL_CARDS = [
    { icon: "🎙️", title: "Talking Head Packaging", desc: "Tighten pacing, remove fillers, add captions & B-roll", prompt: "Generate word-synced captions and apply DG - Clean LUT" },
    { icon: "🎬", title: "AI Short Film", desc: "Multi-scene storyboard, cinematic grade & sound design", prompt: "Apply cinematic LUT and add a hero title card" },
    { icon: "✨", title: "Motion Graphics (MG)", desc: "Editable HTML & Remotion kinetic title cards and KPIs", prompt: "Add a kinetic KPI motion graphic card on V2" },
    { icon: "🎨", title: "Color Grading & LUTs", desc: "Log-to-Rec.709 restoration & film emulation looks", prompt: "Apply DG - Vintage warm film LUT to all video clips" },
    { icon: "💬", title: "Bilingual Captions", desc: "ASR token-bound subtitles with EN/ZH live sync", prompt: "Enable bilingual captions on the timeline" },
    { icon: "📱", title: "Viral Vertical Short", desc: "Reframe to 9:16 vertical with punchy kinetic captions", prompt: "Switch aspect ratio to 9:16 and generate captions" },
    { icon: "🔊", title: "Audio Cleanup & Ducking", desc: "ONNX voice isolation, loudness norm & music ducking", prompt: "Enable speech enhance and noise reduction on selected clip" },
    { icon: "🖥️", title: "App Promo Demo", desc: "Product showcase pacing with animated callout cards", prompt: "Add a lower third title and switch to 16:9" },
  ];

  // Project State (modeled on @chatcut/project MemoryProjectModel)
  let state = null;
  let undoStack = [];
  let redoStack = [];
  let isPlaying = false;
  let rafId = null;
  let lastFrameTs = 0;
  let pxPerSec = 70;
  let masterMuted = false;
  let masterVolume = 0.8;

  // Uploaded media element cache (assetId -> { el, type, url, duration })
  const mediaElements = new Map();

  function createDemoProject(aspect = "16:9") {
    return {
      name: aspect === "9:16" ? "Talking Head — Viral Short" : "Product Launch — Demo Cut",
      aspect,
      fps: FPS,
      playhead: 0,
      selectedItemId: "clip-v1-1",
      tool: "select", // select | blade
      snapping: true,
      showCaptions: true,
      bilingual: aspect === "9:16",
      tracks: [
        { id: "V2", name: "V2 · Motion", type: "mg", muted: false, hidden: false, locked: false },
        { id: "V1", name: "V1 · Video", type: "video", muted: false, hidden: false, locked: false },
        { id: "C1", name: "C1 · Captions", type: "caption", muted: false, hidden: false, locked: false },
        { id: "A1", name: "A1 · Audio", type: "audio", muted: false, hidden: false, locked: false },
      ],
      assets: [
        { id: "asset-studio", name: "Studio Intro.mp4", type: "video", duration: 6, scene: "studio", color: "#3b82f6" },
        { id: "asset-product", name: "Flux Engine B-Roll.mp4", type: "video", duration: 6, scene: "waveform", color: "#8b5cf6" },
        { id: "asset-outro", name: "Neon Horizon.mp4", type: "video", duration: 6, scene: "horizon", color: "#ec4899" },
        { id: "asset-bgm", name: "Synth Pulse Bed.wav", type: "audio", duration: 18, color: "#10b981" },
      ],
      items: [
        {
          id: "clip-v1-1", trackId: "V1", assetId: "asset-studio", type: "video", name: "Studio Intro.mp4",
          start: 0, duration: 6, offset: 0, opacity: 100, scale: 100,
          lut: "aces-cinematic", exposure: 0, contrast: 6, saturation: 10, denoise: false, sr: false, speech: false,
        },
        {
          id: "clip-v1-2", trackId: "V1", assetId: "asset-product", type: "video", name: "Flux Engine B-Roll.mp4",
          start: 6, duration: 6, offset: 0, opacity: 100, scale: 100,
          lut: "dg-clean", exposure: 0, contrast: 0, saturation: 0, denoise: true, sr: true, speech: false,
        },
        {
          id: "clip-v1-3", trackId: "V1", assetId: "asset-outro", type: "video", name: "Neon Horizon.mp4",
          start: 12, duration: 6, offset: 0, opacity: 100, scale: 100,
          lut: "dg-vintage", exposure: 4, contrast: 8, saturation: 12, denoise: false, sr: false, speech: false,
        },
        {
          id: "clip-mg-1", trackId: "V2", type: "mg", name: "Hero Title Card",
          start: 0.6, duration: 4.4, offset: 0, opacity: 100, scale: 100,
          mgStyle: "title-card", headline: "CHATCUT STUDIO", subtext: "AI-Native Non-Linear Video Editor",
          lut: "none", exposure: 0, contrast: 0, saturation: 0,
        },
        {
          id: "clip-mg-2", trackId: "V2", type: "mg", name: "Lower Third — Modern",
          start: 6.5, duration: 4.5, offset: 0, opacity: 100, scale: 100,
          mgStyle: "lower-third", headline: "FLUX ENGINE v2.3", subtext: "ONNX Runtime · HTML & Remotion MG",
          lut: "none", exposure: 0, contrast: 0, saturation: 0,
        },
        {
          id: "clip-c1-1", trackId: "C1", type: "caption", name: "Caption 1",
          start: 0.4, duration: 4.8, text: "Welcome to ChatCut — edit video at the speed of thought.",
          zh: "欢迎来到 ChatCut — 以思维的速度剪辑视频。",
        },
        {
          id: "clip-c1-2", trackId: "C1", type: "caption", name: "Caption 2",
          start: 6.2, duration: 5.0, text: "Real-time LUT grading, motion graphics, and 103 AI tools.",
          zh: "实时 LUT 调色、动态图形与 103 个 AI 工具。",
        },
        {
          id: "clip-c1-3", trackId: "C1", type: "caption", name: "Caption 3",
          start: 12.2, duration: 5.2, text: "Drop your own clips or prompt the Agent to cut instantly.",
          zh: "拖入你的素材，或让 AI 助手一键完成剪辑。",
        },
        {
          id: "clip-a1-1", trackId: "A1", assetId: "asset-bgm", type: "audio", name: "Synth Pulse Bed.wav",
          start: 0, duration: 18, offset: 0, opacity: 100, scale: 100, volume: 0.8, speech: true,
        },
      ],
      markers: [
        { id: "m1", time: 6.0, label: "B-Roll Cut" },
        { id: "m2", time: 12.0, label: "Outro" },
      ],
      chat: [
        {
          role: "agent",
          tool: "read_project",
          text: "Loaded <strong>Product Launch — Demo Cut</strong> (Schema v72 · 30fps). Press <b>Space</b> to preview, drag/trim clips on the timeline, drop your own video/image files into the Media Pool, or type an edit command below.",
        },
      ],
    };
  }

  function snapshotUndo() {
    undoStack.push(JSON.stringify(state));
    if (undoStack.length > 40) undoStack.shift();
    redoStack = [];
  }

  function undo() {
    if (!undoStack.length) return;
    redoStack.push(JSON.stringify(state));
    state = JSON.parse(undoStack.pop());
    renderAll();
  }

  function redo() {
    if (!redoStack.length) return;
    undoStack.push(JSON.stringify(state));
    state = JSON.parse(redoStack.pop());
    renderAll();
  }

  function getTotalDuration() {
    let maxT = 12;
    for (const it of state.items) {
      maxT = Math.max(maxT, it.start + it.duration);
    }
    return Math.ceil(maxT);
  }

  function formatTimecode(sec) {
    const s = Math.max(0, sec);
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = Math.floor(s % 60);
    const frames = Math.floor((s - Math.floor(s)) * FPS);
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}:${pad(frames)}`;
  }

  // DOM References
  const $ = (id) => document.getElementById(id);
  const canvas = $("preview-canvas");
  const ctx = canvas.getContext("2d");

  function syncCanvasResolution() {
    if (state.aspect === "9:16") {
      canvas.width = 720;
      canvas.height = 1280;
      $("player-res-badge").textContent = "1080 × 1920 · 30fps · 9:16 Vertical";
    } else if (state.aspect === "1:1") {
      canvas.width = 900;
      canvas.height = 900;
      $("player-res-badge").textContent = "1080 × 1080 · 30fps · 1:1 Square";
    } else {
      canvas.width = 1280;
      canvas.height = 720;
      $("player-res-badge").textContent = "1920 × 1080 · 30fps · Flux WebCanvas";
    }
    $("aspect-select").value = state.aspect;
  }

  // ===================== RENDER COMPOSITOR (30fps) =====================
  function getClipFilterString(clip) {
    const lut = LUT_PRESETS.find((l) => l.id === (clip.lut || "none"));
    const parts = [];
    if (lut && lut.filter) parts.push(lut.filter);
    const exp = 1 + (clip.exposure || 0) / 100;
    const con = 1 + (clip.contrast || 0) / 100;
    const sat = 1 + (clip.saturation || 0) / 100;
    if (exp !== 1) parts.push(`brightness(${exp.toFixed(2)})`);
    if (con !== 1) parts.push(`contrast(${con.toFixed(2)})`);
    if (sat !== 1) parts.push(`saturate(${sat.toFixed(2)})`);
    return parts.join(" ") || "none";
  }

  function drawProceduralScene(scene, t, w, h) {
    if (scene === "studio") {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, "#0d1025");
      grad.addColorStop(0.5, "#1d1b4b");
      grad.addColorStop(1, "#090d16");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Animated studio light orbs
      for (let i = 0; i < 4; i++) {
        const cx = w * (0.2 + 0.22 * i) + Math.sin(t * 1.1 + i * 1.7) * (w * 0.08);
        const cy = h * 0.5 + Math.cos(t * 0.9 + i * 2.1) * (h * 0.18);
        const r = Math.min(w, h) * (0.26 + 0.05 * Math.sin(t + i));
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        const colors = ["rgba(124,92,255,0.45)", "rgba(59,130,246,0.38)", "rgba(244,63,94,0.32)", "rgba(16,185,129,0.28)"];
        g.addColorStop(0, colors[i]);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle perspective grid
      ctx.strokeStyle = "rgba(255,255,255,0.06)";
      ctx.lineWidth = 1;
      const step = Math.round(Math.min(w, h) / 14);
      const shift = (t * 28) % step;
      for (let x = shift; x < w; x += step) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
      for (let y = shift; y < h; y += step) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }
    } else if (scene === "waveform") {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, "#090d14");
      grad.addColorStop(1, "#131c31");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Animated audio/video spectrum bars
      const bars = 42;
      const barW = (w * 0.78) / bars;
      const startX = w * 0.11;
      for (let i = 0; i < bars; i++) {
        const amp = (Math.sin(t * 4.2 + i * 0.42) * 0.5 + 0.5) * (0.35 + 0.65 * Math.sin((i / bars) * Math.PI));
        const bh = amp * h * 0.42 + 10;
        const bx = startX + i * barW;
        const by = h * 0.5 - bh / 2;
        const hue = 215 + (i / bars) * 85;
        ctx.fillStyle = `hsla(${hue}, 85%, 62%, 0.85)`;
        ctx.beginPath();
        ctx.roundRect(bx + 2, by, Math.max(4, barW - 5), bh, 4);
        ctx.fill();
      }
    } else {
      // Neon Horizon
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "#140b29");
      grad.addColorStop(0.55, "#4c1d95");
      grad.addColorStop(1, "#0f172a");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Glowing sun
      const sunR = Math.min(w, h) * 0.22;
      const sunGrad = ctx.createLinearGradient(0, h * 0.45 - sunR, 0, h * 0.45 + sunR);
      sunGrad.addColorStop(0, "#fde047");
      sunGrad.addColorStop(0.55, "#fb7185");
      sunGrad.addColorStop(1, "#a855f7");
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(w / 2, h * 0.45, sunR, 0, Math.PI * 2);
      ctx.fill();

      // Horizon scanlines
      ctx.fillStyle = "#090b12";
      ctx.fillRect(0, h * 0.56, w, h * 0.44);
      ctx.strokeStyle = "rgba(192,132,252,0.35)";
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 12; i++) {
        const p = ((i + (t * 2) % 1) / 12);
        const y = h * 0.56 + p * p * h * 0.44;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }
    }
  }

  function drawMotionGraphic(clip, localT, w, h) {
    const enter = Math.min(1, localT / 0.45);
    const ease = 1 - Math.pow(1 - enter, 3);
    const headline = clip.headline || "CHATCUT STUDIO";
    const subtext = clip.subtext || "";

    ctx.save();
    ctx.globalAlpha = (clip.opacity ?? 100) / 100 * ease;

    if (clip.mgStyle === "lower-third") {
      const boxH = Math.round(h * 0.13);
      const boxW = Math.round(Math.min(w * 0.58, 560));
      const x = Math.round(w * 0.06) - (1 - ease) * 40;
      const y = Math.round(h * 0.74);
      ctx.fillStyle = "rgba(18, 18, 22, 0.86)";
      ctx.beginPath();
      ctx.roundRect(x, y, boxW, boxH, 10);
      ctx.fill();
      ctx.fillStyle = "#7c5cff";
      ctx.fillRect(x, y + 10, 5, boxH - 20);
      ctx.fillStyle = "#ffffff";
      ctx.font = `700 ${Math.round(boxH * 0.34)}px Inter, Segoe UI, sans-serif`;
      ctx.fillText(headline, x + 20, y + boxH * 0.46);
      ctx.fillStyle = "#a1a1aa";
      ctx.font = `500 ${Math.round(boxH * 0.22)}px Inter, Segoe UI, sans-serif`;
      ctx.fillText(subtext, x + 20, y + boxH * 0.78);
    } else if (clip.mgStyle === "kpi") {
      const boxW = Math.round(Math.min(w * 0.42, 390));
      const boxH = Math.round(h * 0.17);
      const x = w - boxW - Math.round(w * 0.05);
      const y = Math.round(h * 0.08) + (1 - ease) * -20;
      ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
      ctx.strokeStyle = "rgba(124, 92, 255, 0.75)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, y, boxW, boxH, 14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#a78bfa";
      ctx.font = `800 ${Math.round(boxH * 0.42)}px Inter, Segoe UI, sans-serif`;
      ctx.fillText(headline, x + 22, y + boxH * 0.52);
      ctx.fillStyle = "#e2e8f0";
      ctx.font = `500 ${Math.round(boxH * 0.2)}px Inter, Segoe UI, sans-serif`;
      ctx.fillText(subtext, x + 22, y + boxH * 0.8);
    } else {
      // Hero Title Card or CTA
      ctx.textAlign = "center";
      const yBase = h * 0.46 + (1 - ease) * 28;
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 ${Math.round(Math.min(w, h) * 0.095)}px Inter, Segoe UI, sans-serif`;
      ctx.shadowColor = "rgba(0,0,0,0.55)";
      ctx.shadowBlur = 22;
      ctx.fillText(headline, w / 2, yBase);
      ctx.shadowBlur = 0;
      if (subtext) {
        ctx.fillStyle = "rgba(255,255,255,0.82)";
        ctx.font = `500 ${Math.round(Math.min(w, h) * 0.036)}px Inter, Segoe UI, sans-serif`;
        ctx.fillText(subtext, w / 2, yBase + Math.min(w, h) * 0.075);
      }
      ctx.textAlign = "left";
    }
    ctx.restore();
  }

  function drawCaptionOverlay(cap, localT, w, h) {
    const words = (cap.text || "").split(" ");
    const progress = Math.min(1, Math.max(0, localT / Math.max(0.1, cap.duration)));
    const activeWordIdx = Math.min(words.length - 1, Math.floor(progress * words.length));

    ctx.save();
    const fontSize = Math.round(Math.min(w, h) * 0.042);
    ctx.font = `700 ${fontSize}px Inter, Segoe UI, sans-serif`;
    const fullText = cap.text || "";
    const textW = Math.min(w * 0.88, ctx.measureText(fullText).width + 38);
    const boxH = state.bilingual && cap.zh ? fontSize * 2.55 : fontSize * 1.55;
    const x = (w - textW) / 2;
    const y = h - boxH - h * 0.055;

    ctx.fillStyle = "rgba(10, 10, 14, 0.78)";
    ctx.beginPath();
    ctx.roundRect(x, y, textW, boxH, 10);
    ctx.fill();

    // Draw words with active karaoke highlight
    ctx.textBaseline = "middle";
    let curX = (w - ctx.measureText(fullText).width) / 2;
    const lineY = state.bilingual && cap.zh ? y + boxH * 0.34 : y + boxH * 0.52;
    words.forEach((word, idx) => {
      const piece = word + (idx < words.length - 1 ? " " : "");
      ctx.fillStyle = idx === activeWordIdx ? "#facc15" : "#ffffff";
      ctx.fillText(piece, curX, lineY);
      curX += ctx.measureText(piece).width;
    });

    if (state.bilingual && cap.zh) {
      ctx.textAlign = "center";
      ctx.fillStyle = "#cbd5e1";
      ctx.font = `500 ${Math.round(fontSize * 0.72)}px Inter, "Microsoft YaHei", sans-serif`;
      ctx.fillText(cap.zh, w / 2, y + boxH * 0.76);
      ctx.textAlign = "left";
    }
    ctx.restore();
  }

  function renderFrame() {
    const w = canvas.width;
    const h = canvas.height;
    const t = state.playhead;

    ctx.save();
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);

    // 1. Video Layer (V1)
    const v1Track = state.tracks.find((tr) => tr.id === "V1");
    let activeLut = "None";
    if (v1Track && !v1Track.hidden) {
      const vClip = state.items.find((it) => it.trackId === "V1" && t >= it.start && t < it.start + it.duration);
      if (vClip) {
        const localT = t - vClip.start + (vClip.offset || 0);
        const lutObj = LUT_PRESETS.find((l) => l.id === vClip.lut);
        activeLut = lutObj ? lutObj.name : "None";

        ctx.save();
        ctx.filter = getClipFilterString(vClip);
        ctx.globalAlpha = (vClip.opacity ?? 100) / 100;
        const sc = (vClip.scale ?? 100) / 100;
        if (sc !== 1) {
          ctx.translate(w / 2, h / 2);
          ctx.scale(sc, sc);
          ctx.translate(-w / 2, -h / 2);
        }

        const asset = state.assets.find((a) => a.id === vClip.assetId);
        const media = asset ? mediaElements.get(asset.id) : null;
        if (media && media.type === "video" && media.el.readyState >= 2) {
          if (Math.abs(media.el.currentTime - localT) > 0.15) {
            try { media.el.currentTime = localT; } catch {}
          }
          drawCover(media.el, media.el.videoWidth, media.el.videoHeight, w, h);
        } else if (media && media.type === "image") {
          drawCover(media.el, media.el.naturalWidth, media.el.naturalHeight, w, h);
        } else {
          drawProceduralScene(asset?.scene || "studio", localT, w, h);
        }
        ctx.restore();
      }
    }

    // 2. Motion Graphics Layer (V2)
    const v2Track = state.tracks.find((tr) => tr.id === "V2");
    if (v2Track && !v2Track.hidden) {
      const mgClips = state.items.filter((it) => it.trackId === "V2" && t >= it.start && t < it.start + it.duration);
      for (const mg of mgClips) {
        drawMotionGraphic(mg, t - mg.start, w, h);
      }
    }

    // 3. Captions Layer (C1)
    const c1Track = state.tracks.find((tr) => tr.id === "C1");
    if (state.showCaptions && c1Track && !c1Track.hidden) {
      const cap = state.items.find((it) => it.trackId === "C1" && t >= it.start && t < it.start + it.duration);
      if (cap) drawCaptionOverlay(cap, t - cap.start, w, h);
    }

    ctx.restore();
    $("player-lut-badge").textContent = `LUT: ${activeLut}`;
    $("timecode-current").textContent = formatTimecode(t);
    $("timecode-total").textContent = formatTimecode(getTotalDuration());
    updatePlayheadVisual();
  }

  function drawCover(el, sw, sh, dw, dh) {
    if (!sw || !sh) return;
    const scale = Math.max(dw / sw, dh / sh);
    const rw = sw * scale;
    const rh = sh * scale;
    ctx.drawImage(el, (dw - rw) / 2, (dh - rh) / 2, rw, rh);
  }

  function syncMediaPlayback() {
    for (const [assetId, media] of mediaElements.entries()) {
      if (media.type !== "video" && media.type !== "audio") continue;
      const clip = state.items.find((it) => it.assetId === assetId && state.playhead >= it.start && state.playhead < it.start + it.duration);
      const track = clip ? state.tracks.find((tr) => tr.id === clip.trackId) : null;
      if (isPlaying && clip && track && !track.muted) {
        media.el.muted = masterMuted;
        media.el.volume = masterVolume;
        const targetT = state.playhead - clip.start + (clip.offset || 0);
        if (Math.abs(media.el.currentTime - targetT) > 0.25) {
          try { media.el.currentTime = targetT; } catch {}
        }
        if (media.el.paused) media.el.play().catch(() => {});
      } else {
        if (!media.el.paused) media.el.pause();
      }
    }
  }

  function tick(ts) {
    if (!isPlaying) return;
    const dt = Math.min(0.1, (ts - lastFrameTs) / 1000);
    lastFrameTs = ts;
    state.playhead += dt;
    const total = getTotalDuration();
    if (state.playhead >= total) {
      state.playhead = 0;
      setPlaying(false);
    }
    syncMediaPlayback();
    renderFrame();
    rafId = requestAnimationFrame(tick);
  }

  function setPlaying(next) {
    isPlaying = next;
    $("btn-play").textContent = isPlaying ? "⏸" : "▶";
    if (isPlaying) {
      lastFrameTs = performance.now();
      syncMediaPlayback();
      rafId = requestAnimationFrame(tick);
    } else {
      if (rafId) cancelAnimationFrame(rafId);
      syncMediaPlayback();
    }
  }

  // ===================== TIMELINE RENDERING & INTERACTION =====================
  function updatePlayheadVisual() {
    const ph = $("playhead");
    if (ph) ph.style.left = `${state.playhead * pxPerSec}px`;
  }

  function renderTimeline() {
    const total = Math.max(getTotalDuration() + 4, 24);
    const widthPx = Math.max(900, total * pxPerSec);
    $("timeline-canvas-wrap").style.width = `${widthPx}px`;

    // Track headers
    const headersEl = $("track-headers");
    headersEl.innerHTML = `<div class="ruler-corner">${formatTimecode(state.playhead).slice(3, 8)}</div>` +
      state.tracks.map((tr) => `
        <div class="track-header">
          <span class="track-name">${tr.name}</span>
          <div class="track-btns">
            <button class="trk-btn ${tr.hidden ? "on" : ""}" data-trk-act="hide" data-trk="${tr.id}" title="Hide Track">👁</button>
            <button class="trk-btn ${tr.muted ? "on" : ""}" data-trk-act="mute" data-trk="${tr.id}" title="Mute Track">M</button>
            <button class="trk-btn ${tr.locked ? "on" : ""}" data-trk-act="lock" data-trk="${tr.id}" title="Lock Track">🔒</button>
          </div>
        </div>`).join("");

    // Ruler ticks + markers
    const ruler = $("time-ruler");
    let ticksHtml = "";
    const step = pxPerSec >= 60 ? 1 : 2;
    for (let s = 0; s <= total; s += step) {
      ticksHtml += `<div class="ruler-tick" style="left:${s * pxPerSec}px">${s}s</div>`;
    }
    for (const m of state.markers) {
      ticksHtml += `<div class="marker-flag" style="left:${m.time * pxPerSec}px" title="${m.label} (${m.time.toFixed(1)}s)"></div>`;
    }
    ruler.innerHTML = ticksHtml;

    // Lanes & clips
    const lanesEl = $("track-lanes");
    lanesEl.innerHTML = state.tracks.map((tr) => {
      const clips = state.items.filter((it) => it.trackId === tr.id);
      const clipsHtml = clips.map((c) => {
        const left = c.start * pxPerSec;
        const w = Math.max(24, c.duration * pxPerSec);
        const sel = c.id === state.selectedItemId ? "selected" : "";
        const blade = state.tool === "blade" ? "blade-cursor" : "";
        const sub = c.type === "caption" ? (c.text || "") : `${c.duration.toFixed(1)}s` + (c.lut && c.lut !== "none" ? ` · ${c.lut}` : "");
        return `
          <div class="clip ${c.type} ${sel} ${blade}" data-clip-id="${c.id}" style="left:${left}px;width:${w}px">
            <div class="clip-handle left" data-handle="left"></div>
            <div class="clip-title">${escapeHtml(c.name || c.headline || "Clip")}</div>
            <div class="clip-sub">${escapeHtml(sub)}</div>
            <div class="clip-handle right" data-handle="right"></div>
          </div>`;
      }).join("");
      return `<div class="track-lane" data-track-id="${tr.id}">${clipsHtml}</div>`;
    }).join("");

    updatePlayheadVisual();
  }

  function escapeHtml(s) {
    return String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  // Split clip helper
  function splitClipAt(clipId, splitTime) {
    const idx = state.items.findIndex((i) => i.id === clipId);
    if (idx === -1) return false;
    const c = state.items[idx];
    if (splitTime <= c.start + 0.2 || splitTime >= c.start + c.duration - 0.2) return false;
    snapshotUndo();
    const leftDur = splitTime - c.start;
    const rightDur = c.duration - leftDur;
    const rightClip = {
      ...JSON.parse(JSON.stringify(c)),
      id: `clip-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      start: splitTime,
      duration: rightDur,
      offset: (c.offset || 0) + leftDur,
    };
    c.duration = leftDur;
    state.items.splice(idx + 1, 0, rightClip);
    state.selectedItemId = rightClip.id;
    renderAll();
    return true;
  }

  function deleteSelectedClip() {
    if (!state.selectedItemId) return;
    snapshotUndo();
    state.items = state.items.filter((i) => i.id !== state.selectedItemId);
    state.selectedItemId = null;
    renderAll();
  }

  // ===================== LEFT PANEL RENDERING =====================
  function renderLeftPanels() {
    // Media Pool
    $("media-count").textContent = `${state.assets.length} assets`;
    $("media-grid").innerHTML = state.assets.map((a) => `
      <div class="media-card" data-add-asset="${a.id}" title="Click to add to timeline">
        <div class="media-thumb" style="background:linear-gradient(135deg,${a.color || "#3b82f6"}55,#111)">
          ${a.type === "audio" ? "🎵" : a.type === "image" ? "🖼️" : "🎬"}
          <span class="media-badge">${(a.duration || 5).toFixed(1)}s</span>
        </div>
        <div class="media-label">${escapeHtml(a.name)}</div>
      </div>`).join("");

    // LUTs
    $("lut-list").innerHTML = LUT_PRESETS.map((l) => `
      <div class="preset-card" data-apply-lut="${l.id}">
        <div class="preset-swatch" style="background:${l.swatch}"></div>
        <div class="preset-info">
          <div class="preset-name">${escapeHtml(l.name)}</div>
          <div class="preset-sub">${escapeHtml(l.sub)}</div>
        </div>
        <span class="tb-btn small">Apply</span>
      </div>`).join("");

    // Motion Graphics
    $("mg-list").innerHTML = MG_TEMPLATES.map((m) => `
      <div class="preset-card" data-add-mg="${m.id}">
        <div class="preset-info">
          <div class="preset-name">${escapeHtml(m.name)}</div>
          <div class="preset-sub">${escapeHtml(m.sub)}</div>
        </div>
        <span class="tb-btn small">+ Add</span>
      </div>`).join("");

    // Captions
    $("toggle-captions").checked = state.showCaptions;
    $("toggle-bilingual").checked = state.bilingual;
    const caps = state.items.filter((i) => i.type === "caption").sort((a, b) => a.start - b.start);
    $("caption-list").innerHTML = caps.map((c) => `
      <div class="caption-card-item" data-jump-time="${c.start}" data-select-clip="${c.id}">
        <div class="caption-time">${formatTimecode(c.start)} → ${formatTimecode(c.start + c.duration)}</div>
        <div class="caption-text">${escapeHtml(c.text)}</div>
      </div>`).join("");
  }

  // ===================== INSPECTOR & AGENT CHAT =====================
  function renderInspector() {
    const clip = state.items.find((i) => i.id === state.selectedItemId);
    if (!clip) {
      $("inspector-empty").classList.remove("hidden");
      $("inspector-controls").classList.add("hidden");
      return;
    }
    $("inspector-empty").classList.add("hidden");
    $("inspector-controls").classList.remove("hidden");

    $("insp-name").value = clip.name || "";
    $("insp-opacity").value = clip.opacity ?? 100;
    $("insp-opacity-val").textContent = `${clip.opacity ?? 100}%`;
    $("insp-scale").value = clip.scale ?? 100;
    $("insp-scale-val").textContent = `${clip.scale ?? 100}%`;

    const isTextOrMg = clip.type === "mg" || clip.type === "caption";
    $("insp-text-section").classList.toggle("hidden", !isTextOrMg);
    if (isTextOrMg) {
      $("insp-headline").value = clip.type === "caption" ? (clip.text || "") : (clip.headline || "");
      $("insp-subtext").value = clip.type === "caption" ? (clip.zh || "") : (clip.subtext || "");
    }

    $("insp-lut").value = clip.lut || "none";
    $("insp-exposure").value = clip.exposure || 0;
    $("insp-exposure-val").textContent = clip.exposure || 0;
    $("insp-contrast").value = clip.contrast || 0;
    $("insp-contrast-val").textContent = clip.contrast || 0;
    $("insp-saturation").value = clip.saturation || 0;
    $("insp-saturation-val").textContent = clip.saturation || 0;
    $("insp-denoise").checked = !!clip.denoise;
    $("insp-sr").checked = !!clip.sr;
    $("insp-speech").checked = !!clip.speech;
  }

  function renderChat() {
    const box = $("chat-messages");
    box.innerHTML = state.chat.map((m) => `
      <div class="msg ${m.role}">
        ${m.tool ? `<div class="tool-call-pill">✓ mcp:${escapeHtml(m.tool)}</div>` : ""}
        <div>${m.text}</div>
      </div>`).join("");
    box.scrollTop = box.scrollHeight;
  }

  // Interactive ChatCut AI Agent Command Executor
  function runAgentCommand(raw) {
    const text = raw.trim();
    if (!text) return;
    state.chat.push({ role: "user", text: escapeHtml(text) });
    const q = text.toLowerCase();

    let tool = "edit_project";
    let reply = "";

    if (q.includes("split") || q.includes("cut")) {
      const target = state.items.find((i) => i.id === state.selectedItemId && state.playhead > i.start && state.playhead < i.start + i.duration)
        || state.items.find((i) => i.trackId === "V1" && state.playhead > i.start && state.playhead < i.start + i.duration);
      tool = "split_item";
      if (target && splitClipAt(target.id, state.playhead)) {
        reply = `Split <strong>${escapeHtml(target.name)}</strong> at <code>${formatTimecode(state.playhead)}</code>.`;
      } else {
        reply = "Move the playhead inside a clip (not right on an edge) and I'll split it immediately.";
      }
    } else if (q.includes("9:16") || q.includes("vertical")) {
      snapshotUndo();
      state.aspect = "9:16";
      syncCanvasResolution();
      tool = "edit_project";
      reply = "Switched canvas to <strong>9:16 Vertical (1080×1920)</strong> for Reels/Shorts/TikTok.";
    } else if (q.includes("16:9") || q.includes("landscape")) {
      snapshotUndo();
      state.aspect = "16:9";
      syncCanvasResolution();
      tool = "edit_project";
      reply = "Switched canvas to <strong>16:9 Landscape (1920×1080)</strong>.";
    } else if (q.includes("lut") || q.includes("grade") || q.includes("vintage") || q.includes("cinematic") || q.includes("moody") || q.includes("clean") || q.includes("b&w")) {
      snapshotUndo();
      const lutId = q.includes("vintage") ? "dg-vintage"
        : q.includes("moody") ? "sf-moody"
        : q.includes("clean") ? "dg-clean"
        : q.includes("b&w") || q.includes("tx3200") ? "tx3200"
        : q.includes("70s") ? "70s"
        : "aces-cinematic";
      const lutObj = LUT_PRESETS.find((l) => l.id === lutId);
      state.items.filter((i) => i.type === "video").forEach((c) => { c.lut = lutId; });
      tool = "edit_item";
      reply = `Applied <strong>${lutObj.name}</strong> color grade across all V1 video clips via Flux color pipeline.`;
    } else if (q.includes("lower third") || q.includes("title") || q.includes("motion") || q.includes("kpi") || q.includes("card")) {
      snapshotUndo();
      const tpl = q.includes("kpi") ? MG_TEMPLATES[2] : q.includes("hero") ? MG_TEMPLATES[1] : MG_TEMPLATES[0];
      const newMg = {
        id: `clip-mg-${Date.now()}`, trackId: "V2", type: "mg", name: tpl.name,
        start: state.playhead, duration: 4, offset: 0, opacity: 100, scale: 100,
        mgStyle: tpl.style, headline: tpl.headline, subtext: tpl.subtext, lut: "none",
      };
      state.items.push(newMg);
      state.selectedItemId = newMg.id;
      tool = "manage_template";
      reply = `Added <strong>${tpl.name}</strong> motion graphic on track <code>V2</code> at <code>${formatTimecode(state.playhead)}</code>.`;
    } else if (q.includes("bilingual") || q.includes("caption") || q.includes("subtitle")) {
      snapshotUndo();
      state.showCaptions = true;
      if (q.includes("bilingual")) state.bilingual = true;
      tool = "edit_captions";
      reply = state.bilingual
        ? "Enabled <strong>Bilingual Sync (EN + ZH)</strong> captions on track <code>C1</code>."
        : "Enabled speech-bound kinetic captions on track <code>C1</code>.";
    } else if (q.includes("gap") || q.includes("ripple") || q.includes("close")) {
      snapshotUndo();
      const v1 = state.items.filter((i) => i.trackId === "V1").sort((a, b) => a.start - b.start);
      let cursor = 0;
      v1.forEach((c) => { c.start = cursor; cursor += c.duration; });
      tool = "edit_track";
      reply = `Closed all gaps on track <code>V1</code> via ripple alignment (new duration: <strong>${cursor.toFixed(1)}s</strong>).`;
    } else if (q.includes("denoise") || q.includes("speech") || q.includes("enhance") || q.includes("super")) {
      snapshotUndo();
      const clip = state.items.find((i) => i.id === state.selectedItemId) || state.items.find((i) => i.type === "video");
      if (clip) { clip.denoise = true; clip.sr = true; clip.speech = true; }
      tool = "isolate_voice";
      reply = "Enabled on-device <strong>ONNX Noise Reduction</strong>, <strong>2x Super-Resolution</strong>, and <strong>Speech Enhance</strong>.";
    } else if (q.includes("export") || q.includes("render")) {
      tool = "export";
      reply = "Opening the Export dialog to render your composed timeline to WebM.";
      openExportModal();
    } else {
      tool = "read_project";
      reply = `Got it! Try commands like: <em>"split at playhead"</em>, <em>"apply vintage LUT"</em>, <em>"add lower third"</em>, <em>"add KPI motion graphic"</em>, <em>"switch to 9:16"</em>, <em>"enable bilingual captions"</em>, <em>"remove gaps"</em>, or <em>"export"</em>.`;
    }

    state.chat.push({ role: "agent", tool, text: reply });
    renderAll();
  }

  // ===================== FILE UPLOAD (REAL VIDEO / IMAGE / AUDIO) =====================
  function handleFiles(fileList) {
    for (const file of fileList) {
      const url = URL.createObjectURL(file);
      const id = `asset-${Date.now()}-${Math.floor(Math.random() * 999)}`;
      if (file.type.startsWith("video/")) {
        const video = document.createElement("video");
        video.src = url;
        video.preload = "auto";
        video.playsInline = true;
        video.onloadedmetadata = () => {
          const dur = Math.max(1, Math.min(30, video.duration || 6));
          mediaElements.set(id, { el: video, type: "video", url, duration: dur });
          addAssetAndPlace({ id, name: file.name, type: "video", duration: dur, color: "#0ea5e9" });
        };
      } else if (file.type.startsWith("image/")) {
        const img = new Image();
        img.src = url;
        img.onload = () => {
          mediaElements.set(id, { el: img, type: "image", url, duration: 5 });
          addAssetAndPlace({ id, name: file.name, type: "image", duration: 5, color: "#a855f7" });
        };
      } else if (file.type.startsWith("audio/")) {
        const audio = document.createElement("audio");
        audio.src = url;
        audio.onloadedmetadata = () => {
          const dur = Math.max(2, Math.min(60, audio.duration || 10));
          mediaElements.set(id, { el: audio, type: "audio", url, duration: dur });
          addAssetAndPlace({ id, name: file.name, type: "audio", duration: dur, color: "#10b981" });
        };
      }
    }
  }

  function addAssetAndPlace(asset) {
    snapshotUndo();
    state.assets.unshift(asset);
    const trackId = asset.type === "audio" ? "A1" : "V1";
    const existing = state.items.filter((i) => i.trackId === trackId);
    const endT = existing.reduce((m, c) => Math.max(m, c.start + c.duration), 0);
    const clip = {
      id: `clip-${Date.now()}`, trackId, assetId: asset.id,
      type: asset.type === "audio" ? "audio" : "video",
      name: asset.name, start: endT, duration: asset.duration, offset: 0,
      opacity: 100, scale: 100, lut: "none", exposure: 0, contrast: 0, saturation: 0,
    };
    state.items.push(clip);
    state.selectedItemId = clip.id;
    state.playhead = clip.start;
    renderAll();
  }

  // ===================== REAL WEBM EXPORT =====================
  let exportRecorder = null;
  function openExportModal() {
    $("export-modal").classList.remove("hidden");
    $("export-progress-wrap").classList.add("hidden");
    $("export-progress-fill").style.width = "0%";
  }
  function closeExportModal() {
    if (exportRecorder && exportRecorder.state === "recording") exportRecorder.stop();
    $("export-modal").classList.add("hidden");
  }

  function startExport() {
    const filename = ($("export-filename").value.trim() || "chatcut-export.webm").replace(/\.webm$/i, "") + ".webm";
    const total = getTotalDuration();
    setPlaying(false);
    state.playhead = 0;
    renderFrame();

    const stream = canvas.captureStream(FPS);
    const chunks = [];
    const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9") ? "video/webm;codecs=vp9" : "video/webm";
    exportRecorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4500000 });
    exportRecorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
    exportRecorder.onstop = () => {
      const blob = new Blob(chunks, { type: "video/webm" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      $("export-status").textContent = `Exported ${filename} (${(blob.size / 1048576).toFixed(2)} MB)`;
    };

    $("export-progress-wrap").classList.remove("hidden");
    $("export-status").textContent = "Rendering timeline in real time…";
    exportRecorder.start();

    const startWall = performance.now();
    function stepExport(now) {
      const elapsed = (now - startWall) / 1000;
      state.playhead = Math.min(total, elapsed);
      renderFrame();
      const pct = Math.min(100, (elapsed / total) * 100);
      $("export-progress-fill").style.width = `${pct.toFixed(1)}%`;
      if (elapsed < total && exportRecorder.state === "recording") {
        requestAnimationFrame(stepExport);
      } else if (exportRecorder.state === "recording") {
        exportRecorder.stop();
      }
    }
    requestAnimationFrame(stepExport);
  }

  // ===================== EVENT WIRING =====================
  function renderAll() {
    $("project-name-input").value = state.name;
    syncCanvasResolution();
    renderLeftPanels();
    renderTimeline();
    renderInspector();
    renderChat();
    renderFrame();
  }

  function switchView(view) {
    const isHome = view === "home";
    $("view-home").classList.toggle("hidden", !isHome);
    $("view-editor").classList.toggle("hidden", isHome);
    $("editor-toolbar").classList.toggle("hidden", isHome);
    $("tab-home").classList.toggle("active", isHome);
    $("tab-editor").classList.toggle("active", !isHome);
    if (isHome) setPlaying(false);
  }

  function wireEvents() {
    // View tabs
    $("tab-home").onclick = () => switchView("home");
    $("btn-home").onclick = () => switchView("home");
    $("tab-editor").onclick = () => switchView("editor");

    // Skin switcher
    $("skin-select").onchange = (e) => {
      const skin = e.target.value;
      document.documentElement.setAttribute("data-chatcut-skin", skin);
      document.documentElement.className = skin.includes("light") ? "light" : "dark";
    };

    // Project name
    $("project-name-input").oninput = (e) => { state.name = e.target.value; };

    // Toolbar
    $("btn-undo").onclick = undo;
    $("btn-redo").onclick = redo;
    $("tool-select").onclick = () => { state.tool = "select"; $("tool-select").classList.add("active"); $("tool-blade").classList.remove("active"); renderTimeline(); };
    $("tool-blade").onclick = () => { state.tool = "blade"; $("tool-blade").classList.add("active"); $("tool-select").classList.remove("active"); renderTimeline(); };
    $("btn-split-playhead").onclick = () => {
      const target = state.items.find((i) => i.id === state.selectedItemId) || state.items.find((i) => i.trackId === "V1" && state.playhead > i.start && state.playhead < i.start + i.duration);
      if (target) splitClipAt(target.id, state.playhead);
    };
    $("btn-delete-clip").onclick = deleteSelectedClip;
    $("btn-snap").onclick = () => { state.snapping = !state.snapping; $("btn-snap").classList.toggle("active", state.snapping); };
    $("aspect-select").onchange = (e) => { snapshotUndo(); state.aspect = e.target.value; renderAll(); };

    // Transport
    $("btn-play").onclick = () => setPlaying(!isPlaying);
    $("btn-jump-start").onclick = () => { state.playhead = 0; renderFrame(); };
    $("btn-jump-end").onclick = () => { state.playhead = Math.max(0, getTotalDuration() - 0.05); renderFrame(); };
    $("btn-step-back").onclick = () => { state.playhead = Math.max(0, state.playhead - 1 / FPS); renderFrame(); };
    $("btn-step-fwd").onclick = () => { state.playhead = Math.min(getTotalDuration(), state.playhead + 1 / FPS); renderFrame(); };
    $("btn-mute-master").onclick = () => { masterMuted = !masterMuted; $("btn-mute-master").textContent = masterMuted ? "🔇" : "🔊"; syncMediaPlayback(); };
    $("master-volume").oninput = (e) => { masterVolume = Number(e.target.value); syncMediaPlayback(); };

    // Left panel tabs
    $("left-tabs").addEventListener("click", (e) => {
      const btn = e.target.closest(".ptab");
      if (!btn) return;
      $("left-tabs").querySelectorAll(".ptab").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      ["media", "luts", "mg", "captions"].forEach((t) => $(`pane-${t}`).classList.toggle("hidden", t !== btn.dataset.tab));
    });

    // Right panel tabs
    $("right-tabs").addEventListener("click", (e) => {
      const btn = e.target.closest(".ptab");
      if (!btn) return;
      $("right-tabs").querySelectorAll(".ptab").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      $("pane-agent").classList.toggle("hidden", btn.dataset.tab !== "agent");
      $("pane-inspector").classList.toggle("hidden", btn.dataset.tab !== "inspector");
    });

    // Upload zone
    const uz = $("upload-zone");
    const fu = $("file-upload");
    uz.onclick = () => fu.click();
    fu.onchange = (e) => { if (e.target.files.length) handleFiles(e.target.files); fu.value = ""; };
    uz.ondragover = (e) => { e.preventDefault(); uz.classList.add("dragover"); };
    uz.ondragleave = () => uz.classList.remove("dragover");
    uz.ondrop = (e) => { e.preventDefault(); uz.classList.remove("dragover"); if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files); };

    // Media / LUT / MG / Caption clicks
    $("media-grid").addEventListener("click", (e) => {
      const card = e.target.closest("[data-add-asset]");
      if (!card) return;
      const asset = state.assets.find((a) => a.id === card.dataset.addAsset);
      if (!asset) return;
      snapshotUndo();
      const trackId = asset.type === "audio" ? "A1" : "V1";
      const endT = state.items.filter((i) => i.trackId === trackId).reduce((m, c) => Math.max(m, c.start + c.duration), 0);
      const clip = { id: `clip-${Date.now()}`, trackId, assetId: asset.id, type: asset.type === "audio" ? "audio" : "video", name: asset.name, start: endT, duration: asset.duration, offset: 0, opacity: 100, scale: 100, lut: "none", exposure: 0, contrast: 0, saturation: 0 };
      state.items.push(clip);
      state.selectedItemId = clip.id;
      renderAll();
    });

    $("lut-list").addEventListener("click", (e) => {
      const card = e.target.closest("[data-apply-lut]");
      if (!card) return;
      snapshotUndo();
      const sel = state.items.find((i) => i.id === state.selectedItemId && i.type === "video");
      if (sel) sel.lut = card.dataset.applyLut;
      else state.items.filter((i) => i.type === "video").forEach((c) => { c.lut = card.dataset.applyLut; });
      renderAll();
    });

    $("mg-list").addEventListener("click", (e) => {
      const card = e.target.closest("[data-add-mg]");
      if (!card) return;
      const tpl = MG_TEMPLATES.find((m) => m.id === card.dataset.addMg);
      if (!tpl) return;
      snapshotUndo();
      const clip = { id: `clip-mg-${Date.now()}`, trackId: "V2", type: "mg", name: tpl.name, start: state.playhead, duration: 4, offset: 0, opacity: 100, scale: 100, mgStyle: tpl.style, headline: tpl.headline, subtext: tpl.subtext, lut: "none" };
      state.items.push(clip);
      state.selectedItemId = clip.id;
      renderAll();
    });

    $("toggle-captions").onchange = (e) => { state.showCaptions = e.target.checked; renderFrame(); };
    $("toggle-bilingual").onchange = (e) => { state.bilingual = e.target.checked; renderFrame(); };
    $("btn-gen-captions").onclick = () => runAgentCommand("enable bilingual captions");
    $("caption-list").addEventListener("click", (e) => {
      const item = e.target.closest("[data-jump-time]");
      if (!item) return;
      state.playhead = Number(item.dataset.jumpTime);
      state.selectedItemId = item.dataset.selectClip;
      renderAll();
    });

    // Inspector live bindings
    const bindInsp = (id, fn) => $(id).addEventListener("input", (e) => {
      const clip = state.items.find((i) => i.id === state.selectedItemId);
      if (!clip) return;
      fn(clip, e.target);
      renderTimeline();
      renderInspector();
      renderFrame();
    });
    bindInsp("insp-name", (c, el) => { c.name = el.value; });
    bindInsp("insp-opacity", (c, el) => { c.opacity = Number(el.value); });
    bindInsp("insp-scale", (c, el) => { c.scale = Number(el.value); });
    bindInsp("insp-headline", (c, el) => { if (c.type === "caption") c.text = el.value; else c.headline = el.value; });
    bindInsp("insp-subtext", (c, el) => { if (c.type === "caption") c.zh = el.value; else c.subtext = el.value; });
    bindInsp("insp-lut", (c, el) => { c.lut = el.value; });
    bindInsp("insp-exposure", (c, el) => { c.exposure = Number(el.value); });
    bindInsp("insp-contrast", (c, el) => { c.contrast = Number(el.value); });
    bindInsp("insp-saturation", (c, el) => { c.saturation = Number(el.value); });
    ["denoise", "sr", "speech"].forEach((k) => {
      $(`insp-${k}`).onchange = (e) => {
        const clip = state.items.find((i) => i.id === state.selectedItemId);
        if (clip) clip[k] = e.target.checked;
      };
    });

    // Chat form & quick actions
    $("chat-form").onsubmit = (e) => {
      e.preventDefault();
      runAgentCommand($("chat-input").value);
      $("chat-input").value = "";
    };
    document.querySelectorAll(".qa-chip").forEach((b) => {
      b.onclick = () => runAgentCommand(b.dataset.cmd);
    });

    // Timeline zoom & marker
    $("timeline-zoom").oninput = (e) => { pxPerSec = Number(e.target.value); renderTimeline(); };
    $("btn-add-marker").onclick = () => {
      snapshotUndo();
      state.markers.push({ id: `m-${Date.now()}`, time: state.playhead, label: `Marker ${state.markers.length + 1}` });
      renderTimeline();
    };

    // Track header buttons
    $("track-headers").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-trk-act]");
      if (!btn) return;
      const tr = state.tracks.find((t) => t.id === btn.dataset.trk);
      if (!tr) return;
      const act = btn.dataset.trkAct;
      if (act === "hide") tr.hidden = !tr.hidden;
      if (act === "mute") tr.muted = !tr.muted;
      if (act === "lock") tr.locked = !tr.locked;
      syncMediaPlayback();
      renderTimeline();
      renderFrame();
    });

    // Time ruler scrub
    const ruler = $("time-ruler");
    function scrubFromClientX(clientX) {
      const rect = $("timeline-canvas-wrap").getBoundingClientRect();
      const x = Math.max(0, clientX - rect.left);
      state.playhead = Math.min(getTotalDuration(), x / pxPerSec);
      renderFrame();
    }
    ruler.addEventListener("mousedown", (e) => {
      scrubFromClientX(e.clientX);
      const onMove = (ev) => scrubFromClientX(ev.clientX);
      const onUp = () => { window.removeEventListener("mousemove", onMove); window.removeEventListener("mouseup", onUp); };
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
    });

    // Clip drag / trim / blade
    $("track-lanes").addEventListener("mousedown", (e) => {
      const clipEl = e.target.closest(".clip");
      if (!clipEl) return;
      const clipId = clipEl.dataset.clipId;
      const clip = state.items.find((i) => i.id === clipId);
      if (!clip) return;
      const track = state.tracks.find((t) => t.id === clip.trackId);

      if (state.tool === "blade") {
        const rect = $("timeline-canvas-wrap").getBoundingClientRect();
        const clickTime = (e.clientX - rect.left) / pxPerSec;
        splitClipAt(clipId, clickTime);
        return;
      }

      state.selectedItemId = clipId;
      renderTimeline();
      renderInspector();
      if (track && track.locked) return;

      const handle = e.target.dataset.handle; // "left" | "right" | undefined
      const startX = e.clientX;
      const origStart = clip.start;
      const origDur = clip.duration;
      const origOff = clip.offset || 0;
      let moved = false;

      const onMove = (ev) => {
        const dxSec = (ev.clientX - startX) / pxPerSec;
        if (!moved && Math.abs(ev.clientX - startX) > 3) { snapshotUndo(); moved = true; }
        if (!moved) return;

        if (handle === "right") {
          clip.duration = Math.max(0.4, origDur + dxSec);
        } else if (handle === "left") {
          const delta = Math.min(origDur - 0.4, Math.max(-origStart, dxSec));
          clip.start = origStart + delta;
          clip.duration = origDur - delta;
          clip.offset = Math.max(0, origOff + delta);
        } else {
          let nextStart = Math.max(0, origStart + dxSec);
          if (state.snapping) {
            if (Math.abs(nextStart - state.playhead) < 0.2) nextStart = state.playhead;
            for (const other of state.items) {
              if (other.id === clip.id) continue;
              if (Math.abs(nextStart - (other.start + other.duration)) < 0.2) nextStart = other.start + other.duration;
            }
          }
          clip.start = nextStart;
        }
        renderTimeline();
        renderFrame();
      };
      const onUp = () => { window.removeEventListener("mousemove", onMove); window.removeEventListener("mouseup", onUp); };
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
    });

    // Home view interactions
    $("scenario-grid").innerHTML = SKILL_CARDS.map((s, idx) => `
      <div class="scenario-card" data-skill-idx="${idx}">
        <div class="scenario-icon">${s.icon}</div>
        <div class="scenario-title">${escapeHtml(s.title)}</div>
        <div class="scenario-desc">${escapeHtml(s.desc)}</div>
      </div>`).join("");

    $("scenario-grid").addEventListener("click", (e) => {
      const card = e.target.closest("[data-skill-idx]");
      if (!card) return;
      const s = SKILL_CARDS[Number(card.dataset.skillIdx)];
      switchView("editor");
      runAgentCommand(s.prompt);
    });

    document.querySelectorAll("[data-home-prompt]").forEach((btn) => {
      btn.onclick = () => { $("home-prompt-input").value = btn.dataset.homePrompt; };
    });
    $("home-prompt-send").onclick = () => {
      const p = $("home-prompt-input").value.trim();
      switchView("editor");
      if (p) runAgentCommand(p);
    };
    $("open-demo-project").onclick = () => { state = createDemoProject("16:9"); switchView("editor"); renderAll(); };
    $("open-vertical-project").onclick = () => { state = createDemoProject("9:16"); switchView("editor"); renderAll(); };
    $("btn-new-blank").onclick = () => {
      state = createDemoProject("16:9");
      state.name = "Untitled Project";
      state.items = [];
      state.markers = [];
      switchView("editor");
      renderAll();
    };

    // Export modal
    $("btn-export").onclick = openExportModal;
    $("export-close").onclick = closeExportModal;
    $("export-cancel").onclick = closeExportModal;
    $("export-start").onclick = startExport;

    // Keyboard shortcuts
    document.addEventListener("keydown", (e) => {
      if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) return;
      if (e.code === "Space") { e.preventDefault(); setPlaying(!isPlaying); }
      else if (e.key.toLowerCase() === "v") $("tool-select").click();
      else if (e.key.toLowerCase() === "b") $("tool-blade").click();
      else if (e.key.toLowerCase() === "s") $("btn-split-playhead").click();
      else if (e.key.toLowerCase() === "m") $("btn-add-marker").click();
      else if (e.key === "Delete" || e.key === "Backspace") deleteSelectedClip();
      else if (e.key === "ArrowLeft") $("btn-step-back").click();
      else if (e.key === "ArrowRight") $("btn-step-fwd").click();
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); undo(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") { e.preventDefault(); redo(); }
    });
  }

  // Boot
  state = createDemoProject("16:9");
  wireEvents();
  renderAll();
})();
