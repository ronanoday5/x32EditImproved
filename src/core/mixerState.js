/* ==========================================================================
   X32 STATE ENGINE & PROTOCOL STATE STORE
   ========================================================================== */

/**
 * Converts linear fader value (0.0 to 1.0) to decibel string representation (-oo to +10 dB)
 */
export function faderToDb(val) {
  if (val <= 0) return '-∞ dB';
  if (val < 0.25) {
    const db = -60 + (val / 0.25) * 30; // -60 to -30
    return `${db.toFixed(1)} dB`;
  } else if (val < 0.5) {
    const db = -30 + ((val - 0.25) / 0.25) * 15; // -30 to -15
    return `${db.toFixed(1)} dB`;
  } else if (val < 0.75) {
    const db = -15 + ((val - 0.5) / 0.25) * 15; // -15 to 0
    return `${db.toFixed(1)} dB`;
  } else {
    const db = 0 + ((val - 0.75) / 0.25) * 10; // 0 to +10
    return `${db >= 0 ? '+' : ''}${db.toFixed(1)} dB`;
  }
}

/**
 * Converts decibel value (-90 to +10 dB) to linear fader position (0.0 to 1.0)
 */
export function dbToFader(db) {
  if (typeof db !== 'number' || isNaN(db) || db <= -90) return 0.0;
  if (db > 10) return 1.0;
  
  if (db >= 0) {
    return Math.max(0.75, Math.min(1.0, (db / 10) * 0.25 + 0.75));
  } else if (db >= -15) {
    return Math.max(0.5, Math.min(0.75, ((db + 15) / 15) * 0.25 + 0.5));
  } else if (db >= -30) {
    return Math.max(0.25, Math.min(0.5, ((db + 30) / 15) * 0.25 + 0.25));
  } else {
    return Math.max(0.0, Math.min(0.25, ((db + 60) / 30) * 0.25));
  }
}

/**
 * Default preset names & scribble strip setups for X32 Channels
 */
const DEFAULT_CHANNEL_NAMES = [];

const DEFAULT_BUS_NAMES = [];

const DEFAULT_COLOR_MAP = [];

export class MixerStateEngine {
  constructor() {
    this.listeners = new Set();
    this.meterListeners = new Set();
    this.initDefaultState();
  }

