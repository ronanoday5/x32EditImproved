#!/bin/bash
# ============================================================
# X32 Edit Improved - Quarantine Removal Script
# Run this ONCE if macOS shows "Malware Blocked" after install.
# ============================================================

APP_PATH="/Applications/X32 Edit Improved.app"

if [ ! -d "$APP_PATH" ]; then
  echo "❌ App not found at: $APP_PATH"
  echo "   Make sure you've dragged the app from the DMG into Applications first."
  exit 1
fi

echo "🔧 Removing quarantine flags from: $APP_PATH"
xattr -rd com.apple.quarantine "$APP_PATH"
echo "✅ Done. You can now open X32 Edit Improved normally."
