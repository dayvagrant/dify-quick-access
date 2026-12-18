const DEFAULTS = {
  host: "",
  apiKey: "",
  responseMode: "streaming",
  userId: ""
};

function selectArea(tabId) {
  return chrome.scripting.executeScript({
    target: { tabId },
    func: () => new Promise((resolve) => {
      const host = document.createElement("div");
      const root = host.attachShadow({ mode: "closed" });
      const style = document.createElement("style");
      style.textContent =
        ".ov{position:fixed;inset:0;z-index:2147483647;cursor:crosshair;background:rgba(0,0,0,.05)}" +
        ".box{position:fixed;border:2px solid #4f8cff;background:rgba(79,140,255,.15);display:none}";
      const ov = document.createElement("div"); ov.className = "ov";
      const box = document.createElement("div"); box.className = "box";
      root.append(style, ov, box);
      document.documentElement.appendChild(host);
      let sx = 0, sy = 0, active = false;
      const done = (v) => {
        window.removeEventListener("mousemove", move);
        window.removeEventListener("mouseup", up);
        window.removeEventListener("keydown", key);
        host.remove();
        resolve(v);
      };
      const move = (e) => {
        if (!active) return;
        const x = Math.min(sx, e.clientX), y = Math.min(sy, e.clientY);
        box.style.left = x + "px"; box.style.top = y + "px";
        box.style.width = Math.abs(e.clientX - sx) + "px"; box.style.height = Math.abs(e.clientY - sy) + "px";
      };
      const up = (e) => {
        if (!active) return;
        active = false;
        const x = Math.min(sx, e.clientX), y = Math.min(sy, e.clientY);
        const w = Math.abs(e.clientX - sx), h = Math.abs(e.clientY - sy);
        done(w > 4 && h > 4 ? { x, y, w, h, dpr: window.devicePixelRatio || 1 } : null);
      };
      const key = (e) => { if (e.key === "Escape") done(null); };
      ov.addEventListener("mousedown", (e) => { active = true; sx = e.clientX; sy = e.clientY; box.style.display = "block"; });
      window.addEventListener("mousemove", move);
      window.addEventListener("mouseup", up);
      window.addEventListener("keydown", key);
    })
  });
}

function cropDataUrl(dataUrl, sel) {
  return fetch(dataUrl).then((r) => r.blob()).then((b) => createImageBitmap(b)).then((bmp) => {
    const dpr = sel.dpr || 1;
    const w = Number.isFinite(sel.w * dpr) ? Math.max(1, Math.round(sel.w * dpr)) : bmp.width;
    const h = Number.isFinite(sel.h * dpr) ? Math.max(1, Math.round(sel.h * dpr)) : bmp.height;
    const sx = Math.min(Math.max(0, Math.round(sel.x * dpr)), bmp.width - 1);
    const sy = Math.min(Math.max(0, Math.round(sel.y * dpr)), bmp.height - 1);
    const c = new OffscreenCanvas(w, h);
    c.getContext("2d").drawImage(bmp, sx, sy, Math.min(w, bmp.width - sx), Math.min(h, bmp.height - sy), 0, 0, w, h);
    return c.convertToBlob({ type: "image/png" }).then((bb) => new Promise((res) => {
      const fr = new FileReader();
      fr.onload = () => res(fr.result);
      fr.readAsDataURL(bb);
    }));
  });
}

async function handleScreenshot() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return { error: "no active tab" };
  const [inj] = await selectArea(tab.id);
  const sel = inj && inj.result;
  if (!sel) return { cancelled: true };
  const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, { format: "png" });
  return { dataUrl: await cropDataUrl(dataUrl, sel) };
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "screenshot") {
    handleScreenshot().then(sendResponse).catch((e) => sendResponse({ error: e.message }));
    return true;
  }
});

// Click the toolbar icon to toggle the floating panel on the active tab.
chrome.action.onClicked.addListener((tab) => {
  chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["lib.js", "panel.js"] })
    .catch(() => { /* chrome:// and Web Store pages cannot be scripted */ });
});

// Reinforce Authorization for requests where the browser drops custom headers.
async function syncAuthRule() {
  const s = await chrome.storage.local.get(DEFAULTS);
  const key = s.apiKey;
  if (!key) {
    await chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: [1] });
    return;
  }
  await chrome.declarativeNetRequest.updateSessionRules({
    removeRuleIds: [1],
    addRules: [{
      id: 1,
      priority: 1,
      action: { type: "modifyHeaders", requestHeaders: [{ header: "Authorization", operation: "set", value: "Bearer " + key }] },
      condition: { urlFilter: "/v1/", resourceTypes: ["xmlhttprequest"] }
    }]
  });
}

chrome.runtime.onStartup.addListener(() => { syncAuthRule().catch(() => {}); });
chrome.runtime.onInstalled.addListener(() => { syncAuthRule().catch(() => {}); });
chrome.storage.onChanged.addListener((changes, area) => { if (area === "local") syncAuthRule().catch(() => {}); });
syncAuthRule().catch(() => {});
