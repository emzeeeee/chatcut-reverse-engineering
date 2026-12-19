# ChatCut Desktop — Full Technical Reverse-Engineering Specification

> **Target Version**: ChatCut Desktop `v0.12.23` (`commit 92cfd2bf1b61cb29137e58de78832985452fcf94`, production profile)  
> **Core Engine**: `@chatcut/flux` `v2.3.13` (`gitSha c3c96074ee0fac03fc88d5d5e0578546fca529a6`)  
> **Runtime**: Custom-forked Electron `44.0.0-flux.1` (Node.js `v24.18.0`, ABI `149`, Chromium/Dawn WebGPU + Vulkan/SwiftShader)  
> **Project Schema**: `@chatcut/project` `v72` (`STORED_PROJECT_MODEL_SCHEMA_VERSION = 72`)

---

## Executive Summary

**ChatCut** is an AI-native, hybrid local/cloud non-linear video editor (NLE) and content production platform. Rather than being a thin web wrapper or a traditional C++ desktop NLE with bolted-on AI, ChatCut is architected as a **four-layer system**:

1. **Custom-Forked Electron Host & Native Helpers**: A patched Electron (`44.0.0-flux.1`) with native audio DSP hooks compiled into Chromium, bundled `ffmpeg`/`ffprobe`/`yt-dlp`, a Windows Shell Extension (`ChatCutShellExt.dll`), a native computer-use/screen-recorder pair (`computer-use.exe`, `screen-recorder.exe`), and a local SQLite persistence tier for insights, scheduled tasks, social publishing (via Postiz), and partitioned webview accounts.
2. **Flux Media, Rendering & On-Device ML Engine (`@chatcut/flux`)**: A cross-platform (Electron + React Native mobile) rendering and processing engine backed by statically linked **ONNX Runtime 1.30.0** (DirectML + OpenVINO) for local noise reduction, 1.5x/2x/4x FP16 super-resolution, 3D face-mesh beauty deformation, and sRGB color warping, paired with 9 sandboxed JS/Web/Chromium runtimes (including **HTML** and **Remotion** motion-graphics runtimes, WebGL/WebGPU pixel processors, and custom WebAudio DSP graphs).
3. **Versioned Project & Timeline Data Model (`@chatcut/project`)**: A strict microsecond-precision, 3-tier model (**Stored v72** on disk ↔ **Memory** immutable reducer state ↔ **Render** operations graph) supporting 13 asset types, 8 timeline item types, token-bound bilingual captions, keyframed animations, speed curves, masks, and embedded AI chat histories.
4. **Multi-Agent ACP + MCP Orchestration Layer**: An embedded Agent Client Protocol (**ACP**) host capable of running **Claude Agent SDK**, **OpenAI Codex**, **Pi Coding Agent**, and **DeepSeek Cordis/DSH**, exposed externally via a **103-tool MCP server** bridged over a Windows Named Pipe and guided by **33 modular workflow skills** (26 synced to external MCP hosts such as Antigravity).

---

## High-Level System Architecture

