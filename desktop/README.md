# Lumina for Windows

A Tauri 2 window around the same frontend and backend the dev workflow runs. Nothing here is used by `npm run dev`, the
FastAPI dev server or the Vercel build.

| Part | Where | In the app |
|---|---|---|
| Window | `src-tauri/` | Shows a splash, starts both helpers, opens `http://localhost:34170/lumina`, stops them on exit |
| Frontend | `my-tutoring-app` with `LUMINA_DESKTOP=1` (Next standalone build in `.next-desktop`) | `node.exe` on port 34170 |
| Backend | `backend/`, frozen by PyInstaller (`backend/lumina-backend.spec`) | `lumina-backend.exe` on port 34180 |

Settings, keys and logs are in `%APPDATA%\com.lumina.desktop`, never in the installer. The build stops if it finds a key
from the dev settings in the bundle.

The canvas screen reads the saved canvases of this checkout (`LUMINA_CANVAS_DIR` in `frontend.env`), so moving the repo
means running the config step again with `--force`.

## First time

1. Install Rust (`rustup`, MSVC toolchain).
2. `npm run config` here copies the dev settings into the settings folder. It keeps files that exist; `-- --force`
   replaces them, for example after a key changes.
3. `npm run build` writes `src-tauri/target/release/bundle/nsis/Lumina_<version>_x64-setup.exe`.

## Updating

Double-click `Update Lumina.cmd`: it rebuilds from the code in this folder, installs over the current version and starts it.

## When it does not start

The window shows the reason. Logs: `%APPDATA%\com.lumina.desktop\logs\backend.log` and `frontend.log`, rewritten at each start.
