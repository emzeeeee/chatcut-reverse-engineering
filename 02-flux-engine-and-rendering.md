# 02 — Flux Engine (`@chatcut/flux`) & Rendering Pipeline

## 1. Overview

**Flux** (`@chatcut/flux` v2.3.13, `gitSha c3c96074ee0fac03fc88d5d5e0578546fca529a6`) is ChatCut's proprietary, cross-platform media processing, compositing, and real-time playback engine. Its package exports reveal support for **three targets**:
- **Electron Desktop** (`@chatcut/flux-win32-x64`, `darwin-arm64`, `darwin-x64`, `linux-x64`)
- **Mobile / React Native** (`peerDependencies: react-native >= 0.81.0`, `./dist/platforms/mobile/`)
- **Browser** (`./dist/runtime/access.js`)

---

## 2. On-Device ML & Inference Architecture

Flux statically links **ONNX Runtime `1.30.0`** (`flux.manifest.json`) and dynamically loads hardware execution providers:

| Acceleration Backend | Bundled Artifacts (`resources/flux/`) | Purpose |
|---|---|---|
| **DirectML** | Built into ONNX Runtime Windows build | GPU-accelerated inference across NVIDIA, AMD, and Intel GPUs |
| **OpenVINO (`1.8.1`)** | `onnxruntime_providers_openvino_plugin.dll`, `openvino.dll` (15.9 MB), `openvino_intel_cpu_plugin.dll` (44.4 MB), `openvino_onnx_frontend.dll`, `openvino_ir_frontend.dll`, `tbb12.dll` | High-throughput Intel CPU/iGPU inference fallback |

### Bundled On-Device Neural & Geometric Models

| Model / Binary | Path (`resources/flux/...`) | Size | Capability |
|---|---|---|---|
| **Noise Reduction** | `models/chatcut-noise-reduction/1.1.0-directml/chatcut-noise-reduction.onnx` | 0.13 MB | Real-time video denoising (DirectML) |
| **Super-Resolution (1.5x)** | `models/chatcut-super-resolution/1.0.0-1.5x-fp16/chatcut-super-resolution.onnx` | 0.04 MB | FP16 1.5x upscaling |
| **Super-Resolution (2x)** | `models/chatcut-super-resolution/1.0.0-2x-fp16/chatcut-super-resolution.onnx` | 0.04 MB | FP16 2x upscaling |
| **Super-Resolution (4x)** | `models/chatcut-super-resolution/1.0.0-4x-fp16/chatcut-super-resolution.onnx` | 0.06 MB | FP16 4x upscaling |
| **sRGB Color Warper** | `color/warper-srgb-v1.bin` | 7.98 MB | Learned / 3D volumetric color transform & grading |
| **Face Fitting** | `geometry/face-fitting-v1.bin` | 1.18 MB | Real-time 3D facial landmark & mesh fitting |
| **Face Deformation** | `geometry/face-deformation-v1.bin` | 5.67 MB | 3D facial reshaping / beauty geometry deformation |
| **Nose Deformation** | `geometry/nose-deformation-v1.bin` | 0.19 MB | Specialized nasal geometry morphing |
| **Beauty Textures** | `appearance-textures/beauty-resources/*.png` | ~100+ PNGs | UV-mapped makeup textures (lips, blush, eyebrows, contour, eyeliner) |

---

## 3. Nine Programmable Rendering Runtimes

A standout architectural feature of ChatCut is that **AI agents can write live code** (HTML/CSS/JS, Remotion React components, GLSL/WebGPU pixel shaders, WebAudio DSP processors, and animated caption templates) that Flux compiles and executes frame-accurately inside headless Chromium/Blink (`blink_resources.pak`) or native workers:

| Runtime Bundle (`resources/flux/`) | Size | Purpose |
|---|---|---|
| `motion-graphic-html-runtime.js` | 7.28 MB | Sandboxed HTML/CSS/SVG/Canvas motion-graphics frame renderer |
| `motion-graphic-remotion-runtime.js` | 5.52 MB | Embedded **Remotion** React-based video/MG rendering runtime |
| `pixel-html-runtime.js` | 8.34 MB | HTML-backed custom pixel effects, masks, and transitions |
| `pixel-web-runtime.js` | 1.08 MB | WebGL/WebGPU shader-based pixel processor & transition runtime |
| `module-graph-runtime.js` | 332 KB | Node/module graph execution runtime for compositing pipelines |
| `audio-web-runtime.js` | — | Custom WebAudio DSP graph (EQ, filters, saturation, delay, reverb, crossfades) |
| `caption-runtime.js` | — | Kinetic typography & animated caption renderer bound to speech tokens |
| `text-runtime.js` | 80 KB | Rich text layout, paint (`text-paint.ts`), and template property override renderer |
| `render-item-runtime.js` | 11 KB | Generic render-item host wrapper |

---

## 4. Color Management & LUT Pipeline

Flux supports full timeline color management (`TimelineColorManagement`):
- **Color Spaces**: Working `TimelineColorSpace`, `OutputColorSpace`, `TargetDisplay`, `DisplayRenderingTransform`, `GamutMapping`.
- **Camera Log-to-Rec.709 LUTs** (in `resources/flux/` & `resources/film-looks/`):
  - Sony S-Log3 (`slog3-s709.cube`)
  - Canon Log 3 (`canon-log3-709.cube`)
  - Nikon N-Log BT.2020 (`N-Log_BT2020_to_REC709_BT1886_size_33.cube`)
  - ACES 2.0 (`film-look-aces2-rec709-sdr.cube`), Cinematic (`film-look-cinematic.cube`)
  - Creative Film Looks: `DG - Clean`, `DG - Vintage`, `DG - WarmNostalgia`, `SF-GREENS-STD`, `SF-MOODY-STD`, `BLUE_TINT`
  - Film Emulation JSON Presets (`resources/color-presets/`): `70s.json`, `AG200.json`, `TX3200.json`

---

## 5. Item Control Definitions (`item-control-definitions-cache.json`)

The editor and MCP tools share a schema-driven registry of clip-level controls across three domains:

1. **`color`**: `defaults`, `numbers` (exposure, contrast, saturation, highlights, shadows, temperature, tint, RGB mixer, etc.), and `selects` (color spaces, LUTs, gamut modes).
2. **`appearance`**: `beautyPresets`, `features` (skin smoothing, face/nose/jaw/eye 3D deformation sliders), and `makeupPresets`.
3. **`media`** (10 built-in AI/DSP enhancement processors):
   - Video: `noise-reduction`, `deflicker`, `frame-interpolation`, `super-resolution`, `motion-blur`, `eye-contact`
   - Audio: `music-separation`, `instrument-separation`, `speech-enhance`, `normalize-loudness`

---

## 6. Video Proxy & Export Yield System

Managed via the 18 `videoProxy` IPC channels:
- Slot-based background proxy generation (`acquireSlot`, `cancelSlot`, `releaseSlot`) with content-hash protection (`setProtectedHashes`).
- **Export Yielding** (`beginExportYield` / `endExportYield`): automatically pauses background proxy transcoding when a user or agent triggers a timeline export so GPU/CPU encoders are dedicated to export throughput.
