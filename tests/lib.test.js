const test = require("node:test");
const assert = require("node:assert/strict");
const { apiBase, stripThinking, createSSEParser, parseBlockingJSON } = require("../lib.js");

test("apiBase normalizes the Dify host", () => {
  assert.equal(apiBase("https://api.dify.ai"), "https://api.dify.ai/v1");
  assert.equal(apiBase("https://api.dify.ai/v1/"), "https://api.dify.ai/v1");
  assert.equal(apiBase("http://192.168.0.100/v1"), "http://192.168.0.100/v1");
});

test("stripThinking removes reasoning blocks but keeps normal markup", () => {
  assert.equal(stripThinking(" <think>secret</think>Hello <b>world</b> "), "Hello <b>world</b>");
  assert.equal(stripThinking("<reasoning>a</reasoning><thought>b</thought>Answer"), "Answer");
});

test("SSE parser handles split chunks and ignores agent thoughts", () => {
  const seen = [];
  const p = createSSEParser((state) => seen.push(state.answer));
  p.feed('data: {"event":"message","answer":"Hel","conversation_id":"c1"}\n');
  p.feed('data: {"event":"agent_thought","thought":"hidden"}\nda');
  p.feed('ta: {"event":"agent_message","answer":"lo"}\n');
  assert.equal(p.answer, "Hello");
  assert.equal(p.conv, "c1");
  assert.equal(seen.length, 3);
});

test("SSE parser buffers incomplete lines and captures error events", () => {
  const p = createSSEParser();
  p.feed('data: {"event":"message","answer":"A"}');
  assert.equal(p.answer, "");
  p.feed('\ndata: {"event":"error","message":"boom"}\n');
  assert.equal(p.answer, "A");
  assert.equal(p.error, "boom");
});

test("SSE parser skips malformed JSON events", () => {
  const p = createSSEParser();
  p.feed('data: {bad}\ndata: {"answer":"ok"}\n');
  assert.equal(p.answer, "ok");
});

test("parseBlockingJSON parses answers and errors", () => {
  assert.deepEqual(parseBlockingJSON('{"answer":"Hi","conversation_id":"c"}'), {
    answer: "Hi",
    conv: "c",
    error: null
  });
  assert.equal(parseBlockingJSON('{"error":{"message":"bad"}}').error, "bad");
  assert.equal(parseBlockingJSON("data: {not json}"), null);
});
