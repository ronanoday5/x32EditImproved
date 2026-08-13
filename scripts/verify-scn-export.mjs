#!/usr/bin/env node
/**
 * Smoke test: build SCN from mutated mixerState → validate → round-trip parse.
 * Exit non-zero on failure.
 */
import { buildSync } from 'esbuild';
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const bundlePath = path.join(__dirname, '.verify-scn-bundle.cjs');
const entryPath = path.join(__dirname, 'verify-scn-export-entry.js');

const entrySource = `
import { mixerState } from '../src/core/mixerState.js';
import { sceneManager } from '../src/core/sceneManager.js';
import { buildScnText, validateScnStructure, linToDbStr } from '../src/core/scnExport.js';

function approx(a, b, eps = 0.02) {
  return Math.abs(Number(a) - Number(b)) <= eps;
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

export function run() {
  const state = JSON.parse(JSON.stringify(mixerState.getState()));

  // Known mutations
  state.channels[0].fader = 0.85;
  state.channels[0].mute = true;
  state.channels[0].mgMask = 0b000101; // MG1 + MG3
  state.channels[0].preamp.gain = 0.55;
  state.channels[0].preamp.phantom = true;
  state.channels[0].eq.on = true;
  state.channels[0].eq.bands[0] = { type: 'hpf', freq: 120, gain: 0, q: 0.7 };
  state.channels[0].eq.bands[1] = { type: 'peq', freq: 1000, gain: 3.5, q: 1.4 };
  state.muteGroups = [true, false, true, false, false, false];
  state.busses[0].fader = 0.6;
  state.busses[0].mute = false;
  state.mainSt.fader = 0.8;
  state.dcas[0].fader = 0.7;
  state.dcas[0].name = 'Drums';
  state.routing.inputs.block1 = 'AES-A1-8';

  const text = buildScnText(state, { name: 'Verify', notes: 'test' });

  assert(text.startsWith('#2.7#'), 'Missing #2.7# header');
  assert(!text.includes('#ROUTING_MATRIX_JSON#'), 'Must not include routing JSON trailer');
  assert(!text.includes('#OUTPUT_MATRIX_JSON#'), 'Must not include output JSON trailer');

  const validation = validateScnStructure(text);
  assert(validation.ok, 'validateScnStructure failed: ' + validation.errors.join('; '));

  // Structural greps
  assert((text.match(/^\\/ch\\/\\d{2}\\/config /gm) || []).length === 32, 'Expected 32 channel configs');
  assert((text.match(/^\\/bus\\/\\d{2}\\/config /gm) || []).length === 16, 'Expected 16 bus configs');
  assert(/^\\/main\\/st\\/mix /m.test(text), 'Missing main/st/mix');
  assert((text.match(/^\\/dca\\/\\d /gm) || []).length === 8, 'Expected 8 /dca/N lines');
  assert((text.match(/^\\/dca\\/\\d\\/config /gm) || []).length === 8, 'Expected 8 /dca/N/config lines');
  assert((text.match(/^\\/headamp\\/\\d{3} /gm) || []).length === 128, 'Expected 128 headamps');

  // Spot-check live serialization tokens
  assert(text.includes('/ch/01/eq/1 LCut'), 'EQ type hpf should map to LCut');
  assert(text.includes('/ch/01/eq/2 PEQ'), 'EQ band 2 should be PEQ');
  assert(text.includes('/config/mute ON OFF ON OFF OFF OFF'), 'Mute groups not serialized');
  assert(text.includes('/ch/01/grp %'), 'Missing grp line');
  assert(/\\/ch\\/01\\/grp %\\d{8} %000101/.test(text), 'mgMask bits not in grp');
  assert(text.includes('/config/routing/IN A1-8'), 'AES-A routing should become A1-8');

  const parsed = sceneManager.parseSCNText(text);

  assert(parsed.channels[0].mute === true, 'Round-trip mute failed');
  assert(approx(parsed.channels[0].fader, 0.85), 'Round-trip fader failed: ' + parsed.channels[0].fader);
  assert(parsed.channels[0].mgMask === 0b000101, 'Round-trip mgMask failed: ' + parsed.channels[0].mgMask);
  assert(approx(parsed.channels[0].preamp.gain, 0.55, 0.05), 'Round-trip preamp.gain failed: ' + parsed.channels[0].preamp.gain);
  assert(parsed.channels[0].preamp.phantom === true, 'Round-trip phantom failed');
  assert(parsed.channels[0].eq.bands[0].type === 'hpf', 'Round-trip EQ type failed: ' + parsed.channels[0].eq.bands[0].type);
  assert(approx(parsed.channels[0].eq.bands[1].gain, 3.5, 0.1), 'Round-trip EQ gain failed');
  assert(parsed.muteGroups[0] === true && parsed.muteGroups[2] === true, 'Round-trip muteGroups failed');
  assert(approx(parsed.busses[0].fader, 0.6, 0.05), 'Round-trip bus fader failed: ' + parsed.busses[0].fader);
  assert(approx(parsed.mainSt.fader, 0.8, 0.05), 'Round-trip main fader failed');
  assert(parsed.dcas[0].name === 'Drums', 'Round-trip DCA name failed');
  assert(parsed.routing.inputs.block1 === 'AES-A1-8', 'Round-trip routing failed: ' + parsed.routing.inputs.block1);

  // Fail-closed: JSON trailers must invalidate
  const bad = text + '#ROUTING_MATRIX_JSON# {}\\n';
  const badVal = validateScnStructure(bad);
  assert(!badVal.ok, 'Validator should reject JSON trailers');

  console.log('verify-scn-export: OK');
  console.log('  lines≈', text.split(/\\n/).filter(Boolean).length);
  console.log('  sample fader token', linToDbStr(0.85));
  return true;
}
`;

fs.writeFileSync(entryPath, entrySource);

try {
  buildSync({
    entryPoints: [entryPath],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    outfile: bundlePath,
    logLevel: 'silent'
  });

  const require = createRequire(import.meta.url);
  const { run } = require('./.verify-scn-bundle.cjs');
  run();
  process.exit(0);
} catch (err) {
  console.error('verify-scn-export: FAIL');
  console.error(err && err.message ? err.message : err);
  process.exit(1);
} finally {
  try { fs.unlinkSync(entryPath); } catch (_) { /* ignore */ }
  try { fs.unlinkSync(bundlePath); } catch (_) { /* ignore */ }
}
