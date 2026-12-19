(function () {
  const docs = window.CHATCUT_DOCS || [];
  const docMap = new Map(docs.map((d) => [d.id, d]));

  const navList = document.getElementById("nav-list");
  const docContent = document.getElementById("doc-content");
  const docPager = document.getElementById("doc-pager");
  const tocList = document.getElementById("toc-list");
  const sidebar = document.getElementById("sidebar");
  const searchInput = document.getElementById("search-input");
  const searchClear = document.getElementById("search-clear");
  const searchResults = document.getElementById("search-results");
  const themeToggle = document.getElementById("theme-toggle");
  const hljsTheme = document.getElementById("hljs-theme");
  const menuToggle = document.getElementById("menu-toggle");

  let currentDocId = null;

  function initMermaid(theme) {
    if (!window.mermaid) return;
    window.mermaid.initialize({
      startOnLoad: false,
      theme: theme === "dark" ? "dark" : "default",
      securityLevel: "loose",
    });
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    themeToggle.textContent = theme === "dark" ? "☀" : "☾";
    hljsTheme.href =
      theme === "dark"
        ? "https://cdn.jsdelivr.net/npm/highlight.js@11.10.0/styles/github-dark.min.css"
        : "https://cdn.jsdelivr.net/npm/highlight.js@11.10.0/styles/github.min.css";
    localStorage.setItem("chatcut-docs-theme", theme);
    initMermaid(theme);
    if (currentDocId) renderDoc(currentDocId);
  }

  const savedTheme = localStorage.getItem("chatcut-docs-theme") || "dark";
  document.documentElement.setAttribute("data-theme", savedTheme);
  themeToggle.textContent = savedTheme === "dark" ? "☀" : "☾";
  initMermaid(savedTheme);

  themeToggle.addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
  });

  menuToggle.addEventListener("click", () => sidebar.classList.toggle("open"));

  // Build sidebar navigation
  function renderNav() {
    navList.innerHTML = docs
      .map(
        (d) => `
      <a class="nav-link ${d.id === currentDocId ? "active" : ""}" href="#${encodeURIComponent(d.id)}">
        ${escapeHtml(d.title)}
        <span class="nav-sub">${escapeHtml(d.subtitle)}</span>
      </a>`
      )
      .join("");
  }

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function slugify(text) {
    return text
      .toLowerCase()
      .replace(/<[^>]+>/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  async function renderDoc(docId, anchorId) {
    const doc = docMap.get(docId) || docs[0];
    if (!doc) return;
    currentDocId = doc.id;
    renderNav();
    sidebar.classList.remove("open");

    // Rewrite relative .md links to hash navigation
    const md = doc.content.replace(/\]\(\.\/([0-9a-zA-Z_-]+\.md)\)/g, "](#$1)");
    docContent.innerHTML = marked.parse(md, { gfm: true, breaks: false });

    // Assign heading IDs and build TOC
    const headings = [...docContent.querySelectorAll("h2, h3")];
    const usedIds = new Set();
    tocList.innerHTML = headings
      .map((h) => {
        let id = slugify(h.textContent) || "section";
        let i = 2;
        while (usedIds.has(id)) id = `${id}-${i++}`;
        usedIds.add(id);
        h.id = id;
        return `<a class="toc-link ${h.tagName.toLowerCase()}" href="#${encodeURIComponent(doc.id)}::${encodeURIComponent(id)}">${escapeHtml(h.textContent)}</a>`;
      })
      .join("");

    // Render Mermaid blocks
    const mermaidBlocks = [...docContent.querySelectorAll("pre code.language-mermaid")];
    for (let idx = 0; idx < mermaidBlocks.length; idx++) {
      const codeEl = mermaidBlocks[idx];
      const src = codeEl.textContent;
      const pre = codeEl.parentElement;
      const wrap = document.createElement("div");
      wrap.className = "mermaid-wrap";
      try {
        const { svg } = await window.mermaid.render(`mmd-${Date.now()}-${idx}`, src);
        wrap.innerHTML = svg;
      } catch (e) {
        wrap.innerHTML = `<pre>${escapeHtml(src)}</pre>`;
      }
      pre.replaceWith(wrap);
    }

    // Syntax highlight remaining code blocks
    if (window.hljs) {
      docContent.querySelectorAll("pre code").forEach((el) => window.hljs.highlightElement(el));
    }

    // Prev / Next pager
    const idx = docs.findIndex((d) => d.id === doc.id);
    const prev = idx > 0 ? docs[idx - 1] : null;
    const next = idx < docs.length - 1 ? docs[idx + 1] : null;
    docPager.innerHTML = `
      ${prev ? `<a class="pager-card prev" href="#${encodeURIComponent(prev.id)}"><span class="pager-dir">← Previous</span><span class="pager-title">${escapeHtml(prev.title)}</span></a>` : `<div></div>`}
      ${next ? `<a class="pager-card next" href="#${encodeURIComponent(next.id)}"><span class="pager-dir">Next →</span><span class="pager-title">${escapeHtml(next.title)}</span></a>` : `<div></div>`}
    `;

    if (anchorId) {
      const target = document.getElementById(anchorId);
      if (target) target.scrollIntoView({ behavior: "smooth" });
    } else {
      window.scrollTo({ top: 0 });
    }
  }

  function handleHash() {
    const raw = decodeURIComponent((location.hash || "").replace(/^#/, ""));
    if (!raw) return renderDoc(docs[0]?.id);
    const [docId, anchorId] = raw.split("::");
    if (docMap.has(docId)) {
      renderDoc(docId, anchorId);
    } else {
      renderDoc(docs[0]?.id);
    }
  }

  window.addEventListener("hashchange", handleHash);

  // Instant full-text search across all 6 documents
  function performSearch(query) {
    const q = query.trim().toLowerCase();
    searchClear.classList.toggle("hidden", !q);
    if (!q) {
      searchResults.classList.add("hidden");
      return;
    }
    const matches = [];
    for (const d of docs) {
      const lines = d.content.split(/\r?\n/);
      let currentHeading = d.title;
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (/^#{2,3}\s+/.test(line)) {
          currentHeading = line.replace(/^#{2,3}\s+/, "").trim();
        }
        const lower = line.toLowerCase();
        const pos = lower.indexOf(q);
        if (pos !== -1) {
          const start = Math.max(0, pos - 45);
          const end = Math.min(line.length, pos + q.length + 75);
          const rawSnippet = line.slice(start, end).replace(/\|/g, " ");
          const safe = escapeHtml(rawSnippet).replace(
            new RegExp(escapeRegExp(escapeHtml(query.trim())), "ig"),
            (m) => `<mark>${m}</mark>`
          );
          matches.push({
            docId: d.id,
            docTitle: d.title,
            heading: currentHeading,
            anchor: slugify(currentHeading),
            snippet: (start > 0 ? "…" : "") + safe + (end < line.length ? "…" : ""),
          });
          if (matches.length >= 25) break;
        }
      }
      if (matches.length >= 25) break;
    }

    if (!matches.length) {
      searchResults.innerHTML = `<div class="search-empty">No matches for "${escapeHtml(query)}"</div>`;
    } else {
      searchResults.innerHTML = matches
        .map(
          (m) => `
        <a class="search-item" href="#${encodeURIComponent(m.docId)}::${encodeURIComponent(m.anchor)}">
          <div class="search-item-title">${escapeHtml(m.docTitle)} › ${escapeHtml(m.heading)}</div>
          <div class="search-item-snippet">${m.snippet}</div>
        </a>`
        )
        .join("");
    }
    searchResults.classList.remove("hidden");
  }

  function escapeRegExp(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  searchInput.addEventListener("input", (e) => performSearch(e.target.value));
  searchClear.addEventListener("click", () => {
    searchInput.value = "";
    performSearch("");
    searchInput.focus();
  });
  searchResults.addEventListener("click", () => searchResults.classList.add("hidden"));
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".topbar-center")) searchResults.classList.add("hidden");
  });
  document.addEventListener("keydown", (e) => {
    if ((e.key === "/" || (e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey))) && document.activeElement !== searchInput) {
      e.preventDefault();
      searchInput.focus();
    } else if (e.key === "Escape") {
      searchResults.classList.add("hidden");
      searchInput.blur();
    }
  });

  handleHash();
})();
