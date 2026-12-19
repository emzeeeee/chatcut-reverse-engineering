import fs from "node:fs";
import path from "node:path";

const dir = process.cwd();
const pages = [
  { id: "README.md", title: "Overview & Architecture", subtitle: "System diagram & cloud topology" },
  { id: "01-desktop-app-and-ipc.md", title: "01 · Desktop App & IPC", subtitle: "Electron 44 fork, processes, 117 IPC channels" },
  { id: "02-flux-engine-and-rendering.md", title: "02 · Flux Engine & ML", subtitle: "ONNX Runtime, 9 runtimes, LUTs & controls" },
  { id: "03-project-data-model-and-storage.md", title: "03 · Data Model & SQLite", subtitle: "Schema v72, TypeScript contracts, 5 DBs" },
  { id: "04-mcp-server-and-tools-catalog.md", title: "04 · MCP & 103 Tools", subtitle: "Named-Pipe bridge, ACP hosts, full tool catalog" },
  { id: "05-agent-skills-and-workflows.md", title: "05 · 33 Skills & Workflows", subtitle: "Skill routing, AI model matrix, plugin kit" },
];

const docs = pages.map((p) => ({
  ...p,
  content: fs.readFileSync(path.join(dir, p.id), "utf8"),
}));

const out = `window.CHATCUT_DOCS = ${JSON.stringify(docs)};\n`;
fs.writeFileSync(path.join(dir, "docs-data.js"), out, "utf8");
console.log(`Bundled ${docs.length} docs into docs-data.js (${(out.length / 1024).toFixed(1)} KB)`);
