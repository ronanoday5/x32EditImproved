import { mixerState } from './mixerState.js';
import {
  buildScnText,
  validateScnStructure,
  toSCNRouting,
  fromSCNRouting,
  linToDbStr,
  dbStrToLin,
  formatFreq,
  parseFreq,
  eqTypeToScn,
  scnEqTypeToApp,
  escapeScnName
} from './scnExport.js';
import { FileParser } from './fileParser.js';

const COLORS = ['OFF', 'RD', 'GN', 'YE', 'BL', 'MG', 'CY', 'WH', 'OFFi', 'RDi', 'GNi', 'YEi', 'BLi', 'MGi', 'CYi', 'WHi'];

class SceneManager {
  constructor() {
    this.storageKey = 'x32_scenes';
  }

  getScenes() {
    try {
      if (typeof localStorage === 'undefined') return Array(100).fill(null);
      const scenes = localStorage.getItem(this.storageKey);
      return scenes ? JSON.parse(scenes) : Array(100).fill(null);
    } catch (e) {
      return Array(100).fill(null);
    }
  }

  saveScenes(scenes) {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(this.storageKey, JSON.stringify(scenes));
  }

  saveScene(idx, name) {
    const scenes = this.getScenes();
    if (idx >= 0 && idx < 100) {
      scenes[idx] = {
        name: name || `Scene ${String(idx).padStart(2, '0')}`,
        state: JSON.parse(JSON.stringify(mixerState.getState()))
      };
      this.saveScenes(scenes);
    }
  }

  loadScene(idx) {
    const scenes = this.getScenes();
    const scene = scenes[idx];
    if (scene && scene.state) {
      mixerState.updateState(scene.state);
    }
  }

  getSceneList() {
    return this.getScenes().map((s, i) => ({
      index: i,
      id: String(i).padStart(2, '0'),
      name: s ? s.name : ''
    }));
  }

  /**
   * Build SCN text from live mixer state + optional slot name.
   */
  buildScnText(idx = 0, options = {}) {
    const state = options.state || mixerState.getState();
    const scene = this.getScenes()[idx] || {};
    const name = options.name || scene.name || `Scene_${String(idx).padStart(2, '0')}`;
    return buildScnText(state, { name, notes: options.notes || '' });
  }

  /**
   * Export native Behringer X32 .scn file format.
   * @param {number} idx scene slot index (for name)
   * @param {{ download?: boolean, state?: object, name?: string }} options
   */
  exportToSCN(idx, options = {}) {
    const download = options.download !== false;
    const scene = this.getScenes()[idx] || { name: `Scene_${String(idx).padStart(2, '0')}` };
    const scnText = this.buildScnText(idx, options);

    const validation = validateScnStructure(scnText);
    if (!validation.ok) {
      const err = new Error(`SCN validation failed: ${validation.errors.join('; ')}`);
      err.validation = validation;
      throw err;
    }

    if (download) {
      this._downloadBlob(scnText, scene.name || options.name || 'scene');
    }
    return scnText;
  }

