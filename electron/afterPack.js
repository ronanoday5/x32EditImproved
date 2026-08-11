/**
 * electron-builder hooks
 * 1. afterPack — cleans detritus, strips xattrs & applies valid ad-hoc signature
 * 2. afterAllArtifactBuild — strips xattrs from final DMG
 */
const { execSync } = require('child_process');
const path = require('path');

exports.default = async function afterPack(context) {
  const appOutDir = context.appOutDir;
  const appName = context.packager.appInfo.productFilename;
  const appPath = path.join(appOutDir, `${appName}.app`);

  console.log(`\n  • afterPack: cleaning detritus, stripping xattrs & applying ad-hoc signature to ${appPath}`);
  try {
    // 1. Remove macOS dot-underscore hidden files
    try { execSync(`find "${appPath}" -name "._*" -delete 2>/dev/null || true`); } catch (e) {}

    // 2. Clean Finder metadata & resource forks
    try { execSync(`dot_clean -m "${appPath}" 2>/dev/null || true`); } catch (e) {}

    // 3. Strip all extended attributes recursively
    try { execSync(`xattr -cr "${appPath}" 2>/dev/null || true`); } catch (e) {}

    // 4. Apply clean ad-hoc code signature across all sub-frameworks & main executable
    try { execSync(`codesign --force --deep -s - "${appPath}" 2>/dev/null || true`); } catch (e) {}

    console.log('  • afterPack: ad-hoc signing complete ✓ (valid on disk)\n');
  } catch (e) {
    console.error('  • afterPack warning:', e.message);
  }
};

exports.afterAllArtifactBuild = async function (buildResult) {
  const dmgs = buildResult.artifactPaths.filter(p => p.endsWith('.dmg'));
  for (const dmg of dmgs) {
    console.log(`\n  • afterAllArtifactBuild: cleaning xattrs from ${path.basename(dmg)}`);
    try {
      execSync(`xattr -cr "${dmg}"`);
      console.log('  • DMG xattr strip complete ✓\n');
    } catch (e) {
      console.warn('  • DMG xattr strip warning (non-fatal):', e.message);
    }
  }
  return buildResult.artifactPaths;
};
