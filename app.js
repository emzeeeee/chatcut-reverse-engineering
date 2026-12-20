/* ChatCut Desktop Web Clone — Full Interactive NLE + AI Chat Panel */
(function () {
  const FPS = 30;

  // Exact 8 skill cards from the ChatCut Desktop AI Panel screenshot
  const AI_SKILLS = [
    { id: "talking-head", icon: "🎙️", bg: "#2b241d", name: "Talking Head Editing", badge: "", prompt: "Enable bilingual captions and apply DG - Clean LUT for talking head clarity" },
    { id: "motion-graphics", icon: "✨", bg: "#282233", name: "Motion Graphics", badge: "", prompt: "Add a kinetic KPI motion graphic card on V2" },
    { id: "seedance", icon: "🎬", bg: "#1d2922", name: "Seedance 2.5", badge: "PRO", prompt: "Generate a cinematic Seedance 2.5 B-roll clip on V1" },
    { id: "voice-cloning", icon: "🗣️", bg: "#2e2226", name: "Voice Cloning", badge: "NEW", prompt: "Enable speech enhance and voiceover track on A1" },
    { id: "ai-avatar", icon: "🧑‍💻", bg: "#1f2533", name: "AI Avatar Video", badge: "NEW", prompt: "Add an AI Avatar lower third presenter overlay on V2" },
    { id: "channel-audit", icon: "📈", bg: "#2b1f22", name: "Channel Audit & Video Ideas", badge: "", prompt: "Analyze timeline pacing and add chapter markers" },
    { id: "viral-cloner", icon: "🔥", bg: "#2e241b", name: "Viral Video Cloner", badge: "", prompt: "Switch to 9:16 vertical, apply vintage LUT, and enable captions" },
    { id: "short-film", icon: "🎞️", bg: "#1e2730", name: "AI Short Film Studio", badge: "", prompt: "Apply ACES Cinematic LUT and add a Hero Title Card" },
  ];

  const SLASH_COMMANDS = [
    { cmd: "/split", desc: "Split clip at playhead" },
    { cmd: "/lut-cinematic", desc: "Apply ACES Cinematic LUT" },
    { cmd: "/lut-vintage", desc: "Apply DG - Vintage warm film look" },
    { cmd: "/lower-third", desc: "Add animated Lower Third on V2" },
    { cmd: "/kpi-card", desc: "Add kinetic KPI Motion Graphic" },
    { cmd: "/captions", desc: "Toggle bilingual EN+ZH captions" },
    { cmd: "/vertical", desc: "Switch canvas to 9:16 Vertical" },
    { cmd: "/ripple", desc: "Close all gaps on V1" },
    { cmd: "/export", desc: "Render & download WebM video" },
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
    { id: "mg-lower-third", name: "Lower Third — Modern", sub: "HTML/CSS · Animated bar", headline: "CHATCUT STUDIO", subtext: "AI-Native Video Editor", style: "lower-third" },
    { id: "mg-title-card", name: "Hero Title Card", sub: "Remotion · Full-frame", headline: "BUILD FASTER", subtext: "Flux Engine · 103 MCP Tools", style: "title-card" },
    { id: "mg-kpi-badge", name: "KPI Stat Callout", sub: "Canvas · Data overlay", headline: "4.2× FASTER", subtext: "On-Device ONNX + DirectML", style: "kpi" },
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
      selectedItemId: "clip-v1-1",
      tool: "select",
      snapping: true,
      showCaptions: true,
      bilingual: isVert,
      tracks: [
        { id: "V2", badge: "V2", type: "mg", muted: false, hidden: false, locked: false },
        { id: "V1", badge: "V", type: "video", muted: false, hidden: false, locked: false },
        { id: "C1", badge: "C", type: "caption", muted: false, hidden: false, locked: false },
        { id: "A1", badge: "A", type: "audio", muted: false, hidden: false, locked: false },
      ],
      assets: [
        { id: "asset-timeline", name: "Timeline", type: "timeline", duration: 18, color: "#27272a" },
        { id: "asset-studio", name: "Studio Intro.mp4", type: "video", duration: 6, scene: "studio", color: "#3b82f6" },
        { id: "asset-product", name: "Flux B-Roll.mp4", type: "video", duration: 6, scene: "waveform", color: "#8b5cf6" },
        { id: "asset-outro", name: "Neon Horizon.mp4", type: "video", duration: 6, scene: "horizon", color: "#ec4899" },
      ],
      items: [
        { id: "clip-v1-1", trackId: "V1", assetId: "asset-studio", type: "video", name: "Studio Intro.mp4", start: 0, duration: 6, offset: 0, opacity: 100, scale: 100, lut: "aces-cinematic", exposure: 0, contrast: 5, saturation: 8 },
        { id: "clip-v1-2", trackId: "V1", assetId: "asset-product", type: "video", name: "Flux B-Roll.mp4", start: 6, duration: 6, offset: 0, opacity: 100, scale: 100, lut: "dg-clean", exposure: 0, contrast: 0, saturation: 0 },
        { id: "clip-v1-3", trackId: "V1", assetId: "asset-outro", type: "video", name: "Neon Horizon.mp4", start: 12, duration: 6, offset: 0, opacity: 100, scale: 100, lut: "dg-vintage", exposure: 4, contrast: 8, saturation: 10 },
        { id: "clip-mg-1", trackId: "V2", type: "mg", name: "Hero Title Card", start: 0.6, duration: 4.4, offset: 0, opacity: 100, scale: 100, mgStyle: "title-card", headline: "CHATCUT STUDIO", subtext: "AI-Native Non-Linear Editor", lut: "none" },
        { id: "clip-c1-1", trackId: "C1", type: "caption", name: "Caption 1", start: 0.5, duration: 5.0, text: "Describe what to create and watch the timeline edit itself.", zh: "描述你想创作的内容，时间线自动完成剪辑。" },
        { id: "clip-c1-2", trackId: "C1", type: "caption", name: "Caption 2", start: 6.2, duration: 5.2, text: "Flux color grading, motion graphics, and 103 MCP tools.", zh: "Flux 调色、动态图形与 103 个 MCP 工具。" },
        { id: "clip-a1-1", trackId: "A1", type: "audio", name: "Synth Pulse Bed.wav", start: 0, duration: 18, offset: 0 },
      ],
      markers: [{ id: "m1", time: 6, label: "B-Roll" }],
      chat: [], // Empty initially so the exact ChatCut "What do you want to do with 《Untitled Project》?" skill cards show!
    };
  }

  const $ = (id) => document.getElementById(id);
  const canvas = $("preview-canvas");
  const ctx = canvas.getContext("2d");

  function escapeHtml(s) {
    return String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function snapshotUndo() {
    undoStack.push(JSON.stringify(state));
    if (undoStack.length > 40) undoStack.shift();
    redoStack = [];
  }
  function undo() { if (!undoStack.length) return; redoStack.push(JSON.stringify(state)); state = JSON.parse(undoStack.pop()); renderAll(); }
  function redo() { if (!redoStack.length) return; undoStack.push(JSON.stringify(state)); state = JSON.parse(redoStack.pop()); renderAll(); }
  function getTotalDuration() { return Math.ceil(state.items.reduce((m, it) => Math.max(m, it.start + it.duration), 12)); }
  function fmtTC(sec) {
    const s = Math.max(0, sec);
    const m = Math.floor(s / 60);
    const r = Math.floor(s % 60);
    const f = Math.floor((s - Math.floor(s)) * FPS);
    const p = (n) => String(n).padStart(2, "0");
    return `${p(m)}:${p(r)}:${p(f)}`;
  }

  function syncCanvasResolution() {
    if (state.aspect === "9:16") { canvas.width = 720; canvas.height = 1280; $("player-res-badge").textContent = "1080×1920 · 30fps"; }
    else if (state.aspect === "1:1") { canvas.width = 900; canvas.height = 900; $("player-res-badge").textContent = "1080×1080 · 30fps"; }
    else { canvas.width = 1280; canvas.height = 720; $("player-res-badge").textContent = "1920×1080 · 30fps"; }
    $("aspect-select").value = state.aspect;
  }

  // ===================== COMPOSITOR =====================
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

  function drawMG(clip, localT, w, h) {
    const ease = 1 - Math.pow(1 - Math.min(1, localT / 0.4), 3);
    ctx.save();
    ctx.globalAlpha = ((clip.opacity ?? 100) / 100) * ease;
    if (clip.mgStyle === "lower-third") {
      const bh = Math.round(h * 0.13); const bw = Math.round(Math.min(w * 0.56, 520));
      const x = Math.round(w * 0.06) - (1 - ease) * 36; const y = Math.round(h * 0.74);
      ctx.fillStyle = "rgba(18,18,20,0.88)"; ctx.beginPath(); ctx.roundRect(x, y, bw, bh, 9); ctx.fill();
      ctx.fillStyle = "#d97736"; ctx.fillRect(x, y + 10, 5, bh - 20);
      ctx.fillStyle = "#fff"; ctx.font = `700 ${Math.round(bh * 0.34)}px Inter, sans-serif`; ctx.fillText(clip.headline || "CHATCUT", x + 18, y + bh * 0.46);
      ctx.fillStyle = "#a1a1aa"; ctx.font = `500 ${Math.round(bh * 0.22)}px Inter, sans-serif`; ctx.fillText(clip.subtext || "", x + 18, y + bh * 0.78);
    } else if (clip.mgStyle === "kpi") {
      const bw = Math.round(Math.min(w * 0.4, 360)); const bh = Math.round(h * 0.16);
      const x = w - bw - Math.round(w * 0.05); const y = Math.round(h * 0.08);
      ctx.fillStyle = "rgba(18,18,22,0.88)"; ctx.strokeStyle = "#d97736"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(x, y, bw, bh, 12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#f59e5b"; ctx.font = `800 ${Math.round(bh * 0.42)}px Inter, sans-serif`; ctx.fillText(clip.headline || "4.2×", x + 20, y + bh * 0.52);
      ctx.fillStyle = "#e4e4e7"; ctx.font = `500 ${Math.round(bh * 0.2)}px Inter, sans-serif`; ctx.fillText(clip.subtext || "", x + 20, y + bh * 0.8);
    } else {
      ctx.textAlign = "center";
      const yb = h * 0.46 + (1 - ease) * 24;
      ctx.fillStyle = "#fff"; ctx.font = `800 ${Math.round(Math.min(w, h) * 0.09)}px Inter, sans-serif`;
      ctx.fillText(clip.headline || "CHATCUT STUDIO", w / 2, yb);
      if (clip.subtext) { ctx.fillStyle = "rgba(255,255,255,0.8)"; ctx.font = `500 ${Math.round(Math.min(w, h) * 0.034)}px Inter, sans-serif`; ctx.fillText(clip.subtext, w / 2, yb + Math.min(w, h) * 0.072); }
      ctx.textAlign = "left";
    }
    ctx.restore();
  }

  function drawCaption(cap, localT, w, h) {
    const words = (cap.text || "").split(" ");
    const active = Math.min(words.length - 1, Math.floor(Math.max(0, localT / Math.max(0.1, cap.duration)) * words.length));
    ctx.save();
    const fs = Math.round(Math.min(w, h) * 0.04);
    ctx.font = `700 ${fs}px Inter, sans-serif`;
    const tw = Math.min(w * 0.88, ctx.measureText(cap.text || "").width + 34);
    const bh = state.bilingual && cap.zh ? fs * 2.5 : fs * 1.55;
    const x = (w - tw) / 2; const y = h - bh - h * 0.055;
    ctx.fillStyle = "rgba(12,12,15,0.8)"; ctx.beginPath(); ctx.roundRect(x, y, tw, bh, 9); ctx.fill();
    ctx.textBaseline = "middle";
    let cx = (w - ctx.measureText(cap.text || "").width) / 2;
    const ly = state.bilingual && cap.zh ? y + bh * 0.34 : y + bh * 0.52;
    words.forEach((wd, i) => {
      const pc = wd + (i < words.length - 1 ? " " : "");
      ctx.fillStyle = i === active ? "#f59e5b" : "#fff";
      ctx.fillText(pc, cx, ly);
      cx += ctx.measureText(pc).width;
    });
    if (state.bilingual && cap.zh) {
      ctx.textAlign = "center"; ctx.fillStyle = "#cbd5e1"; ctx.font = `500 ${Math.round(fs * 0.7)}px Inter, "Microsoft YaHei", sans-serif`;
      ctx.fillText(cap.zh, w / 2, y + bh * 0.76); ctx.textAlign = "left";
    }
    ctx.restore();
  }

  function renderFrame() {
    const w = canvas.width; const h = canvas.height; const t = state.playhead;
    const hasVideo = state.items.some((i) => i.trackId === "V1");
    $("drop-overlay").classList.toggle("hidden", hasVideo);
    ctx.save();
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, w, h);

    let activeLut = "None";
    const v1 = state.tracks.find((tr) => tr.id === "V1");
    if (v1 && !v1.hidden) {
      const vc = state.items.find((i) => i.trackId === "V1" && t >= i.start && t < i.start + i.duration);
      if (vc) {
        const lt = t - vc.start + (vc.offset || 0);
        const lo = LUT_PRESETS.find((l) => l.id === vc.lut);
        activeLut = lo ? lo.name : "None";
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
    }

    const v2 = state.tracks.find((tr) => tr.id === "V2");
    if (v2 && !v2.hidden) state.items.filter((i) => i.trackId === "V2" && t >= i.start && t < i.start + i.duration).forEach((mg) => drawMG(mg, t - mg.start, w, h));

    const c1 = state.tracks.find((tr) => tr.id === "C1");
    if (state.showCaptions && c1 && !c1.hidden) {
      const cap = state.items.find((i) => i.trackId === "C1" && t >= i.start && t < i.start + i.duration);
      if (cap) drawCaption(cap, t - cap.start, w, h);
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

  // ===================== UI RENDERING =====================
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
      const box = $("chat-messages");
      box.innerHTML = state.chat.map((m) => `
        <div class="msg ${m.role}">
          ${m.tool ? `<div class="tool-call-pill">✓ mcp:${escapeHtml(m.tool)}</div>` : ""}
          <div>${m.text}</div>
        </div>`).join("");
      $("ai-thread").scrollTop = $("ai-thread").scrollHeight;
    }
  }

  function renderMediaPool() {
    const q = ($("media-search").value || "").toLowerCase();
    const list = state.assets.filter((a) => !q || a.name.toLowerCase().includes(q));
    $("media-count").textContent = `${list.length} item${list.length === 1 ? "" : "s"}`;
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

    $("toggle-captions").checked = state.showCaptions;
    $("toggle-bilingual").checked = state.bilingual;
    $("caption-list").innerHTML = state.items.filter((i) => i.type === "caption").sort((a, b) => a.start - b.start).map((c) => `
      <div class="cap-item" data-jump-time="${c.start}" data-select-clip="${c.id}">
        <div class="cap-tc">${fmtTC(c.start)} → ${fmtTC(c.start + c.duration)}</div>
        <div class="cap-txt">${escapeHtml(c.text)}</div>
      </div>`).join("");
  }

  function renderTimeline() {
    const total = Math.max(getTotalDuration() + 6, 26);
    $("timeline-canvas-wrap").style.width = `${Math.max(820, total * pxPerSec)}px`;

    $("track-headers").innerHTML = `<div class="tc-corner" id="tc-corner">${fmtTC(state.playhead)}</div>` +
      state.tracks.map((tr) => `
        <div class="track-header">
          <span class="trk-badge ${tr.type}">${tr.badge}</span>
          <div class="trk-btns">
            <button class="trk-btn ${tr.locked ? "on" : ""}" data-trk-act="lock" data-trk="${tr.id}" title="Lock">🔒</button>
            <button class="trk-btn ${tr.hidden ? "on" : ""}" data-trk-act="hide" data-trk="${tr.id}" title="Hide">👁</button>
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
          <div class="clip-sub">${escapeHtml(c.type === "caption" ? c.text : `${c.duration.toFixed(1)}s`)}</div>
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
    const isTxt = clip.type === "mg" || clip.type === "caption";
    $("insp-text-section").classList.toggle("hidden", !isTxt);
    if (isTxt) {
      $("insp-headline").value = clip.type === "caption" ? (clip.text || "") : (clip.headline || "");
      $("insp-subtext").value = clip.type === "caption" ? (clip.zh || "") : (clip.subtext || "");
    }
  }

  function splitClipAt(clipId, splitTime) {
    const idx = state.items.findIndex((i) => i.id === clipId);
    if (idx === -1) return false;
    const c = state.items[idx];
    if (splitTime <= c.start + 0.2 || splitTime >= c.start + c.duration - 0.2) return false;
    snapshotUndo();
    const leftDur = splitTime - c.start;
    const right = { ...JSON.parse(JSON.stringify(c)), id: `clip-${Date.now()}`, start: splitTime, duration: c.duration - leftDur, offset: (c.offset || 0) + leftDur };
    c.duration = leftDur;
    state.items.splice(idx + 1, 0, right);
    state.selectedItemId = right.id;
    renderAll();
    return true;
  }

  // ===================== AI AGENT EXECUTOR =====================
  function runAgent(raw) {
    const text = raw.trim();
    if (!text) return;
    state.chat.push({ role: "user", text: escapeHtml(text) });
    const q = text.toLowerCase();
    let tool = "edit_project";
    let reply = "";

    if (q.includes("split") || q.includes("/split")) {
      const target = state.items.find((i) => i.id === state.selectedItemId && state.playhead > i.start && state.playhead < i.start + i.duration)
        || state.items.find((i) => i.trackId === "V1" && state.playhead > i.start && state.playhead < i.start + i.duration);
      tool = "split_item";
      reply = (target && splitClipAt(target.id, state.playhead))
        ? `Split <strong>${escapeHtml(target.name)}</strong> at <code>${fmtTC(state.playhead)}</code>.`
        : "Place the playhead inside a clip first and I'll split it immediately.";
    } else if (q.includes("seedance") || q.includes("b-roll")) {
      snapshotUndo();
      const endT = state.items.filter((i) => i.trackId === "V1").reduce((m, c) => Math.max(m, c.start + c.duration), 0);
      const id = `clip-gen-${Date.now()}`;
      state.items.push({ id, trackId: "V1", assetId: "asset-outro", type: "video", name: "Seedance 2.5 Gen.mp4", start: endT, duration: 5, offset: 0, opacity: 100, scale: 100, lut: "aces-cinematic", exposure: 2, contrast: 8, saturation: 12 });
      state.selectedItemId = id; state.playhead = endT;
      tool = "submit_video";
      reply = `Generated a 5s <strong>Seedance 2.5</strong> clip and placed it on <code>V1</code> at <code>${fmtTC(endT)}</code>.`;
    } else if (q.includes("9:16") || q.includes("vertical")) {
      snapshotUndo(); state.aspect = "9:16";
      if (q.includes("vintage")) state.items.filter((i) => i.type === "video").forEach((c) => { c.lut = "dg-vintage"; });
      if (q.includes("caption")) state.showCaptions = true;
      tool = "edit_project";
      reply = "Reframed sequence to <strong>9:16 Vertical (1080×1920)</strong> and updated timeline styling.";
    } else if (q.includes("lut") || q.includes("vintage") || q.includes("cinematic") || q.includes("clean") || q.includes("moody")) {
      snapshotUndo();
      const lutId = q.includes("vintage") ? "dg-vintage" : q.includes("clean") ? "dg-clean" : q.includes("moody") ? "sf-moody" : "aces-cinematic";
      const lo = LUT_PRESETS.find((l) => l.id === lutId);
      state.items.filter((i) => i.type === "video").forEach((c) => { c.lut = lutId; });
      if (q.includes("title")) {
        state.items.push({ id: `clip-mg-${Date.now()}`, trackId: "V2", type: "mg", name: "Hero Title Card", start: state.playhead, duration: 4, offset: 0, opacity: 100, scale: 100, mgStyle: "title-card", headline: "CHATCUT FILM", subtext: lo.name, lut: "none" });
      }
      tool = "edit_item";
      reply = `Applied <strong>${lo.name}</strong> across all V1 video clips via Flux Color.`;
    } else if (q.includes("kpi") || q.includes("lower third") || q.includes("motion") || q.includes("avatar")) {
      snapshotUndo();
      const tpl = q.includes("kpi") ? MG_TEMPLATES[2] : MG_TEMPLATES[0];
      const mg = { id: `clip-mg-${Date.now()}`, trackId: "V2", type: "mg", name: tpl.name, start: state.playhead, duration: 4, offset: 0, opacity: 100, scale: 100, mgStyle: tpl.style, headline: q.includes("avatar") ? "AI PRESENTER" : tpl.headline, subtext: tpl.subtext, lut: "none" };
      state.items.push(mg); state.selectedItemId = mg.id;
      tool = "manage_template";
      reply = `Added <strong>${tpl.name}</strong> on track <code>V2</code> at <code>${fmtTC(state.playhead)}</code>.`;
    } else if (q.includes("caption") || q.includes("bilingual")) {
      snapshotUndo(); state.showCaptions = true; state.bilingual = true;
      tool = "edit_captions";
      reply = "Enabled <strong>Bilingual Sync (EN + ZH)</strong> speech-bound captions on track <code>C1</code>.";
    } else if (q.includes("ripple") || q.includes("gap")) {
      snapshotUndo();
      let cur = 0;
      state.items.filter((i) => i.trackId === "V1").sort((a, b) => a.start - b.start).forEach((c) => { c.start = cur; cur += c.duration; });
      tool = "edit_track";
      reply = `Ripple-closed all gaps on <code>V1</code> (total: <strong>${cur.toFixed(1)}s</strong>).`;
    } else if (q.includes("marker") || q.includes("audit") || q.includes("pacing")) {
      snapshotUndo();
      state.markers.push({ id: `m-${Date.now()}`, time: state.playhead, label: "Hook Beat" });
      tool = "manage_markers";
      reply = `Analyzed pacing and added a beat marker at <code>${fmtTC(state.playhead)}</code>.`;
    } else if (q.includes("export")) {
      tool = "export"; reply = "Opened Export dialog to render your WebM video.";
      $("export-modal").classList.remove("hidden");
    } else {
      tool = "read_project";
      reply = `Done! Try typing <code>/</code> for quick skills or ask me to <em>split</em>, <em>apply vintage LUT</em>, <em>add KPI card</em>, <em>generate Seedance 2.5 B-roll</em>, <em>switch to 9:16</em>, or <em>export</em>.`;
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
        v.onloadedmetadata = () => {
          const dur = Math.max(1, Math.min(30, v.duration || 6));
          mediaElements.set(id, { el: v, type: "video", url, duration: dur });
          addUploaded({ id, name: file.name, type: "video", duration: dur, color: "#3b82f6" });
        };
      } else if (file.type.startsWith("image/")) {
        const img = new Image(); img.src = url;
        img.onload = () => { mediaElements.set(id, { el: img, type: "image", url, duration: 5 }); addUploaded({ id, name: file.name, type: "image", duration: 5, color: "#a855f7" }); };
      } else if (file.type.startsWith("audio/")) {
        const a = document.createElement("audio"); a.src = url;
        a.onloadedmetadata = () => { const dur = Math.max(2, Math.min(60, a.duration || 10)); mediaElements.set(id, { el: a, type: "audio", url, duration: dur }); addUploaded({ id, name: file.name, type: "audio", duration: dur, color: "#10b981" }); };
      }
    }
  }
  function addUploaded(asset) {
    snapshotUndo();
    state.assets.push(asset);
    const trackId = asset.type === "audio" ? "A1" : "V1";
    const endT = state.items.filter((i) => i.trackId === trackId).reduce((m, c) => Math.max(m, c.start + c.duration), 0);
    const clip = { id: `clip-${Date.now()}`, trackId, assetId: asset.id, type: asset.type === "audio" ? "audio" : "video", name: asset.name, start: endT, duration: asset.duration, offset: 0, opacity: 100, scale: 100, lut: "none", exposure: 0, contrast: 0, saturation: 0 };
    state.items.push(clip); state.selectedItemId = clip.id; state.playhead = endT;
    renderAll();
  }

  function startExport() {
    const filename = ($("export-filename").value.trim() || "chatcut-export.webm").replace(/\.webm$/i, "") + ".webm";
    const total = getTotalDuration(); setPlaying(false); state.playhead = 0; renderFrame();
    const chunks = [];
    const rec = new MediaRecorder(canvas.captureStream(FPS), { mimeType: MediaRecorder.isTypeSupported("video/webm;codecs=vp9") ? "video/webm;codecs=vp9" : "video/webm" });
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    rec.onstop = () => {
      const blob = new Blob(chunks, { type: "video/webm" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = filename; a.click();
      $("export-status").textContent = `Downloaded ${filename} (${(blob.size / 1048576).toFixed(2)} MB)`;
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

  function renderAll() {
    $("project-name-input").value = state.name;
    syncCanvasResolution();
    renderAIPanel();
    renderMediaPool();
    renderTimeline();
    renderInspector();
    renderFrame();
  }

  function wire() {
    $("btn-collapse-nav").onclick = () => document.querySelector(".workspace-grid").classList.toggle("nav-collapsed");
    $("project-name-input").oninput = (e) => { state.name = e.target.value; $("ai-welcome-title").textContent = `What do you want to do with 《${state.name}》?`; };
    $("btn-undo").onclick = undo;
    $("btn-redo").onclick = redo;
    $("btn-toggle-inspector").onclick = () => $("inspector-drawer").classList.toggle("hidden");
    $("insp-close").onclick = () => $("inspector-drawer").classList.add("hidden");
    $("aspect-select").onchange = (e) => { snapshotUndo(); state.aspect = e.target.value; renderAll(); };

    // Left Nav Recents & New Project
    $("nav-new-project").onclick = () => { state = createProject("demo"); state.items = []; state.chat = []; renderAll(); };
    $("recents-list").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-load-proj]"); if (!btn) return;
      $("recents-list").querySelectorAll(".recent-item").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state = createProject(btn.dataset.loadProj); renderAll();
    });

    // AI Panel: New Chat, Skill Cards, Slash Menu, Composer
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
    $("slash-menu").addEventListener("click", (e) => {
      const it = e.target.closest("[data-slash]"); if (!it) return;
      $("slash-menu").classList.add("hidden");
      runAgent(it.dataset.slash);
    });
    $("chat-input").addEventListener("input", (e) => {
      if (e.target.value === "/") $("btn-more-skills").click();
      else $("slash-menu").classList.add("hidden");
    });
    $("chat-input").addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $("chat-form").requestSubmit(); }
    });
    $("chat-form").onsubmit = (e) => { e.preventDefault(); runAgent($("chat-input").value); $("chat-input").value = ""; $("slash-menu").classList.add("hidden"); };
    $("btn-attach-media").onclick = () => $("file-upload").click();

    // Media Pool Tabs & Import
    $("media-tabs").addEventListener("click", (e) => {
      const b = e.target.closest(".tab-btn"); if (!b) return;
      $("media-tabs").querySelectorAll(".tab-btn").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      ["pool", "library", "transcript"].forEach((t) => $(`tab-${t}`).classList.toggle("hidden", t !== b.dataset.tab));
    });
    $("media-search").oninput = renderMediaPool;
    $("btn-import-media").onclick = () => $("file-upload").click();
    $("file-upload").onchange = (e) => { if (e.target.files.length) handleFiles(e.target.files); e.target.value = ""; };
    $("viewer-stage").ondragover = (e) => e.preventDefault();
    $("viewer-stage").ondrop = (e) => { e.preventDefault(); if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files); };

    $("media-grid").addEventListener("click", (e) => {
      const c = e.target.closest("[data-add-asset]"); if (!c) return;
      const a = state.assets.find((x) => x.id === c.dataset.addAsset);
      if (!a || a.type === "timeline") return;
      addUploaded(a);
    });
    $("lut-list").addEventListener("click", (e) => {
      const c = e.target.closest("[data-apply-lut]"); if (!c) return;
      snapshotUndo(); state.items.filter((i) => i.type === "video").forEach((x) => { x.lut = c.dataset.applyLut; }); renderAll();
    });
    $("mg-list").addEventListener("click", (e) => {
      const c = e.target.closest("[data-add-mg]"); if (!c) return;
      const tpl = MG_TEMPLATES.find((m) => m.id === c.dataset.addMg); if (!tpl) return;
      snapshotUndo();
      const mg = { id: `clip-mg-${Date.now()}`, trackId: "V2", type: "mg", name: tpl.name, start: state.playhead, duration: 4, offset: 0, opacity: 100, scale: 100, mgStyle: tpl.style, headline: tpl.headline, subtext: tpl.subtext, lut: "none" };
      state.items.push(mg); state.selectedItemId = mg.id; renderAll();
    });
    $("toggle-captions").onchange = (e) => { state.showCaptions = e.target.checked; renderFrame(); };
    $("toggle-bilingual").onchange = (e) => { state.bilingual = e.target.checked; renderFrame(); };
    $("caption-list").addEventListener("click", (e) => {
      const it = e.target.closest("[data-jump-time]"); if (!it) return;
      state.playhead = Number(it.dataset.jumpTime); state.selectedItemId = it.dataset.selectClip; renderAll();
    });
    $("btn-delete-selected").onclick = () => { if (!state.selectedItemId) return; snapshotUndo(); state.items = state.items.filter((i) => i.id !== state.selectedItemId); state.selectedItemId = null; renderAll(); };

    // Inspector bindings
    const bind = (id, fn) => $(id).addEventListener("input", (e) => { const c = state.items.find((i) => i.id === state.selectedItemId); if (!c) return; fn(c, e.target); renderTimeline(); renderInspector(); renderFrame(); });
    bind("insp-name", (c, el) => { c.name = el.value; });
    bind("insp-lut", (c, el) => { c.lut = el.value; });
    bind("insp-opacity", (c, el) => { c.opacity = Number(el.value); });
    bind("insp-scale", (c, el) => { c.scale = Number(el.value); });
    bind("insp-exposure", (c, el) => { c.exposure = Number(el.value); });
    bind("insp-contrast", (c, el) => { c.contrast = Number(el.value); });
    bind("insp-saturation", (c, el) => { c.saturation = Number(el.value); });
    bind("insp-headline", (c, el) => { if (c.type === "caption") c.text = el.value; else c.headline = el.value; });
    bind("insp-subtext", (c, el) => { if (c.type === "caption") c.zh = el.value; else c.subtext = el.value; });

    // Timeline controls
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

    // Ruler scrub
    const scrub = (cx) => {
      const r = $("timeline-canvas-wrap").getBoundingClientRect();
      state.playhead = Math.min(getTotalDuration(), Math.max(0, (cx - r.left) / pxPerSec));
      renderFrame();
    };
    $("time-ruler").addEventListener("mousedown", (e) => {
      scrub(e.clientX);
      const mv = (ev) => scrub(ev.clientX);
      const up = () => { window.removeEventListener("mousemove", mv); window.removeEventListener("mouseup", up); };
      window.addEventListener("mousemove", mv); window.addEventListener("mouseup", up);
    });

    // Clip drag/trim/blade
    $("track-lanes").addEventListener("mousedown", (e) => {
      const el = e.target.closest(".clip"); if (!el) return;
      const clip = state.items.find((i) => i.id === el.dataset.clipId); if (!clip) return;
      if (state.tool === "blade") {
        const r = $("timeline-canvas-wrap").getBoundingClientRect();
        splitClipAt(clip.id, (e.clientX - r.left) / pxPerSec);
        return;
      }
      state.selectedItemId = clip.id; renderTimeline(); renderInspector();
      const tr = state.tracks.find((t) => t.id === clip.trackId);
      if (tr && tr.locked) return;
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

    // Export
    $("btn-export").onclick = () => $("export-modal").classList.remove("hidden");
    $("export-close").onclick = () => $("export-modal").classList.add("hidden");
    $("export-cancel").onclick = () => $("export-modal").classList.add("hidden");
    $("export-start").onclick = startExport;

    // Keyboard shortcuts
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