  _downloadBlob(scnText, rawName) {
    const blob = new Blob([scnText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${String(rawName || 'scene').replace(/[^a-zA-Z0-9_-]/g, '_')}.scn`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /**
   * Export current mixer state as .scn via Electron dialog when available, else Blob download.
   * Fails closed if structural validation fails.
   */
  async exportCurrentScene(idx = 0) {
    const scenes = this.getScenes();
    const scene = scenes[idx] || { name: `Scene_${String(idx).padStart(2, '0')}` };
    let text;
    try {
      text = this.buildScnText(idx);
    } catch (err) {
      console.error('SCN build failed:', err);
      throw err;
    }

    const validation = validateScnStructure(text);
    if (!validation.ok) {
      const message = `SCN validation failed: ${validation.errors.join('; ')}`;
      console.error(message, validation.errors);
      throw new Error(message);
    }

    const defaultPath = `${String(scene.name || 'scene').replace(/[^a-zA-Z0-9_-]/g, '_')}.scn`;

    if (typeof window !== 'undefined' && window.electronAPI?.saveSceneText) {
      const result = await window.electronAPI.saveSceneText({
        defaultPath,
        content: text
      });
      if (result?.canceled) return { ok: false, canceled: true };
      if (!result?.ok) throw new Error(result?.error || 'Failed to write scene file');
      return { ok: true, path: result.path, validation };
    }

    this._downloadBlob(text, scene.name || 'scene');
    return { ok: true, validation };
  }

  async importSceneFromDialog() {
    if (typeof window !== 'undefined' && window.electronAPI?.openSceneText) {
      const result = await window.electronAPI.openSceneText();
      if (result?.canceled) return { ok: false, canceled: true };
      if (!result?.ok) return { ok: false, error: result?.error || 'Open failed' };
      return this.importFromSCNFile(result.text);
    }

    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.scn,text/plain';
      input.onchange = async () => {
        const file = input.files?.[0];
        if (!file) {
          resolve({ ok: false, canceled: true });
          return;
        }
        try {
          const text = await file.text();
          resolve(this.importFromSCNFile(text));
        } catch (e) {
          resolve({ ok: false, error: e.message });
        }
      };
      input.click();
    });
  }

  /**
   * Parse native Behringer X32 .scn file text into a mixer state patch.
   */
  parseSCNText(scnText) {
    const lines = String(scnText || '').split(/\r?\n/);
    const newState = JSON.parse(JSON.stringify(mixerState.getState()));
    if (!Array.isArray(newState.muteGroups)) {
      newState.muteGroups = [false, false, false, false, false, false];
    }
    if (!newState.routing) {
      newState.routing = {
        inputs: { block1: 'LOCAL1-8', block2: 'LOCAL9-16', block3: 'LOCAL17-24', block4: 'LOCAL25-32' },
        aes50a: ['OUT1-8', 'OUT9-16', 'OUT1-8', 'OUT9-16', 'P161-8', 'P169-16'],
        aes50b: ['OUT1-8', 'OUT9-16', 'OUT9-16', 'OUT9-16', 'P161-8', 'P169-16'],
        card: ['LOCAL1-8', 'LOCAL9-16', 'LOCAL17-24', 'LOCAL25-32'],
        out: ['OUT1-4', 'OUT5-8', 'OUT9-12', 'OUT13-16'],
        matrix: Array(128).fill(null).map(() => Array(32).fill(false)),
        hardwarePorts: {
          localOut: ['OUT1-4', 'OUT5-8', 'OUT9-12', 'OUT13-16'],
          aes50aOut: ['OUT1-8', 'OUT9-16', 'P161-8', 'P169-16'],
          aes50bOut: ['OUT1-8', 'OUT9-16', 'P161-8', 'P169-16'],
          cardOut: ['LOCAL1-8', 'LOCAL9-16', 'LOCAL17-24', 'LOCAL25-32']
        }
      };
    }

    lines.forEach((raw) => {
      const line = raw.trim();
      if (!line) return;

      if (line.startsWith('/config/mute')) {
        const parts = line.split(/\s+/).slice(1);
        for (let i = 0; i < 6; i++) {
          if (parts[i] !== undefined) newState.muteGroups[i] = parts[i] === 'ON';
        }
      } else if (line.startsWith('/config/routing/IN')) {
        const parts = line.split(/\s+/);
        if (parts.length >= 5) {
          newState.routing.inputs = {
            block1: fromSCNRouting(parts[1]),
            block2: fromSCNRouting(parts[2]),
            block3: fromSCNRouting(parts[3]),
            block4: fromSCNRouting(parts[4])
          };
        }
      } else if (line.startsWith('/config/routing/AES50A')) {
        const parts = line.split(/\s+/).slice(1);
        if (parts.length >= 6) newState.routing.aes50a = parts.map(fromSCNRouting);
      } else if (line.startsWith('/config/routing/AES50B')) {
        const parts = line.split(/\s+/).slice(1);
        if (parts.length >= 6) newState.routing.aes50b = parts.map(fromSCNRouting);
      } else if (line.startsWith('/config/routing/CARD')) {
        const parts = line.split(/\s+/).slice(1);
        if (parts.length >= 4) newState.routing.card = parts.map(fromSCNRouting);
      } else if (line.startsWith('/config/routing/OUT')) {
        const parts = line.split(/\s+/).slice(1);
        if (parts.length >= 4) newState.routing.out = parts.map(fromSCNRouting);
      } else if (line.startsWith('/ch/')) {
        const parts = line.split(/\s+/);
        const pathParts = parts[0].split('/');
        const chIdx = parseInt(pathParts[2], 10) - 1;
        if (!(chIdx >= 0 && chIdx < 32 && newState.channels[chIdx])) return;
        const ch = newState.channels[chIdx];
        if (!ch.preamp) ch.preamp = {};
        if (!ch.eq) ch.eq = { on: true, bands: [] };
        if (!ch.eq.bands) ch.eq.bands = [];

        if (pathParts[3] === 'config') {
          const matchName = line.match(/"([^"]*)"/);
          if (matchName) ch.name = matchName[1];
          const tokens = parts.slice(1).filter((t) => !t.startsWith('"') && t !== matchName?.[0]);
          // config: "name" icon color source — after quote removal, remaining tokens
          const afterQuote = line.replace(/"[^"]*"/, '').trim().split(/\s+/).slice(1);
          if (afterQuote.length >= 2) {
            const cIdx = COLORS.indexOf(afterQuote[1]);
            if (cIdx >= 0) ch.color = cIdx;
          }
          if (afterQuote.length >= 3) {
            const src = parseInt(afterQuote[2], 10);
            if (!Number.isNaN(src)) ch.source = src;
          }
          if (afterQuote.length >= 1) {
            const icon = parseInt(afterQuote[0], 10);
            if (!Number.isNaN(icon)) ch.icon = icon;
          }
        } else if (pathParts[3] === 'preamp') {
          // gainDb invert phantom slope hpf
          const gainDb = parseFloat(parts[1]);
          if (!Number.isNaN(gainDb)) ch.preamp.gain = Math.max(0, Math.min(1, (gainDb + 12) / 72));
          ch.preamp.invert = parts[2] === 'ON';
          ch.preamp.phantom = parts[3] === 'ON';
          if (parts[4]) ch.preamp.hpSlope = parseInt(parts[4], 10) || ch.preamp.hpSlope;
          if (parts[5]) ch.preamp.hpfFreq = parseFloat(parts[5]) || ch.preamp.hpfFreq;
          ch.preamp.hpfOn = true;
        } else if (pathParts[3] === 'eq' && pathParts.length === 4) {
          ch.eq.on = parts[1] !== 'OFF';
        } else if (pathParts[3] === 'eq' && pathParts.length === 5) {
          const bandIdx = parseInt(pathParts[4], 10) - 1;
          if (bandIdx >= 0 && bandIdx < 4) {
            if (!ch.eq.bands[bandIdx]) ch.eq.bands[bandIdx] = { type: 'peq', freq: 100, gain: 0, q: 2 };
            ch.eq.bands[bandIdx].type = scnEqTypeToApp(parts[1]);
            ch.eq.bands[bandIdx].freq = parseFreq(parts[2]);
            ch.eq.bands[bandIdx].gain = parseFloat(parts[3]) || 0;
            if (parts[4]) ch.eq.bands[bandIdx].q = parseFloat(parts[4]) || ch.eq.bands[bandIdx].q;
          }
        } else if (pathParts[3] === 'mix' && pathParts.length === 4) {
          ch.mute = parts[1] === 'OFF';
          ch.fader = dbStrToLin(parts[2]);
          if (parts[3]) ch.mainSt = parts[3] !== 'OFF';
          if (parts[4]) {
            const panTok = parts[4];
            ch.pan = parseInt(panTok.replace('+', ''), 10) || 0;
          }
          if (parts[5]) ch.mainM = parts[5] === 'ON';
        } else if (pathParts[3] === 'mix' && pathParts.length === 5) {
          const sendIdx = parseInt(pathParts[4], 10) - 1;
          if (ch.sends && sendIdx >= 0 && sendIdx < ch.sends.length) {
            // ON level pan PREPOST — level is usually parts[2]
            const levelTok = parts[2] === 'ON' ? parts[3] : parts[2];
            ch.sends[sendIdx] = dbStrToLin(levelTok);
          }
        } else if (pathParts[3] === 'grp') {
          const dcaStr = parts[1];
          if (dcaStr && dcaStr.startsWith('%')) ch.dcaMask = parseInt(dcaStr.substring(1), 2);
          const mgStr = parts[2];
          if (mgStr && mgStr.startsWith('%')) ch.mgMask = parseInt(mgStr.substring(1), 2) & 0x3f;
        }
      } else if (line.startsWith('/bus/')) {
        const parts = line.split(/\s+/);
        const pathParts = parts[0].split('/');
        const busIdx = parseInt(pathParts[2], 10) - 1;
        if (!(busIdx >= 0 && busIdx < 16 && newState.busses[busIdx])) return;
        const bus = newState.busses[busIdx];
        if (pathParts[3] === 'config') {
          const matchName = line.match(/"([^"]*)"/);
          if (matchName) bus.name = matchName[1];
        } else if (pathParts[3] === 'mix' && pathParts.length === 4) {
          bus.mute = parts[1] === 'OFF';
          bus.fader = dbStrToLin(parts[2]);
        }
      } else if (/^\/main\/st\/mix(?:\s|$)/.test(line)) {
        const parts = line.split(/\s+/);
        if (newState.mainSt) {
          newState.mainSt.mute = parts[1] === 'OFF';
          newState.mainSt.fader = dbStrToLin(parts[2]);
          if (parts[3]) {
            newState.mainSt.pan = parseInt(String(parts[3]).replace('+', ''), 10) || 0;
          }
        }
      } else if (line.startsWith('/dca/')) {
        const parts = line.split(/\s+/);
        const pathParts = parts[0].split('/');
        const dcaIdx = parseInt(pathParts[2], 10) - 1;
        if (!(dcaIdx >= 0 && dcaIdx < 8 && newState.dcas[dcaIdx])) return;
        const dca = newState.dcas[dcaIdx];
        if (pathParts.length === 3) {
          // /dca/N ON/OFF fader
          dca.mute = parts[1] === 'OFF';
          dca.fader = dbStrToLin(parts[2]);
        } else if (pathParts[3] === 'config') {
          const matchName = line.match(/"([^"]*)"/);
          if (matchName) dca.name = matchName[1];
          const after = line.replace(/"[^"]*"/, '').trim().split(/\s+/).slice(1);
          if (after[1]) {
            const cIdx = COLORS.indexOf(after[1]);
            if (cIdx >= 0) dca.color = cIdx;
          }
        }
      }
    });

    return newState;
  }

  importFromSCNFile(fileText) {
    try {
      const headerCheck = FileParser.validateAndParseSCN(fileText);
      // Allow import even if structure is slightly incomplete (older files), but log errors
      if (!headerCheck.ok && headerCheck.errors?.some((e) => /header/i.test(e))) {
        throw new Error(headerCheck.error || 'Invalid SCN header');
      }
      if (!headerCheck.ok) {
        console.warn('SCN structure warnings:', headerCheck.errors);
      }
      const newState = this.parseSCNText(fileText);
      if (newState) {
        mixerState.updateState(newState);
        return { ok: true, warnings: headerCheck.ok ? [] : headerCheck.errors };
      }
      return { ok: false, error: 'Parse produced no state' };
    } catch (e) {
      console.error('Error importing SCN file:', e);
      return { ok: false, error: e.message };
    }
  }
}

export const sceneManager = new SceneManager();

// Re-export helpers used by tests / other modules
export {
  buildScnText,
  validateScnStructure,
  toSCNRouting,
  fromSCNRouting,
  linToDbStr,
  dbStrToLin,
  formatFreq,
  parseFreq,
  eqTypeToScn,
  escapeScnName
};
