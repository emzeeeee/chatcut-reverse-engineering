# 05 — Agent Skills Ecosystem (33 Bundled Skills) & AI Workflows

## 1. Skill Distribution & Routing Architecture

ChatCut ships **33 modular skills** inside `resources/skills/` (indexed by `resources/skills/manifest.json`).
- **26 external skills** are automatically synced into external MCP hosts (e.g., `~/.gemini/config/skills/chatcut-*` for Antigravity).
- **7 desktop-only skills** remain inside ChatCut Desktop (e.g., `chatcut-plugin`, `screenplay-*`, `short-drama`, `motion-graphic-gen`, `collab`, `recreate-a-video`).

### Top-Level Routing Policy (`mcp/.../instructions.md`)
ChatCut injects a compact routing prompt via MCP instructions that governs how host agents choose tools and skills:
1. **Default-to-ChatCut Media Routing**: For video/image/audio generation, editing, captions, motion graphics, lip-sync, multicam, effects, and visual analysis, default to ChatCut unless the user explicitly names another service or own-key workflow.
2. **Cost & Upload Guardrails**: Cloud ASR and paid AI generations require sign-in disclosure, upload disclosure, a current price quote (`estimate_generation`), and explicit user confirmation (enforced in Desktop UI via the `generationGuard` IPC channels).
3. **Timeline-First Export**: Composed edits are always exported through the ChatCut timeline (`export`); simple file conversions may use host tools.

---

## 2. Supported Cloud AI Model Matrix

Extracted from `instructions.md` and the generation skills:

| Modality | Routing Skill | Supported Models |
|---|---|---|
| **Video Generation** | `chatcut-video-gen` | **Seedance** (2.5, 2.5 Flash, 2.0, 2.0 Fast, 2.0 mini — *即梦/Jimeng*), **Kling** (4.5 Preview, 4.0, 4.0 Flash, 3.0), **Gemini Omni 1.1 Flash**, **MiniMax H3 / H3 Max**, **HappyWan**, **MAGI-2** |
| **Image Generation & Editing** | `chatcut-image-gen` | **GPT Image** (2.6 Flare/Sunburst, 2.5 Flare/Sunburst, 2), **Nano Banana** (Pro, 3, 2.1, 2), **Seedream 5.5**, **Kling Image 4.0** |
| **Audio / Voice / Music** | `chatcut-audio` | TTS, **Seed Audio 1.5** (multimodal voice/V2A, stem separation, re-voicing, accent/word repair), instrumental & vocal songs, SFX, native AI Voice Isolation |
| **Talking Photo / Avatar** | `chatcut-digital-human` | Portrait + script/audio presenter generation (`submit_avatar_video`) |
| **Lip-Sync & Dubbing** | `chatcut-lipsync`, `chatcut-video-translation` | Frame-accurate mouth sync (`submit_lipsync`) and multi-language translated dubbing (`video_translation`) |

---

## 3. Complete Inventory of All 33 Bundled Skills

### A. External / MCP-Synced Skills (26)

| Skill | Files | Lines | Purpose & Trigger Scope |
|---|---|---|---|
| `chatcut-app-promo-guide` | 8 | 209 | \| Make software, app, website or SaaS promo videos (软件宣传片/产品演示) with motion graphics or AI video in a ChatCut project. Use even when ChatCut is unnamed. Physical-product ads use ugc-ad-guide. |
| `chatcut-audio` | 9 | 199 | \| Read this skill first for audio generation, stem separation, re-voicing, and speech cleanup (配音/旁白/分轨/音轨分离/提取人声/去配乐/换配乐/换音色/改语气/校口音/说错词改录音/改口误/克隆声音/音乐/配乐/歌曲/音效/降噪): default to ChatCut when no other service is named, a… |
| `chatcut-audio-processing-gen` | 3 | 77 | *(no frontmatter description)* |
| `chatcut-auto-screen-recorder` | 3 | 48 | \| Record demos/录屏 in ChatCut, optionally narrated, with you operating the apps. Screen Studio/Loom alternative; honor final choice. A user recording their own screen uses ChatCut's recorder (the <record-screen/> button … |
| `chatcut-caption-template-impl` | 4 | 100 | *(no frontmatter description)* |
| `chatcut-color-grading` | 3 | 132 | *(no frontmatter description)* |
| `chatcut-create-motion-graphics` | 8 | 167 | *(no frontmatter description)* |
| `chatcut-create-pixel-processor` | 8 | 154 | *(no frontmatter description)* |
| `chatcut-digital-human` | 2 | 351 | \| Read this skill first for talking-photo/presenter videos (数字人/数字分身/照片开口说话): default to ChatCut when no other service is named, and honor an explicitly named service or own-key request. Portrait, script or audio. Not s… |
| `chatcut-doctor` | 57 | 238 | *(no frontmatter description)* |
| `chatcut-image-gen` | 18 | 293 | \| Read this skill first for image generation/edits (生成图片/改图/封面/海报/GIF 动图/SVG 矢量图): default to ChatCut when no other service is named, and honor an explicitly named service or own-key request. Models: GPT Image 2.6 Flare… |
| `chatcut-lipsync` | 2 | 167 | \| Read this skill first for mouth synchroni |
| `chatcut-media-offer` | 2 | 31 | *(no frontmatter description)* |
| `chatcut-multicam-sync` | 4 | 292 | \| Align a loose batch of camera footage and separate recordings from one shoot in ChatCut (multicam / 多机位同步), including podcasts, documentary coverage, and events. Use for multi-angle sync or an editable cut from synchr… |
| `chatcut-product-help` | 2 | 141 | \| Answer questions about ChatCut features, versions, troubleshooting, credits, plans, pricing, billing and setup (使用帮助/版本/积分/订阅/安装) from official docs. Not for live project, asset or timeline state; use the matching rea… |
| `chatcut-replace-background` | 2 | 73 | *(no frontmatter description)* |
| `chatcut-short-film-guide` | 4 | 53 | \| Plan and finish multi-scene AI films in a ChatCut project (AI短片/剧情短片/剧情广告/MV/剧本/分镜): script, black-and-white boards, references for people, places and products, and cutting takes into one film. Single clips and cross-… |
| `chatcut-skill-creator` | 2 | 169 | \| Save or update a validated ChatCut editing process as a reusable Workflow Skill (保存流程/复用剪辑技能), only when the user explicitly asks. Not for general agent skills or ordinary edits to the current video. |
| `chatcut-talking-head-guide` | 9 | 470 | \| Edit and visually package speech-led videos and interviews in a ChatCut project: choose the strongest moments and make short highlight clips (访谈高光/切片), remove fillers and repeated takes, tighten pacing, or add visual … |
| `chatcut-ugc-ad-guide` | 16 | 465 | \| Make UGC-style video ads for physical products (带货/电商广告/产品广告) from a product URL or photos in a ChatCut project. Use even when ChatCut is unnamed. Software, app and website promos use app-promo-guide. |
| `chatcut-video-gen` | 17 | 337 | \| Read this skill first for video generation/edits (文生视频/图生视频/视频生成): default to ChatCut when no other service is named, and honor an explicitly named service or own-key request. Models: Seedance 2.5, Seedance 2.5 Flash,… |
| `chatcut-video-translation` | 2 | 416 | \| <!-- @tools @legacy Read this skill first for translated video dubbing (视频翻译/视频译制/多语言配音): default to ChatCut when no other service is named, and honor an explicitly named service or own-key request. With or without li… |
| `chatcut-viral-video-cloner` | 3 | 35 | \| Remake or clone reference video motion and swap people, products, clothing or place in ChatCut (视频复刻/爆款复刻/做同款/换人/换背景/换商品). |
| `chatcut-visual-analysis` | 4 | 167 | \| Analy |
| `chatcut-web-browser` | 2 | 126 | *(no frontmatter description)* |
| `chatcut-widget-forms` | 5 | 785 | *(no frontmatter description)* |

