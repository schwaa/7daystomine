#!/usr/bin/env bash
set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CF_BASE="$HOME/Documents/curseforge/minecraft/Instances"
INSTANCE_DIR="${1:-$CF_BASE/7DaysToMine}"

if [ ! -d "$INSTANCE_DIR" ]; then
  echo "Error: Instance folder not found at: $INSTANCE_DIR"
  echo "Usage: ./sync-dev.sh [\"/path/to/instance\"]"
  exit 1
fi

echo "Syncing configs and KubeJS -> $INSTANCE_DIR"
for dir in config defaultconfigs kubejs; do
  if [ -d "$REPO_DIR/$dir" ]; then
    mkdir -p "$INSTANCE_DIR/$dir"
    rsync -av "$REPO_DIR/$dir/" "$INSTANCE_DIR/$dir/"
  fi
done

# Also push defaultconfigs into existing worlds' serverconfig/ so existing saves get server-config tweaks immediately
if [ -d "$REPO_DIR/defaultconfigs" ] && [ -d "$INSTANCE_DIR/saves" ]; then
  for world in "$INSTANCE_DIR/saves"/*/; do
    [ -d "${world}serverconfig" ] && rsync -av "$REPO_DIR/defaultconfigs/" "${world}serverconfig/"
  done
fi

echo "Done. For KubeJS server_scripts/datapack changes, run /reload in-game. For TOML config changes, restart Minecraft."
