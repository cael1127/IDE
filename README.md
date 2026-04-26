# Polyglot IDE (Tauri Desktop)

Desktop Polyglot IDE built with React + Vite (frontend) and Tauri (desktop host).

## Requirements

- Node.js 20+
- Rust toolchain (stable)
- Windows WebView2 runtime
- Microsoft C++ build tools (for Rust crates on Windows)

## Development

- Run web app only: `npm run dev`
- Run desktop app (Tauri): `npm run tauri:dev`

## Build

- Frontend build: `npm run build`
- Desktop installer build: `npm run tauri:build`
- Portable test executable + launch script: `npm run tauri:portable`

Tauri build artifacts are generated under `src-tauri/target/release/bundle/` (including installer output such as `nsis` and `msi`).
Quick-run test artifacts are copied to `release/`:
- `PolyglotIDE-portable.exe`
- `Run-PolyglotIDE.bat`
- installer copies (`.exe` and `.msi`) when available