  initDefaultState() {
    this.state = {
      // System & Connection Setup
      connectionMode: 'virtual', // 'virtual' | 'hardware'
      mixerIp: '192.168.1.100',
      connected: true,
      lastSyncTime: Date.now(),

      // Sends on Fader (SOF) State
      sofActive: false,
      sofTargetBus: 1, // 1 to 16
      sofMode: 'bus', // 'bus' (Channels -> Target Bus) | 'channel' (Selected Ch -> Busses)

      // UI View & Navigation
      selectedChannelId: 'ch-25', // Default Lead Vox
      selectedBank: 'ch1-16', // 'ch1-16' | 'ch17-32' | 'busses' | 'dca'
      inspectorTab: 'eq', // 'overview' | 'eq' | 'dyn' | 'preamp' | 'fx' | 'routing'
      rtaEnabled: true,
      soloActiveCount: 0,

      // Mute Groups (1-6)
      muteGroups: [false, false, false, false, false, false],

      // Patch & Routing Matrix (Official X32 OSC Protocol Standard - Dual S32 Stageboxes + Local IO)
      routing: {
        inputs: { block1: 'LOCAL1-8', block2: 'LOCAL9-16', block3: 'LOCAL17-24', block4: 'LOCAL25-32' },
        aes50a: ['OUT1-8', 'OUT9-16', 'OUT1-8', 'OUT9-16', 'P161-8', 'P169-16'],
        aes50b: ['OUT1-8', 'OUT9-16', 'OUT9-16', 'OUT9-16', 'P161-8', 'P169-16'],
        card: ['LOCAL1-8', 'LOCAL9-16', 'LOCAL17-24', 'LOCAL25-32'],
        out: ['OUT1-4', 'OUT5-8', 'OUT9-12', 'OUT13-16'],
        // Input Matrix: 128 Sources (32 Local + 32 AES50-A S32#1 + 32 AES50-B S32#2 + 32 Card) x 32 Channels
        matrix: Array(128).fill(null).map(() => Array(32).fill(false)),
        // Output Hardware Port Assignments
        hardwarePorts: {
          localOut: ['OUT1-4', 'OUT5-8', 'OUT9-12', 'OUT13-16'],
          aes50aOut: ['OUT1-8', 'OUT9-16', 'P161-8', 'P169-16'],
          aes50bOut: ['OUT1-8', 'OUT9-16', 'P161-8', 'P169-16'],
          cardOut: ['LOCAL1-8', 'LOCAL9-16', 'LOCAL17-24', 'LOCAL25-32']
        }
      },

      // Channels (1-32)
      channels: Array.from({ length: 32 }, (_, i) => ({
        id: `ch-${i + 1}`,
        num: i + 1,
        type: 'ch',
        name: DEFAULT_CHANNEL_NAMES[i] || `CH${String(i + 1).padStart(2, '0')}`,
        color: DEFAULT_COLOR_MAP[i] !== undefined ? DEFAULT_COLOR_MAP[i] : 0,
        icon: 0,
        inverted: false,
        fader: 0.75, // Default 0 dB
        mute: false,
        solo: false,
        pan: 0,
        source: i + 1,
        preamp: { gain: 0.4, phantom: false, invert: false, hpfFreq: 80, hpfOn: i < 4, hpSlope: 24, delayMs: 0 },
        gate: { on: false, thresh: -40, range: -60, attack: 10, hold: 20, release: 100, mode: 'GATE', keysrc: 0, filterOn: false, filterType: 'LC', filterFreq: 120 },
        comp: { on: i === 24, thresh: -20, ratio: 4, attack: 10, hold: 0, release: 100, gain: 2, mix: 100, det: 'PEAK', env: 'LIN', knee: 0, pos: 'POST', keysrc: 0, auto: 'OFF', filterOn: false, filterType: 'LC', filterFreq: 120 },
        eq: {
          on: true,
          bands: [
            { type: 'hpf', freq: 80, gain: 0, q: 0.7 },
            { type: 'peq', freq: 250, gain: i === 24 ? -3 : 0, q: 1.4 },
            { type: 'peq', freq: 2500, gain: i === 24 ? 2.5 : 0, q: 1.2 },
            { type: 'hpf_shelf', freq: 8000, gain: i === 24 ? 1.5 : 0, q: 0.7 }
          ]
        },
        sends: Array.from({ length: 16 }, (_, bIdx) => (bIdx < 8 ? 0.6 : 0.2)),
        mainSt: true,
        mainM: false,
        dcaMask: i < 8 ? 1 : (i >= 24 ? 2 : 0),
        mgMask: 0,
        meters: { peak: 0.0, rms: 0.0, grGate: 0.0, grComp: 0.0 }
      })),

      // Mix Busses (1-16)
      busses: Array.from({ length: 16 }, (_, i) => ({
        id: `bus-${i + 1}`,
        num: i + 1,
        type: 'bus',
        name: DEFAULT_BUS_NAMES[i] || `B${String(i + 1).padStart(2, '0')}`,
        color: 0,
        icon: 0,
        inverted: false,
        fader: 0.75,
        mute: false,
        solo: false,
        pan: 0,
        eq: {
          on: true,
          bands: [
            { type: 'hpf', freq: 40, gain: 0, q: 0.7 },
            { type: 'peq', freq: 160, gain: -2, q: 2.0 },
            { type: 'peq', freq: 800, gain: 0, q: 1.4 },
            { type: 'peq', freq: 3150, gain: -3, q: 2.5 },
            { type: 'peq', freq: 6300, gain: 0, q: 1.4 },
            { type: 'hpf_shelf', freq: 12000, gain: 0, q: 0.7 }
          ]
        },
        comp: { on: true, thresh: -15, ratio: 3, attack: 15, release: 120 },
        meters: { peak: 0.0, rms: 0.0 }
      })),

      // DCA Groups (1-8)
      dcas: Array.from({ length: 8 }, (_, i) => ({
        id: `dca-${i + 1}`,
        num: i + 1,
        type: 'dca',
        name: `DCA${i + 1}`,
        color: 0,
        icon: 0,
        fader: 0.75,
        mute: false,
        solo: false
      })),

      // Main Masters
      mainSt: {
        id: 'main-st',
        name: 'Main Stereo LR',
        color: 7,
        fader: 0.75,
        mute: false,
        solo: false,
        meters: { peakL: 0.0, peakR: 0.0 }
      }
    };

    this._pendingNotify = false;
    this.touchLocks = new Set();
    this.gangSelectedIds = new Set();
    this.state.spillDcaId = null;
    this.state.trimMode = false;
    this.state.recallSafe = {
      routing: true,
      talkback: true,
      matrixEq: true,
      masterSetup: true
    };
  }

  /**
   * Subscribe to full state change notifications (faders, mutes, routing, Bank, SOF)
   */
  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify() {
    if (this._pendingNotify) return;
    this._pendingNotify = true;
    queueMicrotask(() => {
      this._pendingNotify = false;
      for (const listener of [...this.listeners]) {
        try {
          listener(this.state);
        } catch (err) {
          console.error('mixerState listener error:', err);
        }
      }
    });
  }

  // Active gesture parameter locks
  lockParameter(addr) {
    this.touchLocks.add(addr);
  }

  unlockParameter(addr) {
    this.touchLocks.delete(addr);
  }

  isLocked(addr) {
    return this.touchLocks.has(addr);
  }

