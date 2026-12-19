# 03 — Project Data Model (`@chatcut/project`) & Local Storage

## 1. Three-Tier Representation Architecture

ChatCut separates its project representation into three clean layers (located in `app.asar/node_modules/@chatcut/project/src/`):

```mermaid
flowchart LR
    Disk["Stored Format (Disk)\nSchema v72 + Resource Files\nproject-reader.ts / project-encoder.ts"]
    Mem["Memory Format (Immutable State)\nMemoryProjectModel\ntimeline-model-reducer.ts"]
    Render["Render Format (Flux Ops)\nRenderProjectSnapshot\nmemory-to-render-converter.ts"]

    Disk <-->|"stored-to-memory-converter\nmemory-to-stored-converter\n+ v1..v72 migrations"| Mem
    Mem -->|"memory-to-render-operations\n+ clip-timing + caption-projection"| Render
```

- **Time Unit**: All timeline, clip, marker, keyframe, and token timestamps use integer **`Microseconds`**.
- **Integrity Engine**: `storage/project/model-integrity.ts` (106 KB) enforces referential integrity across assets, tracks, items, clip links, groups, masks, and caption bindings on every load and mutation.
- **Transactional Disk I/O**: `storage/electron/project/file-transaction.ts` (32 KB) + `file-session.ts` + `file-watcher.ts` + `compact-file-backing.ts` provide atomic writes, conflict detection (`FileConflictError`), and live reload when external processes or MCP tools modify project files.

---

## 2. Core TypeScript Data Contracts

### `MemoryProjectModel`
```ts
export interface MemoryProjectModel {
  projectId: string;
  name: string;
  description: string | null;
  schemaVersion: 72; // STORED_PROJECT_MODEL_SCHEMA_VERSION
  frameRate: number;
  frameRateMode?: ProjectFrameRateMode;
  readOnly: boolean;
  cacheDirectory?: string;             // Host-resolved; omitted from Stored format
  proxyPlaybackMode?: ProxyPlaybackMode;
  folders: Record<string, MemoryFolderModel>;
  assets: Record<string, MemoryAssetModel>;
  timelines: Record<string, MemoryTimelineAssetModel>;
  transcriptionAssets: MemoryTranscription[];
  transcriptionSpeakers: TranscriptionSpeakerModel[];
  translationAssets?: MemoryTranslationAsset[];
  nextTranscriptionSpeakerId: number;
  state: MemoryProjectState;           // Active timeline, selection, interactionMode (selection|trim|blade), snapping, zone
}
```

### `MemoryTimelineAssetModel`
Timelines themselves are modeled as a special asset (`type: "timeline"`), enabling nested/compound timelines and multi-timeline projects:
- `videoTracks: MemoryTrackModel[]` & `audioTracks: MemoryTrackModel[]` (with `hidden`, `locked`, `muted`, `solo`, `autoSelect`, `syncLock`, `audioDucking`, `volume`)
- `items: Record<string, MemoryItemModel>` (dictionary of all clips/items; tracks reference items by ID array)
- `pixelEffects`, `audioEffects`, `pixelTransitions`, `audioTransitions`
- `captionTracks?: CaptionContentTrack[]` & `captionSettings`
- `markers: MemoryMarkerModel[]`
- `relations?: TimelineRelation[]` (clip links, groups, attachments — validated by `timeline-clip-links.ts`, `timeline-groups.ts`, `timeline-connections.ts`)
- `smoothAudioCuts: boolean`, `startTimecodeSeconds?: number`, `primaryTrackId?: string`

### 13 Asset Types (`MemoryAssetModel`)
| Category | Asset Types |
|---|---|
| **Media** | `video` (tracks `isVfr`, `pixelAspectRatio`, `proxyPath`, `sourceGeometry`), `audio`, `image`, `gif`, `svg`, `file` |
| **Programmable / FX** | `motion-graphic`, `pixel-effect`, `pixel-transition`, `audio-effect`, `audio-transition`, `lut`, `captions` |
| **Structural** | `timeline` (`MemoryTimelineAssetModel`) |

