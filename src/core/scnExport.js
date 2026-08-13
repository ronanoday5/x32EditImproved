/* ==========================================================================
   X32 .scn SCENE TEXT BUILDER
   Pure functions: mixerState → console-compatible SCN text
   ========================================================================== */

const COLORS = ['OFF', 'RD', 'GN', 'YE', 'BL', 'MG', 'CY', 'WH', 'OFFi', 'RDi', 'GNi', 'YEi', 'BLi', 'MGi', 'CYi', 'WHi'];

export function toSCNRouting(routingStr) {
  if (!routingStr) return '';
  return String(routingStr)
    .replace(/LOCAL/g, 'AN')
    .replace(/AES-A/g, 'A')
    .replace(/AES-B/g, 'B');
}

export function fromSCNRouting(routingStr) {
  if (!routingStr) return '';
  if (routingStr.startsWith('AN')) return routingStr.replace('AN', 'LOCAL');
  if (routingStr.startsWith('A') && !routingStr.startsWith('AUX') && !routingStr.startsWith('AES')) {
    return routingStr.replace('A', 'AES-A');
  }
  if (routingStr.startsWith('B') && !routingStr.startsWith('BUS')) {
    return routingStr.replace('B', 'AES-B');
  }
  return routingStr;
}

export function linToDbStr(val) {
  if (val == null || val <= 0) return '-oo';
  let db;
  if (val < 0.25) db = -60 + (val / 0.25) * 30;
  else if (val < 0.5) db = -30 + ((val - 0.25) / 0.25) * 15;
  else if (val < 0.75) db = -15 + ((val - 0.5) / 0.25) * 15;
  else db = ((val - 0.75) / 0.25) * 10;
  if (Object.is(db, -0) || Math.abs(db) < 0.05) return '+0.0';
  const s = db.toFixed(1);
  if (s === '-0.0' || s === '0.0') return '+0.0';
  return db > 0 ? `+${s}` : s;
}

export function dbStrToLin(str) {
  if (str === '-oo') return 0.0;
  const db = parseFloat(str);
  if (isNaN(db) || db <= -60) return 0.0;
  if (db < -30) return ((db + 60) / 30) * 0.25;
  if (db < -15) return 0.25 + ((db + 30) / 15) * 0.25;
  if (db < 0) return 0.5 + ((db + 15) / 15) * 0.25;
  return 0.75 + (db / 10) * 0.25;
}

export function formatFreq(f) {
  const n = Number(f) || 0;
  if (n >= 1000) return (n / 1000).toFixed(2).replace('.', 'k');
  return n.toFixed(1);
}

export function parseFreq(str) {
  if (String(str).includes('k')) {
    return parseFloat(String(str).replace('k', '.')) * 1000;
  }
  return parseFloat(str);
}

export function onOff(v) {
  return v ? 'ON' : 'OFF';
}

export function signedDb(n, digits = 2) {
  const v = Number(n) || 0;
  if (Object.is(v, -0) || Math.abs(v) < Math.pow(10, -digits) / 2) {
    return `+${(0).toFixed(digits)}`;
  }
  const s = v.toFixed(digits);
  return v > 0 ? `+${s}` : s;
}

