(() => {
  const ID = "dify-send-panel";
  const old = document.getElementById(ID);
  if (old) { old.remove(); return; }

  const { apiBase, stripThinking: strip, createSSEParser, parseBlockingJSON } = globalThis.DQALib;

  const DEFAULTS = { host: "", apiKey: "", responseMode: "streaming", userId: "", lang: "", theme: "" };
  const I18N = {
    ru: {
      settings: "Настройки", history: "История", host: "Хост", apiKey: "API-ключ", mode: "Режим", user: "user",
      save: "Сохранить", test: "Тест", send: "Отправить", newDialog: "Новый диалог", clearHistory: "Сбросить историю",
      import: "Импорт", export: "Экспорт", lang: "Язык", stop: "Стоп",
      lightTheme: "Светлая тема", darkTheme: "Тёмная тема", connection: "Подключение", actions: "Действия",
      sel: "Выделение", shot: "Скриншот области", emptyAns: "Пустой ответ от модели.",
      selected: "Выбрано", sent: "Отправлено", empty: "Пусто: нечего отправлять.", sending: "Отправка…", done: "Готово.",
      shotSelect: "Скриншот: выделение области…", shotNone: "Скриншот не выбран.", shotUp: "Скриншот: загрузка…", shotSent: "Отправлено: скриншот области",
      testRun: "Тест…", testOk: "Тест: OK", saved: "Сохранено.", noCreds: "Укажи хост и API-ключ в настройках.",
      err: "Ошибка", importErr: "Импорт: битый файл", dialogs: "Диалоги",
      stopped: "Отменено.", network: "Сетевая ошибка."
    },
    en: {
      settings: "Settings", history: "History", host: "Host", apiKey: "API key", mode: "Mode", user: "user",
      save: "Save", test: "Test", send: "Send", newDialog: "New dialog", clearHistory: "Clear history",
      import: "Import", export: "Export", lang: "Language", stop: "Stop",
      lightTheme: "Light theme", darkTheme: "Dark theme", connection: "Connection", actions: "Actions",
      sel: "Selection", shot: "Screenshot area", emptyAns: "Empty answer from the model.",
      selected: "Selected", sent: "Sent", empty: "Empty: nothing to send.", sending: "Sending…", done: "Done.",
      shotSelect: "Screenshot: select area…", shotNone: "Screenshot not selected.", shotUp: "Screenshot: uploading…", shotSent: "Sent: screenshot area",
      testRun: "Test…", testOk: "Test: OK", saved: "Saved.", noCreds: "Set host and API key in settings.",
      err: "Error", importErr: "Import: bad file", dialogs: "Dialogs",
      stopped: "Cancelled.", network: "Network error."
    }
  };

  const $ = (s) => root.querySelector(s);
  let convId = "";
  let curDlg = null;
  let lang = (navigator.language || "ru").startsWith("ru") ? "ru" : "en";
  let theme = "";
  let activeXHR = null;
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)");
  const t = (k) => I18N[lang][k] || k;

  const host = document.createElement("div");
  host.id = ID;
  const root = host.attachShadow({ mode: "closed" });
  root.innerHTML = `
    <style>
      .wrap{position:fixed;top:14px;right:14px;width:340px;max-height:82vh;overflow:auto;
        font:13px/1.45 -apple-system,system-ui,sans-serif;
        --text:#172033;--muted:rgba(23,32,51,.58);--panel:linear-gradient(160deg,rgba(255,255,255,.82),rgba(255,255,255,.62));
        --border:rgba(23,32,51,.16);--field:rgba(255,255,255,.68);--field-border:rgba(23,32,51,.18);
        --btn:rgba(255,255,255,.62);--btn-hover:rgba(255,255,255,.92);--out:rgba(255,255,255,.48);
        --group:rgba(255,255,255,.38);--active:#2563eb;--active-bg:rgba(37,99,235,.14);--active-ring:rgba(37,99,235,.22);
        --shadow:0 12px 40px rgba(23,32,51,.18),inset 0 1px 0 rgba(255,255,255,.75);
        color:var(--text);background:var(--panel);
        backdrop-filter:blur(22px) saturate(180%);-webkit-backdrop-filter:blur(22px) saturate(180%);
        border:1px solid var(--border);border-radius:22px;padding:14px 14px 16px;box-sizing:border-box;
        box-shadow:var(--shadow);z-index:2147483647;transition:background .2s,color .2s,border-color .2s}
      .wrap[data-theme="dark"]{--text:#f5f7fb;--muted:rgba(245,247,251,.62);
        --panel:linear-gradient(160deg,rgba(28,32,42,.88),rgba(18,22,30,.78));
        --border:rgba(255,255,255,.20);--field:rgba(255,255,255,.10);--field-border:rgba(255,255,255,.20);
        --btn:rgba(255,255,255,.14);--btn-hover:rgba(255,255,255,.24);--out:rgba(255,255,255,.07);
        --group:rgba(255,255,255,.045);--active:#8ab4ff;--active-bg:rgba(138,180,255,.20);--active-ring:rgba(138,180,255,.28);
        --shadow:0 12px 40px rgba(0,0,0,.42),inset 0 1px 0 rgba(255,255,255,.16)}
      .head{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:8px}
      .head b{font-size:14px;letter-spacing:.2px;white-space:nowrap}
      .head span{display:flex;gap:6px}
      #meta{font-size:11px;color:var(--muted);margin:0 0 8px}
      .iconbtn{background:none;border:1px solid transparent;color:var(--text);cursor:pointer;font-size:15px;opacity:.82;line-height:1;border-radius:8px;padding:3px 5px}
      .iconbtn:hover{opacity:1;background:var(--btn)}
      .iconbtn.on{opacity:1;background:var(--active-bg);border-color:var(--active);box-shadow:0 0 0 2px var(--active-ring)}
      .fold{display:none;margin-bottom:10px}
      .fold.open{display:block}
      .group{border:1px solid var(--border);border-radius:14px;padding:10px;margin-bottom:10px;background:var(--group)}
      .group:last-child{margin-bottom:2px}
      .group-title{font-size:11px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;color:var(--muted);margin:0 0 8px}
      .fold label{font-size:12px;color:var(--muted);display:block;margin:0 0 4px}
      .fold input,.fold select{margin-bottom:10px}
      .group .row:last-of-type{margin-bottom:0}
      .src{display:flex;gap:6px;margin-bottom:10px}
      .src button{position:relative;flex:1;font-size:15px;padding:8px 0;background:var(--field);border:1px solid var(--field-border);border-radius:12px;color:var(--text)}
      .src button.on{background:var(--active-bg);border-color:var(--active);box-shadow:0 0 0 2px var(--active-ring);font-weight:700}
      .src button.on::after{content:"✓";position:absolute;top:3px;right:7px;font-size:11px;line-height:1;color:var(--active)}
      input,select{width:100%;box-sizing:border-box;background:var(--field);
        border:1px solid var(--field-border);border-radius:10px;color:var(--text);padding:8px;font-size:13px}
      select option{color:#111;background:#fff}
      .row{display:flex;gap:8px;align-items:center;margin-bottom:8px}
      .row button{flex:1}
      button{background:var(--btn);border:1px solid var(--field-border);color:var(--text);
        border-radius:12px;padding:8px 12px;cursor:pointer;backdrop-filter:blur(6px);font-size:13px}
      button:hover{background:var(--btn-hover)}
      button:disabled{opacity:.5;cursor:default}
      #out{white-space:pre-wrap;background:var(--out);border:1px solid var(--field-border);border-radius:12px;padding:10px;max-height:180px;overflow:auto;display:none;margin-bottom:6px}
      #status{font-size:11px;color:var(--muted);margin-top:4px}
      #hist{max-height:160px;overflow:auto}
      .hitem{border-top:1px solid var(--field-border);padding:6px 4px;font-size:12px;cursor:pointer;border-radius:8px}
      .hitem:first-child{border-top:0}
      .hitem:hover{background:var(--btn)}
      .hitem .t{font-size:10px;color:var(--muted)}
    </style>
    <div class="wrap">
      <div class="head"><b>Dify Quick Access</b><span>
        <button class="iconbtn" id="themebtn">🌙</button>
        <button class="iconbtn" id="langbtn">🌐</button>
        <button class="iconbtn" id="gear">⚙</button>
        <button class="iconbtn" id="histbtn">🕘</button></span></div>
      <div id="meta"></div>
      <div class="fold" id="settings">
        <div class="group">
          <div class="group-title" data-i="connection"></div>
          <label data-i="host"></label><input id="host"/>
          <label data-i="apiKey"></label><input id="apiKey" type="password" autocomplete="off"/>
          <label data-i="mode"></label>
          <select id="responseMode"><option value="streaming">streaming</option><option value="blocking">blocking</option></select>
          <label data-i="user"></label><input id="userId"/>
        </div>
        <div class="group">
          <div class="group-title" data-i="actions"></div>
          <div class="row"><button id="save"></button><button id="test"></button></div>
          <div class="row"><button id="imp"></button><button id="exp"></button></div>
          <input type="file" id="impfile" accept="application/json" style="display:none"/>
        </div>
      </div>
      <div class="src" id="srcbtns">
        <button data-src="selection" class="on" title="">✂️</button>
        <button data-src="screenshot" title="">📸</button>
      </div>
      <div class="row"><button id="send"></button><button id="reset"></button><button id="stop" style="display:none"></button></div>
      <div id="out"></div><div id="status"></div>
      <div class="fold" id="history"><div class="row"><button id="clearhist"></button></div><div id="hist"></div></div>
    </div>`;
  document.documentElement.appendChild(host);

  function resolvedTheme() {
    return theme || (systemDark.matches ? "dark" : "light");
  }

  function applyTheme() {
    const resolved = resolvedTheme();
    const wrap = root.querySelector(".wrap");
    wrap.dataset.theme = resolved;
    host.style.colorScheme = resolved;
    const btn = $("#themebtn");
    btn.textContent = resolved === "dark" ? "☀️" : "🌙";
    const label = t(resolved === "dark" ? "lightTheme" : "darkTheme");
    btn.title = label;
    btn.setAttribute("aria-label", label);
  }

  function applyLang() {
    root.querySelectorAll("[data-i]").forEach((el) => { el.textContent = t(el.dataset.i); });
    root.querySelectorAll("#srcbtns button").forEach((b) => {
      const label = t({ selection: "sel", screenshot: "shot" }[b.dataset.src]);
      b.title = label;
      b.setAttribute("aria-label", label);
      b.setAttribute("aria-pressed", b.classList.contains("on") ? "true" : "false");
    });
    const icon = (sel, key) => { const el = $(sel); el.title = t(key); el.setAttribute("aria-label", t(key)); };
    icon("#gear", "settings"); icon("#histbtn", "history"); icon("#langbtn", "lang");
    $("#save").textContent = t("save"); $("#test").textContent = t("test");
    $("#imp").textContent = t("import"); $("#exp").textContent = t("export");
    $("#send").textContent = t("send"); $("#reset").textContent = t("newDialog"); $("#stop").textContent = t("stop");
    $("#clearhist").textContent = t("clearHistory");
    applyTheme();
  }

  function xhr(url, headers, body, onChunk) {
    return new Promise((res, rej) => {
      const x = new XMLHttpRequest();
      activeXHR = x;
      x.open("POST", url);
      for (const k in headers) x.setRequestHeader(k, headers[k]);
      let last = 0;
      x.onprogress = () => {
        if (onChunk && x.responseText.length > last) {
          const c = x.responseText.slice(last);
          last = x.responseText.length;
          onChunk(c);
        }
      };
      const done = () => { if (activeXHR === x) activeXHR = null; };
      x.onload = () => { done(); res({ status: x.status, text: x.responseText }); };
      x.onerror = () => { done(); rej(new Error(t("network"))); };
      x.onabort = () => { done(); rej(new Error(t("stopped"))); };
      x.send(body);
    });
  }

  const getSettings = () => chrome.storage.local.get(DEFAULTS);
  const saveSettings = (s) => chrome.storage.local.set(s);

  // One-time migration: credentials used to live in storage.sync (Google cloud sync).
  async function migrateSettings() {
    const [local, sync] = await Promise.all([
      chrome.storage.local.get(DEFAULTS),
      chrome.storage.sync.get(DEFAULTS)
    ]);
    const toLocal = {};
    for (const k of Object.keys(DEFAULTS)) if (!local[k] && sync[k]) toLocal[k] = sync[k];
    if (Object.keys(toLocal).length) await chrome.storage.local.set(toLocal);
    const stale = Object.keys(DEFAULTS).filter((k) => sync[k]);
    if (stale.length) await chrome.storage.sync.remove(stale);
  }

  const getDialogs = async () => (await chrome.storage.local.get({ dialogs: [] })).dialogs;
  const setDialogs = (d) => chrome.storage.local.set({ dialogs: d.slice(0, 20) });
  const curSrc = () => root.querySelector("#srcbtns button.on").dataset.src;
  const setMeta = (s) => { $("#meta").textContent = s; };

  async function addMsg(q, a) {
    const ds = await getDialogs();
    let d = ds.find((x) => x.id === curDlg);
    if (!d) { d = { id: String(Date.now()), convId: "", title: q.slice(0, 60), items: [] }; ds.unshift(d); curDlg = d.id; }
    d.convId = convId;
    d.items.push({ q: q.slice(0, 4000), a: (a || "").slice(0, 8000), ts: Date.now() });
    if (d.items.length > 50) d.items = d.items.slice(-50);
    await setDialogs(ds);
  }

  const renderHistory = async () => {
    const ds = await getDialogs();
    $("#hist").innerHTML = "";
    for (const d of ds) {
      const el = document.createElement("div");
      el.className = "hitem";
      el.innerHTML = `<div class="t">${new Date(d.items.at(-1)?.ts || Date.now()).toLocaleString()}</div><div class="q"></div>`;
      el.querySelector(".q").textContent = d.title || "(dialog)";
      el.onclick = () => {
        curDlg = d.id; convId = d.convId;
        $("#out").style.display = "block";
        $("#out").textContent = d.items.map((m) => "Q: " + m.q + "\nA: " + m.a).join("\n\n");
      };
      $("#hist").append(el);
    }
  };

  async function sendQuery(s, query, files, onChunk) {
    if (!s.host || !s.apiKey) throw new Error(t("noCreds"));
    const url = apiBase(s.host) + "/chat-messages";
    const headers = { "Authorization": "Bearer " + s.apiKey, "Content-Type": "application/json" };
    const mk = (m) => JSON.stringify({ query, inputs: {}, response_mode: m, conversation_id: convId, user: s.userId, files });
    let mode = s.responseMode;
    const p = createSSEParser(onChunk);
    const feed = onChunk ? (c) => p.feed(c) : null;
    let r = await xhr(url, headers, mk(mode), feed);
    if (r.status >= 400 && mode === "blocking" && /blocking/i.test(r.text)) {
      mode = "streaming";
      r = await xhr(url, headers, mk(mode), feed);
    }
    if (r.status >= 400) throw new Error("HTTP " + r.status + ": " + r.text);
    const b = parseBlockingJSON(r.text);
    if (b) {
      if (b.answer) p.answer = b.answer;
      if (b.conv) p.conv = b.conv;
      if (b.error && !p.answer) p.error = b.error;
    } else if (!onChunk) p.feed(r.text);
    if (p.conv) convId = p.conv;
    if (p.error && !p.answer) throw new Error(p.error);
    return p.answer;
  }

  async function send() {
    const s = await getSettings();
    const source = curSrc();
    if (source === "screenshot") {
      setMeta(t("shotSelect"));
      const cap = await chrome.runtime.sendMessage({ type: "screenshot" });
      if (cap?.cancelled) { setMeta(t("shotNone")); return; }
      if (cap?.error) throw new Error(cap.error);
      setMeta(t("shotUp"));
      const fd = new FormData();
      fd.append("user", s.userId);
      fd.append("file", await (await fetch(cap.dataUrl)).blob(), "screenshot.png");
      const up = await xhr(apiBase(s.host) + "/files/upload", { "Authorization": "Bearer " + s.apiKey }, fd);
      if (up.status >= 400) throw new Error("upload HTTP " + up.status + ": " + up.text);
      let fileId = "";
      try { fileId = JSON.parse(up.text).id || ""; } catch (e) { throw new Error("upload HTTP " + up.status + ": invalid response"); }
      if (!fileId) throw new Error("upload HTTP " + up.status + ": no file id");
      setMeta(t("shotSent"));
      $("#out").style.display = "block"; $("#out").textContent = ""; $("#status").textContent = t("sending");
      const answer = strip(await sendQuery(s, "[screenshot]", [{ type: "image", transfer_method: "local_file", upload_file_id: fileId }], (p) => { $("#out").textContent = strip(p.answer); }));
      $("#out").textContent = answer || t("emptyAns");
      await addMsg(t("shot"), answer);
      $("#status").textContent = t("done");
      return;
    }
    const query = (window.getSelection().toString() || "").trim();
    if (!query) { setMeta(t("empty")); return; }
    $("#out").style.display = "block"; $("#out").textContent = ""; $("#status").textContent = t("sending");
    setMeta(`${t("sent")}: ${t({ selection: "sel", screenshot: "shot" }[source])}, ${query.length}`);
    const answer = strip(await sendQuery(s, query, [], (p) => { $("#out").textContent = strip(p.answer); }));
    $("#out").textContent = answer || t("emptyAns");
    $("#status").textContent = t("done");
    await addMsg(query, answer);
  }

  $("#send").onclick = async () => {
    $("#stop").style.display = "block";
    $("#send").disabled = true;
    try { await send(); }
    catch (e) { $("#status").textContent = e.message === t("stopped") ? t("stopped") : t("err") + ": " + e.message; }
    finally { $("#stop").style.display = "none"; $("#send").disabled = false; }
  };
  $("#stop").onclick = () => { if (activeXHR) activeXHR.abort(); };
  $("#reset").onclick = () => {
    if (activeXHR) activeXHR.abort();
    convId = ""; curDlg = null;
    $("#out").style.display = "none";
    setMeta("");
  };
  $("#gear").onclick = async () => {
    const on = $("#settings").classList.toggle("open");
    $("#gear").classList.toggle("on", on);
    if (on) {
      const s = await getSettings();
      $("#host").value = s.host; $("#apiKey").value = s.apiKey;
      $("#responseMode").value = s.responseMode; $("#userId").value = s.userId;
    }
  };
  $("#save").onclick = async () => {
    await saveSettings({
      host: $("#host").value.trim(),
      apiKey: $("#apiKey").value.trim(),
      responseMode: $("#responseMode").value,
      userId: $("#userId").value.trim()
    });
    $("#status").textContent = t("saved");
  };
  $("#test").onclick = async () => {
    $("#status").textContent = t("testRun");
    try {
      const s = await getSettings();
      const key = $("#apiKey").value.trim() || s.apiKey;
      const h = $("#host").value.trim() || s.host;
      if (!key || !h) throw new Error(t("noCreds"));
      const r = await xhr(apiBase(h) + "/chat-messages", { "Authorization": "Bearer " + key, "Content-Type": "application/json" }, JSON.stringify({ query: "ping", inputs: {}, response_mode: "streaming", user: s.userId }));
      $("#status").textContent = r.status < 400 ? t("testOk") : "HTTP " + r.status + " " + r.text;
    } catch (e) { $("#status").textContent = t("err") + ": " + e.message; }
  };
  $("#exp").onclick = async () => {
    const s = await getSettings();
    const blob = new Blob([JSON.stringify({ host: s.host, apiKey: s.apiKey, responseMode: s.responseMode, userId: s.userId }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "dify-quick-access-settings.json";
    a.click();
    URL.revokeObjectURL(a.href);
  };
  $("#imp").onclick = () => $("#impfile").click();
  $("#impfile").onchange = async () => {
    const f = $("#impfile").files[0];
    if (!f) return;
    try {
      const j = JSON.parse(await f.text());
      const s = { host: j.host || "", apiKey: j.apiKey || "", responseMode: j.responseMode || "streaming", userId: j.userId || "" };
      await saveSettings(s);
      $("#status").textContent = t("saved");
      if ($("#settings").classList.contains("open")) {
        $("#host").value = s.host; $("#apiKey").value = s.apiKey;
        $("#responseMode").value = s.responseMode; $("#userId").value = s.userId;
      }
    } catch { $("#status").textContent = t("importErr"); }
  };
  $("#themebtn").onclick = async () => {
    theme = resolvedTheme() === "dark" ? "light" : "dark";
    await chrome.storage.local.set({ theme });
    applyTheme();
  };
  $("#langbtn").onclick = async () => {
    lang = lang === "ru" ? "en" : "ru";
    await chrome.storage.local.set({ lang });
    applyLang();
  };
  $("#histbtn").onclick = async () => {
    const on = $("#history").classList.toggle("open");
    $("#histbtn").classList.toggle("on", on);
    if (on) renderHistory();
  };
  $("#clearhist").onclick = async () => { await chrome.storage.local.set({ dialogs: [] }); renderHistory(); };
  root.querySelectorAll("#srcbtns button").forEach((b) => b.onclick = () => {
    root.querySelectorAll("#srcbtns button").forEach((x) => {
      x.classList.toggle("on", x === b);
      x.setAttribute("aria-pressed", x === b ? "true" : "false");
    });
    const v = b.dataset.src;
    setMeta(t("selected") + ": " + t({ selection: "sel", screenshot: "shot" }[v]));
  });

  (async () => {
    await migrateSettings();
    const s = await chrome.storage.local.get({ lang: "", theme: "" });
    if (s.lang) lang = s.lang;
    theme = s.theme === "light" || s.theme === "dark" ? s.theme : "";
    applyLang();
    setMeta(t("selected") + ": " + t("sel"));
  })();

  if (systemDark.addEventListener) {
    systemDark.addEventListener("change", () => { if (!theme) applyTheme(); });
  }
})();
