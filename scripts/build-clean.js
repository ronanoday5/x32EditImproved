const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const macAppPath = path.join(distDir, 'mac-arm64', 'X32 Edit Improved.app');
const dmgPath = path.join(distDir, 'X32 Edit Improved-1.0.0-arm64.dmg');
const sysAppPath = '/Applications/X32 Edit Improved.app';

function run(cmd, desc) {
  console.log(`\n🔹 ${desc}...`);
  execSync(cmd, { cwd: rootDir, stdio: 'inherit' });
}

try {
  // 1. Bundle JS
  run('npx esbuild src/main.js --bundle --outfile=src/bundle.js --format=iife --target=chrome120', '1. Bundling JavaScript with esbuild');

  // 2. Package with electron-builder
  if (fs.existsSync(distDir)) {
    fs.rmSync(distDir, { recursive: true, force: true });
  }
  run('CSC_IDENTITY_AUTO_DISCOVERY=false npx electron-builder --mac --arm64', '2. Building Electron App Package');

  // 3. Strip quarantine attributes from DMG
  if (fs.existsSync(dmgPath)) {
    run(`xattr -cr "${dmgPath}"`, '3. Stripping quarantine attributes from DMG');
  }

  // 4. Deploy directly to /Applications for instant zero-alert launching
  console.log('\n🔹 4. Installing directly to /Applications for zero-alert macOS launching...');
  if (fs.existsSync(sysAppPath)) {
    fs.rmSync(sysAppPath, { recursive: true, force: true });
  }
  execSync(`cp -R "${macAppPath}" "${sysAppPath}"`, { stdio: 'inherit' });
  execSync(`xattr -cr "${sysAppPath}"`, { stdio: 'inherit' });
  execSync(`codesign --force --deep -s - "${sysAppPath}"`, { stdio: 'inherit' });


  console.log('\n======================================================');
  console.log('✅ BUILD COMPLETE & INSTALLED SUCCESSFULLY!');
  console.log(`📍 Installed App: ${sysAppPath}`);
  console.log(`📍 DMG Package:   ${dmgPath}`);
  console.log('======================================================\n');
} catch (err) {
  console.error('\n❌ Build process error:', err.message);
  process.exit(1);
}
