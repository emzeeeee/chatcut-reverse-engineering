/* ChatCut Desktop Web Clone — Full NLE + AI Chat + Word Transcript Cutting + Direct Viewer Drag + NLE Exports */
(function () {
  const FPS = 30;

  const AI_SKILLS = [
    { id: "talking-head", icon: "🎙️", bg: "#2b241d", name: "Talking Head Editing", badge: "", prompt: "Remove filler words and dead air, then enable Hormozi captions" },
    { id: "motion-graphics", icon: "✨", bg: "#282233", name: "Motion Graphics", badge: "", prompt: "Add a kinetic KPI motion graphic card on V4" },
    { id: "seedance", icon: "🎬", bg: "#1d2922", name: "Seedance 2.5", badge: "PRO", prompt: "Generate a Seedance 2.5 B-roll clip on V2" },
    { id: "voice-cloning", icon: "🗣️", bg: "#2e2226", name: "Voice Cloning", badge: "NEW", prompt: "Add a whoosh SFX on A2 and enable audio ducking" },
    { id: "ai-avatar", icon: "🧑‍💻", bg: "#1f2533", name: "AI Avatar Video", badge: "NEW", prompt: "Add an AI Avatar lower third on V4" },
    { id: "channel-audit", icon: "📈", bg: "#2b1f22", name: "Channel Audit & Video Ideas", badge: "", prompt: "Add chapter markers and analyze hook pacing" },
    { id: "viral-cloner", icon: "🔥", bg: "#2e241b", name: "Viral Video Cloner", badge: "", prompt: "Switch to 9:16 vertical, apply vintage LUT, and enable captions" },
    { id: "short-film", icon: "🎞️", bg: "#1e2730", name: "AI Short Film Studio", badge: "", prompt: "Apply ACES Cinematic LUT and add a Hero Title Card on V4" },
  ];

  const SLASH_COMMANDS = [
    { cmd: "/remove-fillers", desc: "Cut filler words (um, uh, like) & dead air" },
    { cmd: "/b-roll", desc: "Generate Seedance 2.5 B-roll on V2" },
    { cmd: "/lower-third", desc: "Add editable Lower Third on V4" },
    { cmd: "/kpi-card", desc: "Add kinetic KPI Motion Graphic on V4" },
    { cmd: "/lut-cinematic", desc: "Apply ACES Cinematic LUT to V1" },
    { cmd: "/lut-vintage", desc: "Apply DG - Vintage warm film look" },
    { cmd: "/captions", desc: "Toggle bilingual EN+ZH captions" },
    { cmd: "/vertical", desc: "Reframe to 9:16 Vertical Shorts" },
    { cmd: "/sfx", desc: "Add transition Whoosh SFX on A2" },
    { cmd: "/split", desc: "Split clip at playhead" },
    { cmd: "/xml-export", desc: "Export Premiere / Resolve FCPXML" },
    { cmd: "/srt-export", desc: "Export standalone .srt subtitles" },
  ];

  const LUT_PRESETS = [
    { id: "none", name: "None (Rec.709)", sub: "Standard neutral", swatch: "linear-gradient(135deg,#555,#999)", filter: "" },
    { id: "dg-clean", name: "DG - Clean.cube", sub: "Crisp neutral contrast", swatch: "linear-gradient(135deg,#38bdf8,#e2e8f0)", filter: "contrast(1.08) saturate(1.06) brightness(1.02)" },
    { id: "dg-vintage", name: "DG - Vintage.cube", sub: "Warm halation", swatch: "linear-gradient(135deg,#d97706,#78350f)", filter: "sepia(0.24) contrast(1.08) saturate(0.92)" },
    { id: "warm-nostalgia", name: "DG - WarmNostalgia", sub: "Golden hour tones", swatch: "linear-gradient(135deg,#f59e0b,#be185d)", filter: "sepia(0.32) saturate(1.18) contrast(1.05)" },
    { id: "sf-moody", name: "SF-MOODY-STD.cube", sub: "Deep teal shadows", swatch: "linear-gradient(135deg,#0f766e,#1e1b4b)", filter: "contrast(1.22) saturate(0.78) brightness(0.92)" },
    { id: "aces-cinematic", name: "film-look-cinematic", sub: "ACES 2.0 cinema curve", swatch: "linear-gradient(135deg,#1d4ed8,#c2410c)", filter: "contrast(1.16) saturate(1.14) brightness(0.97)" },
    { id: "70s", name: "70s Film Preset", sub: "color-presets/70s.json", swatch: "linear-gradient(135deg,#eab308,#991b1b)", filter: "sepia(0.38) contrast(1.12) saturate(1.25)" },
    { id: "tx3200", name: "TX3200 B&W", sub: "High-contrast mono", swatch: "linear-gradient(135deg,#111,#e5e5e5)", filter: "grayscale(1) contrast(1.32)" },
  ];

  const MG_TEMPLATES = [
    { id: "mg-lower-third", name: "Lower Third — Modern", sub: "V4 · Drag on Viewer", headline: "CHATCUT STUDIO", subtext: "AI-Native Video Editor", style: "lower-third" },
    { id: "mg-title-card", name: "Hero Title Card", sub: "V4 · Kinetic title", headline: "BUILD FASTER", subtext: "Flux Engine · 103 MCP Tools", style: "title-card" },
    { id: "mg-kpi-badge", name: "KPI Stat Callout", sub: "V4 · Data overlay", headline: "4.2× FASTER", subtext: "On-Device ONNX + DirectML", style: "kpi" },
  ];

  const SFX_LIBRARY = [
    { id: "sfx-whoosh", name: "Cinematic Whoosh.wav", sub: "A2 · 1.4s transition", duration: 1.4 },
    { id: "sfx-pop", name: "UI Pop Accent.wav", sub: "A2 · 0.8s caption hit", duration: 0.8 },
    { id: "sfx-riser", name: "Sub Tension Riser.wav", sub: "A2 · 2.5s hook build", duration: 2.5 },
  ];

  let state = null;
  let undoStack = [];
  let redoStack = [];
  let isPlaying = false;
  let rafId = null;
  let lastFrameTs = 0;
  let pxPerSec = 70;
  let masterMuted = false;
  const mediaElements = new Map();

  function createProject(preset = "demo") {
    const isVert = preset === "vertical";
    const name = preset === "promo" ? "Product Launch — Cut v2" : isVert ? "Vertical Short — 9:16" : "Untitled Project";
    return {
      name,
      aspect: isVert ? "9:16" : "16:9",
      playhead: 0,
      selectedItemId: "clip-mg-1",
      tool: "select",
      snapping: true,
      showCaptions: true,
      bilingual: isVert,
      captionStyle: "hormozi",
      tracks: [
        { id: "V4", badge: "V4", label: "Motion", type: "mg", muted: false, hidden: false, locked: false },
        { id: "V3", badge: "V3", label: "Images", type: "image", muted: false, hidden: false, locked: false },
        { id: "V2", badge: "V2", label: "Gen Vid", type: "gen", muted: false, hidden: false, locked: false },
        { id: "V1", badge: "V1", label: "A-Roll", type: "video", muted: false, hidden: false, locked: false },
        { id: "A1", badge: "A1", label: "Music", type: "audio", muted: false, hidden: false, locked: false },
        { id: "A2", badge: "A2", label: "SFX", type: "sfx", muted: false, hidden: false, locked: false },
      ],
      assets: [
        { id: "asset-timeline", name: "Timeline", type: "timeline", duration: 18, color: "#27272a" },
        { id: "asset-studio", name: "A-Roll Intro.mp4", type: "video", duration: 6, scene: "studio", color: "#3b82f6" },
        { id: "asset-product", name: "Seedance B-Roll.mp4", type: "video", duration: 6, scene: "waveform", color: "#0ea5e9" },
        { id: "asset-outro", name: "Neon Horizon.mp4", type: "video", duration: 6, scene: "horizon", color: "#ec4899" },
      ],
      items: [
        { id: "clip-v1-1", trackId: "V1", assetId: "asset-studio", type: "video", name: "A-Roll Intro.mp4", start: 0, duration: 6, offset: 0, opacity: 100, scale: 100, lut: "aces-cinematic", exposure: 0, contrast: 5, saturation: 8 },
        { id: "clip-v1-2", trackId: "V1", assetId: "asset-outro", type: "video", name: "A-Roll Outro.mp4", start: 6, duration: 12, offset: 0, opacity: 100, scale: 100, lut: "dg-vintage", exposure: 2, contrast: 6, saturation: 10 },
        { id: "clip-v2-1", trackId: "V2", assetId: "asset-product", type: "gen", name: "Seedance B-Roll.mp4", start: 6.0, duration: 5.5, offset: 0, opacity: 100, scale: 100, lut: "dg-clean", exposure: 0, contrast: 4, saturation: 6 },
        { id: "clip-mg-1", trackId: "V4", type: "mg", name: "Hero Title Card", start: 0.5, duration: 4.5, offset: 0, opacity: 100, scale: 100, x: 0.5, y: 0.44, mgStyle: "title-card", headline: "CHATCUT STUDIO", subtext: "Edit Video With Plain-Language Prompts", lut: "none" },
        { id: "clip-mg-2", trackId: "V4", type: "mg", name: "KPI Stat Callout", start: 6.4, duration: 4.6, offset: 0, opacity: 100, scale: 100, x: 0.72, y: 0.18, mgStyle: "kpi", headline: "6 TRACKS", subtext: "V4 MG · V3 Img · V2 Gen · V1 · A1 · A2", lut: "none" },
        { id: "clip-a1-1", trackId: "A1", type: "audio", name: "Synth Pulse Bed.wav", start: 0, duration: 18, offset: 0 },
        { id: "clip-a2-1", trackId: "A2", type: "sfx", name: "Cinematic Whoosh.wav", start: 5.8, duration: 1.4, offset: 0 },
      ],
      transcript: [
        {
          id: "seg-1", speaker: "Speaker 1", start: 0.4, end: 5.4,
          zh: "欢迎来到 ChatCut — 直接通过编辑文字或提示词剪辑视频。",
          words: [
            { id: "w1", text: "Welcome", filler: false, cut: false },
            { id: "w2", text: "to", filler: false, cut: false },
            { id: "w3", text: "um", filler: true, cut: false },
            { id: "w4", text: "ChatCut,", filler: false, cut: false },
            { id: "w5", text: "where", filler: false, cut: false },
            { id: "w6", text: "you", filler: false, cut: false },
            { id: "w7", text: "like", filler: true, cut: false },
            { id: "w8", text: "edit", filler: false, cut: false },
            { id: "w9", text: "video", filler: false, cut: false },
            { id: "w10", text: "with", filler: false, cut: false },
            { id: "w11", text: "prompts.", filler: false, cut: false },
          ],
        },
        {
          id: "seg-2", speaker: "Speaker 1", start: 6.0, end: 11.4,
          zh: "删除口癖词和停顿，导出 Premiere 或 DaVinci XML 时间线。",
          words: [
            { id: "w12", text: "[pause 1.4s]", filler: true, cut: false },
            { id: "w13", text: "Cut", filler: false, cut: false },
            { id: "w14", text: "uh", filler: true, cut: false },
            { id: "w15", text: "fillers,", filler: false, cut: false },
            { id: "w16", text: "add", filler: false, cut: false },
            { id: "w17", text: "B-roll", filler: false, cut: false },
            { id: "w18", text: "on", filler: false, cut: false },
            { id: "w19", text: "V2,", filler: false, cut: false },
            { id: "w20", text: "and", filler: false, cut: false },
            { id: "w21", text: "export", filler: false, cut: false },
            { id: "w22", text: "FCPXML.", filler: false, cut: false },
          ],
        },
        {
          id: "seg-3", speaker: "Speaker 1", start: 12.0, end: 17.4,
          zh: "直接在监视器中拖拽叠加层，零积分手动精修每一帧。",
          words: [
            { id: "w23", text: "Drag", filler: false, cut: false },
            { id: "w24", text: "overlays", filler: false, cut: false },
            { id: "w25", text: "right", filler: false, cut: false },
            { id: "w26", text: "in", filler: false, cut: false },
            { id: "w27", text: "the", filler: false, cut: false },
            { id: "w28", text: "Viewer", filler: false, cut: false },
            { id: "w29", text: "with", filler: false, cut: false },
            { id: "w30", text: "zero", filler: false, cut: false },
            { id: "w31", text: "credits.", filler: false, cut: false },
          ],
        },
      ],
      markers: [{ id: "m1", time: 6.0, label: "B-Roll Cut" }],
      chat: [],
    };
  }

  const $ = (id) => document.getElementById(id);
  const canvas = $("preview-canvas");
  const ctx = canvas.getContext("2d");

  function escapeHtml(s) { return String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
  function snapshotUndo() { undoStack.push(JSON.stringify(state)); if (undoStack.length > 40) undoStack.shift(); redoStack = []; }
  function undo() { if (!undoStack.length) return; redoStack.push(JSON.stringify(state)); state = JSON.parse(undoStack.pop()); renderAll(); }
  function redo() { if (!redoStack.length) return; undoStack.push(JSON.stringify(state)); state = JSON.parse(redoStack.pop()); renderAll(); }
  function getTotalDuration() { return Math.ceil(state.items.reduce((m, it) => Math.max(m, it.start + it.duration), 12)); }
  function fmtTC(sec) {
    const s = Math.max(0, sec);
    const m = Math.floor(s / 60); const r = Math.floor(s % 60); const f = Math.floor((s - Math.floor(s)) * FPS);
    const p = (n) => String(n).padStart(2, "0");
    return `${p(m)}:${p(r)}:${p(f)}`;
  }
  function fmtSrtTime(sec) {
    const ms = Math.round(Math.max(0, sec) * 1000);
    const h = Math.floor(ms / 3600000);
    const m = Math.floor((ms % 3600000) / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    const r = ms % 1000;
    const p = (n, l = 2) => String(n).padStart(l, "0");
    return `${p(h)}:${p(m)}:${p(s)},${p(r, 3)}`;
  }

  function syncCanvasResolution() {
    if (state.aspect === "9:16") { canvas.width = 720; canvas.height = 1280; $("player-res-badge").textContent = "1080×1920 · 30fps"; }
    else if (state.aspect === "1:1") { canvas.width = 900; canvas.height = 900; $("player-res-badge").textContent = "1080×1080 · 30fps"; }
    else { canvas.width = 1280; canvas.height = 720; $("player-res-badge").textContent = "1920×1080 · 30fps"; }
    $("aspect-select").value = state.aspect;
  }

  // ===================== COMPOSITOR & DIRECT-MANIPULATION OVERLAYS =====================
  function getFilter(clip) {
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

  function drawScene(scene, t, w, h) {
    if (scene === "studio") {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#0e101c"); g.addColorStop(0.5, "#1f1833"); g.addColorStop(1, "#0a0c12");
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 3; i++) {
        const cx = w * (0.25 + 0.25 * i) + Math.sin(t + i * 2) * w * 0.08;
        const cy = h * 0.5 + Math.cos(t * 0.8 + i) * h * 0.16;
        const r = Math.min(w, h) * 0.3;
        const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        rg.addColorStop(0, ["rgba(217,119,54,0.38)", "rgba(124,92,255,0.38)", "rgba(59,130,246,0.32)"][i]);
        rg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
      }
    } else if (scene === "waveform") {
      ctx.fillStyle = "#0b0f17"; ctx.fillRect(0, 0, w, h);
      const bars = 38; const bw = (w * 0.78) / bars;
      for (let i = 0; i < bars; i++) {
        const amp = (Math.sin(t * 4 + i * 0.4) * 0.5 + 0.5) * (0.3 + 0.7 * Math.sin((i / bars) * Math.PI));
        const bh = amp * h * 0.42 + 12;
        ctx.fillStyle = `hsla(${25 + (i / bars) * 210}, 82%, 58%, 0.85)`;
        ctx.beginPath(); ctx.roundRect(w * 0.11 + i * bw + 2, h * 0.5 - bh / 2, Math.max(4, bw - 5), bh, 4); ctx.fill();
      }
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#170b24"); g.addColorStop(0.55, "#4a1d6b"); g.addColorStop(1, "#0c0f18");
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      const sr = Math.min(w, h) * 0.21;
      const sg = ctx.createLinearGradient(0, h * 0.44 - sr, 0, h * 0.44 + sr);
      sg.addColorStop(0, "#fde047"); sg.addColorStop(0.55, "#f97316"); sg.addColorStop(1, "#ec4899");
      ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(w / 2, h * 0.44, sr, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#0b0b0e"; ctx.fillRect(0, h * 0.56, w, h * 0.44);
    }
  }

  let activeOverlayBoxes = []; // For direct drag hit-testing on the Viewer canvas!

  function drawMG(clip, localT, w, h) {
    const ease = 1 - Math.pow(1 - Math.min(1, localT / 0.35), 3);
    const sc = (clip.scale ?? 100) / 100;
    const cx = (clip.x ?? 0.5) * w;
    const cy = (clip.y ?? 0.45) * h;

    ctx.save();
    ctx.globalAlpha = ((clip.opacity ?? 100) / 100) * ease;
    let box = { x: cx - 180, y: cy - 50, w: 360, h: 100 };

    if (clip.mgStyle === "lower-third") {
      const bw = Math.round(Math.min(w * 0.52, 500) * sc);
      const bh = Math.round(h * 0.13 * sc);
      const x = cx - bw / 2; const y = cy - bh / 2;
      box = { x, y, w: bw, h: bh };
      ctx.fillStyle = "rgba(18,18,20,0.88)"; ctx.beginPath(); ctx.roundRect(x, y, bw, bh, 9); ctx.fill();
      ctx.fillStyle = "#d97736"; ctx.fillRect(x, y + 10, 5, bh - 20);
      ctx.fillStyle = "#fff"; ctx.font = `700 ${Math.round(bh * 0.34)}px Inter, sans-serif`; ctx.fillText(clip.headline || "CHATCUT", x + 18, y + bh * 0.46);
      ctx.fillStyle = "#a1a1aa"; ctx.font = `500 ${Math.round(bh * 0.22)}px Inter, sans-serif`; ctx.fillText(clip.subtext || "", x + 18, y + bh * 0.78);
    } else if (clip.mgStyle === "kpi") {
      const bw = Math.round(Math.min(w * 0.38, 360) * sc);
      const bh = Math.round(h * 0.16 * sc);
      const x = cx - bw / 2; const y = cy - bh / 2;
      box = { x, y, w: bw, h: bh };
      ctx.fillStyle = "rgba(18,18,22,0.88)"; ctx.strokeStyle = "#d97736"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(x, y, bw, bh, 12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#f59e5b"; ctx.font = `800 ${Math.round(bh * 0.42)}px Inter, sans-serif`; ctx.fillText(clip.headline || "6 TRACKS", x + 18, y + bh * 0.52);
      ctx.fillStyle = "#e4e4e7"; ctx.font = `500 ${Math.round(bh * 0.19)}px Inter, sans-serif`; ctx.fillText(clip.subtext || "", x + 18, y + bh * 0.8);
    } else {
      const fs = Math.round(Math.min(w, h) * 0.088 * sc);
      ctx.textAlign = "center";
      ctx.fillStyle = "#fff"; ctx.font = `800 ${fs}px Inter, sans-serif`;
      ctx.fillText(clip.headline || "CHATCUT STUDIO", cx, cy);
      if (clip.subtext) {
        ctx.fillStyle = "rgba(255,255,255,0.82)";
        ctx.font = `500 ${Math.round(fs * 0.38)}px Inter, sans-serif`;
        ctx.fillText(clip.subtext, cx, cy + fs * 0.72);
      }
      ctx.textAlign = "left";
      box = { x: cx - fs * 4.2, y: cy - fs * 0.9, w: fs * 8.4, h: fs * 1.9 };
    }

    // Draw direct-manipulation selection frame if selected
    if (clip.id === state.selectedItemId) {
      ctx.strokeStyle = "#d97736";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(box.x - 4, box.y - 4, box.w + 8, box.h + 8);
      ctx.setLineDash([]);
    }
    activeOverlayBoxes.push({ clipId: clip.id, box });
    ctx.restore();
  }

  function drawTranscriptCaption(seg, localT, w, h) {
    const activeWords = seg.words.filter((wd) => !wd.cut);
    if (!activeWords.length) return;
    const text = activeWords.map((wd) => wd.text).join(" ");
    const dur = Math.max(0.1, seg.end - seg.start);
    const activeIdx = Math.min(activeWords.length - 1, Math.floor(Math.max(0, localT / dur) * activeWords.length));

    ctx.save();
    const style = state.captionStyle || "hormozi";
    const fs = Math.round(Math.min(w, h) * (style === "hormozi" ? 0.044 : 0.038));
    ctx.font = `${style === "minimal" ? "600" : "800"} ${fs}px Inter, sans-serif`;
    const tw = Math.min(w * 0.88, ctx.measureText(text).width + 38);
    const bh = state.bilingual && seg.zh ? fs * 2.55 : fs * 1.6;
    const x = (w - tw) / 2;
    const y = h - bh - h * 0.055;

    if (style !== "minimal" && style !== "neon") {
      ctx.fillStyle = style === "boxed" ? "rgba(217,119,54,0.92)" : "rgba(10,10,14,0.82)";
      ctx.beginPath(); ctx.roundRect(x, y, tw, bh, style === "cinema" ? 3 : 10); ctx.fill();
    }

    ctx.textBaseline = "middle";
    let cx = (w - ctx.measureText(text).width) / 2;
    const ly = state.bilingual && seg.zh ? y + bh * 0.34 : y + bh * 0.52;
    activeWords.forEach((wd, i) => {
      const pc = wd.text + (i < activeWords.length - 1 ? " " : "");
      if (style === "neon") { ctx.shadowColor = "#38bdf8"; ctx.shadowBlur = 14; }
      ctx.fillStyle = i === activeIdx
        ? (style === "boxed" ? "#111" : style === "neon" ? "#38bdf8" : "#facc15")
        : "#ffffff";
      ctx.fillText(pc, cx, ly);
      ctx.shadowBlur = 0;
      cx += ctx.measureText(pc).width;
    });

    if (state.bilingual && seg.zh) {
      ctx.textAlign = "center"; ctx.fillStyle = "#e2e8f0";
      ctx.font = `500 ${Math.round(fs * 0.68)}px Inter, "Microsoft YaHei", sans-serif`;
      ctx.fillText(seg.zh, w / 2, y + bh * 0.76);
      ctx.textAlign = "left";
    }
    ctx.restore();
  }

  function renderFrame() {
    const w = canvas.width; const h = canvas.height; const t = state.playhead;
    activeOverlayBoxes = [];
    const hasVideo = state.items.some((i) => i.trackId === "V1" || i.trackId === "V2");
    $("drop-overlay").classList.toggle("hidden", hasVideo);
    ctx.save();
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, w, h);

    let activeLut = "None";
    // Render V1 -> V2 -> V3 bottom-to-top
    for (const trId of ["V1", "V2", "V3"]) {
      const tr = state.tracks.find((x) => x.id === trId);
      if (!tr || tr.hidden) continue;
      const vc = state.items.find((i) => i.trackId === trId && t >= i.start && t < i.start + i.duration);
      if (!vc) continue;
      const lt = t - vc.start + (vc.offset || 0);
      const lo = LUT_PRESETS.find((l) => l.id === vc.lut);
      if (lo && lo.id !== "none") activeLut = lo.name;
      ctx.save();
      ctx.filter = getFilter(vc);
      ctx.globalAlpha = (vc.opacity ?? 100) / 100;
      const sc = (vc.scale ?? 100) / 100;
      if (sc !== 1) { ctx.translate(w / 2, h / 2); ctx.scale(sc, sc); ctx.translate(-w / 2, -h / 2); }
      const asset = state.assets.find((a) => a.id === vc.assetId);
      const media = asset ? mediaElements.get(asset.id) : null;
      if (media && media.type === "video" && media.el.readyState >= 2) {
        if (Math.abs(media.el.currentTime - lt) > 0.15) { try { media.el.currentTime = lt; } catch {} }
        const s = Math.max(w / media.el.videoWidth, h / media.el.videoHeight);
        ctx.drawImage(media.el, (w - media.el.videoWidth * s) / 2, (h - media.el.videoHeight * s) / 2, media.el.videoWidth * s, media.el.videoHeight * s);
      } else if (media && media.type === "image") {
        const s = Math.max(w / media.el.naturalWidth, h / media.el.naturalHeight);
        ctx.drawImage(media.el, (w - media.el.naturalWidth * s) / 2, (h - media.el.naturalHeight * s) / 2, media.el.naturalWidth * s, media.el.naturalHeight * s);
      } else {
        drawScene(asset?.scene || "studio", lt, w, h);
      }
      ctx.restore();
    }

    // V4 Motion Graphics
    const v4 = state.tracks.find((tr) => tr.id === "V4");
    if (v4 && !v4.hidden) {
      state.items.filter((i) => i.trackId === "V4" && t >= i.start && t < i.start + i.duration).forEach((mg) => drawMG(mg, t - mg.start, w, h));
    }

    // Speech-bound Transcript Captions
    if (state.showCaptions) {
      const seg = state.transcript.find((s) => t >= s.start && t < s.end);
      if (seg) drawTranscriptCaption(seg, t - seg.start, w, h);
    }

    ctx.restore();
    $("player-lut-badge").textContent = `LUT: ${activeLut}`;
    $("timecode-current").textContent = fmtTC(t);
    $("tc-corner").textContent = fmtTC(t);
    $("timecode-total").textContent = fmtTC(getTotalDuration());
    $("vu-bar").style.width = isPlaying && !masterMuted ? `${28 + Math.round((Math.sin(t * 14) * 0.5 + 0.5) * 62)}%` : "8%";
    const ph = $("playhead"); if (ph) ph.style.left = `${t * pxPerSec}px`;
  }

  function tick(ts) {
    if (!isPlaying) return;
    const dt = Math.min(0.1, (ts - lastFrameTs) / 1000);
    lastFrameTs = ts;
    state.playhead += dt;
    if (state.playhead >= getTotalDuration()) { state.playhead = 0; setPlaying(false); }
    renderFrame();
    rafId = requestAnimationFrame(tick);
  }
  function setPlaying(next) {
    isPlaying = next;
    $("btn-play").textContent = isPlaying ? "⏸" : "▶";
    if (isPlaying) { lastFrameTs = performance.now(); rafId = requestAnimationFrame(tick); }
    else if (rafId) cancelAnimationFrame(rafId);
  }

  // ===================== PANELS =====================
  function renderAIPanel() {
    $("ai-welcome-title").textContent = `What do you want to do with 《${state.name}》?`;
    const hasChat = state.chat.length > 0;
    $("ai-welcome").classList.toggle("hidden", hasChat);
    $("ai-thread").classList.toggle("hidden", !hasChat);
    if (!hasChat) {
      $("skill-grid").innerHTML = AI_SKILLS.map((s, idx) => `
        <div class="skill-card" data-skill-idx="${idx}">
          <div class="skill-thumb" style="background:${s.bg}">${s.icon}</div>
          <span class="skill-name">${escapeHtml(s.name)}</span>
          ${s.badge ? `<span class="skill-badge">${s.badge}</span>` : ""}
        </div>`).join("");
    } else {
      $("chat-messages").innerHTML = state.chat.map((m) => `
        <div class="msg ${m.role}">
          ${m.tool ? `<div class="tool-call-pill">✓ mcp:${escapeHtml(m.tool)}</div>` : ""}
          <div>${m.text}</div>
        </div>`).join("");
      $("ai-thread").scrollTop = $("ai-thread").scrollHeight;
    }
  }

  function renderMediaAndTranscript() {
    const q = ($("media-search").value || "").toLowerCase();
    const list = state.assets.filter((a) => !q || a.name.toLowerCase().includes(q));
    $("media-count").textContent = `${list.length} items`;
    $("media-grid").innerHTML = list.map((a) => `
      <div class="pool-card" data-add-asset="${a.id}" title="Click to add to timeline">
        <div class="pool-thumb" style="background:linear-gradient(135deg,${a.color || "#333"}66,#141416)">
          ${a.type === "timeline" ? '<span class="pool-corner"></span>⫶' : a.type === "audio" ? "🎵" : a.type === "image" ? "🖼️" : "🎬"}
          ${a.type !== "timeline" ? `<span class="pool-dur">${(a.duration || 5).toFixed(1)}s</span>` : ""}
        </div>
        <div class="pool-name">${escapeHtml(a.name)}</div>
      </div>`).join("");

    $("lut-list").innerHTML = LUT_PRESETS.map((l) => `
      <div class="lib-card" data-apply-lut="${l.id}">
        <div class="lib-swatch" style="background:${l.swatch}"></div>
        <div class="lib-info"><div class="lib-name">${escapeHtml(l.name)}</div><div class="lib-sub">${escapeHtml(l.sub)}</div></div>
      </div>`).join("");

    $("mg-list").innerHTML = MG_TEMPLATES.map((m) => `
      <div class="lib-card" data-add-mg="${m.id}">
        <div class="lib-info"><div class="lib-name">${escapeHtml(m.name)}</div><div class="lib-sub">${escapeHtml(m.sub)}</div></div>
        <span style="color:var(--accent);font-weight:700;">+</span>
      </div>`).join("");

    $("sfx-list").innerHTML = SFX_LIBRARY.map((s) => `
      <div class="lib-card" data-add-sfx="${s.id}">
        <div class="lib-info"><div class="lib-name">${escapeHtml(s.name)}</div><div class="lib-sub">${escapeHtml(s.sub)}</div></div>
        <span style="color:#2dd4bf;font-weight:700;">+</span>
      </div>`).join("");

    // Word-level Transcript Editor
    $("toggle-captions").checked = state.showCaptions;
    $("toggle-bilingual").checked = state.bilingual;
    $("caption-style-select").value = state.captionStyle;
    $("transcript-words").innerHTML = state.transcript.map((seg) => `
      <div class="speaker-block">
        <div class="speaker-head">
          <span class="speaker-name">${escapeHtml(seg.speaker)}</span>
          <span class="jump-seg" data-jump="${seg.start}" style="cursor:pointer;">${fmtTC(seg.start)} → ${fmtTC(seg.end)}</span>
        </div>
        <div class="word-flow">
          ${seg.words.map((w) => `<span class="t-word ${w.filler ? "filler" : ""} ${w.cut ? "cut" : ""}" data-seg="${seg.id}" data-word="${w.id}" title="Click to toggle cut">${escapeHtml(w.text)}</span>`).join("")}
        </div>
      </div>`).join("");
  }

  function renderTimeline() {
    const total = Math.max(getTotalDuration() + 6, 26);
    $("timeline-canvas-wrap").style.width = `${Math.max(820, total * pxPerSec)}px`;

    $("track-headers").innerHTML = `<div class="tc-corner" id="tc-corner">${fmtTC(state.playhead)}</div>` +
      state.tracks.map((tr) => `
        <div class="track-header" title="${tr.badge} · ${tr.label}">
          <span class="trk-badge ${tr.type}">${tr.badge}</span>
          <div class="trk-btns">
            <button class="trk-btn ${tr.locked ? "on" : ""}" data-trk-act="lock" data-trk="${tr.id}">🔒</button>
            <button class="trk-btn ${tr.hidden ? "on" : ""}" data-trk-act="hide" data-trk="${tr.id}">👁</button>
          </div>
        </div>`).join("");

    let ticks = "";
    const step = pxPerSec >= 60 ? 2 : 5;
    for (let s = 0; s <= total; s += step) ticks += `<div class="ruler-tick" style="left:${s * pxPerSec}px">${fmtTC(s)}</div>`;
    for (const m of state.markers) ticks += `<div class="marker-flag" style="left:${m.time * pxPerSec}px" title="${m.label}"></div>`;
    $("time-ruler").innerHTML = ticks;

    $("track-lanes").innerHTML = state.tracks.map((tr) => {
      const clips = state.items.filter((i) => i.trackId === tr.id).map((c) => `
        <div class="clip ${c.type} ${c.id === state.selectedItemId ? "selected" : ""} ${state.tool === "blade" ? "blade-cursor" : ""}"
             data-clip-id="${c.id}" style="left:${c.start * pxPerSec}px;width:${Math.max(24, c.duration * pxPerSec)}px">
          <div class="clip-handle left" data-handle="left"></div>
          <div class="clip-title">${escapeHtml(c.name || c.headline || "Clip")}</div>
          <div class="clip-handle right" data-handle="right"></div>
        </div>`).join("");
      return `<div class="track-lane" data-track-id="${tr.id}">${clips}</div>`;
    }).join("");
  }

  function renderInspector() {
    const clip = state.items.find((i) => i.id === state.selectedItemId);
    $("inspector-empty").classList.toggle("hidden", !!clip);
    $("inspector-controls").classList.toggle("hidden", !clip);
    if (!clip) return;
    $("insp-name").value = clip.name || "";
    $("insp-lut").value = clip.lut || "none";
    $("insp-opacity").value = clip.opacity ?? 100; $("insp-opacity-val").textContent = `${clip.opacity ?? 100}%`;
    $("insp-scale").value = clip.scale ?? 100; $("insp-scale-val").textContent = `${clip.scale ?? 100}%`;
    $("insp-exposure").value = clip.exposure || 0; $("insp-exposure-val").textContent = clip.exposure || 0;
    $("insp-contrast").value = clip.contrast || 0; $("insp-contrast-val").textContent = clip.contrast || 0;
    $("insp-saturation").value = clip.saturation || 0; $("insp-saturation-val").textContent = clip.saturation || 0;
    $("insp-text-section").classList.toggle("hidden", clip.type !== "mg");
    if (clip.type === "mg") {
      $("insp-headline").value = clip.headline || "";
      $("insp-subtext").value = clip.subtext || "";
    }
  }

  // ===================== NLE HANDOFF EXPORTS (FCPXML, SRT, JSON, WEBM) =====================
  function downloadText(filename, content, mime = "text/plain") {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([content], { type: mime }));
    a.download = filename;
    a.click();
  }

  function exportFCPXML() {
    const base = ($("export-filename").value.trim() || "chatcut-export");
    const totalFrames = Math.round(getTotalDuration() * FPS);
    const clipsXml = state.items.map((c, idx) => `
      <clip name="${escapeHtml(c.name)}" offset="${Math.round(c.start * FPS)}/${FPS}s" duration="${Math.round(c.duration * FPS)}/${FPS}s" lane="${c.trackId}">
        <note>ChatCut Track ${c.trackId} | LUT: ${c.lut || "none"}</note>
      </clip>`).join("");
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE fcpxml>
<fcpxml version="1.10">
  <resources>
    <format id="r1" name="FFVideoFormat1080p30" frameDuration="1/${FPS}s" width="${canvas.width}" height="${canvas.height}"/>
  </resources>
  <library>
    <event name="${escapeHtml(state.name)}">
      <project name="${escapeHtml(state.name)}">
        <sequence format="r1" duration="${totalFrames}/${FPS}s">
          <spine>${clipsXml}
          </spine>
        </sequence>
      </project>
    </event>
  </library>
</fcpxml>`;
    downloadText(`${base}.fcpxml`, xml, "application/xml");
  }

  function exportSRT() {
    const base = ($("export-filename").value.trim() || "chatcut-export");
    const srt = state.transcript.map((seg, i) => {
      const txt = seg.words.filter((w) => !w.cut).map((w) => w.text).join(" ");
      return `${i + 1}\n${fmtSrtTime(seg.start)} --> ${fmtSrtTime(seg.end)}\n${txt}${state.bilingual && seg.zh ? "\n" + seg.zh : ""}\n`;
    }).join("\n");
    downloadText(`${base}.srt`, srt, "text/plain");
  }

  function exportProjectJSON() {
    const base = ($("export-filename").value.trim() || "chatcut-export");
    downloadText(`${base}.chatcut.json`, JSON.stringify({ schemaVersion: 72, exportedAt: new Date().toISOString(), project: state }, null, 2), "application/json");
  }

  function startExportWebM() {
    const base = ($("export-filename").value.trim() || "chatcut-export").replace(/\.webm$/i, "");
    const total = getTotalDuration(); setPlaying(false); state.playhead = 0; renderFrame();
    const chunks = [];
    const rec = new MediaRecorder(canvas.captureStream(FPS), { mimeType: MediaRecorder.isTypeSupported("video/webm;codecs=vp9") ? "video/webm;codecs=vp9" : "video/webm" });
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    rec.onstop = () => {
      const blob = new Blob(chunks, { type: "video/webm" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${base}.webm`; a.click();
      $("export-status").textContent = `Downloaded ${base}.webm (${(blob.size / 1048576).toFixed(2)} MB)`;
    };
    $("export-progress-wrap").classList.remove("hidden");
    rec.start();
    const t0 = performance.now();
    (function step(now) {
      const el = (now - t0) / 1000;
      state.playhead = Math.min(total, el); renderFrame();
      $("export-progress-fill").style.width = `${Math.min(100, (el / total) * 100).toFixed(1)}%`;
      if (el < total && rec.state === "recording") requestAnimationFrame(step);
      else if (rec.state === "recording") rec.stop();
    })(t0);
  }

  // ===================== ACTIONS & AI AGENT =====================
  function removeFillers() {
    snapshotUndo();
    let count = 0;
    state.transcript.forEach((seg) => seg.words.forEach((w) => { if (w.filler && !w.cut) { w.cut = true; count++; } }));
    renderAll();
    return count;
  }

  function splitClipAt(clipId, splitTime) {
    const idx = state.items.findIndex((i) => i.id === clipId); if (idx === -1) return false;
    const c = state.items[idx];
    if (splitTime <= c.start + 0.2 || splitTime >= c.start + c.duration - 0.2) return false;
    snapshotUndo();
    const leftDur = splitTime - c.start;
    const right = { ...JSON.parse(JSON.stringify(c)), id: `clip-${Date.now()}`, start: splitTime, duration: c.duration - leftDur, offset: (c.offset || 0) + leftDur };
    c.duration = leftDur; state.items.splice(idx + 1, 0, right); state.selectedItemId = right.id;
    renderAll(); return true;
  }

  function runAgent(raw) {
    const text = raw.trim(); if (!text) return;
    state.chat.push({ role: "user", text: escapeHtml(text) });
    const q = text.toLowerCase();
    let tool = "edit_project"; let reply = "";

    if (q.includes("filler") || q.includes("dead air") || q.includes("clean")) {
      const n = removeFillers();
      state.showCaptions = true; state.captionStyle = "hormozi";
      tool = "clean_script";
      reply = `Removed <strong>${n} filler words &amp; pauses</strong> (<code>um</code>, <code>uh</code>, <code>like</code>, <code>[pause 1.4s]</code>) and smoothed audio cuts.`;
    } else if (q.includes("xml")) {
      tool = "export"; exportFCPXML();
      reply = "Exported editable multi-track <strong>FCPXML (.fcpxml)</strong> for Premiere Pro, DaVinci Resolve &amp; Final Cut Pro.";
    } else if (q.includes("srt")) {
      tool = "export"; exportSRT();
      reply = "Exported time-synced <strong>.srt</strong> subtitles from your active transcript.";
    } else if (q.includes("seedance") || q.includes("b-roll")) {
      snapshotUndo();
      const id = `clip-gen-${Date.now()}`;
      state.items.push({ id, trackId: "V2", assetId: "asset-product", type: "gen", name: "Seedance 2.5 Gen.mp4", start: state.playhead, duration: 5, offset: 0, opacity: 100, scale: 100, lut: "aces-cinematic" });
      state.selectedItemId = id; tool = "submit_video";
      reply = `Generated 5s <strong>Seedance 2.5</strong> cutaway B-roll on <code>V2</code> at <code>${fmtTC(state.playhead)}</code>.`;
    } else if (q.includes("sfx") || q.includes("whoosh") || q.includes("voice") || q.includes("duck")) {
      snapshotUndo();
      state.items.push({ id: `clip-sfx-${Date.now()}`, trackId: "A2", type: "sfx", name: "Cinematic Whoosh.wav", start: state.playhead, duration: 1.4, offset: 0 });
      tool = "submit_sound";
      reply = `Added <strong>Cinematic Whoosh</strong> SFX on <code>A2</code> with auto-ducking enabled on <code>A1</code>.`;
    } else if (q.includes("split")) {
      const t = state.items.find((i) => i.id === state.selectedItemId && state.playhead > i.start && state.playhead < i.start + i.duration)
        || state.items.find((i) => i.trackId === "V1" && state.playhead > i.start && state.playhead < i.start + i.duration);
      tool = "split_item";
      reply = (t && splitClipAt(t.id, state.playhead)) ? `Split <strong>${escapeHtml(t.name)}</strong> at <code>${fmtTC(state.playhead)}</code>.` : "Move the playhead inside a clip to split it.";
    } else if (q.includes("9:16") || q.includes("vertical")) {
      snapshotUndo(); state.aspect = "9:16";
      if (q.includes("vintage")) state.items.filter((i) => i.trackId === "V1").forEach((c) => { c.lut = "dg-vintage"; });
      tool = "edit_project";
      reply = "Reframed project to <strong>9:16 Vertical (1080×1920)</strong> for Shorts/Reels.";
    } else if (q.includes("lut") || q.includes("vintage") || q.includes("cinematic") || q.includes("moody")) {
      snapshotUndo();
      const lid = q.includes("vintage") ? "dg-vintage" : q.includes("moody") ? "sf-moody" : "aces-cinematic";
      const lo = LUT_PRESETS.find((l) => l.id === lid);
      state.items.filter((i) => i.trackId === "V1" || i.trackId === "V2").forEach((c) => { c.lut = lid; });
      if (q.includes("title")) state.items.push({ id: `clip-mg-${Date.now()}`, trackId: "V4", type: "mg", name: "Hero Title Card", start: state.playhead, duration: 4, offset: 0, opacity: 100, scale: 100, x: 0.5, y: 0.44, mgStyle: "title-card", headline: "CHATCUT FILM", subtext: lo.name, lut: "none" });
      tool = "edit_item";
      reply = `Applied <strong>${lo.name}</strong> color grade across video layers.`;
    } else if (q.includes("kpi") || q.includes("lower") || q.includes("motion") || q.includes("avatar")) {
      snapshotUndo();
      const tpl = q.includes("kpi") ? MG_TEMPLATES[2] : MG_TEMPLATES[0];
      const mg = { id: `clip-mg-${Date.now()}`, trackId: "V4", type: "mg", name: tpl.name, start: state.playhead, duration: 4, offset: 0, opacity: 100, scale: 100, x: 0.5, y: tpl.style === "kpi" ? 0.2 : 0.78, mgStyle: tpl.style, headline: q.includes("avatar") ? "AI PRESENTER" : tpl.headline, subtext: tpl.subtext, lut: "none" };
      state.items.push(mg); state.selectedItemId = mg.id; tool = "manage_template";
      reply = `Placed editable <strong>${tpl.name}</strong> on <code>V4</code>. Drag it directly in the Viewer to reposition!`;
    } else if (q.includes("caption") || q.includes("bilingual")) {
      snapshotUndo(); state.showCaptions = true; state.bilingual = true; tool = "edit_captions";
      reply = "Enabled <strong>Bilingual Sync (EN + ZH)</strong> word-timed captions.";
    } else if (q.includes("ripple") || q.includes("gap")) {
      snapshotUndo(); let cur = 0;
      state.items.filter((i) => i.trackId === "V1").sort((a, b) => a.start - b.start).forEach((c) => { c.start = cur; cur += c.duration; });
      tool = "edit_track";
      reply = `Ripple-closed all gaps on <code>V1</code>.`;
    } else if (q.includes("marker") || q.includes("audit") || q.includes("pacing")) {
      snapshotUndo(); state.markers.push({ id: `m-${Date.now()}`, time: state.playhead, label: "Hook Beat" });
      tool = "manage_markers";
      reply = `Added a pacing chapter marker at <code>${fmtTC(state.playhead)}</code>.`;
    } else if (q.includes("export")) {
      tool = "export"; reply = "Opened Export &amp; NLE Handoff dialog (WebM, FCPXML, SRT, JSON).";
      $("export-modal").classList.remove("hidden");
    } else {
      tool = "read_project";
      reply = `Try <code>/remove-fillers</code>, <code>/b-roll</code>, <code>/kpi-card</code>, <code>/xml-export</code>, <code>/srt-export</code>, or click any word in the <strong>Transcript</strong> tab to cut it!`;
    }
    state.chat.push({ role: "agent", tool, text: reply });
    renderAll();
  }

  function handleFiles(files) {
    for (const file of files) {
      const url = URL.createObjectURL(file);
      const id = `asset-${Date.now()}-${Math.floor(Math.random() * 999)}`;
      if (file.type.startsWith("video/")) {
        const v = document.createElement("video"); v.src = url; v.preload = "auto"; v.playsInline = true;
        v.onloadedmetadata = () => { const dur = Math.max(1, Math.min(30, v.duration || 6)); mediaElements.set(id, { el: v, type: "video", url, duration: dur }); addUploaded({ id, name: file.name, type: "video", duration: dur, color: "#3b82f6" }); };
      } else if (file.type.startsWith("image/")) {
        const img = new Image(); img.src = url;
        img.onload = () => { mediaElements.set(id, { el: img, type: "image", url, duration: 5 }); addUploaded({ id, name: file.name, type: "image", duration: 5, color: "#ec4899" }); };
      } else if (file.type.startsWith("audio/")) {
        const a = document.createElement("audio"); a.src = url;
        a.onloadedmetadata = () => { const dur = Math.max(2, Math.min(60, a.duration || 10)); mediaElements.set(id, { el: a, type: "audio", url, duration: dur }); addUploaded({ id, name: file.name, type: "audio", duration: dur, color: "#10b981" }); };
      }
    }
  }
  function addUploaded(asset) {
    snapshotUndo(); state.assets.push(asset);
    const trackId = asset.type === "audio" ? "A1" : asset.type === "image" ? "V3" : "V1";
    const endT = state.items.filter((i) => i.trackId === trackId).reduce((m, c) => Math.max(m, c.start + c.duration), 0);
    const clip = { id: `clip-${Date.now()}`, trackId, assetId: asset.id, type: asset.type, name: asset.name, start: endT, duration: asset.duration, offset: 0, opacity: 100, scale: 100, lut: "none", exposure: 0, contrast: 0, saturation: 0 };
    state.items.push(clip); state.selectedItemId = clip.id; state.playhead = endT;
    renderAll();
  }

  function renderAll() {
    $("project-name-input").value = state.name;
    syncCanvasResolution();
    renderAIPanel();
    renderMediaAndTranscript();
    renderTimeline();
    renderInspector();
    renderFrame();
  }

  function wire() {
    $("btn-collapse-nav").onclick = () => document.querySelector(".workspace-grid").classList.toggle("nav-collapsed");
    $("project-name-input").oninput = (e) => { state.name = e.target.value; $("ai-welcome-title").textContent = `What do you want to do with 《${state.name}》?`; };
    $("btn-undo").onclick = undo; $("btn-redo").onclick = redo;
    $("btn-toggle-inspector").onclick = () => $("inspector-drawer").classList.toggle("hidden");
    $("insp-close").onclick = () => $("inspector-drawer").classList.add("hidden");
    $("aspect-select").onchange = (e) => { snapshotUndo(); state.aspect = e.target.value; renderAll(); };

    $("nav-new-project").onclick = () => { state = createProject("demo"); state.items = []; state.chat = []; renderAll(); };
    $("recents-list").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-load-proj]"); if (!btn) return;
      $("recents-list").querySelectorAll(".recent-item").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state = createProject(btn.dataset.loadProj); renderAll();
    });

    // AI Panel
    $("btn-new-chat").onclick = () => { state.chat = []; renderAIPanel(); };
    $("skill-grid").addEventListener("click", (e) => {
      const card = e.target.closest("[data-skill-idx]"); if (!card) return;
      runAgent(AI_SKILLS[Number(card.dataset.skillIdx)].prompt);
    });
    $("btn-more-skills").onclick = () => {
      const sm = $("slash-menu"); sm.classList.toggle("hidden");
      sm.innerHTML = SLASH_COMMANDS.map((c) => `<button class="slash-item" data-slash="${c.cmd}"><span>${c.desc}</span><span class="slash-cmd">${c.cmd}</span></button>`).join("");
    };
    $("btn-slash-trigger").onclick = () => $("btn-more-skills").click();
    $("slash-menu").addEventListener("click", (e) => { const it = e.target.closest("[data-slash]"); if (!it) return; $("slash-menu").classList.add("hidden"); runAgent(it.dataset.slash); });
    $("chat-input").addEventListener("input", (e) => { if (e.target.value === "/") $("btn-more-skills").click(); else $("slash-menu").classList.add("hidden"); });
    $("chat-input").addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $("chat-form").requestSubmit(); } });
    $("chat-form").onsubmit = (e) => { e.preventDefault(); runAgent($("chat-input").value); $("chat-input").value = ""; $("slash-menu").classList.add("hidden"); };
    $("btn-attach-media").onclick = () => $("file-upload").click();

    // Media / Library / Transcript Tabs
    $("media-tabs").addEventListener("click", (e) => {
      const b = e.target.closest(".tab-btn"); if (!b) return;
      $("media-tabs").querySelectorAll(".tab-btn").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      ["pool", "library", "transcript"].forEach((t) => $(`tab-${t}`).classList.toggle("hidden", t !== b.dataset.tab));
    });
    $("media-search").oninput = renderMediaAndTranscript;
    $("btn-import-media").onclick = () => $("file-upload").click();
    $("file-upload").onchange = (e) => { if (e.target.files.length) handleFiles(e.target.files); e.target.value = ""; };
    $("viewer-stage").ondragover = (e) => e.preventDefault();
    $("viewer-stage").ondrop = (e) => { e.preventDefault(); if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files); };

    $("media-grid").addEventListener("click", (e) => {
      const c = e.target.closest("[data-add-asset]"); if (!c) return;
      const a = state.assets.find((x) => x.id === c.dataset.addAsset);
      if (a && a.type !== "timeline") addUploaded(a);
    });
    $("lut-list").addEventListener("click", (e) => {
      const c = e.target.closest("[data-apply-lut]"); if (!c) return;
      snapshotUndo(); state.items.filter((i) => i.trackId === "V1" || i.trackId === "V2").forEach((x) => { x.lut = c.dataset.applyLut; }); renderAll();
    });
    $("mg-list").addEventListener("click", (e) => {
      const c = e.target.closest("[data-add-mg]"); if (!c) return;
      const tpl = MG_TEMPLATES.find((m) => m.id === c.dataset.addMg); if (!tpl) return;
      snapshotUndo();
      const mg = { id: `clip-mg-${Date.now()}`, trackId: "V4", type: "mg", name: tpl.name, start: state.playhead, duration: 4, offset: 0, opacity: 100, scale: 100, x: 0.5, y: 0.5, mgStyle: tpl.style, headline: tpl.headline, subtext: tpl.subtext, lut: "none" };
      state.items.push(mg); state.selectedItemId = mg.id; renderAll();
    });
    $("sfx-list").addEventListener("click", (e) => {
      const c = e.target.closest("[data-add-sfx]"); if (!c) return;
      const sfx = SFX_LIBRARY.find((s) => s.id === c.dataset.addSfx); if (!sfx) return;
      snapshotUndo();
      const clip = { id: `clip-sfx-${Date.now()}`, trackId: "A2", type: "sfx", name: sfx.name, start: state.playhead, duration: sfx.duration, offset: 0 };
      state.items.push(clip); state.selectedItemId = clip.id; renderAll();
    });

    // Word-level Transcript Cutting & Caption Presets
    $("btn-remove-fillers").onclick = () => removeFillers();
    $("toggle-captions").onchange = (e) => { state.showCaptions = e.target.checked; renderFrame(); };
    $("toggle-bilingual").onchange = (e) => { state.bilingual = e.target.checked; renderFrame(); };
    $("caption-style-select").onchange = (e) => { state.captionStyle = e.target.value; renderFrame(); };
    $("transcript-words").addEventListener("click", (e) => {
      const jmp = e.target.closest("[data-jump]");
      if (jmp) { state.playhead = Number(jmp.dataset.jump); renderFrame(); return; }
      const wd = e.target.closest("[data-word]");
      if (!wd) return;
      snapshotUndo();
      const seg = state.transcript.find((s) => s.id === wd.dataset.seg);
      const word = seg?.words.find((w) => w.id === wd.dataset.word);
      if (word) { word.cut = !word.cut; state.playhead = seg.start + 0.1; renderAll(); }
    });

    // Direct On-Canvas Overlay Dragging in Viewer!
    canvas.addEventListener("mousedown", (e) => {
      const rect = canvas.getBoundingClientRect();
      const cx = ((e.clientX - rect.left) / rect.width) * canvas.width;
      const cy = ((e.clientY - rect.top) / rect.height) * canvas.height;
      const hit = [...activeOverlayBoxes].reverse().find(({ box }) => cx >= box.x && cx <= box.x + box.w && cy >= box.y && cy <= box.y + box.h);
      if (!hit) return;
      const clip = state.items.find((i) => i.id === hit.clipId); if (!clip) return;
      state.selectedItemId = clip.id; renderTimeline(); renderInspector(); renderFrame();
      const sx = e.clientX; const sy = e.clientY; const ox = clip.x ?? 0.5; const oy = clip.y ?? 0.5;
      let moved = false;
      const mv = (ev) => {
        if (!moved && (Math.abs(ev.clientX - sx) > 2 || Math.abs(ev.clientY - sy) > 2)) { snapshotUndo(); moved = true; }
        if (!moved) return;
        clip.x = Math.min(0.95, Math.max(0.05, ox + (ev.clientX - sx) / rect.width));
        clip.y = Math.min(0.95, Math.max(0.05, oy + (ev.clientY - sy) / rect.height));
        renderFrame();
      };
      const up = () => { window.removeEventListener("mousemove", mv); window.removeEventListener("mouseup", up); };
      window.addEventListener("mousemove", mv); window.addEventListener("mouseup", up);
    });

    // Inspector & Timeline Wiring
    $("btn-delete-selected").onclick = () => { if (!state.selectedItemId) return; snapshotUndo(); state.items = state.items.filter((i) => i.id !== state.selectedItemId); state.selectedItemId = null; renderAll(); };
    const bind = (id, fn) => $(id).addEventListener("input", (e) => { const c = state.items.find((i) => i.id === state.selectedItemId); if (!c) return; fn(c, e.target); renderTimeline(); renderInspector(); renderFrame(); });
    bind("insp-name", (c, el) => { c.name = el.value; });
    bind("insp-lut", (c, el) => { c.lut = el.value; });
    bind("insp-opacity", (c, el) => { c.opacity = Number(el.value); });
    bind("insp-scale", (c, el) => { c.scale = Number(el.value); });
    bind("insp-exposure", (c, el) => { c.exposure = Number(el.value); });
    bind("insp-contrast", (c, el) => { c.contrast = Number(el.value); });
    bind("insp-saturation", (c, el) => { c.saturation = Number(el.value); });
    bind("insp-headline", (c, el) => { c.headline = el.value; });
    bind("insp-subtext", (c, el) => { c.subtext = el.value; });

    $("btn-play").onclick = () => setPlaying(!isPlaying);
    $("btn-mute-master").onclick = () => { masterMuted = !masterMuted; $("btn-mute-master").textContent = masterMuted ? "🔇" : "🔊"; };
    $("tool-select").onclick = () => { state.tool = "select"; $("tool-select").classList.add("active"); $("tool-blade").classList.remove("active"); renderTimeline(); };
    $("tool-blade").onclick = () => { state.tool = "blade"; $("tool-blade").classList.add("active"); $("tool-select").classList.remove("active"); renderTimeline(); };
    $("btn-split-playhead").onclick = () => { const t = state.items.find((i) => i.id === state.selectedItemId) || state.items.find((i) => i.trackId === "V1" && state.playhead > i.start && state.playhead < i.start + i.duration); if (t) splitClipAt(t.id, state.playhead); };
    $("btn-snap").onclick = () => { state.snapping = !state.snapping; $("btn-snap").classList.toggle("active", state.snapping); };
    $("btn-add-marker").onclick = () => { snapshotUndo(); state.markers.push({ id: `m-${Date.now()}`, time: state.playhead, label: "Marker" }); renderTimeline(); };
    $("btn-add-track-clip").onclick = () => runAgent("add lower third");
    $("timeline-zoom").oninput = (e) => { pxPerSec = Number(e.target.value); renderTimeline(); };

    $("track-headers").addEventListener("click", (e) => {
      const b = e.target.closest("[data-trk-act]"); if (!b) return;
      const tr = state.tracks.find((t) => t.id === b.dataset.trk); if (!tr) return;
      if (b.dataset.trkAct === "hide") tr.hidden = !tr.hidden;
      if (b.dataset.trkAct === "lock") tr.locked = !tr.locked;
      renderTimeline(); renderFrame();
    });

    const scrub = (cx) => { const r = $("timeline-canvas-wrap").getBoundingClientRect(); state.playhead = Math.min(getTotalDuration(), Math.max(0, (cx - r.left) / pxPerSec)); renderFrame(); };
    $("time-ruler").addEventListener("mousedown", (e) => {
      scrub(e.clientX);
      const mv = (ev) => scrub(ev.clientX);
      const up = () => { window.removeEventListener("mousemove", mv); window.removeEventListener("mouseup", up); };
      window.addEventListener("mousemove", mv); window.addEventListener("mouseup", up);
    });

    $("track-lanes").addEventListener("mousedown", (e) => {
      const el = e.target.closest(".clip"); if (!el) return;
      const clip = state.items.find((i) => i.id === el.dataset.clipId); if (!clip) return;
      if (state.tool === "blade") { const r = $("timeline-canvas-wrap").getBoundingClientRect(); splitClipAt(clip.id, (e.clientX - r.left) / pxPerSec); return; }
      state.selectedItemId = clip.id; renderTimeline(); renderInspector(); renderFrame();
      const tr = state.tracks.find((t) => t.id === clip.trackId); if (tr && tr.locked) return;
      const handle = e.target.dataset.handle;
      const sx = e.clientX; const os = clip.start; const od = clip.duration; const oo = clip.offset || 0;
      let moved = false;
      const mv = (ev) => {
        const dx = (ev.clientX - sx) / pxPerSec;
        if (!moved && Math.abs(ev.clientX - sx) > 3) { snapshotUndo(); moved = true; }
        if (!moved) return;
        if (handle === "right") clip.duration = Math.max(0.4, od + dx);
        else if (handle === "left") { const d = Math.min(od - 0.4, Math.max(-os, dx)); clip.start = os + d; clip.duration = od - d; clip.offset = Math.max(0, oo + d); }
        else { let ns = Math.max(0, os + dx); if (state.snapping && Math.abs(ns - state.playhead) < 0.2) ns = state.playhead; clip.start = ns; }
        renderTimeline(); renderFrame();
      };
      const up = () => { window.removeEventListener("mousemove", mv); window.removeEventListener("mouseup", up); };
      window.addEventListener("mousemove", mv); window.addEventListener("mouseup", up);
    });

    // Multi-format Export Modal
    $("btn-export").onclick = () => $("export-modal").classList.remove("hidden");
    $("export-close").onclick = () => $("export-modal").classList.add("hidden");
    $("export-cancel").onclick = () => $("export-modal").classList.add("hidden");
    $("export-start").onclick = startExportWebM;
    $("export-xml").onclick = exportFCPXML;
    $("export-srt").onclick = exportSRT;
    $("export-json").onclick = exportProjectJSON;

    document.addEventListener("keydown", (e) => {
      if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) return;
      if (e.code === "Space") { e.preventDefault(); setPlaying(!isPlaying); }
      else if (e.key.toLowerCase() === "v") $("tool-select").click();
      else if (e.key.toLowerCase() === "b") $("tool-blade").click();
      else if (e.key.toLowerCase() === "s") $("btn-split-playhead").click();
      else if (e.key === "Delete" || e.key === "Backspace") $("btn-delete-selected").click();
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); undo(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") { e.preventDefault(); redo(); }
    });
  }

  state = createProject("demo");
  wire();
  renderAll();
})();
