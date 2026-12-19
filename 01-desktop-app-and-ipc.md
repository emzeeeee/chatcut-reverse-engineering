# 01 — Desktop Application, Process Topology & IPC Architecture

## 1. Runtime & Build Provenance

| Property | Value |
|---|---|
| **App Version** | `0.12.23` (`build-provenance.json`) |
| **Source Commit** | `92cfd2bf1b61cb29137e58de78832985452fcf94` |
| **Electron Fork** | `44.0.0-flux.1` (`nodeModuleVersion: 149`) |
| **Node.js Runtime** | `v24.18.0` (bundled both in `ChatCut.exe` and `resources/flux-runtime/node.exe`) |
| **Custom Electron Patches** | Native Chromium audio DSP extensions (`audioDspNode: true`, `audioDspSampleRate: true`, `audioGraphSourceChannels: true`) |
| **Graphics Stack** | Chromium ANGLE (`libEGL.dll`, `libGLESv2.dll`), Vulkan (`vulkan-1.dll`), SwiftShader software fallback (`vk_swiftshader.dll`), Dawn WebGPU + Graphite |
| **Install Location** | `%LOCALAPPDATA%\Programs\ChatCut\` |
| **User Data Location** | `%APPDATA%\ChatCut\` |

---

## 2. Directory & Bundle Layout

### Application Binary & `resources/`
```text
ChatCut/
├── ChatCut.exe                  # ~325 MB custom Electron binary (also serves as Node via ELECTRON_RUN_AS_NODE=1)
├── ffmpeg.exe / ffprobe.exe     # Bundled FFmpeg media transcoding & probing toolchain
├── resources/
│   ├── app.asar                 # ~181 MB packaged JS/TS app (out/main, out/preload, out/renderer, 259 node_modules)
│   ├── app.asar.unpacked/       # Native addons: claude-agent-sdk-win32-x64, @chatcut/flux-win32-x64, sharp-win32-x64, win-verify-signature
│   ├── flux/                    # Flux engine runtimes, ONNX models, OpenVINO DLLs, LUTs, face geometry, beauty textures
│   ├── flux-runtime/            # Standalone Electron-patched node.exe + MSVC redistributables
│   ├── codex/c0/vendor/         # Relocated @openai/codex-win32-x64 (codex.exe, codex-code-mode-host.exe, rg.exe, sandbox)
│   ├── computer-use/            # computer-use.exe (0.73 MB) + screen-recorder.exe (0.73 MB)
│   ├── windows-runtime/         # ChatCut.Runtime.exe (0.17 MB)
│   ├── windows-shell-extension/ # ChatCutShellExt.dll + ChatCutShellExt.msix (Explorer right-click / shell integration)
│   ├── yt-dlp/                  # yt-dlp.exe + yt-dlp.conf (URL media ingestion)
│   ├── skills/                  # 33 bundled agent skills + manifest.json
│   ├── film-looks/              # 7 .cube 3D LUTs (DG Clean/Vintage/WarmNostalgia, N-Log BT2020, SF-GREENS/MOODY, BLUE_TINT)
│   ├── color-presets/           # JSON film emulation presets (70s.json, AG200.json, TX3200.json)
│   ├── legacy-materials/        # 800 UUID-keyed legacy material asset packages
│   ├── preloaded-catalogs/      # resource-library-catalog.json.gz + digests
│   ├── appearance/ & beauty/    # Beauty/makeup reference docs and overview imagery
│   └── elevate.exe              # UAC elevation helper for installer/updates
```

---

## 3. Multi-Process Architecture

Inside `app.asar/out/`, ChatCut partitions responsibilities across distinct process entrypoints:

| Process / Entrypoint | File (`app.asar/out/...`) | Responsibilities |
|---|---|---|
| **Main Process** | `main/index.js` + `main/application-*.js` + 922 lazy chunks | App lifecycle, window management, native menus, IPC handlers, Named Pipe MCP server host, auto-updater, local HTTP server (`@hono/node-server`), mDNS (`bonjour-service`) |
| **Project Disk Worker** | `main/project-disk-worker.mjs` (1.24 MB) | Off-thread project file I/O, atomic transactions (`file-transaction.ts`), schema migrations (`v1`→`v72`), file watching (`file-watcher.ts`), compact backing |
| **Headless Native Renderer** | `main/native-browser.js` + `main/native-client.js` | Manages a pool of **6 headless native Flux renderer clients** (`clientCount: 6`) for off-screen thumbnailing, exports, motion-graphics rendering, and background processing |
| **Plugin Host** | `main/plugin-host.js` (265 KB) | Isolated runtime for ChatCut plugins, custom motion graphics, and player extensions |
| **Embedded ACP Agent Host** | `main/pi-agent.js` + ACP adapters | Spawns and supervises Claude Agent SDK, OpenAI Codex, Pi Coding Agent (`@earendil-works/pi-coding-agent`), and DeepSeek Cordis/DSH agents via `@agentclientprotocol/sdk` |
| **Video Remake Worker** | `main/video-remake-image-worker.cjs` | Dedicated worker for viral-video-cloner / video remake frame extraction & image prep |
| **External MCP Bridge** | `main/mcp/server.js` (61.5 KB) | Runs in a separate `ChatCut.exe` (`ELECTRON_RUN_AS_NODE=1`) spawned by external MCP clients; proxies JSON-RPC stdio over Named Pipe to Main Process |
| **Preload Layer** | `preload/index.mjs` + `timeline-playback-runtime-*.mjs` + `render-*.mjs` | Context-isolated bridge exposing typed IPC channels, Flux playback bindings, native font aliases, and assisted-publish topbar |
| **UI Renderer** | `renderer/index.html` + 1,784 bundled assets | React/TypeScript NLE UI, screenplay editors (FDX/Fountain), caption previewer, voice samples (62 previews), onboarding/scenario cards |

---

## 4. Complete IPC Channel Catalog

Extracted verbatim from `out/preload/ipc-channels-C9Ttpt_8.mjs` — **13 functional domains, 117 IPC channels**:

| Domain | Count | Channels |
|---|---|---|
| **`appShell`** | 50 | `getApplicationMenu`, `popupApplicationMenu`, `applicationMenuChanged`, `focusApplicationMenu`, `getDualScreenState`, `dualScreenStateChanged`, `setWindowMinimumContentWidth`, `setWindowContent`, `checkoutReturn`, `openConnector`, `openPricing`, `openReferralInvite`, `closeWindow`, `getAppVersion`, `windowVisibilityChanged`, `windowVisibilityReady`, `getPreferredSystemLanguages`, `openCheckout`, `newProject`, `newProjectReady`, `osMediaLaunchAvailable`, `consumePendingOsMediaLaunches`, `osMediaLaunchReady`, `inspectOsMediaFiles`, `projectSwitchBlocked`, `openAbout`, `openFeedback`, `notifyFeedback`, `openKeyboardShortcuts`, `openSettings`, `openSkill`, `openSyncInvite`, `menuActionTracked`, `prepareRendererGone`, `prepareRendererGoneReady`, `prepareRendererGoneReply`, `setInputFence`, `quit`, `reload`, `restart`, `restartWithGpu`, `restartWithSoftwareVideoEncoding`, `requestReload`, `requestHistory`, `setEditorMenuState`, `requestImport`, `requestFileCommand`, `requestEditCommand`, `requestTimelineCommand`, `requestWorkspaceCommand` |
| **`videoProxy`** | 18 | `acquireSlot`, `cancelSlot`, `releaseSlot`, `beginExportYield`, `endExportYield`, `exportYield`, `lookup`, `lookupBatch`, `prepareOutputPath`, `recordReady`, `recordError`, `setExternalProxy`, `remove`, `reveal`, `getCacheStats`, `clearCache`, `runCleanup`, `setProtectedHashes` |
| **`telemetry`** | 12 | `thumbnailDecodeFailure`, `exportSlow`, `getSystemTelemetry`, `gpuProcessGone`, `log`, `processingThroughput`, `mainEntry`, `mainEntryInactive`, `mainEntryReady`, `timelineMutationFailure`, `playbackSessionFailure`, `rendererLifecycle` |
| **`luts`** | 7 | `directory`, `refresh`, `add`, `ensure`, `list`, `remove`, `changed` |
| **`permissionDragPanel`** | 7 | `close`, `getState`, `openSettings`, `requestPermission`, `restartApp`, `startAppDrag`, `stateUpdated` |
| **`generationGuard`** | 6 | `cancelled`, `queued`, `replay`, `reply`, `request`, `shown` (human-in-the-loop cost/confirmation guard for paid AI generations!) |
| **`systemFonts`** | 5 | `directory`, `list`, `remove`, `add`, `changed` |
| **`screenCapture`** | 5 | `getPermissionStatus`, `openSystemSettings`, `replySourceRequest`, `sourceRequestExpired`, `sourceRequest` |
| **`installationHealth`** | 4 | `event`, `getStatus`, `openManualDownload`, `repair` |
| **`mediaPermissions`** | 3 | `getStatus`, `openSystemSettings`, `requestAccess` |
| **`fonts`** | 2 | `findUnavailableFamilies`, `resolveNativeAliases` |
| **`screenplay`** | 1 | `printPDF` |
| **`audioProcessing`** | 1 | `scope` |

---

## 5. Update Coordination & Sentinel Protocol

Because external MCP clients (like Antigravity) keep `ChatCut.exe` running via `ELECTRON_RUN_AS_NODE=1`, Windows file locks would normally break Electron auto-updates. ChatCut solves this in `chatcut-mcp.cmd` with a **sentinel + mutex wait loop**:

1. Before running the NSIS/Squirrel installer, ChatCut writes a JSON sentinel file at `%APPDATA%\ChatCut\mcp-update-shutdown` containing `{ requestId, fromVersion, targetVersion }`.
2. When an external MCP client launches `chatcut-mcp.cmd` while that sentinel exists (or while the installer mutex `CHATCUT_MCP_UPDATE_INSTALLER_MUTEX` is held), an inline PowerShell watchdog waits up to `CHATCUT_MCP_UPDATE_WAIT_SECONDS` (default 300s, max 600s) for the update to finish.
3. Upon recovery or timeout, it writes structured telemetry JSON events into `%APPDATA%\ChatCut\mcp-update-telemetry\` (capped at 32 files).
