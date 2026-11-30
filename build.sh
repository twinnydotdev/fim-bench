#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")" && mkdir -p build
node_modules/.bin/esbuild src/entry.ts --bundle --platform=node --format=cjs --alias:vscode=./src/vscode-shim.cjs --external:web-tree-sitter --external:better-sqlite3 --external:'*.node' --loader:.wasm=empty --log-level=error --outfile=build/twinny.cjs
