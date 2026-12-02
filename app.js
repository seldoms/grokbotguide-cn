/* Grok Bot OS 中文版 — 应用逻辑：知识图谱 + 详情面板（vanilla JS，无框架） */
(function () {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const byId = (id) => NODE_BY_ID[id];
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const catColor = (cat) => (CATS[cat] ? CATS[cat].color : "#333");
  const catName = (cat) => (CATS[cat] ? CATS[cat].name : "");

  /* ---------- 静态填充 ---------- */
  $("#brandName").textContent = SITE_META.brand;
  $("#eyebrow").textContent = SITE_META.eyebrow;
  $("#mainTitle").textContent = SITE_META.h1;
  $("#mainIntro").textContent = SITE_META.intro;
  $("#mainSub").textContent = SITE_META.sub;
  $("#footerText").textContent = SITE_META.disclaimer;
  $("#entryCards").innerHTML = SITE_META.entries.map((e) =>
    `<button class="entry-card" data-open="${e.target}" style="border-left-color:${e.color}">
       <span class="row"><span class="range">${esc(e.range)}</span><span class="ttl">${esc(e.title)}</span><span class="meta">${esc(e.meta)}</span></span>
       <span class="dsc" style="display:block">${esc(e.desc)}</span>
     </button>`).join("");
  $("#statsRow").innerHTML = SITE_META.stats.map((s) =>
    `<div><div class="num">${esc(s.n)}</div><div class="lab">${esc(s.label)}</div></div>`).join("");
  $("#aboutBody").innerHTML =
    `<p><b>非官方中文复刻。</b>原站 <b>grokbotguide.dev</b>（作者 @AnatoliKopadze），内容素材来自 x.ai 官方指南，本站为学习交流用途，不代表 xAI 或原站作者。</p>
     <p>${esc(SITE_META.countNote)}</p>
     <p>内容完整度：入门 13 张卡、模式第 1 条、定价、术语表、演练场、创始人团队为完整正文；机器人 / 应用 / 提示词 / 来源以目录为主，有原始细节的条目（Projects Manager、Executive Assistant、Alfred、Inbox Manager 提示词、Grok Bot for Work 来源、Slack 应用）已写全，其余标注「详情待补全」，后续版本逐步补齐。</p>`;

  /* ---------- 同类兄弟列表（上/下一张） ---------- */
  function siblingsOf(node) {
    if (!node) return [];
    if (node.kind === "team") return TEAMS.map((t) => byId(t.id)).filter(Boolean);
    if (node.cat === "start" && (node.kind === "card" || node.kind === "page"))
      return NODES.filter((n) => n.cat === "start" && (n.kind === "card" || n.kind === "page")).sort((a, b) => a.order - b.order);
    if (node.kind === "pattern") return NODES.filter((n) => n.kind === "pattern").sort((a, b) => a.order - b.order);
    if (node.kind === "bot" || node.kind === "app" || node.kind === "source")
      return NODES.filter((n) => n.cat === node.cat && n.kind === node.kind).sort((a, b) => a.order - b.order);
    if (node.kind === "prompt" || node.kind === "pack")
      return NODES.filter((n) => n.cat === "prompts" && (n.kind === "prompt" || n.kind === "pack")).sort((a, b) => a.order - b.order);
    return [];
  }

  /* ---------- 图谱布局 ---------- */
  const graphNodes = NODES.filter((n) => !n.hidden);
  const pos = {};
  pos["hub-os"] = { x: 0, y: 0 };
  const hubAngles = { start: -90, bots: -35, community: 20, prompts: 75, patterns: 125, sources: 180, apps: 235 };
  const HUB_R = 370;
  for (const key of Object.keys(HUB_INFO)) {
    const a = (hubAngles[key] * Math.PI) / 180;
    pos[HUB_INFO[key].id] = { x: Math.cos(a) * HUB_R, y: Math.sin(a) * HUB_R };
  }
  function cluster(hubId, items, seed) {
    items.forEach((n, i) => {
      const ang = seed + i * 2.399963; /* 黄金角 */
      const r = 58 + 15.5 * Math.sqrt(i + 1);
      const h = pos[hubId];
      pos[n.id] = { x: h.x + Math.cos(ang) * r, y: h.y + Math.sin(ang) * r };
    });
  }
  cluster("hub-start", graphNodes.filter((n) => n.cat === "start" && n.kind !== "hub"), 0.4);
  cluster("hub-bots", graphNodes.filter((n) => n.cat === "bots" && n.kind === "bot"), 1.2);
  cluster("hub-community", graphNodes.filter((n) => n.cat === "community"), 2.1);
  cluster("hub-apps", graphNodes.filter((n) => n.cat === "apps"), 0.9);
  cluster("hub-prompts", graphNodes.filter((n) => n.cat === "prompts" && n.kind !== "hub"), 1.7);
  cluster("hub-patterns", graphNodes.filter((n) => n.cat === "patterns"), 2.8);
  cluster("hub-sources", graphNodes.filter((n) => n.cat === "sources" && n.kind !== "hub"), 0.2);
  /* 官方机器人分组枢纽：环绕官方机器人枢纽 */
  BOT_GROUPS.forEach((g, i) => {
    const a = (i / BOT_GROUPS.length) * Math.PI * 2 + 0.3;
    const h = pos["hub-bots"];
    pos[g.id] = { x: h.x + Math.cos(a) * 128, y: h.y + Math.sin(a) * 128 };
  });
  graphNodes.forEach((n) => { n._x = pos[n.id] ? pos[n.id].x : 0; n._y = pos[n.id] ? pos[n.id].y : 0; });

  const edges = [];
  function edge(a, b) { if (byId(a) && byId(b) && a !== b) edges.push([a, b]); }
  for (const key of Object.keys(HUB_INFO)) edge("hub-os", HUB_INFO[key].id);
  graphNodes.forEach((n) => {
    if (n.kind === "hub" || n.id === "hub-os") return;
    if (n.kind === "group") { edge("hub-bots", n.id); return; }
    const hubId = HUB_INFO[n.cat] ? HUB_INFO[n.cat].id : null;
    if (hubId) edge(hubId, n.id);
    (n.related || []).forEach((r) => edge(n.id, r));
    if (n.group) edge(n.group, n.id);
  });

  /* ---------- 图谱渲染 ---------- */
  const canvas = $("#graphCanvas");
  const ctx = canvas.getContext("2d");
  const view = { x: 0, y: 0, k: 0.62 };
  let hiddenCats = new Set();
  let selectedId = null, hoverId = null;
  let cssVars = {};
  function readVars() {
    const cs = getComputedStyle(document.documentElement);
    cssVars = { ink: cs.getPropertyValue("--ink").trim(), muted: cs.getPropertyValue("--muted").trim(), line: cs.getPropertyValue("--line").trim(), bg: cs.getPropertyValue("--bg").trim() };
  }
  readVars();
  function resize() {
    const r = canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(50, r.width * dpr);
    canvas.height = Math.max(50, r.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }
  function toScreen(n) {
    const r = canvas.getBoundingClientRect();
    return { x: r.width / 2 + (n._x - view.x) * view.k, y: r.height / 2 + (n._y - view.y) * view.k };
  }
  function nodeRadius(n) {
    if (n.id === "hub-os") return 30;
    if (n.kind === "hub") return 23;
    if (n.kind === "group") return 12;
    if (n.kind === "card" || n.kind === "page" || n.kind === "pattern") return 8.5;
    return 7.5;
  }
  function visible(n) { return n.cat === "os" || !hiddenCats.has(n.cat); }
  function shade(hex, amt) {
    const num = parseInt(hex.slice(1), 16);
    let r = (num >> 16) + amt, g = ((num >> 8) & 255) + amt, b = (num & 255) + amt;
    r = Math.max(0, Math.min(255, r)); g = Math.max(0, Math.min(255, g)); b = Math.max(0, Math.min(255, b));
    return "rgb(" + r + "," + g + "," + b + ")";
  }
  function draw() {
    const r = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, r.width, r.height);
    /* 连线 */
    ctx.lineWidth = 1;
    for (const [a, b] of edges) {
      const na = byId(a), nb = byId(b);
      if (!na || !nb || !visible(na) || !visible(nb)) continue;
      const hot = selectedId && (a === selectedId || b === selectedId);
      ctx.strokeStyle = hot ? catColor(nb.cat === "os" ? na.cat : nb.cat) : cssVars.line;
      ctx.globalAlpha = hot ? 0.9 : 0.55;
      const pa = toScreen(na), pb = toScreen(nb);
      ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    /* 节点 */
    for (const n of graphNodes) {
      if (!visible(n)) continue;
      const p = toScreen(n);
      if (p.x < -60 || p.y < -60 || p.x > r.width + 60 || p.y > r.height + 60) continue;
      const rad = nodeRadius(n) * Math.min(1.6, Math.max(0.55, view.k + 0.35));
      const base = n.cat === "os" ? cssVars.ink : catColor(n.cat);
      /* 新视觉：平涂节点 + 细环，不再用旧版渐变气泡 */
      ctx.fillStyle = base;
      ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = n.cat === "os" ? cssVars.bg : shade(base, -28);
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1, rad - 0.5), 0, Math.PI * 2); ctx.stroke();
      if (n.id === selectedId || n.id === hoverId) {
        ctx.strokeStyle = cssVars.ink; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(p.x, p.y, rad + 5, 0, Math.PI * 2); ctx.stroke();
      }
      const showLabel = n.kind === "hub" || n.kind === "group" || n.id === "hub-os" || n.id === hoverId || n.id === selectedId || view.k > 1.05;
      if (showLabel) {
        ctx.font = (n.kind === "hub" || n.id === "hub-os" ? "700 14px" : "12.5px") + " Georgia, 'Songti SC', serif";
        ctx.fillStyle = cssVars.ink;
        ctx.fillText(n.title, p.x + rad + 6, p.y + 4);
      }
    }
  }
  function fitView() {
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    graphNodes.forEach((n) => { minX = Math.min(minX, n._x); maxX = Math.max(maxX, n._x); minY = Math.min(minY, n._y); maxY = Math.max(maxY, n._y); });
    const r = canvas.getBoundingClientRect();
    const w = maxX - minX + 190, h = maxY - minY + 190;
    view.k = Math.max(0.3, Math.min(0.95, Math.min(r.width / w, r.height / h)));
    view.x = (minX + maxX) / 2; view.y = (minY + maxY) / 2;
    draw();
  }
  function centerOn(n) { view.x = n._x; view.y = n._y; if (view.k < 0.8) view.k = 0.8; draw(); }

  /* 平移 / 缩放 / 点击 */
  let drag = null;
  canvas.addEventListener("pointerdown", (e) => {
    drag = { sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y, moved: false };
    canvas.classList.add("dragging");
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    const rect = canvas.getBoundingClientRect();
    if (drag) {
      const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
      if (Math.abs(dx) + Math.abs(dy) > 5) drag.moved = true;
      view.x = drag.vx - dx / view.k; view.y = drag.vy - dy / view.k;
      draw();
      return;
    }
    const mx = e.clientX - rect.left, my = e.clientY - rect.top;
    let best = null, bestD = 1e9;
    for (const n of graphNodes) {
      if (!visible(n)) continue;
      const p = toScreen(n);
      const d = Math.hypot(p.x - mx, p.y - my);
      if (d < nodeRadius(n) + 9 && d < bestD) { best = n; bestD = d; }
    }
    hoverId = best ? best.id : null;
    canvas.style.cursor = best ? "pointer" : "grab";
    draw();
  });
  canvas.addEventListener("pointerup", (e) => {
    const wasDrag = drag && drag.moved;
    drag = null;
    canvas.classList.remove("dragging");
    if (!wasDrag && hoverId) openNode(hoverId);
    else if (!wasDrag) { /* 点空白不关面板，保持原站手感 */ }
  });
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left - rect.width / 2, my = e.clientY - rect.top - rect.height / 2;
    const wx = view.x + mx / view.k, wy = view.y + my / view.k;
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    view.k = Math.max(0.22, Math.min(2.6, view.k * factor));
    view.x = wx - mx / view.k; view.y = wy - my / view.k;
    draw();
  }, { passive: false });
  $("#resetView").addEventListener("click", fitView);
  window.addEventListener("resize", resize);

  /* ---------- 详情面板 ---------- */
  const panel = $("#detailPanel");
  const graphSet = new Set(graphNodes.map((n) => n.id));
  let currentId = null;
  let historyStack = [];

  function kindLabel(n) {
    if (n.kind === "hub") return "枢纽";
    if (n.kind === "group") return "分组";
    if (n.kind === "card") return "入门卡";
    if (n.kind === "page") return "附加页";
    if (n.kind === "bot") return n.cat === "community" ? "社区机器人" : "官方机器人";
    if (n.kind === "app") return "应用";
    if (n.kind === "prompt") return "提示词";
    if (n.kind === "pack") return "提示包";
    if (n.kind === "pattern") return "模式";
    if (n.kind === "source") return "来源";
    if (n.kind === "team") return "团队";
    return "";
  }
  function relListHTML(ids, label) {
    const items = (ids || []).map((id) => byId(id)).filter(Boolean);
    if (!items.length) return "";
    return `<h3 class="sec">${esc(label || "相关")}<span>${items.length}</span></h3><div class="rel-list">` +
      items.map((t) => `<button data-open="${t.id}"><span class="cdot" style="background:${catColor(t.cat)}"></span>${esc(t.title)}<span class="kind">${esc(kindLabel(t))} ›</span></button>`).join("") + "</div>";
  }
  function hubMembers(node) {
    if (node.id === "hub-os") return Object.keys(HUB_INFO).map((k) => byId(HUB_INFO[k].id)).filter(Boolean);
    if (node.id === "hub-bots") return NODES.filter((n) => n.cat === "bots" && n.kind === "bot");
    return NODES.filter((n) => n.cat === node.cat && n.kind !== "hub" && !n.hidden).sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  function bodyHTML(n) {
    let h = "";
    if (n.meta) h += `<div class="meta-line">${esc(n.meta)}</div>`;
    if (n.desc) h += `<p class="desc">${esc(n.desc)}</p>`;

    if (n.kind === "hub") {
      h += relListHTML(hubMembers(n).map((m) => m.id), n.id === "hub-os" ? "七大类" : "全部条目");
      return h;
    }
    if (n.kind === "group") {
      const members = NODES.filter((x) => x.group === n.id);
      if (members.length) h += relListHTML(members.map((m) => m.id), "本组机器人（已收录细节）");
      else h += `<div class="pending-note">该分组的机器人名单在「官方机器人」枢纽里统一列出，本组与各机器人的对应关系待补全。</div>`;
      h += relListHTML(["hub-bots"], "前往");
      return h;
    }
    if (n.special === "pricing") {
      h += `<div class="price-cards">
        <div class="price-card"><span class="pname">Premium</span><span class="puse">1× 用量</span><span class="pprice">$30</span></div>
        <div class="price-card"><span class="pname">Super</span><span class="puse">3.5× 用量</span><span class="pprice">$100</span></div>
        <div class="price-card"><span class="pname">Ultra</span><span class="puse">12× 用量</span><span class="pprice">$200</span></div>
      </div>
      <div class="actions"><a class="btn-black" href="https://x.ai" target="_blank" rel="noopener">X 订阅 ↗</a></div>`;
      return h;
    }
    if (n.special === "playground") {
      h += `<div class="pg">
        <label for="pgJob">你的机器人要做什么？</label>
        <textarea id="pgJob">${esc(PLAYGROUND.prefill)}</textarea>
        <label for="pgFreq">运行频率</label>
        <select id="pgFreq">${PLAYGROUND.freqs.map((f) => `<option>${esc(f)}</option>`).join("")}</select>
        <div class="actions"><button class="btn-black" id="pgBuild">生成我的机器人</button></div>
        <h3 class="sec">或者试一个</h3>
        <div class="ex-chips">${PLAYGROUND.examples.map((e) => `<button class="pg-ex" data-text="${esc(e)}">${esc(e)}</button>`).join("")}</div>
        <h3 class="sec">三步说明</h3>
        <ol class="steps">${PLAYGROUND.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>
        <div class="demo-out" id="pgOut">
          <h3 class="sec">示例提示词（静态演示）</h3>
          <pre class="code" id="pgPrompt"></pre>
          <p class="sec-body" style="color:var(--ink-2)">${esc(PLAYGROUND.demoTip)}</p>
        </div>
      </div>`;
      return h;
    }
    if (n.special === "team") {
      h += relListHTML(TEAMS.map((t) => t.id), "按职业选团队");
      h += `<p class="sec-body" style="color:var(--ink-2);margin-top:10px">每个机器人都是 Grok Bot 商店里的真实模板。它们之间的连线方式是原站的建议。</p>`;
      return h;
    }
    if (n.special === "glossary") {
      h += GLOSSARY.map((g) => `<div class="gloss-item"><div class="gterm">${esc(g.term)}<span class="gen">${esc(g.en)}</span></div><div class="gdef">${esc(g.def)}</div></div>`).join("");
      return h;
    }
    if (n.kind === "team" && n.teamData) {
      const t = n.teamData;
      if (t.members) {
        h += `<h3 class="sec">机器人<span>${t.members.length}</span></h3>`;
        h += t.members.map((m) => {
          const bot = byId(m.ref);
          return `<div class="team-member"><button class="mname" data-open="${m.ref}"><span class="cdot" style="width:9px;height:9px;border-radius:50%;background:${bot ? catColor(bot.cat) : "#999"}"></span>${esc(bot ? bot.title : m.ref)}</button><div class="mnote">${esc(m.note)}</div></div>`;
        }).join("");
      }
      if (t.note) h += `<p class="sec-body" style="color:var(--ink-2)">${esc(t.note)}</p>`;
      if (n.pending) h += `<div class="pending-note">简介，成员名单待补全。</div>`;
      return h;
    }

    if (n.quote) h += `<blockquote>${esc(n.quote.t)}<span class="by">—— ${esc(n.quote.by)}</span></blockquote>`;
    (n.sections || []).forEach((s) => {
      h += `<h3 class="sec">${esc(s.h)}</h3>`;
      h += s.code ? `<pre class="code">${esc(s.t)}</pre>` : `<p class="sec-body">${esc(s.t)}</p>`;
    });
    if (n.memories && n.memories.length) {
      h += `<h3 class="sec">出厂记忆<span>${n.memories.length}</span></h3>` +
        n.memories.map((m) => `<div class="memo-box">${esc(m)}</div>`).join("");
    }
    if (n.routines && n.routines.length) {
      h += `<h3 class="sec">例程<span>${n.routines.length}</span></h3>` +
        n.routines.map((r) => `<div class="routine"><div class="rname">${esc(r.name)}</div><div class="rnote">${esc(r.note)}</div></div>`).join("");
    }
    (n.chips || []).forEach((c) => {
      h += `<h3 class="sec">${esc(c.label)}<span>${c.items.length}</span></h3><div class="chip-row">` +
        c.items.map((i) => `<span class="chip">${esc(i)}</span>`).join("") + "</div>";
    });
    if (n.example) {
      h += `<h3 class="sec">真实案例</h3><div class="example-box">${esc(n.example.t)}` +
        (n.example.link ? `<br><button class="open-link" data-open="${n.example.link}">打开 ${esc((byId(n.example.link) || {}).title || "")} ›</button>` : "") + "</div>";
    }
    if (n.tip) h += `<h3 class="sec">小提示</h3><p class="sec-body">${esc(n.tip)}</p>`;
    if (n.check) {
      h += `<h3 class="sec">算搭对了 · 验收</h3>` +
        `<div class="ck-row"><span>试跑看什么</span><p>${esc(n.check.watch)}</p></div>` +
        `<div class="ck-row"><span>这样算对</span><p>${esc(n.check.right)}</p></div>` +
        `<div class="ck-row wrong"><span>这样算错 · 停手</span><p>${esc(n.check.wrong)}</p></div>`;
    }
    if (n.code) {
      h += `<div class="actions">
        <button class="btn-black" data-copy="code">复制提示词</button>
        ${n.sourceUrl ? `<a class="text-link" href="${n.sourceUrl}" target="_blank" rel="noopener">来源 ↗</a>` : ""}
      </div><pre class="code" id="promptCode">${esc(n.code)}</pre>`;
    }
    if (!n.code && (n.kind === "bot" || n.kind === "prompt" || n.kind === "pack")) {
      h += `<div class="actions">
        <button class="btn-black" data-copy="starter">复制起手提示词</button>
        <span class="sec-body" style="color:var(--muted);font-size:13px">本站按目录信息生成的起手式，粘贴进 Grok 再改</span>
      </div>`;
    }
    if (n.pending) {
      h += n.kind === "pattern"
        ? `<div class="pending-note">简介，待补全。原站有完整正文，后续版本补齐。</div>`
        : `<div class="pending-note">详情待补全。本条目已收录进目录与图谱，正文后续版本补齐。${n.store ? "可先去 x.ai 商店看官方页面。" : ""}</div>`;
    }
    if (n.store) {
      h += `<div class="actions"><a class="btn-black" href="${n.store}" target="_blank" rel="noopener">在 x.ai 获取此机器人</a>` +
        (n.memories ? `<button class="text-link" data-copy="memories">复制记忆</button>` : "") + "</div>";
    } else if (n.sourceUrl && !n.code) {
      h += `<div class="actions"><a class="btn-black" href="${n.sourceUrl}" target="_blank" rel="noopener">${esc(n.sourceText || "来源")} ↗</a></div>`;
    }
    h += relListHTML(n.related, n.relatedLabel || "相关");
    return h;
  }

  function renderPanel(n) {
    const sibs = siblingsOf(n);
    const idx = sibs.findIndex((s) => s.id === n.id);
    let posTxt = "";
    if ((n.kind === "card" || n.kind === "pattern") && idx >= 0) posTxt = `${idx + 1} / ${sibs.length}`;
    let nav = "";
    if (sibs.length > 1 && idx >= 0) {
      const prev = sibs[idx - 1], next = sibs[idx + 1];
      nav = `<div class="nav-row">
        ${prev ? `<button class="btn-ghost" data-open="${prev.id}">← 上一张：${esc(prev.title)}</button>` : `<button class="btn-ghost" disabled>← 上一张</button>`}
        ${next ? `<button class="btn-black" data-open="${next.id}">下一张：${esc(next.title)}</button>` : `<button class="btn-ghost" disabled>下一张 →</button>`}
      </div>`;
    }
    panel.innerHTML = `
      <div class="top-row">
        <button class="round-btn" id="backBtn" title="返回">←</button>
        <span class="cat-tag"><span class="cdot" style="background:${catColor(n.cat)}"></span>${esc(n.cat === "os" ? "总览" : catName(n.cat))}</span>
        ${posTxt ? `<span class="pos">${posTxt}</span>` : ""}
        <span class="spacer"></span>
        <button class="round-btn" id="closeBtn" title="关闭">×</button>
      </div>
      <h2>${esc(n.title)}</h2>
      ${n.en && n.en !== n.title ? `<div class="en-name">${esc(n.en)}</div>` : ""}
      ${bodyHTML(n)}
      ${nav}`;
    panel.classList.add("open");
    panel.scrollTop = 0;
    $("#closeBtn").addEventListener("click", closePanel);
    $("#backBtn").addEventListener("click", goBack);
  }

  function openNode(id, push) {
    const n = byId(id);
    if (!n) return;
    if (push !== false && currentId && currentId !== id) historyStack.push(currentId);
    currentId = id;
    if (graphSet.has(id)) { selectedId = id; draw(); }
    renderPanel(n);
  }
  function goBack() {
    const prev = historyStack.pop();
    if (prev) openNode(prev, false);
    else closePanel();
  }
  function closePanel() {
    panel.classList.remove("open");
    currentId = null; historyStack = []; selectedId = null;
    draw();
  }

  /* ---------- 目录弹窗 ---------- */
  const CAT_ORDER = ["start", "bots", "community", "apps", "prompts", "patterns", "sources"];
  $("#contentsCols").innerHTML = CAT_ORDER.map((key) => {
    const items = NODES.filter((n) => n.cat === key && n.kind !== "hub" && n.kind !== "group" && !n.hidden)
      .sort((a, b) => (a.order || 0) - (b.order || 0));
    return `<div class="contents-col"><h3><span class="cdot" style="background:${catColor(key)}"></span>${esc(catName(key))}</h3>` +
      items.map((n) => `<button data-open="${n.id}">${esc(n.title)}</button>`).join("") + "</div>";
  }).join("");

  /* ---------- 图例 ---------- */
  $("#legend").innerHTML = CAT_ORDER.map((key) =>
    `<button data-cat="${key}"><span class="cdot" style="background:${catColor(key)}"></span>${esc(catName(key))}<span class="cnt">${CATS[key].legend}</span></button>`).join("");
  $("#legend").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-cat]");
    if (!b) return;
    const key = b.dataset.cat;
    if (hiddenCats.has(key)) { hiddenCats.delete(key); b.classList.remove("off"); }
    else { hiddenCats.add(key); b.classList.add("off"); }
    draw();
  });

  /* ---------- 搜索 ---------- */
  const searchInput = $("#searchInput"), searchResults = $("#searchResults");
  function hideSearch() { searchResults.classList.remove("open"); }
  searchInput.addEventListener("input", () => {
    const q = searchInput.value.trim().toLowerCase();
    if (!q) { hideSearch(); return; }
    const hits = NODES.filter((n) => !n.hidden && n.kind !== "group" &&
      (n.title.toLowerCase().includes(q) || (n.en || "").toLowerCase().includes(q))).slice(0, 12);
    searchResults.innerHTML = hits.length
      ? hits.map((n) => `<button data-open="${n.id}"><span class="cdot" style="background:${catColor(n.cat)}"></span>${esc(n.title)}<span class="cat">${esc(catName(n.cat))}</span></button>`).join("")
      : `<div class="search-empty">没有找到「${esc(searchInput.value.trim())}」</div>`;
    searchResults.classList.add("open");
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && document.activeElement !== searchInput && !/TEXTAREA|INPUT|SELECT/.test(document.activeElement.tagName)) {
      e.preventDefault(); searchInput.focus();
    }
    if (e.key === "Escape") { hideSearch(); document.querySelectorAll(".modal-back.open").forEach((m) => m.classList.remove("open")); }
  });
  document.addEventListener("click", (e) => { if (!e.target.closest(".search-wrap")) hideSearch(); });

  /* ---------- 全局点击委托 ---------- */
  document.addEventListener("click", (e) => {
    const opener = e.target.closest("[data-open]");
    if (opener) {
      const id = opener.dataset.open;
      openNode(id);
      const modal = opener.closest(".modal-back");
      if (modal) modal.classList.remove("open");
      if (graphSet.has(id)) centerOn(byId(id));
      hideSearch();
      return;
    }
    const closer = e.target.closest("[data-close]");
    if (closer) { document.getElementById(closer.dataset.close).classList.remove("open"); return; }
    const copier = e.target.closest("[data-copy]");
    if (copier) {
      const n = byId(currentId);
      let text = "";
      if (copier.dataset.copy === "code" && n && n.code) text = n.code;
      if (copier.dataset.copy === "memories" && n && n.memories) text = n.memories.join("\n");
      if (copier.dataset.copy === "starter" && n) {
        text = "你是一个「" + n.title + "」机器人。你的唯一工作是：" + (n.desc || n.meta || "") + "\n";
        if (n.memories && n.memories.length) text += "记忆：\n" + n.memories.map((m) => "- " + m).join("\n") + "\n";
        if (n.routines && n.routines.length) text += "例程：\n" + n.routines.map((r) => "- " + r.name + "：" + r.note).join("\n") + "\n";
        text += "禁区：不经我确认，不发送任何消息、不花一分钱、不删任何东西。\n没有变化时保持沉默；有结果时用大白话简短汇报，先说最重要的。";
        if (n.check) text += "\n验收：先只读跑三天。这样算对——" + n.check.right + "\n出现这些情况就停下来问我——" + n.check.wrong;
      }
      if (text && navigator.clipboard) {
        navigator.clipboard.writeText(text).then(() => { const old = copier.textContent; copier.textContent = "已复制 ✓"; setTimeout(() => { copier.textContent = old; }, 1600); });
      }
      return;
    }
    const ex = e.target.closest(".pg-ex");
    if (ex) { const ta = $("#pgJob"); if (ta) ta.value = ex.dataset.text; return; }
    if (e.target.id === "pgBuild") {
      const job = ($("#pgJob") || {}).value || "";
      const freq = ($("#pgFreq") || {}).value || "";
      const out = $("#pgOut"), pre = $("#pgPrompt");
      if (out && pre) {
        pre.textContent = "你是一个机器人。你的唯一工作是：" + job + "。\n运行频率：" + freq + "。\n禁区：不经我确认，不发送任何消息、不花一分钱。\n没有变化时保持沉默；有结果时用大白话简短汇报，先说最重要的。";
        out.classList.add("open");
      }
      return;
    }
    if (e.target.classList && e.target.classList.contains("modal-back")) e.target.classList.remove("open");
  });

  /* ---------- 顶部与左栏按钮 ---------- */
  $("#contentsBtn").addEventListener("click", () => $("#contentsModal").classList.add("open"));
  $("#aboutBtn").addEventListener("click", () => $("#aboutModal").classList.add("open"));
  $("#buildBtn").addEventListener("click", () => openNode("page-playground"));
  $("#teamsBtn").addEventListener("click", () => openNode("page-team"));
  $("#tourBtn").addEventListener("click", () => { openNode("card-01"); centerOn(byId("card-01")); });
  $("#brandBtn").addEventListener("click", () => { closePanel(); fitView(); });
  $("#themeBtn").addEventListener("click", () => {
    const html = document.documentElement;
    html.dataset.theme = html.dataset.theme === "dark" ? "light" : "dark";
    readVars(); draw();
  });

  /* ---------- 初始化 ---------- */
  resize();
  fitView();
})();
