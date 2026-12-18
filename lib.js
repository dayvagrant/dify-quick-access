(function (g) {
  "use strict";

  function normHost(h) { return (h || "").replace(/\/+$/, ""); }
  function apiBase(h) { const b = normHost(h); return /\/v1$/.test(b) ? b : b + "/v1"; }

  function stripThinking(s) {
    return (s || "")
      .replace(/<think>[\s\S]*?<\/think>/gi, "")
      .replace(/<reasoning>[\s\S]*?<\/reasoning>/gi, "")
      .replace(/<thought>[\s\S]*?<\/thought>/gi, "")
      .trim();
  }

  function createSSEParser(onChunk) {
    const p = { answer: "", conv: "", error: null, buf: "" };
    p.feed = (chunk) => {
      p.buf += chunk || "";
      let i;
      while ((i = p.buf.indexOf("\n")) >= 0) {
        const line = p.buf.slice(0, i).trim();
        p.buf = p.buf.slice(i + 1);
        if (!line.startsWith("data:")) continue;
        try {
          const j = JSON.parse(line.slice(5));
          if (j.conversation_id) p.conv = j.conversation_id;
          if (j.event === "error") p.error = j.message || JSON.stringify(j);
          if (j.answer && (!j.event || j.event === "message" || j.event === "agent_message")) p.answer += j.answer;
        } catch (e) { /* malformed event: skip it, keep parsing the rest */ }
      }
      if (onChunk) onChunk(p);
      return p;
    };
    return p;
  }

  function parseBlockingJSON(text) {
    if (!/^\s*\{/.test(text || "")) return null;
    try {
      const j = JSON.parse(text);
      return {
        answer: j.answer || "",
        conv: j.conversation_id || "",
        error: j.error ? (j.error.message || JSON.stringify(j.error)) : null
      };
    } catch (e) { return null; }
  }

  const api = { normHost, apiBase, stripThinking, createSSEParser, parseBlockingJSON };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else g.DQALib = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