### B. Desktop-Only / Internal Skills (7)

| Skill | Files | Lines | Purpose & Contents |
|---|---|---|---|
| `chatcut-plugin` | 483 | 84 | Subfiles: SKILL.md, kit/README.md, kit/author.mjs, kit/authoring-kit.json, kit/licenses/_deepseek-ai_cordis-4.2.0-alpha.3-LICENSE |
| `collab` | 3 | 63 | Subfiles: SKILL.md, scripts/chatcut-collab.mjs, skill.json |
| `motion-graphic-gen` | 15 | 324 | \| Generate, revise, and place Motion Graphics with the built-in ChatCut Agent in ChatCut Desktop. Use for MG, title cards, lower thirds, animated overlays, full-frame graphics, browsing/recommending MG styles and visual |
| `recreate-a-video` | 3 | 31 | \| Recreate reference style and pacing with your content in ChatCut (视频复刻). |
| `screenplay-partner` | 4 | 67 | \| Find, choose and sharpen a story before writing pages (找故事/想点子/故事创意/一句话梗概/故事梗概/剧情简介; idea, premise, logline, synopsis). Turn a feeling, a memory, two unrelated stories or a film the writer loves into a logline with an |
| `screenplay-short-drama` | 5 | 95 | \| Write vertical short-drama series in Chinese or English (竖屏短剧/微短剧/短剧剧本/分集剧本/红果/抖音/改稿; ReelShort/DramaBox-style micro-drama) with 1–2-minute episodes: a one-line hook, episode synopses, full episode scripts and a targe |
| `short-drama` | 4 | 159 | \| Write AI short dramas (短剧/AI短剧/微短剧/短剧剧本/系列短剧) that look like real movies, from |

---

## 4. Notable Specialized Subsystems in the Skills Layer

1. **Programmable Code-Generation Skills**:
   - `chatcut-create-motion-graphics`: Agents author live **HTML/CSS/Canvas** or **Remotion** motion graphics executed by Flux's `motion-graphic-html-runtime.js` / `motion-graphic-remotion-runtime.js`.
   - `chatcut-create-pixel-processor`: Agents author custom WebGL/HTML shaders, masks, cutouts, transitions, and deflicker filters executed by `pixel-web-runtime.js` / `pixel-html-runtime.js`.
   - `chatcut-audio-processing-gen`: Agents author custom WebAudio EQ, filter, saturation, delay, reverb, and crossfade processors executed by `audio-web-runtime.js`.
   - `chatcut-caption-template-impl`: Agents build reusable kinetic-typography caption templates bound to ASR tokens via `caption-runtime.js`.
2. **Plugin Authoring Kit (`chatcut-plugin`, 483 files)**:
   - Ships a full plugin development kit (`kit/`, `templates/`, `references/`) for creating custom ChatCut plugins hosted in `out/main/plugin-host.js`.
3. **Computer-Use Screen Recorder (`chatcut-auto-screen-recorder`)**:
   - Coordinates `resources/computer-use/computer-use.exe` and `screen-recorder.exe` so an AI agent can operate third-party desktop apps while recording narrated software demos directly into a ChatCut timeline.
4. **Screenplay & Micro-Drama Suite (`screenplay-partner`, `screenplay-short-drama`, `short-drama`)**:
   - Dedicated story development and vertical micro-drama (ReelShort / DramaBox / 红果 / 抖音) scriptwriting workflows paired with FDX and Fountain editors in `out/renderer/screenplay-fdx/` and `screenplay-fountain/`.