### 8 Timeline Item Types (`MemoryItemModel`)
- **Canvas / Visual**: `video`, `image`, `gif`, `motion-graphic`, `svg`, `solid`, `text` (supports `templatePropertyOverrides`)
- **Audio**: `audio` (supports `ItemAudioControls`, `VolumeControl`, `AudioDucking`)
- **Modifiers**: Keyframed property animation (`animation/keyframes.ts`, `easing.ts`), variable speed curves (`speed-curve.ts`), vector/matte masks (`mask/layers.ts`, `mask/animation.ts`), RGB mixer & color grading (`color-grade.ts`, `rgb-mixer.ts`).

### Speech-Bound & Bilingual Caption Model
ChatCut's caption subsystem (`contracts/captions.ts` + `captions/caption-position-binding.ts`) binds captions directly to ASR transcription tokens rather than static SRT timestamps:
- **`MemoryCaptionToken`**: holds `sourceBindings`, `sourceTokenIds`, `sourceOccurrenceId`, `timingSource` (`"aligned" | "manual" | "measured"`), `speaker`, `highlight`, `manualGroupId`.
- **`MemoryCaptionCard`**: groups tokens into visual cards with `bilingualPairId`, `pairedPrimaryCardIds`, `pairedPrimaryTextHash`, and `timingOffset`.
- **`MemoryCaptionTrack`**: supports `bilingualSyncEnabled` so editing a primary language caption card automatically flags or re-translates paired secondary language cards.

### Embedded Agent Chat History (`MemoryChatMessageModel`)
Project files also persist structured AI agent conversations:
- `prompt`: `{ text, attachments[] }`
- `reply`: `{ status, model, sdkSessionId, turnCount, duration, usage, error, blocks[] }` where blocks are typed as `"text"`, `"thinking"`, or `"tool"` (`name`, `input`, `result`, `status`, `toolCallId`).

---

## 3. Schema Migration Pipeline (`v1` → `v72`)

`storage/migrations/` contains 71 sequential, deterministic migration scripts (`v1-to-v2.ts` through `v71-to-v72.ts`, plus helpers like `v66-caption-sources.ts`), allowing projects created in early alpha builds to upgrade cleanly to schema `v72`.

---

## 4. Local SQLite Persistence Layer (`%APPDATA%\ChatCut\*.db`)

Beyond project files (`%APPDATA%\ChatCut\projects\`), ChatCut maintains **5 WAL-mode SQLite databases**:

| Database | Tables & Purpose |
|---|---|
| **`content-connections.db`** | `postiz_accounts` — Stores encrypted (`secret BLOB`) social publishing accounts synced via **Postiz** (`instance`, `remote`, `platform`, `name`, `account`, `revision`, `share`). |
| **`content-insights.db`** | 13 tables (`insight_accounts`, `insight_posts`, `insight_exports`, `insight_projects`, `insight_collection`, `insight_daily`, `insight_bilibili_daily`, `insight_pruned_stubs`, `insight_x_excluded_posts`, `insight_removed_connector_accounts`, `insight_edition_group_members`, `insight_edition_rejections`, `insight_post_cover_hashes`). Tracks cross-platform video performance (YouTube, TikTok, X, Bilibili) and uses perceptual cover image hashing (`dhash_full`, `dhash_center`, `phash_full`, `phash_center`) to automatically group cross-posted "editions" of the same video. |
| **`website-accounts.db`** | `accounts`, `website_sources`, `website_metric_days` + SQLite trigger `website_sample_metrics` (extracts `$.metrics` JSON arrays via `json_each` into daily time-series rows). Manages isolated Electron session partitions (`partition UNIQUE`) for creator studio scraping & assisted publishing. |
| **`scheduled-tasks.db`** | `scheduled_tasks`, `scheduled_project_tasks`, `scheduled_runs`, `schedule_meta` — Local cron/automation runner for recurring agent & project workflows. |
| **`skill-workflows.db`** | `skill_workflows` — Tracks stateful multi-step skill workflow runs (`request_id`, `request`, `run`, `handed_off`). |
