#!/usr/bin/env bash
# Stages the site into ./dist for Cloudflare (same file set as the GitHub Pages deploy).
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf dist && mkdir dist
tar --exclude=./.git --exclude=./.github --exclude=./dist --exclude=./_site --exclude=./docs --exclude=./tests --exclude=./scripts --exclude=./cloudflare --exclude=./node_modules --exclude=./README.md --exclude=./wrangler.jsonc --exclude=./.gitignore -cf - . | tar -xf - -C dist
cp cloudflare/_headers dist/_headers
echo "dist ready: $(find dist -type f | wc -l) files"