export function escapeScnName(name) {
  return String(name ?? '').replace(/"/g, '').slice(0, 12);
}

export function eqTypeToScn(type) {
  switch (String(type || '').toLowerCase()) {
    case 'hpf':
    case 'lcut':
      return 'LCut';
    case 'lpf':
    case 'hcut':
      return 'HCut';
    case 'low_shelf':
    case 'lshv':
    case 'lowshelf':
      return 'LShv';
    case 'hpf_shelf':
    case 'high_shelf':
    case 'hshv':
    case 'highshelf':
      return 'HShv';
    case 'veq':
      return 'VEQ';
    case 'peq':
    default:
      return 'PEQ';
  }
}

export function scnEqTypeToApp(type) {
  switch (String(type || '')) {
    case 'LCut': return 'hpf';
    case 'HCut': return 'lpf';
    case 'LShv': return 'low_shelf';
    case 'HShv': return 'hpf_shelf';
    case 'VEQ': return 'veq';
    default: return 'peq';
  }
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function pad3(n) {
  return String(n).padStart(3, '0');
}

function colorToken(idx) {
  return COLORS[idx] || 'OFF';
}

function binaryMask(value, width) {
  const v = (Number(value) || 0) & ((1 << width) - 1);
  return v.toString(2).padStart(width, '0');
}

/** App preamp.gain 0..1 ≈ -12..+60 dB */
function preampGainDb(gain01) {
  const g = Number(gain01);
  if (!Number.isFinite(g)) return 0;
  return g * 72 - 12;
}

function preampLine(ch) {
  const p = ch.preamp || {};
  const gainDb = signedDb(preampGainDb(p.gain ?? 0.4), 1);
  const hpf = Math.round(Number(p.hpfFreq) || 80);
  const slope = Number(p.hpSlope) || 24;
  return `${gainDb} ${onOff(p.invert)} ${onOff(p.phantom)} ${slope}  ${hpf}`;
}

function delayLine(ch) {
  const ms = Number(ch.preamp?.delayMs) || 0;
  if (ms > 0) return `ON   ${ms.toFixed(1)}`;
  return 'OFF   0.3';
}

function gateLine(ch) {
  const g = ch.gate || {};
  const mode = (g.mode || 'GATE').toUpperCase() === 'EXP4' ? 'EXP4' : 'GATE';
  return `${onOff(g.on)} ${mode} ${signedDb(g.thresh ?? -40, 1)} ${Math.abs(Number(g.range) || 60).toFixed(1)} ${Math.round(g.attack || 10)}  ${Math.round(g.hold || 20)}  ${Math.round(g.release || 100)} ${Math.round(g.keysrc || 0)}`;
}

function gateFilterLine(ch) {
  const g = ch.gate || {};
  return `${onOff(g.filterOn)} 3.0 ${formatFreq(g.filterFreq || 120)}`;
}

function dynLine(ch, domain = 'comp') {
  const c = ch[domain] || ch.comp || {};
  const det = (c.det || 'PEAK').toUpperCase() === 'RMS' ? 'RMS' : 'PEAK';
  const env = (c.env || 'LIN').toUpperCase() === 'LOG' ? 'LOG' : 'LIN';
  const pos = (c.pos || 'POST').toUpperCase() === 'PRE' ? 'PRE' : 'POST';
  return `${onOff(c.on)} COMP ${det} ${env} ${signedDb(c.thresh ?? -20, 1)} ${(Number(c.ratio) || 4).toFixed(1)} ${Math.round(c.knee || 0)} ${(Number(c.attack) || 10).toFixed(2)} ${Math.round(c.hold || 0)} ${(Number(c.release) || 100) / 1000}  ${Math.round((Number(c.gain) || 0) * 100)} ${pos} ${Math.round(c.keysrc || 0)} ${Math.round(c.mix ?? 100)} ${c.auto === 'ON' || c.auto === true ? 'ON' : 'OFF'}`;
}

function dynFilterLine(ch) {
  const c = ch.comp || {};
  return `${onOff(c.filterOn)} 3.0 ${formatFreq(c.filterFreq || 120)}`;
}

function insertLine(ch) {
  const ins = ch.insert || {};
  const pos = (ins.pos === 'PRE' || ins.pos === 0) ? 'PRE' : 'POST';
  return `${onOff(ins.on)} ${pos} OFF`;
}

function panStr(pan) {
  const p = Math.max(-100, Math.min(100, Math.round(Number(pan) || 0)));
  if (p === 0) return '+0';
  return p > 0 ? `+${p}` : String(p);
}

function mixMainLine(ch) {
  const fader = linToDbStr(ch.fader ?? 0);
  const st = onOff(ch.mainSt !== false);
  const mono = onOff(!!ch.mainM);
  return `${onOff(!ch.mute)}  ${fader} ${st} ${panStr(ch.pan)} ${mono}   -oo`;
}

function grpLine(ch) {
  const dca = binaryMask(ch.dcaMask || 0, 8);
  const mg = binaryMask(ch.mgMask || 0, 6);
  return `%${dca} %${mg}`;
}

function eqBandLine(band, fallbackType = 'PEQ') {
  const type = eqTypeToScn(band?.type || fallbackType);
  const freq = formatFreq(band?.freq || 100);
  const gain = signedDb(band?.gain || 0, 2);
  const q = (Number(band?.q) || 2.0).toFixed(1);
  return `${type} ${freq} ${gain} ${q}`;
}

function writeChannelBlock(lines, ch, i) {
  const chNum = pad2(i + 1);
  const colIdx = ch.color !== undefined ? ch.color : 0;
  const icon = ch.icon === 0 ? 0 : (ch.icon || 1);
  const source = Number.isFinite(Number(ch.source)) ? Number(ch.source) : i + 1;

  lines.push(`/ch/${chNum}/config "${escapeScnName(ch.name)}" ${icon} ${colorToken(colIdx)} ${source}`);
  lines.push(`/ch/${chNum}/delay ${delayLine(ch)}`);
  lines.push(`/ch/${chNum}/preamp ${preampLine(ch)}`);
  lines.push(`/ch/${chNum}/gate ${gateLine(ch)}`);
  lines.push(`/ch/${chNum}/gate/filter ${gateFilterLine(ch)}`);
  lines.push(`/ch/${chNum}/dyn ${dynLine(ch)}`);
  lines.push(`/ch/${chNum}/dyn/filter ${dynFilterLine(ch)}`);
  lines.push(`/ch/${chNum}/insert ${insertLine(ch)}`);
  lines.push(`/ch/${chNum}/eq ${onOff(ch.eq?.on !== false)}`);

  const bands = ch.eq?.bands || [];
  for (let b = 0; b < 4; b++) {
    lines.push(`/ch/${chNum}/eq/${b + 1} ${eqBandLine(bands[b])}`);
  }

  lines.push(`/ch/${chNum}/mix ${mixMainLine(ch)}`);

  const sends = ch.sends || [];
  for (let s = 0; s < 16; s++) {
    const sDb = linToDbStr(sends[s] ?? 0);
    // Odd sends: ON level pan PREPOST; even often level-focused — keep ON level +0 POST for compatibility
    lines.push(`/ch/${chNum}/mix/${pad2(s + 1)} ON   ${sDb} +0 POST`);
  }

  lines.push(`/ch/${chNum}/grp ${grpLine(ch)}`);
  lines.push(`/ch/${chNum}/automix OFF -12.0`);
}

function writeBusBlock(lines, bus, i) {
  const n = pad2(i + 1);
  const colIdx = bus.color !== undefined ? bus.color : 0;
  const icon = bus.icon === 0 ? 0 : (bus.icon || 1);
  lines.push(`/bus/${n}/config "${escapeScnName(bus.name)}" ${icon} ${colorToken(colIdx)}`);
  lines.push(`/bus/${n}/dyn ${dynLine(bus)}`);
  lines.push(`/bus/${n}/dyn/filter ${dynFilterLine(bus)}`);
  lines.push(`/bus/${n}/insert ${insertLine(bus)}`);
  lines.push(`/bus/${n}/eq ${onOff(bus.eq?.on)}`);

  const bands = bus.eq?.bands || [];
  for (let b = 0; b < 6; b++) {
    lines.push(`/bus/${n}/eq/${b + 1} ${eqBandLine(bands[b])}`);
  }

  lines.push(`/bus/${n}/mix ${onOff(!bus.mute)}  ${linToDbStr(bus.fader ?? 0)} ${onOff(true)} ${panStr(bus.pan)} OFF   -oo`);
  for (let j = 1; j <= 6; j++) {
    lines.push(`/bus/${n}/mix/${pad2(j)} ON   -oo +0 POST`);
  }
  lines.push(`/bus/${n}/grp ${grpLine(bus)}`);
}

function writeMainSt(lines, mainSt) {
  const m = mainSt || {};
  lines.push(`/main/st/config "${escapeScnName(m.name || 'LR')}" 1 ${colorToken(m.color ?? 7)}`);
  lines.push(`/main/st/dyn OFF COMP PEAK LIN -26.0 3.0 2 8.00 71 0.03  538 POST 0 100 OFF`);
  lines.push(`/main/st/dyn/filter OFF 3.0 1k17`);
  lines.push(`/main/st/insert OFF POST OFF`);
  lines.push(`/main/st/eq OFF`);
  for (let j = 1; j <= 6; j++) lines.push(`/main/st/eq/${j} PEQ 100.0 +0.00 2.0`);
  // Authentic main/st/mix: mute, level, pan
  lines.push(`/main/st/mix ${onOff(!m.mute)}  ${linToDbStr(m.fader ?? 0.75)} ${panStr(m.pan || 0)}`);
  for (let j = 1; j <= 6; j++) lines.push(`/main/st/mix/${pad2(j)} ON   -oo +0 POST`);
}

function writeMainM(lines) {
  lines.push(`/main/m/config "M/C" 1 OFF`);
  lines.push(`/main/m/dyn OFF COMP PEAK LIN -26.0 3.0 2 8.00 71 0.03  538 POST 0 100 OFF`);
  lines.push(`/main/m/dyn/filter OFF 3.0 1k17`);
  lines.push(`/main/m/insert OFF POST OFF`);
  lines.push(`/main/m/eq OFF`);
  for (let j = 1; j <= 6; j++) lines.push(`/main/m/eq/${j} PEQ 100.0 +0.00 2.0`);
  lines.push(`/main/m/mix ON   -oo +0`);
  for (let j = 1; j <= 6; j++) lines.push(`/main/m/mix/${pad2(j)} ON   -oo +0 POST`);
}

/**
 * Build a full X32-compatible .scn text document from mixer state.
 * @param {object} state mixerState.getState()
 * @param {{ name?: string, notes?: string }} meta
 */
export function buildScnText(state, meta = {}) {
  const name = escapeScnName(meta.name || 'Scene');
  const notes = escapeScnName(meta.notes || '');
  const lines = [];

  lines.push(`#2.7# "${name}" "${notes}" %000000000 1`);
  lines.push(`/config/chlink OFF OFF OFF OFF OFF OFF OFF OFF OFF OFF OFF OFF OFF OFF OFF OFF`);
  lines.push(`/config/auxlink OFF OFF OFF OFF`);
  lines.push(`/config/fxlink OFF OFF OFF OFF`);
  lines.push(`/config/buslink OFF OFF OFF OFF OFF OFF OFF OFF`);
  lines.push(`/config/mtxlink OFF OFF OFF`);

  const muteFlags = [0, 1, 2, 3, 4, 5].map((i) => onOff(!!(state.muteGroups && state.muteGroups[i])));
  lines.push(`/config/mute ${muteFlags.join(' ')}`);

  lines.push(`/config/linkcfg ON ON ON ON`);
  lines.push(`/config/mono LR+M ON`);
  lines.push(`/config/solo   0.0 AUX78 0.0 PFL PFL PFL ON OFF ON -22 OFF OFF OFF   0.3 OFF OFF OFF`);
  lines.push(`/config/talk ON EXT`);
  lines.push(`/config/talk/A -12.0 OFF OFF %000000000000000001`);
  lines.push(`/config/talk/B -12.0 ON OFF %000000000010000000`);
  lines.push(`/config/osc -40.0 100.2 1k00 F1 PINK 17`);

  const r = state.routing || {};
  const inB = r.inputs || { block1: 'LOCAL1-8', block2: 'LOCAL9-16', block3: 'LOCAL17-24', block4: 'LOCAL25-32' };
  lines.push(`/config/routing/IN ${toSCNRouting(inB.block1)} ${toSCNRouting(inB.block2)} ${toSCNRouting(inB.block3)} ${toSCNRouting(inB.block4)} AUX1-4`);
  lines.push(`/config/routing/AES50A ${(r.aes50a || ['OUT1-8', 'OUT9-16', 'OUT1-8', 'OUT9-16', 'P161-8', 'P169-16']).map(toSCNRouting).join(' ')}`);
  lines.push(`/config/routing/AES50B ${(r.aes50b || ['OUT1-8', 'OUT9-16', 'OUT9-16', 'OUT9-16', 'P161-8', 'P169-16']).map(toSCNRouting).join(' ')}`);
  lines.push(`/config/routing/CARD ${(r.card || ['LOCAL1-8', 'LOCAL9-16', 'LOCAL17-24', 'LOCAL25-32']).map(toSCNRouting).join(' ')}`);
  lines.push(`/config/routing/OUT ${(r.out || ['OUT1-4', 'OUT5-8', 'OUT9-12', 'OUT13-16']).map(toSCNRouting).join(' ')}`);
  lines.push(`/config/routing/PLAY AN1-8 AN1-8 AN1-8 AN1-8 AUX1-4`);
  lines.push(`/config/routing REC`);
  lines.push(`/config/userctrl/A MG`);
  lines.push(`/config/userctrl/A/enc "X000" "X100" "X201" "X300"`);
  lines.push(`/config/userctrl/A/btn "O40" "X100" "X201" "X300" "P0051" "P0052" "P0053" "P0054"`);
  lines.push(`/config/userctrl/B GN`);
  lines.push(`/config/userctrl/B/enc "DG" "DJ" "DK" "DL"`);
  lines.push(`/config/userctrl/B/btn "P0010" "P0011" "P0012" "P0013" "P0000" "P0000" "P0000" "P0000"`);
  lines.push(`/config/userctrl/C BL`);
  lines.push(`/config/userctrl/C/enc "" "-" "-" "-"`);
  lines.push(`/config/userctrl/C/btn "-" "-" "-" "-" "S200" "S201" "S202" "-"`);
  lines.push(`/config/tape 0.0 0.0 ON`);
  lines.push(`/config/amixenable OFF OFF`);

  const channels = state.channels || [];
  for (let i = 0; i < 32; i++) {
    writeChannelBlock(lines, channels[i] || { name: `CH${pad2(i + 1)}`, source: i + 1 }, i);
  }

  for (let i = 1; i <= 8; i++) {
    const n = pad2(i);
    lines.push(`/auxin/${n}/config "" 1 OFF ${i}`);
    lines.push(`/auxin/${n}/preamp +0.0 OFF OFF 24  79`);
    lines.push(`/auxin/${n}/eq OFF`);
    for (let j = 1; j <= 4; j++) lines.push(`/auxin/${n}/eq/${j} PEQ 100.0 +0.00 2.0`);
    lines.push(`/auxin/${n}/mix ON   -oo ON +0 OFF   -oo`);
    for (let j = 1; j <= 16; j++) lines.push(`/auxin/${n}/mix/${pad2(j)} ON   -oo +0 POST`);
    lines.push(`/auxin/${n}/grp %00000000 %000000`);
  }

  for (let i = 1; i <= 8; i++) {
    const n = pad2(i);
    lines.push(`/fxrtn/${n}/config "" 1 OFF`);
    lines.push(`/fxrtn/${n}/eq OFF`);
    for (let j = 1; j <= 4; j++) lines.push(`/fxrtn/${n}/eq/${j} PEQ 100.0 +0.00 2.0`);
    lines.push(`/fxrtn/${n}/mix ON   -oo ON +0 OFF   -oo`);
    for (let j = 1; j <= 16; j++) lines.push(`/fxrtn/${n}/mix/${pad2(j)} ON   -oo +0 POST`);
    lines.push(`/fxrtn/${n}/grp %00000000 %000000`);
  }

  const busses = state.busses || [];
  for (let i = 0; i < 16; i++) {
    writeBusBlock(lines, busses[i] || { name: `B${pad2(i + 1)}` }, i);
  }

  for (let i = 1; i <= 6; i++) {
    const n = pad2(i);
    lines.push(`/mtx/${n}/config "" 1 OFF`);
    lines.push(`/mtx/${n}/preamp +0.0 OFF OFF`);
    lines.push(`/mtx/${n}/dyn OFF COMP PEAK LIN -26.0 3.0 2 8.00 71 0.03  538 POST 0 100 OFF`);
    lines.push(`/mtx/${n}/dyn/filter OFF 3.0 1k17`);
    lines.push(`/mtx/${n}/insert OFF POST OFF`);
    lines.push(`/mtx/${n}/eq OFF`);
    for (let j = 1; j <= 6; j++) lines.push(`/mtx/${n}/eq/${j} PEQ 100.0 +0.00 2.0`);
    lines.push(`/mtx/${n}/mix ON   -oo +0`);
  }

  writeMainSt(lines, state.mainSt);
  writeMainM(lines);

  const dcas = state.dcas || [];
  for (let i = 0; i < 8; i++) {
    const dca = dcas[i] || { name: `DCA${i + 1}`, fader: 0.75 };
    const colIdx = dca.color !== undefined ? dca.color : 0;
    const icon = dca.icon === 0 ? 0 : (dca.icon || 1);
    lines.push(`/dca/${i + 1} ${onOff(!dca.mute)} ${linToDbStr(dca.fader ?? 0.75)}`);
    lines.push(`/dca/${i + 1}/config "${escapeScnName(dca.name || `DCA${i + 1}`)}" ${icon} ${colorToken(colIdx)}`);
  }

  for (let i = 1; i <= 8; i++) {
    lines.push(`/fx/${i} HALL`);
    lines.push(`/fx/${i}/source INS INS`);
    lines.push(`/fx/${i}/par 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0`);
  }

  // Output assignments — authentic short form
  for (let i = 1; i <= 16; i++) {
    lines.push(`/outputs/main/${pad2(i)} ${i} PRE OFF`);
  }
  for (let i = 1; i <= 6; i++) {
    lines.push(`/outputs/aux/${pad2(i)} ${i} OFF`);
  }
  for (let i = 1; i <= 16; i++) {
    lines.push(`/outputs/p16/${pad2(i)} ${i} OFF`);
  }
  lines.push(`/outputs/aes/01 1 OFF`);
  lines.push(`/outputs/aes/02 2 OFF`);
  lines.push(`/outputs/rec/01 1`);
  lines.push(`/outputs/rec/02 2`);

  // Headamps: map first 32 from channel preamps when available
  for (let i = 0; i < 128; i++) {
    const ch = i < 32 ? channels[i] : null;
    if (ch?.preamp) {
      lines.push(`/headamp/${pad3(i)} ${signedDb(preampGainDb(ch.preamp.gain ?? 0.4), 1)} ${onOff(ch.preamp.phantom)}`);
    } else {
      lines.push(`/headamp/${pad3(i)} +0.0 OFF`);
    }
  }

  // No app-only #ROUTING_MATRIX_JSON# trailers in console export
  return `${lines.join('\n')}\n`;
}

/**
 * Structural validation for console-loadable SCN text.
 */
export function validateScnStructure(text) {
  const errors = [];
  if (!text || typeof text !== 'string') {
    return { ok: false, errors: ['Empty or non-text SCN content'] };
  }

  const rawLines = text.split(/\r?\n/);
  const lines = rawLines.map((l) => l.trim()).filter((l) => l.length > 0);
  if (!lines.length) {
    return { ok: false, errors: ['File is empty'] };
  }

  if (!lines[0].startsWith('#2.7#') && !lines[0].startsWith('#2.1#') && !lines[0].startsWith('#2.0#')) {
    errors.push('Missing X32 scene header (#2.7# / #2.1# / #2.0#)');
  }

  // Count unique strip roots rather than every subline
  const uniqueRoots = (re) => {
    const set = new Set();
    for (const l of lines) {
      const m = l.match(re);
      if (m) set.add(m[1]);
    }
    return set.size;
  };

  const chCount = uniqueRoots(/^\/ch\/(\d{2})\//);
  if (chCount < 32) errors.push(`Expected 32 channels, found ${chCount}`);

  const auxCount = uniqueRoots(/^\/auxin\/(\d{2})\//);
  if (auxCount < 8) errors.push(`Expected 8 auxin, found ${auxCount}`);

  const fxrtnCount = uniqueRoots(/^\/fxrtn\/(\d{2})\//);
  if (fxrtnCount < 8) errors.push(`Expected 8 fxrtn, found ${fxrtnCount}`);

  const busCount = uniqueRoots(/^\/bus\/(\d{2})\//);
  if (busCount < 16) errors.push(`Expected 16 buses, found ${busCount}`);

  const mtxCount = uniqueRoots(/^\/mtx\/(\d{2})\b/);
  if (mtxCount < 6) errors.push(`Expected 6 mtx, found ${mtxCount}`);

  if (!lines.some((l) => l.startsWith('/main/st/'))) errors.push('Missing /main/st section');
  if (!lines.some((l) => l.startsWith('/main/m/'))) errors.push('Missing /main/m section');

  const dcaCount = uniqueRoots(/^\/dca\/(\d)\b/);
  if (dcaCount < 8) errors.push(`Expected 8 DCAs, found ${dcaCount}`);

  const fxCount = uniqueRoots(/^\/fx\/(\d)\b/);
  if (fxCount < 8) errors.push(`Expected 8 FX, found ${fxCount}`);

  const headCount = uniqueRoots(/^\/headamp\/(\d{3})\b/);
  if (headCount < 128) errors.push(`Expected 128 headamps, found ${headCount}`);

  const muteLine = lines.find((l) => l.startsWith('/config/mute'));
  if (!muteLine) {
    errors.push('Missing /config/mute');
  } else {
    const tokens = muteLine.split(/\s+/).slice(1);
    if (tokens.length < 6) errors.push(`/config/mute expects 6 tokens, found ${tokens.length}`);
  }

  if (lines.some((l) => l.startsWith('#ROUTING_MATRIX_JSON#') || l.startsWith('#OUTPUT_MATRIX_JSON#'))) {
    errors.push('Contains app-only routing JSON trailers (not valid for X32 console load)');
  }

  if (!lines.some((l) => l.startsWith('/config/routing/IN'))) {
    errors.push('Missing /config/routing/IN');
  }

  if (!lines.some((l) => l.startsWith('/outputs/'))) {
    errors.push('Missing /outputs/ section');
  }

  return { ok: errors.length === 0, errors, lineCount: lines.length };
}
