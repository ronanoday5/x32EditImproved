# AGENTS.md

## Cursor Cloud specific instructions

This repo is a single **Electron desktop application** ("X32 Edit Improved"), a remote-control UI for the Behringer X32 digital mixer. The renderer entrypoint `src/main.js` is bundled by `esbuild` into `src/bundle.js`, loaded by `index.html`; the Electron main process is `electron/main.js`.

### Running the app (development)
- Run in dev mode with: `DISPLAY=:1 npm run dev` (or `DISPLAY=:1 npm start`). A virtual X display is available at `:1`, so the Electron window renders on the Cloud desktop and is visible via computer-use.
- `npm run dev` / `npm start` automatically run the `bundle` (esbuild) step first, so you do not need a separate build step to run the app.
- The app boots into an **offline "Virtual Simulator"** — no real X32 hardware or network device is required to exercise the UI (faders, mute, meters, routing, scenes, etc.). Look for `✅ X32 Edit Improved — Boot Complete. Virtual Simulator Active.` in the logs to confirm a healthy start.
- Run it under a long-lived tmux session so the window stays alive for interactive testing.

### Non-obvious caveats
- The GPU / `shared_image_interface_proxy` / `StagingBuffer's SharedImage failed` errors in the logs are harmless software-rendering noise in this headless-GPU environment; the app still renders and works.
- The `postinstall` gatekeeper patch (`scripts/patch-electron-gatekeeper.js`) is macOS-only and safely no-ops on Linux (prints "Electron app not found, skipping").
- The `build`, `build:x64`, and `build:universal` scripts (and `scripts/build-clean.js`) are **macOS-only**: they invoke `electron-builder --mac` and copy the app into `/Applications`. They will not work on the Linux Cloud VM. Use `npm run dev` for development instead.
- There are **no lint scripts and no automated test suites** configured in this project. Verify changes by running the app and interacting with the UI.
