# Dify Quick Access

A Manifest V3 Chrome extension that sends **selected text** or an **area screenshot** from any page to a [Dify](https://dify.ai) app and shows the answer in a floating glass panel.

- ✂️ Selection / 📸 area screenshot as sources
- Streaming (SSE) with automatic `blocking → streaming` fallback (Agent apps don't support blocking)
- Reasoning blocks (`//`) stripped from the answer
- Per-dialog history with persisted `conversation_id`
- i18n: Russian / English (🌐 toggle, auto-detected)
- Settings import / export (JSON)
- `Authorization` header injected via `declarativeNetRequest`, so it survives browsers that strip it from `fetch`/XHR
- No credentials bundled — you provide host + API key

## Install

1. Clone or download this repo.
2. Open `chrome://extensions`, enable **Developer mode**.
3. **Load unpacked** → select this folder.

## Configure

Click the toolbar icon → ⚙ and set:

| Field | Meaning |
|---|---|
| Host | Dify API base, e.g. `http://192.168.0.100/v1` |
| API key | App key, e.g. `app-…` |
| Mode | `streaming` (default) or `blocking` |
| user | Stable user id for Dify |

Or import a JSON file (see `settings.example.json`):

```json
{
  "host": "http://192.168.0.100/v1",
  "apiKey": "app-your-key-here",
  "responseMode": "streaming",
  "userId": "you"
}
```

Export writes the same shape to `dify-quick-access-settings.json`.

## Usage

- Click the icon to toggle the panel.
- ✂️ sends the current text selection; 📸 lets you drag an area, uploads it via `/files/upload` and attaches it to the message.
- 🕘 lists dialogs; clicking one resumes its conversation. «New dialog» resets.

## Privacy

All data stays in `chrome.storage` on your machine. No telemetry, no third-party calls except your Dify host.

## License

MIT — see [LICENSE](LICENSE).
