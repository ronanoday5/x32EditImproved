const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const plistPath = path.join(__dirname, '..', 'node_modules', 'electron', 'dist', 'Electron.app', 'Contents', 'Info.plist');
const appPath = path.join(__dirname, '..', 'node_modules', 'electron', 'dist', 'Electron.app');

if (!fs.existsSync(plistPath)) {
  console.log('⚠️ Electron app not found, skipping Gatekeeper patch.');
  process.exit(0);
}

try {
  console.log('🛠️ Patching Electron binary to prevent macOS Malware Block...');

  // 1. Remove quarantine extended attributes recursively
  try {
    execSync(`xattr -cr "${appPath}"`, { stdio: 'ignore' });
  } catch (e) {}

  // 2. Read and modify Info.plist to change bundle identifier and name
  let plistContent = fs.readFileSync(plistPath, 'utf8');
  plistContent = plistContent.replace(/<string>com\.github\.Electron<\/string>/g, '<string>com.x32editimproved.dev</string>');
  plistContent = plistContent.replace(/<string>Electron<\/string>/g, '<string>X32 Edit Improved Dev</string>');
  fs.writeFileSync(plistPath, plistContent, 'utf8');

  // 3. Re-sign the app deeply with ad-hoc signature
  try {
    execSync(`codesign --force --deep -s - "${appPath}"`, { stdio: 'ignore' });
  } catch (e) {}

  console.log('✅ Electron successfully patched and ad-hoc signed!');
} catch (err) {
  console.warn('⚠️ Could not patch Electron:', err.message);
}
