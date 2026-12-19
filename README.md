# Dify Quick Access

A Manifest V3 Chrome extension that sends **selected text** or an **area screenshot** from any page to a [Dify](https://dify.ai) app and shows the answer in a floating glass panel.

## Features

- Selection and area-screenshot sources
- Streaming (SSE) with automatic `blocking → streaming` fallback for Agent apps
- Live answer rendering while the response arrives
- Reasoning blocks (`<think>`, `<reasoning>`, `<thought>`) removed from the answer
- Stop button to cancel an active request
- Per-dialog history with persisted `conversation_id`
- Russian / English UI with automatic detection
- Light and dark themes: follows the system by default, with a manual theme toggle
- Settings import / export as JSON
- Authorization header sent explicitly and reinforced through `declarativeNetRequest`
- No credentials bundled and no telemetry

## Install

1. Clone or download this repository.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select this folder.
4. Click the **Dify Quick Access** toolbar icon on a normal web page. The panel toggles on each click.

The panel cannot be injected into `chrome://` pages or the Chrome Web Store.

## Configure

Open ⚙ in the panel and set:

| Field | Meaning |
|---|---|
| Host | Dify API base, for example `https://api.dify.ai/v1` |
| API key | Dify app key, for example `app-your-key-here` |
| Mode | `streaming` (default) or `blocking` |
| user | Stable user id sent to Dify |

Settings are stored in `chrome.storage.local`, not in cloud-synced storage. Existing settings from older versions are migrated automatically.

You can also import a JSON file based on [`settings.example.json`](settings.example.json):

```json
{
  "host": "https://api.dify.ai/v1",
  "apiKey": "app-your-key-here",
  "responseMode": "streaming",
  "userId": "you"
}
```

## Usage

- **✂️ Selection** sends the current page text selection.
- **📸 Screenshot area** lets you drag a rectangle on the page. `Esc` cancels the selection. The image is uploaded through Dify `/files/upload` and attached to the message.
- **🕘 History** lists saved dialogs; selecting one restores its conversation id and transcript.
- **🌐** switches Russian / English.
- **Stop** cancels the active request.

## Privacy and permissions

- No analytics, telemetry, or third-party requests are made. Network traffic goes only to the Dify host you configure.
- API keys and dialog history are stored locally in the browser profile.
- `activeTab` and `scripting` are used to open the panel and capture the selected area.
- `<all_urls>` host access is intentional: the Dify host is user-configurable, and the extension injects the Authorization header for its `/v1/` requests. If you prefer the narrowest possible permission model, the next step is moving all HTTP requests into the service worker with optional host permissions.

## Development

There are no runtime dependencies or build step. Pure helpers in `lib.js` are covered by Node tests:

```bash
npm test
```

Or directly:

```bash
node --test tests/lib.test.js
```

## License

MIT — see [LICENSE](LICENSE).