  // Emergency Clear All Solos
  clearAllSolos() {
    this.state.channels.forEach(c => c.solo = false);
    this.state.busses.forEach(b => b.solo = false);
    this.state.dcas.forEach(d => d.solo = false);
    this.notify();
  }

  isAnySoloActive() {
    return this.state.channels.some(c => c.solo) ||
           this.state.busses.some(b => b.solo) ||
           this.state.dcas.some(d => d.solo);
  }

  // DCA Spill Unpacking
  setDcaSpill(dcaId) {
    this.state.spillDcaId = (this.state.spillDcaId === dcaId) ? null : dcaId;
    this.notify();
  }

  // GANG Multi-Selection
  toggleGangSelection(chId) {
    if (this.gangSelectedIds.has(chId)) {
      this.gangSelectedIds.delete(chId);
    } else {
      this.gangSelectedIds.add(chId);
    }
    this.notify();
  }

  clearGangSelection() {
    this.gangSelectedIds.clear();
    this.notify();
  }

  /**
   * Subscribe ONLY to high-frequency 30 FPS meter level updates
   */
  subscribeMeters(listener) {
    this.meterListeners.add(listener);
    return () => this.meterListeners.delete(listener);
  }

  notifyMeters() {
    this.meterListeners.forEach((listener) => listener(this.state));
  }

  /**
   * Update a strip by id across channels, busses, and DCAs.
   */
  updateChannel(channelId, patch) {
    const ch = this.state.channels.find((c) => c.id === channelId);
    if (ch) {
      Object.assign(ch, patch);
      this.notify();
      return;
    }
    const bus = this.state.busses.find((b) => b.id === channelId);
    if (bus) {
      Object.assign(bus, patch);
      this.notify();
      return;
    }
    const dca = this.state.dcas.find((d) => d.id === channelId);
    if (dca) {
      Object.assign(dca, patch);
      this.notify();
    }
  }

  updateBus(busId, patch) {
    const bus = this.state.busses.find((b) => b.id === busId);
    if (bus) {
      Object.assign(bus, patch);
      this.notify();
    }
  }

  updateDca(dcaId, patch) {
    const dca = this.state.dcas.find((d) => d.id === dcaId);
    if (dca) {
      Object.assign(dca, patch);
      this.notify();
    }
  }

  updateSelectedStrip(patch) {
    const { target, kind } = this.getSelectedStrip();
    if (!target) return;
    if (kind === 'ch') this.updateChannel(target.id, patch);
    else if (kind === 'bus') this.updateBus(target.id, patch);
    else if (kind === 'dca') this.updateDca(target.id, patch);
    else if (kind === 'main') {
      Object.assign(this.state.mainSt, patch);
      this.notify();
    }
  }

  setSofActive(active, targetBusId = null) {
    this.state.sofActive = active;
    if (targetBusId !== null) {
      this.state.sofTargetBus = targetBusId;
    }
    this.notify();
  }

  setSofMode(mode) {
    this.state.sofMode = mode;
    this.notify();
  }

  setSelectedChannel(chId) {
    this.state.selectedChannelId = chId;
    this.notify();
  }

  setBank(bank) {
    this.state.selectedBank = bank;
    this.notify();
  }

  setInspectorTab(tab) {
    this.state.inspectorTab = tab;
    this.notify();
  }

  toggleMuteGroup(index) {
    this.state.muteGroups[index] = !this.state.muteGroups[index];
    this.notify();
  }

  getChannelObj(chId) {
    if (!this.state || !Array.isArray(this.state.channels)) return null;
    if (typeof chId === 'number') {
      return this.state.channels.find((c) => c.id === `ch-${chId}`) || this.state.channels[chId - 1] || null;
    }
    const asStr = String(chId);
    return this.state.channels.find((c) => c.id === asStr) || null;
  }

  /**
   * Resolve the currently selected strip across channels, busses, DCAs, and main.
   */
  getSelectedStrip() {
    const id = this.state.selectedChannelId;
    const ch = this.state.channels.find((c) => c.id === id);
    if (ch) return { target: ch, kind: 'ch' };
    const bus = this.state.busses.find((b) => b.id === id);
    if (bus) return { target: bus, kind: 'bus' };
    const dca = this.state.dcas.find((d) => d.id === id);
    if (dca) return { target: dca, kind: 'dca' };
    if (this.state.mainSt && (this.state.mainSt.id === id || id === 'main-st')) {
      return { target: this.state.mainSt, kind: 'main' };
    }
    return { target: this.state.channels[0], kind: 'ch' };
  }

  /** @deprecated Prefer getSelectedStrip(); returns the selected strip target of any kind. */
  getSelectedChannelObj() {
    return this.getSelectedStrip().target;
  }

  getState() {
    return this.state;
  }

  updateState(newState) {
    if (!newState) return;
    this.state = Object.assign({}, this.state, newState);
    this.notify();
  }
}

export const mixerState = new MixerStateEngine();
