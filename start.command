#!/bin/bash
# Doppelklick unter macOS. Terminal kennt dabei nicht immer den Ort von Node.
export PATH="$PATH:/usr/local/bin:/opt/homebrew/bin"
exec bash "$(dirname "$0")/start.sh"
