#!/bin/bash
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"
export PATH="/Users/krzysztofjarzyna/.gemini/antigravity/scratch/.node/bin:/usr/local/bin:/opt/homebrew/bin:$PATH"
cd "$DIR"

if [ ! -d ".next" ]; then
  echo "Budowanie aplikacji KryptoRadar PL..."
  npm run build
fi

echo "Uruchamiam KryptoRadar PL pod adresem http://127.0.0.1:3456 ..."
(sleep 2 && open "http://127.0.0.1:3456") &
exec npm start