```mermaid
flowchart TB
    subgraph External["External MCP Clients (Antigravity, Claude, etc.)"]
        ExtClient["MCP Client (stdio)"]
        Bridge["chatcut-mcp.cmd\n(ELECTRON_RUN_AS_NODE=1)\nout/main/mcp/server.js"]
        ExtClient <-->|"JSON-RPC / MCP stdio"| Bridge
    end

    subgraph Desktop["ChatCut Desktop (Electron 44.0.0-flux.1)"]
        Main["Electron Main Process\n(out/main/index.js + application.js)"]
        DiskWorker["Project Disk Worker\n(project-disk-worker.mjs)"]
        PluginHost["Plugin Host\n(plugin-host.js)"]
        ACP["Embedded ACP Agents\n(Claude SDK / Codex / Pi / DeepSeek)"]
        Renderer["Editor UI Renderer\n(out/renderer + app.chatcut.io)"]
        Headless["Headless Native Renderer Pool\n(native-browser.js + 6x native-client)"]
        SQLite[("Local SQLite DBs\ninsights / connections / tasks\nworkflows / website-accounts")]

        Bridge <-->|"Named Pipe\n(\\\\.\\pipe\\chatcut-mcp-<id>)"| Main
        Main <-->|"IPC (13 groups, 110+ channels)"| Renderer
        Main <--> DiskWorker
        Main <--> PluginHost
        Main <--> ACP
        Main <--> Headless
        Main <--> SQLite
    end

    subgraph Flux["@chatcut/flux v2.3.13 + Native Helpers"]
        ONNX["ONNX Runtime 1.30.0\n(DirectML + OpenVINO)"]
        WebRuntimes["9 Rendering Runtimes\n(HTML/Remotion MG, Pixel Web/HTML,\nAudio Web, Captions, Module Graph)"]
        FFmpeg["FFmpeg / FFprobe / yt-dlp"]
        CompUse["computer-use.exe\nscreen-recorder.exe"]
        Headless <--> ONNX
        Headless <--> WebRuntimes
        Main <--> FFmpeg
        Main <--> CompUse
    end

    subgraph Cloud["ChatCut Cloud Infrastructure"]
        API["Backend API\nhttps://api.chatcut.io"]
        Router["Public API Router\nhttps://router.chatcut.io/public-api"]
        Zero["Rocicorp Zero Sync\nhttps://zero-cloud.chatcut.io"]
        CDN["S3 + CloudFront CDN\nd10eit2zip4wp6.cloudfront.net"]
        Main <--> API
        Main <--> Router
        Renderer <--> Zero
        Renderer <--> CDN
    end
```

---

## Cloud & Network Topology

Extracted from the production runtime profile (`CHATCUT_MCP_RUNTIME_PROFILE`):

| Role | Endpoint / Identifier |
|---|---|
| **Core Backend API** | `https://api.chatcut.io` |
| **Web Editor / Static Assets** | `https://app.chatcut.io` |
| **Public API Router (AI Models)** | `https://router.chatcut.io/public-api` |
| **Real-Time Sync Engine (Zero)** | `https://zero-cloud.chatcut.io` |
| **Generated Asset CDN** | `https://d10eit2zip4wp6.cloudfront.net` |
| **Primary S3 Bucket** | `chatcut-production-mainbucketbucket-oxvbnfsx` (`us-east-1`) |
| **Auto-Update Feed** | `https://api.chatcut.io/desktop/update/auto/` |
| **Custom URI Scheme** | `chatcut://` |

---

## Specification Index

| Document | Contents |
|---|---|
| **[01-desktop-app-and-ipc.md](./01-desktop-app-and-ipc.md)** | Electron `44.0.0-flux.1` runtime, process architecture, bundled native helpers, full IPC channel catalog (13 groups / 110+ channels), and auto-update coordination |
| **[02-flux-engine-and-rendering.md](./02-flux-engine-and-rendering.md)** | `@chatcut/flux` v2.3.13 internals, ONNX Runtime (DirectML + OpenVINO), on-device ML models, 3D face beauty geometry, LUTs, 9 JS/Web rendering runtimes, and item control definitions |
| **[03-project-data-model-and-storage.md](./03-project-data-model-and-storage.md)** | `@chatcut/project` Stored/Memory/Render pipeline, TypeScript contracts (13 asset types, 8 item types, captions, chat history), `v1`→`v72` migrations, and all 5 local SQLite database schemas |
| **[04-mcp-server-and-tools-catalog.md](./04-mcp-server-and-tools-catalog.md)** | MCP Named-Pipe bridge, capability authentication, embedded ACP multi-agent runtimes, and the complete categorized catalog of all **103 MCP tools** |
| **[05-agent-skills-and-workflows.md](./05-agent-skills-and-workflows.md)** | Complete inventory of all **33 bundled skills** (26 external + 7 desktop-only), routing rules, AI generation model matrix, and skill-plugin ecosystem |
