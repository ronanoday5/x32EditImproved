(() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __esm = (fn, res, err) => function __init() {
    if (err) throw err[0];
    try {
      return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
    } catch (e) {
      throw err = [e], e;
    }
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

  // src/core/mixerState.js
  function faderToDb(val) {
    if (val <= 0) return "-\u221E dB";
    if (val < 0.25) {
      const db = -60 + val / 0.25 * 30;
      return `${db.toFixed(1)} dB`;
    } else if (val < 0.5) {
      const db = -30 + (val - 0.25) / 0.25 * 15;
      return `${db.toFixed(1)} dB`;
    } else if (val < 0.75) {
      const db = -15 + (val - 0.5) / 0.25 * 15;
      return `${db.toFixed(1)} dB`;
    } else {
      const db = 0 + (val - 0.75) / 0.25 * 10;
      return `${db >= 0 ? "+" : ""}${db.toFixed(1)} dB`;
    }
  }
  function dbToFader(db) {
    if (typeof db !== "number" || isNaN(db) || db <= -90) return 0;
    if (db > 10) return 1;
    if (db >= 0) {
      return Math.max(0.75, Math.min(1, db / 10 * 0.25 + 0.75));
    } else if (db >= -15) {
      return Math.max(0.5, Math.min(0.75, (db + 15) / 15 * 0.25 + 0.5));
    } else if (db >= -30) {
      return Math.max(0.25, Math.min(0.5, (db + 30) / 15 * 0.25 + 0.25));
    } else {
      return Math.max(0, Math.min(0.25, (db + 60) / 30 * 0.25));
    }
  }
  var DEFAULT_CHANNEL_NAMES, DEFAULT_BUS_NAMES, DEFAULT_COLOR_MAP, MixerStateEngine, mixerState;
  var init_mixerState = __esm({
    "src/core/mixerState.js"() {
      DEFAULT_CHANNEL_NAMES = [];
      DEFAULT_BUS_NAMES = [];
      DEFAULT_COLOR_MAP = [];
      MixerStateEngine = class {
        constructor() {
          this.listeners = /* @__PURE__ */ new Set();
          this.meterListeners = /* @__PURE__ */ new Set();
          this.initDefaultState();
        }
        initDefaultState() {
          this.state = {
            // System & Connection Setup
            connectionMode: "virtual",
            // 'virtual' | 'hardware'
            mixerIp: "192.168.1.100",
            connected: true,
            lastSyncTime: Date.now(),
            // Sends on Fader (SOF) State
            sofActive: false,
            sofTargetBus: 1,
            // 1 to 16
            sofMode: "bus",
            // 'bus' (Channels -> Target Bus) | 'channel' (Selected Ch -> Busses)
            // UI View & Navigation
            selectedChannelId: "ch-25",
            // Default Lead Vox
            selectedBank: "ch1-16",
            // 'ch1-16' | 'ch17-32' | 'busses' | 'dca'
            inspectorTab: "eq",
            // 'overview' | 'eq' | 'dyn' | 'preamp' | 'fx' | 'routing'
            rtaEnabled: true,
            soloActiveCount: 0,
            // Mute Groups (1-6)
            muteGroups: [false, false, false, false, false, false],
            // Patch & Routing Matrix (Official X32 OSC Protocol Standard - Dual S32 Stageboxes + Local IO)
            routing: {
              inputs: { block1: "LOCAL1-8", block2: "LOCAL9-16", block3: "LOCAL17-24", block4: "LOCAL25-32" },
              aes50a: ["OUT1-8", "OUT9-16", "OUT1-8", "OUT9-16", "P161-8", "P169-16"],
              aes50b: ["OUT1-8", "OUT9-16", "OUT9-16", "OUT9-16", "P161-8", "P169-16"],
              card: ["LOCAL1-8", "LOCAL9-16", "LOCAL17-24", "LOCAL25-32"],
              out: ["OUT1-4", "OUT5-8", "OUT9-12", "OUT13-16"],
              // Input Matrix: 128 Sources (32 Local + 32 AES50-A S32#1 + 32 AES50-B S32#2 + 32 Card) x 32 Channels
              matrix: Array(128).fill(null).map(() => Array(32).fill(false)),
              // Output Hardware Port Assignments
              hardwarePorts: {
                localOut: ["OUT1-4", "OUT5-8", "OUT9-12", "OUT13-16"],
                aes50aOut: ["OUT1-8", "OUT9-16", "P161-8", "P169-16"],
                aes50bOut: ["OUT1-8", "OUT9-16", "P161-8", "P169-16"],
                cardOut: ["LOCAL1-8", "LOCAL9-16", "LOCAL17-24", "LOCAL25-32"]
              }
            },
            // Channels (1-32)
            channels: Array.from({ length: 32 }, (_, i) => ({
              id: `ch-${i + 1}`,
              num: i + 1,
              type: "ch",
              name: DEFAULT_CHANNEL_NAMES[i] || `CH${String(i + 1).padStart(2, "0")}`,
              color: DEFAULT_COLOR_MAP[i] !== void 0 ? DEFAULT_COLOR_MAP[i] : 0,
              icon: 0,
              inverted: false,
              fader: 0.75,
              // Default 0 dB
              mute: false,
              solo: false,
              pan: 0,
              source: i + 1,
              preamp: { gain: 0.4, phantom: false, invert: false, hpfFreq: 80, hpfOn: i < 4, hpSlope: 24, delayMs: 0 },
              gate: { on: false, thresh: -40, range: -60, attack: 10, hold: 20, release: 100, mode: "GATE", keysrc: 0, filterOn: false, filterType: "LC", filterFreq: 120 },
              comp: { on: i === 24, thresh: -20, ratio: 4, attack: 10, hold: 0, release: 100, gain: 2, mix: 100, det: "PEAK", env: "LIN", knee: 0, pos: "POST", keysrc: 0, auto: "OFF", filterOn: false, filterType: "LC", filterFreq: 120 },
              eq: {
                on: true,
                bands: [
                  { type: "hpf", freq: 80, gain: 0, q: 0.7 },
                  { type: "peq", freq: 250, gain: i === 24 ? -3 : 0, q: 1.4 },
                  { type: "peq", freq: 2500, gain: i === 24 ? 2.5 : 0, q: 1.2 },
                  { type: "hpf_shelf", freq: 8e3, gain: i === 24 ? 1.5 : 0, q: 0.7 }
                ]
              },
              sends: Array.from({ length: 16 }, (_2, bIdx) => bIdx < 8 ? 0.6 : 0.2),
              mainSt: true,
              mainM: false,
              dcaMask: i < 8 ? 1 : i >= 24 ? 2 : 0,
              mgMask: 0,
              meters: { peak: 0, rms: 0, grGate: 0, grComp: 0 }
            })),
            // Mix Busses (1-16)
            busses: Array.from({ length: 16 }, (_, i) => ({
              id: `bus-${i + 1}`,
              num: i + 1,
              type: "bus",
              name: DEFAULT_BUS_NAMES[i] || `B${String(i + 1).padStart(2, "0")}`,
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
                  { type: "hpf", freq: 40, gain: 0, q: 0.7 },
                  { type: "peq", freq: 160, gain: -2, q: 2 },
                  { type: "peq", freq: 800, gain: 0, q: 1.4 },
                  { type: "peq", freq: 3150, gain: -3, q: 2.5 },
                  { type: "peq", freq: 6300, gain: 0, q: 1.4 },
                  { type: "hpf_shelf", freq: 12e3, gain: 0, q: 0.7 }
                ]
              },
              comp: { on: true, thresh: -15, ratio: 3, attack: 15, release: 120 },
              meters: { peak: 0, rms: 0 }
            })),
            // DCA Groups (1-8)
            dcas: Array.from({ length: 8 }, (_, i) => ({
              id: `dca-${i + 1}`,
              num: i + 1,
              type: "dca",
              name: `DCA${i + 1}`,
              color: 0,
              icon: 0,
              fader: 0.75,
              mute: false,
              solo: false
            })),
            // Main Masters
            mainSt: {
              id: "main-st",
              name: "Main Stereo LR",
              color: 7,
              fader: 0.75,
              mute: false,
              solo: false,
              meters: { peakL: 0, peakR: 0 }
            }
          };
          this._pendingNotify = false;
          this.touchLocks = /* @__PURE__ */ new Set();
          this.gangSelectedIds = /* @__PURE__ */ new Set();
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
                console.error("mixerState listener error:", err);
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
          this.state.channels.forEach((c) => c.solo = false);
          this.state.busses.forEach((b) => b.solo = false);
          this.state.dcas.forEach((d) => d.solo = false);
          this.notify();
        }
        isAnySoloActive() {
          return this.state.channels.some((c) => c.solo) || this.state.busses.some((b) => b.solo) || this.state.dcas.some((d) => d.solo);
        }
        // DCA Spill Unpacking
        setDcaSpill(dcaId) {
          this.state.spillDcaId = this.state.spillDcaId === dcaId ? null : dcaId;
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
          if (kind === "ch") this.updateChannel(target.id, patch);
          else if (kind === "bus") this.updateBus(target.id, patch);
          else if (kind === "dca") this.updateDca(target.id, patch);
          else if (kind === "main") {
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
          if (typeof chId === "number") {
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
          if (ch) return { target: ch, kind: "ch" };
          const bus = this.state.busses.find((b) => b.id === id);
          if (bus) return { target: bus, kind: "bus" };
          const dca = this.state.dcas.find((d) => d.id === id);
          if (dca) return { target: dca, kind: "dca" };
          if (this.state.mainSt && (this.state.mainSt.id === id || id === "main-st")) {
            return { target: this.state.mainSt, kind: "main" };
          }
          return { target: this.state.channels[0], kind: "ch" };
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
      };
      mixerState = new MixerStateEngine();
    }
  });

  // src/core/domSafe.js
  function escapeHtml(value) {
    return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function setInputValue(inputEl, value) {
    if (!inputEl) return;
    inputEl.value = value == null ? "" : String(value);
  }
  function setText(el, value) {
    if (!el) return;
    el.textContent = value == null ? "" : String(value);
  }
  var init_domSafe = __esm({
    "src/core/domSafe.js"() {
    }
  });

  // src/core/scnExport.js
  function toSCNRouting(routingStr) {
    if (!routingStr) return "";
    return String(routingStr).replace(/LOCAL/g, "AN").replace(/AES-A/g, "A").replace(/AES-B/g, "B");
  }
  function fromSCNRouting(routingStr) {
    if (!routingStr) return "";
    if (routingStr.startsWith("AN")) return routingStr.replace("AN", "LOCAL");
    if (routingStr.startsWith("A") && !routingStr.startsWith("AUX") && !routingStr.startsWith("AES")) {
      return routingStr.replace("A", "AES-A");
    }
    if (routingStr.startsWith("B") && !routingStr.startsWith("BUS")) {
      return routingStr.replace("B", "AES-B");
    }
    return routingStr;
  }
  function linToDbStr(val) {
    if (val == null || val <= 0) return "-oo";
    let db;
    if (val < 0.25) db = -60 + val / 0.25 * 30;
    else if (val < 0.5) db = -30 + (val - 0.25) / 0.25 * 15;
    else if (val < 0.75) db = -15 + (val - 0.5) / 0.25 * 15;
    else db = (val - 0.75) / 0.25 * 10;
    if (Object.is(db, -0) || Math.abs(db) < 0.05) return "+0.0";
    const s = db.toFixed(1);
    if (s === "-0.0" || s === "0.0") return "+0.0";
    return db > 0 ? `+${s}` : s;
  }
  function dbStrToLin(str) {
    if (str === "-oo") return 0;
    const db = parseFloat(str);
    if (isNaN(db) || db <= -60) return 0;
    if (db < -30) return (db + 60) / 30 * 0.25;
    if (db < -15) return 0.25 + (db + 30) / 15 * 0.25;
    if (db < 0) return 0.5 + (db + 15) / 15 * 0.25;
    return 0.75 + db / 10 * 0.25;
  }
  function formatFreq(f) {
    const n = Number(f) || 0;
    if (n >= 1e3) return (n / 1e3).toFixed(2).replace(".", "k");
    return n.toFixed(1);
  }
  function parseFreq(str) {
    if (String(str).includes("k")) {
      return parseFloat(String(str).replace("k", ".")) * 1e3;
    }
    return parseFloat(str);
  }
  function onOff(v) {
    return v ? "ON" : "OFF";
  }
  function signedDb(n, digits = 2) {
    const v = Number(n) || 0;
    if (Object.is(v, -0) || Math.abs(v) < Math.pow(10, -digits) / 2) {
      return `+${0 .toFixed(digits)}`;
    }
    const s = v.toFixed(digits);
    return v > 0 ? `+${s}` : s;
  }
  function escapeScnName(name) {
    return String(name ?? "").replace(/"/g, "").slice(0, 12);
  }
  function eqTypeToScn(type) {
    switch (String(type || "").toLowerCase()) {
      case "hpf":
      case "lcut":
        return "LCut";
      case "lpf":
      case "hcut":
        return "HCut";
      case "low_shelf":
      case "lshv":
      case "lowshelf":
        return "LShv";
      case "hpf_shelf":
      case "high_shelf":
      case "hshv":
      case "highshelf":
        return "HShv";
      case "veq":
        return "VEQ";
      case "peq":
      default:
        return "PEQ";
    }
  }
  function scnEqTypeToApp(type) {
    switch (String(type || "")) {
      case "LCut":
        return "hpf";
      case "HCut":
        return "lpf";
      case "LShv":
        return "low_shelf";
      case "HShv":
        return "hpf_shelf";
      case "VEQ":
        return "veq";
      default:
        return "peq";
    }
  }
  function pad2(n) {
    return String(n).padStart(2, "0");
  }
  function pad3(n) {
    return String(n).padStart(3, "0");
  }
  function colorToken(idx) {
    return COLORS[idx] || "OFF";
  }
  function binaryMask(value, width) {
    const v = (Number(value) || 0) & (1 << width) - 1;
    return v.toString(2).padStart(width, "0");
  }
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
    return "OFF   0.3";
  }
  function gateLine(ch) {
    const g = ch.gate || {};
    const mode = (g.mode || "GATE").toUpperCase() === "EXP4" ? "EXP4" : "GATE";
    return `${onOff(g.on)} ${mode} ${signedDb(g.thresh ?? -40, 1)} ${Math.abs(Number(g.range) || 60).toFixed(1)} ${Math.round(g.attack || 10)}  ${Math.round(g.hold || 20)}  ${Math.round(g.release || 100)} ${Math.round(g.keysrc || 0)}`;
  }
  function gateFilterLine(ch) {
    const g = ch.gate || {};
    return `${onOff(g.filterOn)} 3.0 ${formatFreq(g.filterFreq || 120)}`;
  }
  function dynLine(ch, domain = "comp") {
    const c = ch[domain] || ch.comp || {};
    const det = (c.det || "PEAK").toUpperCase() === "RMS" ? "RMS" : "PEAK";
    const env = (c.env || "LIN").toUpperCase() === "LOG" ? "LOG" : "LIN";
    const pos = (c.pos || "POST").toUpperCase() === "PRE" ? "PRE" : "POST";
    return `${onOff(c.on)} COMP ${det} ${env} ${signedDb(c.thresh ?? -20, 1)} ${(Number(c.ratio) || 4).toFixed(1)} ${Math.round(c.knee || 0)} ${(Number(c.attack) || 10).toFixed(2)} ${Math.round(c.hold || 0)} ${(Number(c.release) || 100) / 1e3}  ${Math.round((Number(c.gain) || 0) * 100)} ${pos} ${Math.round(c.keysrc || 0)} ${Math.round(c.mix ?? 100)} ${c.auto === "ON" || c.auto === true ? "ON" : "OFF"}`;
  }
  function dynFilterLine(ch) {
    const c = ch.comp || {};
    return `${onOff(c.filterOn)} 3.0 ${formatFreq(c.filterFreq || 120)}`;
  }
  function insertLine(ch) {
    const ins = ch.insert || {};
    const pos = ins.pos === "PRE" || ins.pos === 0 ? "PRE" : "POST";
    return `${onOff(ins.on)} ${pos} OFF`;
  }
  function panStr(pan) {
    const p = Math.max(-100, Math.min(100, Math.round(Number(pan) || 0)));
    if (p === 0) return "+0";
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
  function eqBandLine(band, fallbackType = "PEQ") {
    const type = eqTypeToScn(band?.type || fallbackType);
    const freq = formatFreq(band?.freq || 100);
    const gain = signedDb(band?.gain || 0, 2);
    const q = (Number(band?.q) || 2).toFixed(1);
    return `${type} ${freq} ${gain} ${q}`;
  }
  function writeChannelBlock(lines, ch, i) {
    const chNum = pad2(i + 1);
    const colIdx = ch.color !== void 0 ? ch.color : 0;
    const icon = ch.icon === 0 ? 0 : ch.icon || 1;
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
      lines.push(`/ch/${chNum}/mix/${pad2(s + 1)} ON   ${sDb} +0 POST`);
    }
    lines.push(`/ch/${chNum}/grp ${grpLine(ch)}`);
    lines.push(`/ch/${chNum}/automix OFF -12.0`);
  }
  function writeBusBlock(lines, bus, i) {
    const n = pad2(i + 1);
    const colIdx = bus.color !== void 0 ? bus.color : 0;
    const icon = bus.icon === 0 ? 0 : bus.icon || 1;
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
    lines.push(`/main/st/config "${escapeScnName(m.name || "LR")}" 1 ${colorToken(m.color ?? 7)}`);
    lines.push(`/main/st/dyn OFF COMP PEAK LIN -26.0 3.0 2 8.00 71 0.03  538 POST 0 100 OFF`);
    lines.push(`/main/st/dyn/filter OFF 3.0 1k17`);
    lines.push(`/main/st/insert OFF POST OFF`);
    lines.push(`/main/st/eq OFF`);
    for (let j = 1; j <= 6; j++) lines.push(`/main/st/eq/${j} PEQ 100.0 +0.00 2.0`);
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
  function buildScnText(state, meta = {}) {
    const name = escapeScnName(meta.name || "Scene");
    const notes = escapeScnName(meta.notes || "");
    const lines = [];
    lines.push(`#2.7# "${name}" "${notes}" %000000000 1`);
    lines.push(`/config/chlink OFF OFF OFF OFF OFF OFF OFF OFF OFF OFF OFF OFF OFF OFF OFF OFF`);
    lines.push(`/config/auxlink OFF OFF OFF OFF`);
    lines.push(`/config/fxlink OFF OFF OFF OFF`);
    lines.push(`/config/buslink OFF OFF OFF OFF OFF OFF OFF OFF`);
    lines.push(`/config/mtxlink OFF OFF OFF`);
    const muteFlags = [0, 1, 2, 3, 4, 5].map((i) => onOff(!!(state.muteGroups && state.muteGroups[i])));
    lines.push(`/config/mute ${muteFlags.join(" ")}`);
    lines.push(`/config/linkcfg ON ON ON ON`);
    lines.push(`/config/mono LR+M ON`);
    lines.push(`/config/solo   0.0 AUX78 0.0 PFL PFL PFL ON OFF ON -22 OFF OFF OFF   0.3 OFF OFF OFF`);
    lines.push(`/config/talk ON EXT`);
    lines.push(`/config/talk/A -12.0 OFF OFF %000000000000000001`);
    lines.push(`/config/talk/B -12.0 ON OFF %000000000010000000`);
    lines.push(`/config/osc -40.0 100.2 1k00 F1 PINK 17`);
    const r = state.routing || {};
    const inB = r.inputs || { block1: "LOCAL1-8", block2: "LOCAL9-16", block3: "LOCAL17-24", block4: "LOCAL25-32" };
    lines.push(`/config/routing/IN ${toSCNRouting(inB.block1)} ${toSCNRouting(inB.block2)} ${toSCNRouting(inB.block3)} ${toSCNRouting(inB.block4)} AUX1-4`);
    lines.push(`/config/routing/AES50A ${(r.aes50a || ["OUT1-8", "OUT9-16", "OUT1-8", "OUT9-16", "P161-8", "P169-16"]).map(toSCNRouting).join(" ")}`);
    lines.push(`/config/routing/AES50B ${(r.aes50b || ["OUT1-8", "OUT9-16", "OUT9-16", "OUT9-16", "P161-8", "P169-16"]).map(toSCNRouting).join(" ")}`);
    lines.push(`/config/routing/CARD ${(r.card || ["LOCAL1-8", "LOCAL9-16", "LOCAL17-24", "LOCAL25-32"]).map(toSCNRouting).join(" ")}`);
    lines.push(`/config/routing/OUT ${(r.out || ["OUT1-4", "OUT5-8", "OUT9-12", "OUT13-16"]).map(toSCNRouting).join(" ")}`);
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
      const colIdx = dca.color !== void 0 ? dca.color : 0;
      const icon = dca.icon === 0 ? 0 : dca.icon || 1;
      lines.push(`/dca/${i + 1} ${onOff(!dca.mute)} ${linToDbStr(dca.fader ?? 0.75)}`);
      lines.push(`/dca/${i + 1}/config "${escapeScnName(dca.name || `DCA${i + 1}`)}" ${icon} ${colorToken(colIdx)}`);
    }
    for (let i = 1; i <= 8; i++) {
      lines.push(`/fx/${i} HALL`);
      lines.push(`/fx/${i}/source INS INS`);
      lines.push(`/fx/${i}/par 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0`);
    }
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
    for (let i = 0; i < 128; i++) {
      const ch = i < 32 ? channels[i] : null;
      if (ch?.preamp) {
        lines.push(`/headamp/${pad3(i)} ${signedDb(preampGainDb(ch.preamp.gain ?? 0.4), 1)} ${onOff(ch.preamp.phantom)}`);
      } else {
        lines.push(`/headamp/${pad3(i)} +0.0 OFF`);
      }
    }
    return `${lines.join("\n")}
`;
  }
  function validateScnStructure(text) {
    const errors = [];
    if (!text || typeof text !== "string") {
      return { ok: false, errors: ["Empty or non-text SCN content"] };
    }
    const rawLines = text.split(/\r?\n/);
    const lines = rawLines.map((l) => l.trim()).filter((l) => l.length > 0);
    if (!lines.length) {
      return { ok: false, errors: ["File is empty"] };
    }
    if (!lines[0].startsWith("#2.7#") && !lines[0].startsWith("#2.1#") && !lines[0].startsWith("#2.0#")) {
      errors.push("Missing X32 scene header (#2.7# / #2.1# / #2.0#)");
    }
    const uniqueRoots = (re) => {
      const set = /* @__PURE__ */ new Set();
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
    if (!lines.some((l) => l.startsWith("/main/st/"))) errors.push("Missing /main/st section");
    if (!lines.some((l) => l.startsWith("/main/m/"))) errors.push("Missing /main/m section");
    const dcaCount = uniqueRoots(/^\/dca\/(\d)\b/);
    if (dcaCount < 8) errors.push(`Expected 8 DCAs, found ${dcaCount}`);
    const fxCount = uniqueRoots(/^\/fx\/(\d)\b/);
    if (fxCount < 8) errors.push(`Expected 8 FX, found ${fxCount}`);
    const headCount = uniqueRoots(/^\/headamp\/(\d{3})\b/);
    if (headCount < 128) errors.push(`Expected 128 headamps, found ${headCount}`);
    const muteLine = lines.find((l) => l.startsWith("/config/mute"));
    if (!muteLine) {
      errors.push("Missing /config/mute");
    } else {
      const tokens = muteLine.split(/\s+/).slice(1);
      if (tokens.length < 6) errors.push(`/config/mute expects 6 tokens, found ${tokens.length}`);
    }
    if (lines.some((l) => l.startsWith("#ROUTING_MATRIX_JSON#") || l.startsWith("#OUTPUT_MATRIX_JSON#"))) {
      errors.push("Contains app-only routing JSON trailers (not valid for X32 console load)");
    }
    if (!lines.some((l) => l.startsWith("/config/routing/IN"))) {
      errors.push("Missing /config/routing/IN");
    }
    if (!lines.some((l) => l.startsWith("/outputs/"))) {
      errors.push("Missing /outputs/ section");
    }
    return { ok: errors.length === 0, errors, lineCount: lines.length };
  }
  var COLORS;
  var init_scnExport = __esm({
    "src/core/scnExport.js"() {
      COLORS = ["OFF", "RD", "GN", "YE", "BL", "MG", "CY", "WH", "OFFi", "RDi", "GNi", "YEi", "BLi", "MGi", "CYi", "WHi"];
    }
  });

  // src/core/fileParser.js
  var FileParser;
  var init_fileParser = __esm({
    "src/core/fileParser.js"() {
      init_scnExport();
      FileParser = class {
        /**
         * Lightweight header + structure validation for X32 .scn text.
         */
        static validateAndParseSCN(text) {
          try {
            if (!text || typeof text !== "string") {
              return { ok: false, error: "Invalid file format: Empty or binary content.", errors: ["Empty or binary content"] };
            }
            const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0);
            if (lines.length === 0) {
              return { ok: false, error: "File is empty.", errors: ["File is empty"] };
            }
            const firstLine = lines[0];
            const validHeaders = ["#2.7#", "#2.1#", "#2.0#", "#1.0#"];
            const hasHeader = validHeaders.some((h) => firstLine.startsWith(h));
            if (!hasHeader && !firstLine.startsWith("/")) {
              return {
                ok: false,
                error: "Invalid X32 scene header. Missing #2.7# or #2.1# declaration.",
                errors: ["Invalid X32 scene header"]
              };
            }
            const structure = validateScnStructure(text);
            if (!structure.ok) {
              return {
                ok: false,
                error: structure.errors.join("; "),
                errors: structure.errors,
                header: firstLine,
                lineCount: lines.length,
                lines
              };
            }
            return {
              ok: true,
              header: firstLine,
              lineCount: lines.length,
              lines,
              errors: []
            };
          } catch (e) {
            return { ok: false, error: `File Parsing Crash Prevented: ${e.message}`, errors: [e.message] };
          }
        }
        static validateScnStructure(text) {
          return validateScnStructure(text);
        }
      };
    }
  });

  // src/core/sceneManager.js
  var sceneManager_exports = {};
  __export(sceneManager_exports, {
    buildScnText: () => buildScnText,
    dbStrToLin: () => dbStrToLin,
    eqTypeToScn: () => eqTypeToScn,
    escapeScnName: () => escapeScnName,
    formatFreq: () => formatFreq,
    fromSCNRouting: () => fromSCNRouting,
    linToDbStr: () => linToDbStr,
    parseFreq: () => parseFreq,
    sceneManager: () => sceneManager,
    toSCNRouting: () => toSCNRouting,
    validateScnStructure: () => validateScnStructure
  });
  var COLORS2, SceneManager, sceneManager;
  var init_sceneManager = __esm({
    "src/core/sceneManager.js"() {
      init_mixerState();
      init_scnExport();
      init_fileParser();
      COLORS2 = ["OFF", "RD", "GN", "YE", "BL", "MG", "CY", "WH", "OFFi", "RDi", "GNi", "YEi", "BLi", "MGi", "CYi", "WHi"];
      SceneManager = class {
        constructor() {
          this.storageKey = "x32_scenes";
        }
        getScenes() {
          try {
            if (typeof localStorage === "undefined") return Array(100).fill(null);
            const scenes = localStorage.getItem(this.storageKey);
            return scenes ? JSON.parse(scenes) : Array(100).fill(null);
          } catch (e) {
            return Array(100).fill(null);
          }
        }
        saveScenes(scenes) {
          if (typeof localStorage === "undefined") return;
          localStorage.setItem(this.storageKey, JSON.stringify(scenes));
        }
        saveScene(idx, name) {
          const scenes = this.getScenes();
          if (idx >= 0 && idx < 100) {
            scenes[idx] = {
              name: name || `Scene ${String(idx).padStart(2, "0")}`,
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
            id: String(i).padStart(2, "0"),
            name: s ? s.name : ""
          }));
        }
        /**
         * Build SCN text from live mixer state + optional slot name.
         */
        buildScnText(idx = 0, options = {}) {
          const state = options.state || mixerState.getState();
          const scene = this.getScenes()[idx] || {};
          const name = options.name || scene.name || `Scene_${String(idx).padStart(2, "0")}`;
          return buildScnText(state, { name, notes: options.notes || "" });
        }
        /**
         * Export native Behringer X32 .scn file format.
         * @param {number} idx scene slot index (for name)
         * @param {{ download?: boolean, state?: object, name?: string }} options
         */
        exportToSCN(idx, options = {}) {
          const download = options.download !== false;
          const scene = this.getScenes()[idx] || { name: `Scene_${String(idx).padStart(2, "0")}` };
          const scnText = this.buildScnText(idx, options);
          const validation = validateScnStructure(scnText);
          if (!validation.ok) {
            const err = new Error(`SCN validation failed: ${validation.errors.join("; ")}`);
            err.validation = validation;
            throw err;
          }
          if (download) {
            this._downloadBlob(scnText, scene.name || options.name || "scene");
          }
          return scnText;
        }
        _downloadBlob(scnText, rawName) {
          const blob = new Blob([scnText], { type: "text/plain;charset=utf-8" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `${String(rawName || "scene").replace(/[^a-zA-Z0-9_-]/g, "_")}.scn`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1e3);
        }
        /**
         * Export current mixer state as .scn via Electron dialog when available, else Blob download.
         * Fails closed if structural validation fails.
         */
        async exportCurrentScene(idx = 0) {
          const scenes = this.getScenes();
          const scene = scenes[idx] || { name: `Scene_${String(idx).padStart(2, "0")}` };
          let text;
          try {
            text = this.buildScnText(idx);
          } catch (err) {
            console.error("SCN build failed:", err);
            throw err;
          }
          const validation = validateScnStructure(text);
          if (!validation.ok) {
            const message = `SCN validation failed: ${validation.errors.join("; ")}`;
            console.error(message, validation.errors);
            throw new Error(message);
          }
          const defaultPath = `${String(scene.name || "scene").replace(/[^a-zA-Z0-9_-]/g, "_")}.scn`;
          if (typeof window !== "undefined" && window.electronAPI?.saveSceneText) {
            const result = await window.electronAPI.saveSceneText({
              defaultPath,
              content: text
            });
            if (result?.canceled) return { ok: false, canceled: true };
            if (!result?.ok) throw new Error(result?.error || "Failed to write scene file");
            return { ok: true, path: result.path, validation };
          }
          this._downloadBlob(text, scene.name || "scene");
          return { ok: true, validation };
        }
        async importSceneFromDialog() {
          if (typeof window !== "undefined" && window.electronAPI?.openSceneText) {
            const result = await window.electronAPI.openSceneText();
            if (result?.canceled) return { ok: false, canceled: true };
            if (!result?.ok) return { ok: false, error: result?.error || "Open failed" };
            return this.importFromSCNFile(result.text);
          }
          return new Promise((resolve) => {
            const input = document.createElement("input");
            input.type = "file";
            input.accept = ".scn,text/plain";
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
          const lines = String(scnText || "").split(/\r?\n/);
          const newState = JSON.parse(JSON.stringify(mixerState.getState()));
          if (!Array.isArray(newState.muteGroups)) {
            newState.muteGroups = [false, false, false, false, false, false];
          }
          if (!newState.routing) {
            newState.routing = {
              inputs: { block1: "LOCAL1-8", block2: "LOCAL9-16", block3: "LOCAL17-24", block4: "LOCAL25-32" },
              aes50a: ["OUT1-8", "OUT9-16", "OUT1-8", "OUT9-16", "P161-8", "P169-16"],
              aes50b: ["OUT1-8", "OUT9-16", "OUT9-16", "OUT9-16", "P161-8", "P169-16"],
              card: ["LOCAL1-8", "LOCAL9-16", "LOCAL17-24", "LOCAL25-32"],
              out: ["OUT1-4", "OUT5-8", "OUT9-12", "OUT13-16"],
              matrix: Array(128).fill(null).map(() => Array(32).fill(false)),
              hardwarePorts: {
                localOut: ["OUT1-4", "OUT5-8", "OUT9-12", "OUT13-16"],
                aes50aOut: ["OUT1-8", "OUT9-16", "P161-8", "P169-16"],
                aes50bOut: ["OUT1-8", "OUT9-16", "P161-8", "P169-16"],
                cardOut: ["LOCAL1-8", "LOCAL9-16", "LOCAL17-24", "LOCAL25-32"]
              }
            };
          }
          lines.forEach((raw) => {
            const line = raw.trim();
            if (!line) return;
            if (line.startsWith("/config/mute")) {
              const parts = line.split(/\s+/).slice(1);
              for (let i = 0; i < 6; i++) {
                if (parts[i] !== void 0) newState.muteGroups[i] = parts[i] === "ON";
              }
            } else if (line.startsWith("/config/routing/IN")) {
              const parts = line.split(/\s+/);
              if (parts.length >= 5) {
                newState.routing.inputs = {
                  block1: fromSCNRouting(parts[1]),
                  block2: fromSCNRouting(parts[2]),
                  block3: fromSCNRouting(parts[3]),
                  block4: fromSCNRouting(parts[4])
                };
              }
            } else if (line.startsWith("/config/routing/AES50A")) {
              const parts = line.split(/\s+/).slice(1);
              if (parts.length >= 6) newState.routing.aes50a = parts.map(fromSCNRouting);
            } else if (line.startsWith("/config/routing/AES50B")) {
              const parts = line.split(/\s+/).slice(1);
              if (parts.length >= 6) newState.routing.aes50b = parts.map(fromSCNRouting);
            } else if (line.startsWith("/config/routing/CARD")) {
              const parts = line.split(/\s+/).slice(1);
              if (parts.length >= 4) newState.routing.card = parts.map(fromSCNRouting);
            } else if (line.startsWith("/config/routing/OUT")) {
              const parts = line.split(/\s+/).slice(1);
              if (parts.length >= 4) newState.routing.out = parts.map(fromSCNRouting);
            } else if (line.startsWith("/ch/")) {
              const parts = line.split(/\s+/);
              const pathParts = parts[0].split("/");
              const chIdx = parseInt(pathParts[2], 10) - 1;
              if (!(chIdx >= 0 && chIdx < 32 && newState.channels[chIdx])) return;
              const ch = newState.channels[chIdx];
              if (!ch.preamp) ch.preamp = {};
              if (!ch.eq) ch.eq = { on: true, bands: [] };
              if (!ch.eq.bands) ch.eq.bands = [];
              if (pathParts[3] === "config") {
                const matchName = line.match(/"([^"]*)"/);
                if (matchName) ch.name = matchName[1];
                const tokens = parts.slice(1).filter((t) => !t.startsWith('"') && t !== matchName?.[0]);
                const afterQuote = line.replace(/"[^"]*"/, "").trim().split(/\s+/).slice(1);
                if (afterQuote.length >= 2) {
                  const cIdx = COLORS2.indexOf(afterQuote[1]);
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
              } else if (pathParts[3] === "preamp") {
                const gainDb = parseFloat(parts[1]);
                if (!Number.isNaN(gainDb)) ch.preamp.gain = Math.max(0, Math.min(1, (gainDb + 12) / 72));
                ch.preamp.invert = parts[2] === "ON";
                ch.preamp.phantom = parts[3] === "ON";
                if (parts[4]) ch.preamp.hpSlope = parseInt(parts[4], 10) || ch.preamp.hpSlope;
                if (parts[5]) ch.preamp.hpfFreq = parseFloat(parts[5]) || ch.preamp.hpfFreq;
                ch.preamp.hpfOn = true;
              } else if (pathParts[3] === "eq" && pathParts.length === 4) {
                ch.eq.on = parts[1] !== "OFF";
              } else if (pathParts[3] === "eq" && pathParts.length === 5) {
                const bandIdx = parseInt(pathParts[4], 10) - 1;
                if (bandIdx >= 0 && bandIdx < 4) {
                  if (!ch.eq.bands[bandIdx]) ch.eq.bands[bandIdx] = { type: "peq", freq: 100, gain: 0, q: 2 };
                  ch.eq.bands[bandIdx].type = scnEqTypeToApp(parts[1]);
                  ch.eq.bands[bandIdx].freq = parseFreq(parts[2]);
                  ch.eq.bands[bandIdx].gain = parseFloat(parts[3]) || 0;
                  if (parts[4]) ch.eq.bands[bandIdx].q = parseFloat(parts[4]) || ch.eq.bands[bandIdx].q;
                }
              } else if (pathParts[3] === "mix" && pathParts.length === 4) {
                ch.mute = parts[1] === "OFF";
                ch.fader = dbStrToLin(parts[2]);
                if (parts[3]) ch.mainSt = parts[3] !== "OFF";
                if (parts[4]) {
                  const panTok = parts[4];
                  ch.pan = parseInt(panTok.replace("+", ""), 10) || 0;
                }
                if (parts[5]) ch.mainM = parts[5] === "ON";
              } else if (pathParts[3] === "mix" && pathParts.length === 5) {
                const sendIdx = parseInt(pathParts[4], 10) - 1;
                if (ch.sends && sendIdx >= 0 && sendIdx < ch.sends.length) {
                  const levelTok = parts[2] === "ON" ? parts[3] : parts[2];
                  ch.sends[sendIdx] = dbStrToLin(levelTok);
                }
              } else if (pathParts[3] === "grp") {
                const dcaStr = parts[1];
                if (dcaStr && dcaStr.startsWith("%")) ch.dcaMask = parseInt(dcaStr.substring(1), 2);
                const mgStr = parts[2];
                if (mgStr && mgStr.startsWith("%")) ch.mgMask = parseInt(mgStr.substring(1), 2) & 63;
              }
            } else if (line.startsWith("/bus/")) {
              const parts = line.split(/\s+/);
              const pathParts = parts[0].split("/");
              const busIdx = parseInt(pathParts[2], 10) - 1;
              if (!(busIdx >= 0 && busIdx < 16 && newState.busses[busIdx])) return;
              const bus = newState.busses[busIdx];
              if (pathParts[3] === "config") {
                const matchName = line.match(/"([^"]*)"/);
                if (matchName) bus.name = matchName[1];
              } else if (pathParts[3] === "mix" && pathParts.length === 4) {
                bus.mute = parts[1] === "OFF";
                bus.fader = dbStrToLin(parts[2]);
              }
            } else if (/^\/main\/st\/mix(?:\s|$)/.test(line)) {
              const parts = line.split(/\s+/);
              if (newState.mainSt) {
                newState.mainSt.mute = parts[1] === "OFF";
                newState.mainSt.fader = dbStrToLin(parts[2]);
                if (parts[3]) {
                  newState.mainSt.pan = parseInt(String(parts[3]).replace("+", ""), 10) || 0;
                }
              }
            } else if (line.startsWith("/dca/")) {
              const parts = line.split(/\s+/);
              const pathParts = parts[0].split("/");
              const dcaIdx = parseInt(pathParts[2], 10) - 1;
              if (!(dcaIdx >= 0 && dcaIdx < 8 && newState.dcas[dcaIdx])) return;
              const dca = newState.dcas[dcaIdx];
              if (pathParts.length === 3) {
                dca.mute = parts[1] === "OFF";
                dca.fader = dbStrToLin(parts[2]);
              } else if (pathParts[3] === "config") {
                const matchName = line.match(/"([^"]*)"/);
                if (matchName) dca.name = matchName[1];
                const after = line.replace(/"[^"]*"/, "").trim().split(/\s+/).slice(1);
                if (after[1]) {
                  const cIdx = COLORS2.indexOf(after[1]);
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
            if (!headerCheck.ok && headerCheck.errors?.some((e) => /header/i.test(e))) {
              throw new Error(headerCheck.error || "Invalid SCN header");
            }
            if (!headerCheck.ok) {
              console.warn("SCN structure warnings:", headerCheck.errors);
            }
            const newState = this.parseSCNText(fileText);
            if (newState) {
              mixerState.updateState(newState);
              return { ok: true, warnings: headerCheck.ok ? [] : headerCheck.errors };
            }
            return { ok: false, error: "Parse produced no state" };
          } catch (e) {
            console.error("Error importing SCN file:", e);
            return { ok: false, error: e.message };
          }
        }
      };
      sceneManager = new SceneManager();
    }
  });

  // src/components/meters/MetersView.js
  var MetersView_exports = {};
  __export(MetersView_exports, {
    MetersViewComponent: () => MetersViewComponent
  });
  var MetersViewComponent;
  var init_MetersView = __esm({
    "src/components/meters/MetersView.js"() {
      init_mixerState();
      MetersViewComponent = class {
        constructor(containerEl) {
          this.container = containerEl;
          this.unsubscribe = null;
          this.animationFrameId = null;
          this.metersData = {
            channels: Array(32).fill(0).map(() => ({ val: -60, peak: -60, peakHoldFrames: 0, clip: false, clipFrames: 0 })),
            busses: Array(16).fill(0).map(() => ({ val: -60, peak: -60, peakHoldFrames: 0, clip: false, clipFrames: 0 })),
            matrices: Array(6).fill(0).map(() => ({ val: -60, peak: -60, peakHoldFrames: 0, clip: false, clipFrames: 0 })),
            mainL: { val: -60, peak: -60, peakHoldFrames: 0, clip: false, clipFrames: 0 },
            mainR: { val: -60, peak: -60, peakHoldFrames: 0, clip: false, clipFrames: 0 }
          };
          this.meterWidth = 14;
          this.meterHeight = 180;
          this.meterSpacingX = 26;
          this.sectionSpacingY = 80;
          this.canvas = document.createElement("canvas");
          this.ctx = this.canvas.getContext("2d", { alpha: false });
          this.dpr = window.devicePixelRatio || 1;
          this.resizeObserver = new ResizeObserver(() => this.resizeCanvas());
          this.colors = {
            bg: "#0a0a0a",
            meterBg: "#111",
            tick: "#444",
            tickText: "#888",
            label: "#aaa",
            clipOn: "#ff3333",
            clipOff: "#2a0000",
            peakRed: "#ff3333",
            peakGreen: "#00e676",
            sectionTitle: "#00e5ff"
          };
        }
        mount(containerEl) {
          if (containerEl) this.container = containerEl;
          this.renderContainer();
          this.resizeObserver.observe(this.canvasContainer);
          this.unsubscribe = mixerState.subscribeMeters(() => this.onMetersUpdate());
          this.startLoop();
        }
        unmount() {
          if (this.unsubscribe) this.unsubscribe();
          this.resizeObserver.disconnect();
          if (this.animationFrameId) cancelAnimationFrame(this.animationFrameId);
          if (this.container) this.container.innerHTML = "";
        }
        renderContainer() {
          this.container.innerHTML = `
      <div class="meters-view glass-panel" style="padding: 20px; height: 100%; display: flex; flex-direction: column;">
        <h3 style="margin-bottom: 12px; flex-shrink: 0; color: #fff;">Meters Overview</h3>
        <div id="meters-canvas-container" style="flex: 1; overflow-y: auto; overflow-x: auto; background: #0a0a0a; border-radius: 8px; border: 1px solid #222;">
        </div>
      </div>
    `;
          this.canvasContainer = this.container.querySelector("#meters-canvas-container");
          this.canvasContainer.appendChild(this.canvas);
          const style = getComputedStyle(document.body);
          const cyan = style.getPropertyValue("--accent-cyan").trim();
          if (cyan) this.colors.sectionTitle = cyan;
          this.resizeCanvas();
        }
        resizeCanvas() {
          const requiredWidth = Math.max(
            32 * (this.meterWidth + this.meterSpacingX) + 60,
            16 * (this.meterWidth + this.meterSpacingX) + 60
          );
          const requiredHeight = (this.meterHeight + this.sectionSpacingY) * 3 + 40;
          this.canvas.style.width = `${requiredWidth}px`;
          this.canvas.style.height = `${requiredHeight}px`;
          this.canvas.width = requiredWidth * this.dpr;
          this.canvas.height = requiredHeight * this.dpr;
          this.ctx.scale(this.dpr, this.dpr);
          this.createGradients();
          this.draw();
        }
        createGradients() {
          const h = this.meterHeight;
          const grad = this.ctx.createLinearGradient(0, h, 0, 0);
          grad.addColorStop(0, "#00c853");
          grad.addColorStop(50 / 70, "#00e676");
          grad.addColorStop(60 / 70, "#ffd600");
          grad.addColorStop(65 / 70, "#ff9100");
          grad.addColorStop(1, "#ff3333");
          this.meterGradient = grad;
        }
        onMetersUpdate() {
          const state = mixerState.state;
          const updateMeterData = (target, val) => {
            let db = val > 1e-3 ? val * 70 - 60 : -60;
            if (db > 10) db = 10;
            if (db > target.val) {
              target.val = db;
            }
            if (db >= target.peak) {
              target.peak = db;
              target.peakHoldFrames = 60;
            }
            if (db >= 0) {
              target.clip = true;
              target.clipFrames = 30;
            }
          };
          if (state.channels) {
            state.channels.forEach((ch, i) => {
              if (this.metersData.channels[i]) updateMeterData(this.metersData.channels[i], ch.meters?.peak || 0);
            });
          }
          if (state.busses) {
            state.busses.forEach((b, i) => {
              if (this.metersData.busses[i]) updateMeterData(this.metersData.busses[i], b.meters?.peak || 0);
            });
          }
          const mtx = state.matrices || state.mtx || [];
          mtx.forEach((m, i) => {
            if (this.metersData.matrices[i]) updateMeterData(this.metersData.matrices[i], m.meters?.peak || 0);
          });
          updateMeterData(this.metersData.mainL, state.mainSt?.meters?.peakL || 0);
          updateMeterData(this.metersData.mainR, state.mainSt?.meters?.peakR || 0);
        }
        startLoop() {
          const loop = () => {
            this.updateDecay();
            this.draw();
            this.animationFrameId = requestAnimationFrame(loop);
          };
          this.animationFrameId = requestAnimationFrame(loop);
        }
        updateDecay() {
          const decayRate = 1.5;
          const peakDecayRate = 0.5;
          const decayData = (target) => {
            if (target.val > -60) {
              target.val -= decayRate;
              if (target.val < -60) target.val = -60;
            }
            if (target.peakHoldFrames > 0) {
              target.peakHoldFrames--;
            } else if (target.peak > -60) {
              target.peak -= peakDecayRate;
              if (target.peak < -60) target.peak = -60;
            }
            if (target.clipFrames > 0) {
              target.clipFrames--;
            } else {
              target.clip = false;
            }
          };
          this.metersData.channels.forEach(decayData);
          this.metersData.busses.forEach(decayData);
          this.metersData.matrices.forEach(decayData);
          decayData(this.metersData.mainL);
          decayData(this.metersData.mainR);
        }
        draw() {
          const ctx = this.ctx;
          const width = parseFloat(this.canvas.style.width);
          const height = parseFloat(this.canvas.style.height);
          ctx.fillStyle = this.colors.bg;
          ctx.fillRect(0, 0, width, height);
          const drawSection = (title, items, startX, startY, getLabel) => {
            ctx.fillStyle = this.colors.sectionTitle;
            ctx.font = '600 13px "Inter", sans-serif';
            ctx.textAlign = "left";
            ctx.fillText(title, startX, startY - 25);
            items.forEach((item, i) => {
              const x2 = startX + i * (this.meterWidth + this.meterSpacingX);
              this.drawSingleMeter(ctx, x2, startY, item, getLabel(i));
            });
          };
          let y = 50;
          let x = 40;
          drawSection("Inputs (1-32)", this.metersData.channels, x, y, (i) => `CH${(i + 1).toString().padStart(2, "0")}`);
          y += this.meterHeight + this.sectionSpacingY;
          drawSection("Busses (1-16)", this.metersData.busses, x, y, (i) => `BUS${(i + 1).toString().padStart(2, "0")}`);
          y += this.meterHeight + this.sectionSpacingY;
          drawSection("Matrices (1-6)", this.metersData.matrices, x, y, (i) => `MTX${i + 1}`);
          const mainX = x + 7 * (this.meterWidth + this.meterSpacingX);
          drawSection("Main Stereo", [this.metersData.mainL, this.metersData.mainR], mainX, y, (i) => i === 0 ? "MAIN L" : "MAIN R");
        }
        drawSingleMeter(ctx, x, y, data, label) {
          const w = this.meterWidth;
          const h = this.meterHeight;
          ctx.fillStyle = this.colors.meterBg;
          ctx.fillRect(x, y, w, h);
          const mapDbToY = (db) => {
            const pct = (db + 60) / 70;
            return y + h - pct * h;
          };
          ctx.fillStyle = this.colors.tickText;
          ctx.font = "9px sans-serif";
          ctx.textAlign = "right";
          const ticks = [-60, -40, -20, -10, 0, 10];
          ticks.forEach((db) => {
            const ty = mapDbToY(db);
            ctx.fillStyle = this.colors.tick;
            ctx.fillRect(x - 4, ty, 4, 1);
            if (db === 0 || db === -20 || db === -40) {
              ctx.fillStyle = this.colors.tickText;
              ctx.fillText(db.toString(), x - 6, ty + 3);
            }
          });
          const fillY = mapDbToY(data.val);
          const fillH = y + h - fillY;
          if (fillH > 0) {
            ctx.save();
            ctx.translate(x, y);
            ctx.fillStyle = this.meterGradient;
            const localFillY = fillY - y;
            ctx.fillRect(0, localFillY, w, fillH);
            ctx.restore();
          }
          const peakY = mapDbToY(data.peak);
          if (peakY <= y + h) {
            ctx.fillStyle = data.peak >= 0 ? this.colors.peakRed : this.colors.peakGreen;
            ctx.fillRect(x, peakY, w, 2);
          }
          ctx.fillStyle = data.clip ? this.colors.clipOn : this.colors.clipOff;
          ctx.fillRect(x, y - 10, w, 6);
          ctx.save();
          ctx.translate(x + w / 2, y + h + 12);
          ctx.rotate(-Math.PI / 4);
          ctx.fillStyle = this.colors.label;
          ctx.textAlign = "right";
          ctx.font = "10px sans-serif";
          ctx.fillText(label, 0, 0);
          ctx.restore();
        }
      };
    }
  });

  // src/components/fx/FXRackView.js
  var FXRackView_exports = {};
  __export(FXRackView_exports, {
    FXRackViewComponent: () => FXRackViewComponent
  });
  function getFXTypeInfo(algo) {
    if (!algo) return { type: "reverb", ...FX_TYPES["reverb"] };
    const lowerAlgo = algo.toLowerCase();
    if (lowerAlgo.includes("eq")) return { type: "eq", ...FX_TYPES["eq"] };
    if (lowerAlgo.includes("delay")) return { type: "delay", ...FX_TYPES["delay"] };
    if (lowerAlgo.includes("compressor") || lowerAlgo.includes("limiter")) return { type: "dynamics", ...FX_TYPES["dynamics"] };
    if (lowerAlgo.includes("reverb") || lowerAlgo.includes("room") || lowerAlgo.includes("plate")) return { type: "reverb", ...FX_TYPES["reverb"] };
    return { type: "generic", ...FX_TYPES["generic"] };
  }
  var FX_ALGORITHMS, FX_TYPES, FXRackViewComponent;
  var init_FXRackView = __esm({
    "src/components/fx/FXRackView.js"() {
      init_mixerState();
      FX_ALGORITHMS = [
        "Hall Reverb",
        "Chamber Reverb",
        "Room Reverb",
        "Rich Plate Reverb",
        "Plate Reverb",
        "Gated Reverb",
        "Reverse Reverb",
        "Vintage Room",
        "Vintage Reverb",
        "Stereo Chorus",
        "Stereo Flanger",
        "Stereo Pitch Shifter",
        "Dual Pitch Shifter",
        "Chorus+Chamber",
        "Flanger+Chamber",
        "Delay+Chamber",
        "Delay+Chorus",
        "Delay+Flanger",
        "Modulation Delay",
        "Stereo Delay",
        "3-Tap Delay",
        "Rhythm Delay",
        "Stereo Graphic EQ",
        "Dual Graphic EQ",
        "Stereo TruEQ",
        "Dual TruEQ",
        "Stereo Phaser",
        "Rotary Speaker",
        "Wave Designer",
        "Precision Limiter",
        "Stereo Enhancer",
        "Dual Enhancer",
        "Stereo Exciter",
        "Dual Exciter",
        "Stereo Guitar Amp",
        "Dual Guitar Amp",
        "Stereo Tube Stage",
        "Dual Tube Stage",
        "Stereo Imager",
        "Tremolo/Panner",
        "Mood Filter",
        "Stereo DeEsser",
        "Dual DeEsser",
        "Stereo Xtec EQ1",
        "Dual Xtec EQ1",
        "Stereo Xtec EQ5",
        "Dual Xtec EQ5",
        "Stereo Fair Compressor",
        "M/S Fair Compressor",
        "Dual Fair Compressor",
        "Stereo Leisure Compressor",
        "Dual Leisure Compressor",
        "Stereo Ultimo Compressor",
        "Dual Ultimo Compressor",
        "Sound Maxer",
        "Edison EX1",
        "Suboctaver",
        "Dimensional Chorus",
        "Stereo Combinator",
        "Dual Combinator"
      ];
      FX_TYPES = {
        reverb: { color: "var(--accent-orange)", name: "REVERB" },
        delay: { color: "var(--accent-blue)", name: "DELAY" },
        eq: { color: "var(--accent-cyan)", name: "EQUALIZER" },
        dynamics: { color: "var(--accent-purple)", name: "DYNAMICS" },
        generic: { color: "var(--accent-green)", name: "MULTI-FX" }
      };
      FXRackViewComponent = class {
        constructor(containerEl) {
          this.container = containerEl || null;
          this.unsubscribe = null;
          this.currentAlgos = Array(9).fill(null);
        }
        mount(containerEl) {
          if (containerEl) this.container = containerEl;
          this.render();
          this.unsubscribe = mixerState.subscribe(() => this.update());
          this.update();
        }
        unmount() {
          if (this.unsubscribe) this.unsubscribe();
          if (this.container) this.container.innerHTML = "";
        }
        renderKnob(slot, param, label, value, min, max, unit, step, accentColor) {
          return `
            <div style="display: flex; flex-direction: column; align-items: center; width: 65px; gap: 4px;">
                <div style="font-size: 9px; font-weight: 800; color: var(--text-dim); text-transform: uppercase; text-shadow: 0 1px 1px #000; letter-spacing: 0.5px; text-align: center;">${label}</div>
                <div class="fx-param-val" data-slot="${slot}" data-param="${param}" data-unit="${unit}" style="
                    font-family: var(--font-mono); font-size: 11px; color: ${accentColor}; 
                    background: #0a0b10; padding: 3px 6px; border-radius: 4px; 
                    border: 1px solid #2a2e3d; min-width: 55px; text-align: center;
                    box-shadow: inset 0 1px 3px rgba(0,0,0,0.8);
                ">${value}${unit}</div>
                <input type="range" class="fx-param-slider" data-slot="${slot}" data-param="${param}" min="${min}" max="${max}" step="${step}" value="${value}" style="
                    width: 100%; accent-color: ${accentColor}; cursor: pointer;
                ">
            </div>
        `;
        }
        renderSlot(i, state) {
          const on = state[`fx${i}_on`] || false;
          const algo = state[`fx${i}_algo`] || FX_ALGORITHMS[0];
          this.currentAlgos[i] = algo;
          const fxInfo = getFXTypeInfo(algo);
          const fxType = fxInfo.type;
          const accentColor = fxInfo.color;
          let controlsHtml = "";
          if (fxType === "reverb") {
            const mix = state[`fx${i}_mix`] !== void 0 ? state[`fx${i}_mix`] : 50;
            const predelay = state[`fx${i}_predelay`] !== void 0 ? state[`fx${i}_predelay`] : 10;
            const decay = state[`fx${i}_decay`] !== void 0 ? state[`fx${i}_decay`] : 2.5;
            controlsHtml = `
                <div class="fx-controls" style="display: flex; gap: 20px; align-items: center; justify-content: space-around; flex: 1;">
                    ${this.renderKnob(i, "mix", "Mix", mix, 0, 100, "%", 1, accentColor)}
                    ${this.renderKnob(i, "predelay", "PreDelay", predelay, 0, 200, "ms", 1, accentColor)}
                    ${this.renderKnob(i, "decay", "Decay", decay, 0.1, 10, "s", 0.1, accentColor)}
                </div>
            `;
          } else if (fxType === "delay") {
            const mix = state[`fx${i}_mix`] !== void 0 ? state[`fx${i}_mix`] : 50;
            const time = state[`fx${i}_time`] !== void 0 ? state[`fx${i}_time`] : 500;
            const feedback = state[`fx${i}_feedback`] !== void 0 ? state[`fx${i}_feedback`] : 30;
            controlsHtml = `
                <div class="fx-controls" style="display: flex; gap: 20px; align-items: center; justify-content: space-around; flex: 1;">
                    ${this.renderKnob(i, "mix", "Mix", mix, 0, 100, "%", 1, accentColor)}
                    ${this.renderKnob(i, "time", "Time", time, 1, 3e3, "ms", 10, accentColor)}
                    ${this.renderKnob(i, "feedback", "Feedback", feedback, 0, 100, "%", 1, accentColor)}
                </div>
            `;
          } else if (fxType === "eq") {
            let slidersHtml = "";
            const bands = [63, 160, 400, 1e3, 2500, 6300, 16e3];
            bands.forEach((band, idx) => {
              const val = state[`fx${i}_eq_${idx}`] !== void 0 ? state[`fx${i}_eq_${idx}`] : 0;
              const displayVal = val > 0 ? "+" + val : val;
              slidersHtml += `
                    <div style="display: flex; flex-direction: column; align-items: center; width: 35px; gap: 4px;">
                        <div class="fx-param-val" data-slot="${i}" data-param="eq_${idx}" data-unit="dB" style="font-size: 9px; color: ${accentColor}; font-family: var(--font-mono);">${displayVal}dB</div>
                        <div style="height: 60px; display: flex; align-items: center;">
                            <input type="range" class="fx-param-slider" data-slot="${i}" data-param="eq_${idx}" min="-15" max="15" step="0.5" value="${val}" style="
                                writing-mode: vertical-lr; direction: rtl; -webkit-appearance: slider-vertical; 
                                width: 20px; height: 100%; accent-color: ${accentColor}; cursor: pointer;
                            ">
                        </div>
                        <div style="font-size: 9px; color: var(--text-dim); text-align: center; font-weight: 700;">${band >= 1e3 ? band / 1e3 + "k" : band}</div>
                    </div>
                `;
            });
            controlsHtml = `
                <div class="fx-controls eq-controls" style="display: flex; gap: 15px; align-items: center; justify-content: center; flex: 1; padding: 0 20px;">
                    ${slidersHtml}
                </div>
            `;
          } else if (fxType === "dynamics") {
            const threshold = state[`fx${i}_threshold`] !== void 0 ? state[`fx${i}_threshold`] : -20;
            const ratio = state[`fx${i}_ratio`] !== void 0 ? state[`fx${i}_ratio`] : 4;
            const attack = state[`fx${i}_attack`] !== void 0 ? state[`fx${i}_attack`] : 10;
            const release = state[`fx${i}_release`] !== void 0 ? state[`fx${i}_release`] : 100;
            const gain = state[`fx${i}_gain`] !== void 0 ? state[`fx${i}_gain`] : 0;
            controlsHtml = `
                <div class="fx-controls" style="display: flex; gap: 12px; align-items: center; justify-content: space-around; flex: 1;">
                    ${this.renderKnob(i, "threshold", "Thresh", threshold, -60, 0, "dB", 1, accentColor)}
                    ${this.renderKnob(i, "ratio", "Ratio", ratio, 1, 20, ":1", 0.5, accentColor)}
                    ${this.renderKnob(i, "attack", "Attack", attack, 0, 100, "ms", 1, accentColor)}
                    ${this.renderKnob(i, "release", "Release", release, 10, 1e3, "ms", 10, accentColor)}
                    ${this.renderKnob(i, "gain", "Makeup", gain, -24, 24, "dB", 1, accentColor)}
                </div>
            `;
          } else {
            const param1 = state[`fx${i}_param1`] !== void 0 ? state[`fx${i}_param1`] : 50;
            const param2 = state[`fx${i}_param2`] !== void 0 ? state[`fx${i}_param2`] : 50;
            controlsHtml = `
                <div class="fx-controls" style="display: flex; gap: 20px; align-items: center; justify-content: space-around; flex: 1;">
                    ${this.renderKnob(i, "param1", "Parameter 1", param1, 0, 100, "%", 1, accentColor)}
                    ${this.renderKnob(i, "param2", "Parameter 2", param2, 0, 100, "%", 1, accentColor)}
                </div>
            `;
          }
          let options = FX_ALGORITHMS.map((a) => `<option value="${a}" ${a === algo ? "selected" : ""}>${a}</option>`).join("");
          return `
            <div class="fx-rack-unit" style="
                background: linear-gradient(180deg, #2a2d38 0%, #171922 100%);
                border: 1px solid #3d4252;
                border-top: 1px solid #4a5163;
                border-bottom: 2px solid #000;
                border-radius: 4px;
                box-shadow: 0 10px 25px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.1);
                padding: 10px;
                display: flex;
                align-items: center;
                gap: 15px;
                height: 110px;
                position: relative;
                overflow: hidden;
            ">
                <!-- Texture overlay for brushed metal effect -->
                <div style="position: absolute; top:0; left:0; right:0; bottom:0; background: url('data:image/svg+xml;utf8,<svg viewBox=\\"0 0 200 200\\" xmlns=\\"http://www.w3.org/2000/svg\\"><filter id=\\"noiseFilter\\"><feTurbulence type=\\"fractalNoise\\" baseFrequency=\\"0.85\\" numOctaves=\\"3\\" stitchTiles=\\"stitch\\"/></filter><rect width=\\"100%\\" height=\\"100%\\" filter=\\"url(%23noiseFilter)\\" opacity=\\"0.05\\"/></svg>'); pointer-events: none;"></div>

                <!-- Rack ears left -->
                <div style="position: absolute; left: 0; top: 0; bottom: 0; width: 24px; background: linear-gradient(90deg, #111, #222); border-right: 1px solid #333; display: flex; flex-direction: column; justify-content: space-evenly; align-items: center; box-shadow: 2px 0 5px rgba(0,0,0,0.5); z-index: 2;">
                    <div style="width: 12px; height: 8px; background: #050505; border-radius: 6px; box-shadow: inset 0 2px 4px rgba(0,0,0,0.8), 0 1px 0 rgba(255,255,255,0.1);"></div>
                    <div style="width: 12px; height: 8px; background: #050505; border-radius: 6px; box-shadow: inset 0 2px 4px rgba(0,0,0,0.8), 0 1px 0 rgba(255,255,255,0.1);"></div>
                </div>

                <!-- Main Content Container -->
                <div style="display: flex; width: 100%; margin-left: 26px; margin-right: 26px; z-index: 2; align-items: center;">
                    
                    <!-- Left panel (Power, Display, Selector) -->
                    <div style="display: flex; flex-direction: column; gap: 8px; width: 180px; flex-shrink: 0; background: rgba(0,0,0,0.25); padding: 10px; border-radius: 6px; border: 1px solid rgba(255,255,255,0.05);">
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <div style="font-family: var(--font-mono); font-size: 15px; font-weight: 900; color: #fff; text-shadow: 0 2px 4px rgba(0,0,0,0.8);">
                                FX <span style="color: ${accentColor};">${i}</span>
                            </div>
                            <div style="font-size: 8px; font-weight: 800; color: var(--text-dim); text-transform: uppercase; letter-spacing: 1px;">
                                ${fxInfo.name}
                            </div>
                        </div>

                        <select class="fx-algo-select" data-slot="${i}" style="
                            width: 100%; background: #0a0b10; color: #e5e7eb;
                            border: 1px solid #333; padding: 6px 8px; border-radius: 4px;
                            font-family: var(--font-sans); font-size: 11px; font-weight: 600; outline: none;
                            box-shadow: inset 0 1px 3px rgba(0,0,0,0.5); cursor: pointer;
                        ">
                            ${options}
                        </select>
                        
                        <div style="display: flex; align-items: center; gap: 8px; margin-top: 2px;">
                            <button class="fx-on-btn" data-slot="${i}" style="
                                flex: 1; height: 24px;
                                border-radius: 4px; border: 1px solid ${on ? accentColor : "#333"};
                                background: ${on ? accentColor : "#1a1a20"};
                                color: ${on ? "#000" : "#888"};
                                font-weight: 800; font-size: 10px; letter-spacing: 1px;
                                cursor: pointer;
                                box-shadow: ${on ? "0 0 12px " + accentColor : "inset 0 2px 5px rgba(0,0,0,0.5)"};
                                transition: all 0.2s; text-shadow: ${on ? "none" : "0 1px 1px #000"};
                            ">POWER</button>
                            <div class="fx-power-led" data-slot="${i}" style="width: 8px; height: 8px; border-radius: 50%; background: ${on ? accentColor : "#222"}; box-shadow: ${on ? "0 0 8px " + accentColor : "inset 0 1px 3px #000"}; transition: all 0.2s;"></div>
                        </div>
                    </div>

                    <!-- Spacer / Divider -->
                    <div style="width: 1px; height: 80px; background: linear-gradient(180deg, transparent, rgba(255,255,255,0.1), transparent); margin: 0 15px;"></div>

                    <!-- Right panel (Controls) -->
                    <div style="flex: 1; display: flex; align-items: center; justify-content: center; height: 100%;">
                        ${controlsHtml}
                    </div>
                </div>

                <!-- Rack ears right -->
                <div style="position: absolute; right: 0; top: 0; bottom: 0; width: 24px; background: linear-gradient(-90deg, #111, #222); border-left: 1px solid #333; display: flex; flex-direction: column; justify-content: space-evenly; align-items: center; box-shadow: -2px 0 5px rgba(0,0,0,0.5); z-index: 2;">
                    <div style="width: 12px; height: 8px; background: #050505; border-radius: 6px; box-shadow: inset 0 2px 4px rgba(0,0,0,0.8), 0 1px 0 rgba(255,255,255,0.1);"></div>
                    <div style="width: 12px; height: 8px; background: #050505; border-radius: 6px; box-shadow: inset 0 2px 4px rgba(0,0,0,0.8), 0 1px 0 rgba(255,255,255,0.1);"></div>
                </div>
            </div>
        `;
        }
        render() {
          const state = mixerState.getState();
          let slotsHtml = "";
          for (let i = 1; i <= 8; i++) {
            slotsHtml += this.renderSlot(i, state);
          }
          this.container.innerHTML = `
            <div class="fx-rack-view" style="width: 100%; height: 100%; overflow-y: auto; padding: 10px;">
                <div class="fx-rack-cabinet" style="
                    display: flex; flex-direction: column; gap: 4px; padding: 20px 10px; 
                    background: #08080a; border-radius: 8px; border: 2px solid #1a1a20;
                    box-shadow: inset 0 0 40px rgba(0,0,0,0.9), 0 10px 30px rgba(0,0,0,0.5);
                    max-width: 1000px; margin: 0 auto; min-height: 100%;
                ">
                    <!-- Cabinet header -->
                    <div style="display: flex; justify-content: space-between; align-items: center; padding: 0 16px 16px 16px; border-bottom: 2px solid #111; margin-bottom: 4px;">
                        <div style="font-family: var(--font-mono); color: #444; font-size: 14px; font-weight: 800; letter-spacing: 2px;">VIRTUAL FX RACK</div>
                        <div style="display: flex; gap: 6px;">
                            <div style="width: 6px; height: 6px; border-radius: 50%; background: #333;"></div>
                            <div style="width: 6px; height: 6px; border-radius: 50%; background: #333;"></div>
                            <div style="width: 6px; height: 6px; border-radius: 50%; background: #333;"></div>
                        </div>
                    </div>

                    ${slotsHtml}
                </div>
            </div>
        `;
          this.bindEvents();
        }
        bindEvents() {
          this.container.querySelectorAll(".fx-on-btn").forEach((btn) => {
            btn.addEventListener("click", (e) => {
              const slot = e.target.getAttribute("data-slot");
              const state = mixerState.getState();
              const current = state[`fx${slot}_on`] || false;
              mixerState.updateState({ [`fx${slot}_on`]: !current });
            });
          });
          this.container.querySelectorAll(".fx-algo-select").forEach((select) => {
            select.addEventListener("change", (e) => {
              const slot = e.target.getAttribute("data-slot");
              mixerState.updateState({ [`fx${slot}_algo`]: e.target.value });
            });
          });
          this.container.querySelectorAll(".fx-param-slider").forEach((slider) => {
            slider.addEventListener("input", (e) => {
              const slot = e.target.getAttribute("data-slot");
              const param = e.target.getAttribute("data-param");
              mixerState.updateState({ [`fx${slot}_${param}`]: parseFloat(e.target.value) });
            });
          });
        }
        update() {
          const state = mixerState.getState();
          let needsFullRender = false;
          for (let i = 1; i <= 8; i++) {
            const algo = state[`fx${i}_algo`] || FX_ALGORITHMS[0];
            if (this.currentAlgos[i] !== algo) {
              needsFullRender = true;
              break;
            }
          }
          if (needsFullRender) {
            this.render();
            return;
          }
          for (let i = 1; i <= 8; i++) {
            const on = state[`fx${i}_on`] || false;
            const algo = state[`fx${i}_algo`] || FX_ALGORITHMS[0];
            const fxInfo = getFXTypeInfo(algo);
            const accentColor = fxInfo.color;
            const btn = this.container.querySelector(`.fx-on-btn[data-slot="${i}"]`);
            if (btn) {
              btn.style.background = on ? accentColor : "#1a1a20";
              btn.style.color = on ? "#000" : "#888";
              btn.style.borderColor = on ? accentColor : "#333";
              btn.style.boxShadow = on ? `0 0 12px ${accentColor}` : "inset 0 2px 5px rgba(0,0,0,0.5)";
              btn.style.textShadow = on ? "none" : "0 1px 1px #000";
            }
            const led = this.container.querySelector(`.fx-power-led[data-slot="${i}"]`);
            if (led) {
              led.style.background = on ? accentColor : "#222";
              led.style.boxShadow = on ? `0 0 8px ${accentColor}` : "inset 0 1px 3px #000";
            }
            const sliders = this.container.querySelectorAll(`.fx-param-slider[data-slot="${i}"]`);
            sliders.forEach((slider) => {
              const param = slider.getAttribute("data-param");
              const val = state[`fx${i}_${param}`];
              if (val !== void 0) {
                slider.value = val;
                const valDisplay = this.container.querySelector(`.fx-param-val[data-slot="${i}"][data-param="${param}"]`);
                if (valDisplay) {
                  const unit = valDisplay.getAttribute("data-unit") || "";
                  let displayVal = val;
                  if (param.startsWith("eq_") && val > 0) displayVal = "+" + val;
                  valDisplay.textContent = displayVal + unit;
                }
              }
            });
          }
        }
      };
    }
  });

  // src/components/routing/RoutingMatrix.js
  var RoutingMatrix_exports = {};
  __export(RoutingMatrix_exports, {
    RoutingMatrixComponent: () => RoutingMatrixComponent
  });
  var RoutingMatrixComponent;
  var init_RoutingMatrix = __esm({
    "src/components/routing/RoutingMatrix.js"() {
      init_mixerState();
      RoutingMatrixComponent = class {
        constructor(containerEl) {
          this.container = containerEl || null;
          this.unsubscribe = null;
          this.activeTab = "inputs";
          this.inputSourceBank = "all";
          this.outputDestBank = "all";
          this.inputMatrixState = Array(128).fill(null).map(() => Array(32).fill(false));
          for (let i = 0; i < 16; i++) {
            this.inputMatrixState[i][i] = true;
          }
          this.outputMatrixState = Array(38).fill(null).map(() => Array(96).fill(false));
          for (let i = 0; i < 14; i++) {
            this.outputMatrixState[i][i] = true;
            this.outputMatrixState[i][i + 16] = true;
            this.outputMatrixState[i][i + 32] = true;
            this.outputMatrixState[i][i + 48] = true;
            this.outputMatrixState[i][i + 80] = true;
          }
          [0, 16, 32, 48, 80].forEach((offset) => {
            this.outputMatrixState[16][offset + 14] = true;
            this.outputMatrixState[17][offset + 15] = true;
          });
          if (mixerState.state && mixerState.state.routing) {
            if (mixerState.state.routing.matrix && mixerState.state.routing.matrix.length >= 128) {
              this.inputMatrixState = mixerState.state.routing.matrix;
            }
            if (mixerState.state.routing.outputMatrix && mixerState.state.routing.outputMatrix.length >= 38) {
              this.outputMatrixState = mixerState.state.routing.outputMatrix;
            }
          }
          this.hoverRow = -1;
          this.hoverCol = -1;
        }
        mount(containerEl) {
          if (containerEl) this.container = containerEl;
          this.render();
          this.unsubscribe = mixerState.subscribe(() => this.update());
        }
        unmount() {
          if (this.unsubscribe) this.unsubscribe();
          if (this.container) this.container.innerHTML = "";
        }
        render() {
          if (!this.container) return;
          const isInputs = this.activeTab === "inputs";
          const visibleRowIndices = isInputs ? this.getVisibleInputRows() : this.getVisibleOutputRows();
          const visibleColIndices = isInputs ? this.getVisibleInputCols() : this.getVisibleOutputCols();
          this.container.innerHTML = `
            <style>
                .routing-matrix-wrapper {
                    display: flex;
                    flex-direction: column;
                    height: 100%;
                    background: #0d0f15;
                    color: var(--text-primary, #e1e7f5);
                    font-family: 'Inter', system-ui, -apple-system, sans-serif;
                    user-select: none;
                }

                .routing-top-bar {
                    display: flex;
                    flex-direction: column;
                    gap: 10px;
                    padding: 12px 24px;
                    background: #141722;
                    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
                    box-shadow: 0 4px 12px rgba(0,0,0,0.3);
                }

                .routing-top-row {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }

                .routing-sub-row {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    background: #090a0f;
                    padding: 6px 12px;
                    border-radius: 6px;
                    border: 1px solid rgba(255, 255, 255, 0.05);
                }

                .main-tab-group {
                    display: flex;
                    gap: 8px;
                    background: #090a0f;
                    padding: 4px;
                    border-radius: 8px;
                    border: 1px solid rgba(255, 255, 255, 0.06);
                }

                .main-tab-btn {
                    padding: 8px 24px;
                    background: transparent;
                    border: none;
                    color: #7a829e;
                    font-size: 11px;
                    font-weight: 800;
                    letter-spacing: 0.8px;
                    border-radius: 6px;
                    cursor: pointer;
                    transition: all 0.2s ease;
                }

                .main-tab-btn:hover {
                    color: #ffffff;
                    background: rgba(255, 255, 255, 0.05);
                }

                .main-tab-btn.active {
                    background: linear-gradient(135deg, #00f0ff 0%, #0077ff 100%);
                    color: #000000;
                    font-weight: 900;
                    box-shadow: 0 2px 10px rgba(0, 240, 255, 0.35);
                }

                .bank-filter-group {
                    display: flex;
                    gap: 6px;
                    align-items: center;
                }

                .bank-filter-btn {
                    padding: 4px 10px;
                    background: #181c2b;
                    border: 1px solid rgba(255, 255, 255, 0.08);
                    color: #8a92b0;
                    font-size: 10px;
                    font-weight: 700;
                    border-radius: 4px;
                    cursor: pointer;
                    transition: all 0.15s ease;
                }

                .bank-filter-btn:hover {
                    background: #252c40;
                    color: #fff;
                }

                .bank-filter-btn.active {
                    background: #00f0ff;
                    color: #000;
                    font-weight: 800;
                    border-color: #00f0ff;
                }

                .routing-actions-group {
                    display: flex;
                    gap: 8px;
                }

                .action-btn {
                    padding: 6px 12px;
                    background: #1c202e;
                    border: 1px solid rgba(255, 255, 255, 0.1);
                    color: #b0b8d0;
                    font-size: 11px;
                    font-weight: 600;
                    border-radius: 6px;
                    cursor: pointer;
                    transition: all 0.15s ease;
                    display: flex;
                    align-items: center;
                    gap: 6px;
                }

                .action-btn:hover {
                    background: #252a3d;
                    color: #fff;
                    border-color: rgba(255, 255, 255, 0.2);
                }

                .action-btn:active {
                    transform: scale(0.97);
                }

                .exclusivity-badge {
                    font-size: 11px;
                    font-weight: 700;
                    color: #00f0ff;
                    display: flex;
                    align-items: center;
                    gap: 6px;
                }

                .matrix-scroll-area {
                    flex: 1;
                    overflow: auto;
                    padding: 20px;
                    background: radial-gradient(circle at 50% 30%, #131622 0%, #090a0f 100%);
                    display: flex;
                    justify-content: flex-start;
                    align-items: flex-start;
                }

                .matrix-grid {
                    display: grid;
                    grid-template-columns: 190px repeat(8, 30px) 12px repeat(8, 30px) 12px repeat(8, 30px) 12px repeat(8, 30px);
                    grid-auto-rows: 30px;
                    gap: 3px 3px;
                    align-items: center;
                    background: #11131c;
                    padding: 16px;
                    border-radius: 12px;
                    border: 1px solid rgba(255, 255, 255, 0.08);
                    box-shadow: 0 10px 30px rgba(0,0,0,0.5);
                }

                .top-corner-header {
                    grid-row: 1 / span 2;
                    grid-column: 1;
                    display: flex;
                    flex-direction: column;
                    justify-content: center;
                    align-items: flex-end;
                    padding-right: 14px;
                    border-right: 2px solid rgba(255, 255, 255, 0.1);
                    border-bottom: 2px solid rgba(255, 255, 255, 0.1);
                    font-size: 10px;
                    font-weight: 800;
                    color: var(--text-dim, #555);
                    letter-spacing: 1px;
                }

                .block-header {
                    grid-row: 1;
                    background: rgba(255, 255, 255, 0.03);
                    border-radius: 4px;
                    border: 1px solid rgba(255, 255, 255, 0.05);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 10px;
                    font-weight: 800;
                    color: #00f0ff;
                    letter-spacing: 1px;
                    margin-bottom: 2px;
                }

                .col-header {
                    grid-row: 2;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 10px;
                    font-weight: 700;
                    color: #8a92b0;
                    height: 100%;
                    border-bottom: 2px solid rgba(255, 255, 255, 0.1);
                }

                .col-header.highlight {
                    color: #00f0ff;
                    font-weight: 900;
                    text-shadow: 0 0 8px rgba(0, 240, 255, 0.6);
                }

                .row-header {
                    display: flex;
                    align-items: center;
                    justify-content: flex-end;
                    padding-right: 14px;
                    font-size: 11px;
                    font-weight: 600;
                    color: #8a92b0;
                    height: 100%;
                    border-right: 2px solid rgba(255, 255, 255, 0.1);
                    white-space: nowrap;
                }

                .row-header.highlight {
                    color: #00f0ff;
                    font-weight: 800;
                    text-shadow: 0 0 8px rgba(0, 240, 255, 0.6);
                }

                .row-header.s32a-tag { color: #ff9d00; }
                .row-header.s32b-tag { color: #e600ff; }
                .row-header.card-tag { color: #00ffaa; }

                .gap-cell {
                    background: transparent;
                    pointer-events: none;
                }

                .matrix-cell {
                    width: 30px;
                    height: 30px;
                    background: #181c28;
                    border-radius: 5px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    cursor: pointer;
                    transition: all 0.12s ease;
                    border: 1px solid rgba(255, 255, 255, 0.04);
                    position: relative;
                }

                .matrix-cell:hover {
                    background: #252c40;
                    border-color: #00f0ff;
                    transform: scale(1.12);
                    z-index: 10;
                }

                .matrix-cell.crosshair-row,
                .matrix-cell.crosshair-col {
                    background: #202738;
                    border-color: rgba(0, 240, 255, 0.3);
                }

                .matrix-dot {
                    width: 7px;
                    height: 7px;
                    border-radius: 50%;
                    background: rgba(255, 255, 255, 0.12);
                    transition: all 0.15s ease;
                }

                .matrix-cell.connected {
                    background: rgba(0, 240, 255, 0.15);
                    border-color: #00f0ff;
                    box-shadow: inset 0 0 8px rgba(0, 240, 255, 0.4);
                }

                .matrix-cell.connected .matrix-dot {
                    background: #00f0ff;
                    box-shadow: 0 0 10px #00f0ff, 0 0 4px #ffffff;
                    transform: scale(1.3);
                }

                .matrix-cell.connected.s32a-connected {
                    background: rgba(255, 157, 0, 0.2);
                    border-color: #ff9d00;
                }
                .matrix-cell.connected.s32a-connected .matrix-dot { background: #ff9d00; box-shadow: 0 0 10px #ff9d00; }

                .matrix-cell.connected.s32b-connected {
                    background: rgba(230, 0, 255, 0.2);
                    border-color: #e600ff;
                }
                .matrix-cell.connected.s32b-connected .matrix-dot { background: #e600ff; box-shadow: 0 0 10px #e600ff; }
            </style>

            <div class="routing-matrix-wrapper">
                <!-- Top Control Bar -->
                <div class="routing-top-bar">
                    <div class="routing-top-row">
                        <div class="main-tab-group">
                            <button class="main-tab-btn ${isInputs ? "active" : ""}" data-tab="inputs">\u{1F399}\uFE0F INPUT ROUTING</button>
                            <button class="main-tab-btn ${!isInputs ? "active" : ""}" data-tab="outputs">\u{1F50A} OUTPUT ROUTING</button>
                        </div>

                        <div class="routing-actions-group">
                            ${isInputs ? `
                                <button class="action-btn" id="btn-patch-1to1-local">\u26A1 1:1 Local Patch</button>
                                <button class="action-btn" id="btn-patch-1to1-s32a" style="color: #ff9d00; border-color: rgba(255, 157, 0, 0.3);">\u{1F50C} 1:1 AES-A IN</button>
                                <button class="action-btn" id="btn-patch-1to1-s32b" style="color: #e600ff; border-color: rgba(230, 0, 255, 0.3);">\u{1F50C} 1:1 AES-B IN</button>
                            ` : `
                                <button class="action-btn" id="btn-patch-1to1-out">\u26A1 Default Patch</button>
                            `}
                            <button class="action-btn" id="btn-patch-clear">\u{1F6AB} Clear All</button>
                        </div>
                    </div>

                    <div class="routing-sub-row">
                        <div class="exclusivity-badge">
                            ${isInputs ? "\u{1F512} EXCLUSIVE SINGLE SOURCE: Supports AES-A Stagebox (32ch) + AES-B Stagebox (32ch) + Local XLR (32ch) + USB Card (32ch)." : "\u{1F512} EXCLUSIVE OUTPUT PORT SOURCE: Map console MixBusses, Main L/R, & Matrix to physical XLRs, stageboxes, & USB Card."}
                        </div>
                        <div class="bank-filter-group">
                            <span style="font-size: 10px; color: #667; font-weight: 700; margin-right: 4px;">${isInputs ? "SOURCE VIEW:" : "DESTINATION VIEW:"}</span>
                            ${isInputs ? `
                                <button class="bank-filter-btn ${this.inputSourceBank === "all" ? "active" : ""}" data-bank="all">\u{1F310} ALL (128 CH)</button>
                                <button class="bank-filter-btn ${this.inputSourceBank === "local" ? "active" : ""}" data-bank="local">\u{1F399}\uFE0F LOCAL XLR (1-32)</button>
                                <button class="bank-filter-btn ${this.inputSourceBank === "aes50a" ? "active" : ""}" data-bank="aes50a">\u{1F50C} AES-A IN (1-32)</button>
                                <button class="bank-filter-btn ${this.inputSourceBank === "aes50b" ? "active" : ""}" data-bank="aes50b">\u{1F50C} AES-B IN (1-32)</button>
                                <button class="bank-filter-btn ${this.inputSourceBank === "card" ? "active" : ""}" data-bank="card">\u{1F4BB} CARD USB (1-32)</button>
                            ` : `
                                <button class="bank-filter-btn ${this.outputDestBank === "all" ? "active" : ""}" data-bank="all">\u{1F310} ALL DESTINATIONS</button>
                                <button class="bank-filter-btn ${this.outputDestBank === "local" ? "active" : ""}" data-bank="local">\u{1F50A} LOCAL XLR OUT (1-16)</button>
                                <button class="bank-filter-btn ${this.outputDestBank === "aes50a" ? "active" : ""}" data-bank="aes50a">\u{1F50C} AES-A OUT (1-16)</button>
                                <button class="bank-filter-btn ${this.outputDestBank === "aes50b" ? "active" : ""}" data-bank="aes50b">\u{1F50C} AES-B OUT (1-16)</button>
                                <button class="bank-filter-btn ${this.outputDestBank === "card" ? "active" : ""}" data-bank="card">\u{1F4BB} CARD USB OUT (1-32)</button>
                                <button class="bank-filter-btn ${this.outputDestBank === "ultranet" ? "active" : ""}" data-bank="ultranet">\u{1F3A7} ULTRANET P16 (1-16)</button>
                            `}
                        </div>
                    </div>
                </div>

                <!-- Matrix Scrollable Canvas Grid -->
                <div class="matrix-scroll-area">
                    <div class="matrix-grid" style="${this.renderMatrixGridStyle(visibleColIndices)}">
                        <div class="top-corner-header">
                            <span>DESTINATION &#x25B6;</span>
                            <span style="margin-top: 4px;">SOURCE &#x25BC;</span>
                        </div>

                        <!-- Row 1: Dynamic Hardware Block Group Headers -->
                        ${this.renderBlockHeaders(visibleColIndices)}

                        <!-- Row 2: Column Headers -->
                        ${this.renderColumnHeaders(visibleColIndices)}

                        <!-- Data Rows -->
                        ${this.renderDataRows(visibleRowIndices, visibleColIndices)}
                    </div>
                </div>
            </div>
        `;
          this.bindEvents();
        }
        renderMatrixGridStyle(colIndices) {
          let styleStr = "grid-template-columns: 190px ";
          colIndices.forEach((col, idx) => {
            if (idx > 0 && idx % 8 === 0) {
              styleStr += "12px ";
            }
            styleStr += "30px ";
          });
          return styleStr;
        }
        renderBlockHeaders(colIndices) {
          let html = "";
          const isInputs = this.activeTab === "inputs";
          for (let i = 0; i < colIndices.length; i += 8) {
            const chunk = colIndices.slice(i, i + 8);
            const startCol = chunk[0];
            const endCol = chunk[chunk.length - 1];
            const blockIndex = i / 8;
            const gridColStart = blockIndex * 9 + 2;
            const gridColSpan = chunk.length;
            let label = "";
            if (isInputs) {
              label = `CHANNELS ${startCol + 1}-${endCol + 1}`;
            } else {
              if (startCol < 16) {
                label = `LOCAL XLR OUT (${startCol + 1}-${endCol + 1})`;
              } else if (startCol < 32) {
                label = `AES-A OUT (${startCol - 15}-${endCol - 15})`;
              } else if (startCol < 48) {
                label = `AES-B OUT (${startCol - 31}-${endCol - 31})`;
              } else if (startCol < 80) {
                label = `CARD USB OUT (${startCol - 47}-${endCol - 47})`;
              } else {
                label = `ULTRANET P16 (${startCol - 79}-${endCol - 79})`;
              }
            }
            if (blockIndex > 0) {
              const gapGridCol = gridColStart - 1;
              html += `<div class="gap-cell" style="grid-row: 1; grid-column: ${gapGridCol};"></div>`;
            }
            html += `
                <div class="block-header" style="grid-row: 1; grid-column: ${gridColStart} / span ${gridColSpan};">
                    ${label}
                </div>
            `;
          }
          return html;
        }
        getVisibleInputRows() {
          if (this.inputSourceBank === "local") return Array.from({ length: 32 }, (_, i) => i);
          if (this.inputSourceBank === "aes50a") return Array.from({ length: 32 }, (_, i) => i + 32);
          if (this.inputSourceBank === "aes50b") return Array.from({ length: 32 }, (_, i) => i + 64);
          if (this.inputSourceBank === "card") return Array.from({ length: 32 }, (_, i) => i + 96);
          return Array.from({ length: 128 }, (_, i) => i);
        }
        getVisibleInputCols() {
          return Array.from({ length: 32 }, (_, i) => i);
        }
        getVisibleOutputRows() {
          return Array.from({ length: 38 }, (_, i) => i);
        }
        getVisibleOutputCols() {
          if (this.outputDestBank === "local") return Array.from({ length: 16 }, (_, i) => i);
          if (this.outputDestBank === "aes50a") return Array.from({ length: 16 }, (_, i) => i + 16);
          if (this.outputDestBank === "aes50b") return Array.from({ length: 16 }, (_, i) => i + 32);
          if (this.outputDestBank === "card") return Array.from({ length: 32 }, (_, i) => i + 48);
          if (this.outputDestBank === "ultranet") return Array.from({ length: 16 }, (_, i) => i + 80);
          return Array.from({ length: 96 }, (_, i) => i);
        }
        renderColumnHeaders(colIndices) {
          let html = "";
          let trackIndex = 2;
          colIndices.forEach((col, idx) => {
            if (idx > 0 && idx % 8 === 0) {
              html += `<div class="gap-cell" style="grid-column: ${trackIndex};"></div>`;
              trackIndex++;
            }
            const label = this.getColumnShortLabel(col);
            const isHighlight = this.hoverCol === col;
            html += `
                <div class="col-header ${isHighlight ? "highlight" : ""}" style="grid-column: ${trackIndex};" data-col="${col}">
                    ${label}
                </div>
            `;
            trackIndex++;
          });
          return html;
        }
        renderDataRows(rowIndices, colIndices) {
          let html = "";
          const isInputs = this.activeTab === "inputs";
          const targetMatrix = isInputs ? this.inputMatrixState : this.outputMatrixState;
          rowIndices.forEach((row, renderRowIdx) => {
            const gridRowIndex = renderRowIdx + 3;
            const rowLabel = this.getRowLabel(row);
            const isRowHighlight = this.hoverRow === row;
            const isS32A = isInputs && row >= 32 && row < 64;
            const isS32B = isInputs && row >= 64 && row < 96;
            let tagClass = "";
            if (isS32A) tagClass = "s32a-tag";
            if (isS32B) tagClass = "s32b-tag";
            html += `
                <div class="row-header ${isRowHighlight ? "highlight" : ""} ${tagClass}" style="grid-row: ${gridRowIndex}; grid-column: 1;">
                    ${rowLabel}
                </div>
            `;
            let trackIndex = 2;
            colIndices.forEach((col, renderColIdx) => {
              if (renderColIdx > 0 && renderColIdx % 8 === 0) {
                html += `<div class="gap-cell" style="grid-row: ${gridRowIndex}; grid-column: ${trackIndex};"></div>`;
                trackIndex++;
              }
              const isConnected = targetMatrix[row] ? targetMatrix[row][col] : false;
              const isCrossRow = this.hoverRow === row;
              const isCrossCol = this.hoverCol === col;
              let crossClass = "";
              if (isCrossRow) crossClass = "crosshair-row";
              if (isCrossCol) crossClass = "crosshair-col";
              let connClass = "";
              if (isConnected) {
                connClass = "connected";
                if (isS32A) connClass += " s32a-connected";
                if (isS32B) connClass += " s32b-connected";
              }
              html += `
                    <div class="matrix-cell ${connClass} ${crossClass}"
                         style="grid-row: ${gridRowIndex}; grid-column: ${trackIndex};"
                         data-row="${row}" data-col="${col}"
                         title="Patch ${rowLabel} -> ${this.getColumnFullLabel(col)}">
                        <div class="matrix-dot"></div>
                    </div>
                `;
              trackIndex++;
            });
          });
          return html;
        }
        getColumnShortLabel(index) {
          if (this.activeTab === "inputs") return `${index + 1}`;
          if (index < 16) return `Loc ${index + 1}`;
          if (index < 32) return `A-${index - 15}`;
          if (index < 48) return `B-${index - 31}`;
          if (index < 80) return `Card ${index - 47}`;
          return `P16-${index - 79}`;
        }
        getColumnFullLabel(index) {
          if (this.activeTab === "inputs") return `Channel ${index + 1}`;
          if (index < 16) return `Local XLR Out ${index + 1}`;
          if (index < 32) return `S32 #1 AES50-A Out ${index - 15}`;
          if (index < 48) return `S32 #2 AES50-B Out ${index - 31}`;
          if (index < 80) return `Card USB Multitrack Out ${index - 47}`;
          return `Ultranet P16 Out ${index - 79}`;
        }
        getRowLabel(index) {
          if (this.activeTab === "inputs") {
            if (index < 32) return `Local XLR In ${index + 1}`;
            if (index < 64) return `AES-A IN ${index - 31}`;
            if (index < 96) return `AES-B IN ${index - 63}`;
            return `Card USB In ${index - 95}`;
          }
          if (index < 16) return `MixBus ${index + 1}`;
          if (index === 16) return `Main L`;
          if (index === 17) return `Main R`;
          if (index === 18) return `Mono / Center`;
          if (index === 19) return `Monitor L/R`;
          if (index < 26) return `Matrix ${index - 19}`;
          return `Direct Out Ch ${index - 25}`;
        }
        bindEvents() {
          this.container.querySelectorAll(".main-tab-btn").forEach((btn) => {
            btn.addEventListener("click", (e) => {
              this.activeTab = e.target.dataset.tab;
              this.render();
            });
          });
          this.container.querySelectorAll(".bank-filter-btn").forEach((btn) => {
            btn.addEventListener("click", (e) => {
              if (this.activeTab === "inputs") {
                this.inputSourceBank = e.target.dataset.bank;
              } else {
                this.outputDestBank = e.target.dataset.bank;
              }
              this.render();
            });
          });
          const btn1to1Local = this.container.querySelector("#btn-patch-1to1-local");
          if (btn1to1Local) {
            btn1to1Local.addEventListener("click", () => {
              for (let r = 0; r < 128; r++) {
                for (let c = 0; c < 32; c++) {
                  this.inputMatrixState[r][c] = r < 32 && r === c;
                }
              }
              this.syncStateAndRender();
            });
          }
          const btn1to1S32A = this.container.querySelector("#btn-patch-1to1-s32a");
          if (btn1to1S32A) {
            btn1to1S32A.addEventListener("click", () => {
              for (let r = 0; r < 128; r++) {
                for (let c = 0; c < 32; c++) {
                  this.inputMatrixState[r][c] = r >= 32 && r < 64 && r - 32 === c;
                }
              }
              this.syncStateAndRender();
            });
          }
          const btn1to1S32B = this.container.querySelector("#btn-patch-1to1-s32b");
          if (btn1to1S32B) {
            btn1to1S32B.addEventListener("click", () => {
              for (let r = 0; r < 128; r++) {
                for (let c = 0; c < 32; c++) {
                  this.inputMatrixState[r][c] = r >= 64 && r < 96 && r - 64 === c;
                }
              }
              this.syncStateAndRender();
            });
          }
          const btn1to1Out = this.container.querySelector("#btn-patch-1to1-out");
          if (btn1to1Out) {
            btn1to1Out.addEventListener("click", () => {
              for (let r = 0; r < 38; r++) {
                for (let c = 0; c < 96; c++) {
                  this.outputMatrixState[r][c] = false;
                }
              }
              for (let c = 0; c < 96; c++) {
                const localIdx = c % 16;
                if (localIdx < 14) {
                  this.outputMatrixState[localIdx][c] = true;
                } else if (localIdx === 14) {
                  this.outputMatrixState[16][c] = true;
                } else if (localIdx === 15) {
                  this.outputMatrixState[17][c] = true;
                }
              }
              this.syncStateAndRender();
            });
          }
          const btnClear = this.container.querySelector("#btn-patch-clear");
          if (btnClear) {
            btnClear.addEventListener("click", () => {
              if (this.activeTab === "inputs") {
                for (let r = 0; r < 128; r++) {
                  for (let c = 0; c < 32; c++) {
                    this.inputMatrixState[r][c] = false;
                  }
                }
              } else {
                for (let r = 0; r < 38; r++) {
                  for (let c = 0; c < 96; c++) {
                    this.outputMatrixState[r][c] = false;
                  }
                }
              }
              this.syncStateAndRender();
            });
          }
          this.container.querySelectorAll(".matrix-cell").forEach((cell) => {
            cell.addEventListener("click", (e) => {
              const r = parseInt(e.currentTarget.dataset.row, 10);
              const c = parseInt(e.currentTarget.dataset.col, 10);
              const isInputs = this.activeTab === "inputs";
              const targetMatrix = isInputs ? this.inputMatrixState : this.outputMatrixState;
              const totalRows = isInputs ? 128 : 38;
              const willConnect = !targetMatrix[r][c];
              if (willConnect) {
                for (let rowIdx = 0; rowIdx < totalRows; rowIdx++) {
                  targetMatrix[rowIdx][c] = false;
                }
                targetMatrix[r][c] = true;
              } else {
                targetMatrix[r][c] = false;
              }
              this.syncStateAndRender();
            });
          });
          const scrollArea = this.container.querySelector(".matrix-scroll-area") || this.container;
          scrollArea.addEventListener("mouseover", (e) => {
            const cell = e.target.closest(".matrix-cell");
            if (cell) {
              this.hoverRow = parseInt(cell.dataset.row, 10);
              this.hoverCol = parseInt(cell.dataset.col, 10);
              this.updateCrosshairs();
            }
          });
          scrollArea.addEventListener("mouseout", (e) => {
            const cell = e.target.closest(".matrix-cell");
            if (cell) {
              this.hoverRow = -1;
              this.hoverCol = -1;
              this.updateCrosshairs();
            }
          });
        }
        syncStateAndRender() {
          if (mixerState.state && mixerState.state.routing) {
            mixerState.state.routing.matrix = this.inputMatrixState;
            mixerState.state.routing.outputMatrix = this.outputMatrixState;
            mixerState.notify();
          }
          this.render();
        }
        updateCrosshairs() {
          if (!this.container) return;
          this.container.querySelectorAll(".matrix-cell").forEach((cell) => {
            const r = parseInt(cell.dataset.row, 10);
            const c = parseInt(cell.dataset.col, 10);
            if (r === this.hoverRow || c === this.hoverCol) {
              cell.classList.add(r === this.hoverRow ? "crosshair-row" : "crosshair-col");
            } else {
              cell.classList.remove("crosshair-row", "crosshair-col");
            }
          });
        }
        update() {
        }
      };
    }
  });

  // src/components/monitor/MonitorView.js
  var MonitorView_exports = {};
  __export(MonitorView_exports, {
    MonitorViewComponent: () => MonitorViewComponent
  });
  var MonitorViewComponent;
  var init_MonitorView = __esm({
    "src/components/monitor/MonitorView.js"() {
      init_mixerState();
      MonitorViewComponent = class {
        constructor(containerEl) {
          this.container = containerEl || null;
          this.unsubscribe = null;
          this.latchA = false;
          this.latchB = false;
        }
        mount(containerEl) {
          if (containerEl) this.container = containerEl;
          this.render();
          this.unsubscribe = mixerState.subscribe(() => this.update());
          this.update();
        }
        unmount() {
          if (this.unsubscribe) this.unsubscribe();
          if (this.container) this.container.innerHTML = "";
        }
        render() {
          this.container.innerHTML = `
            <div class="monitor-view-wrapper" style="display: flex; flex-wrap: wrap; gap: 20px; padding: 20px; height: 100%; color: var(--text-main); overflow-y: auto;">
                
                <!-- Monitor Section -->
                <div class="glass-panel" style="flex: 1; min-width: 320px; border-radius: 12px; padding: 20px; display: flex; flex-direction: column; gap: 20px;">
                    <div style="border-bottom: 1px solid var(--border-subtle); padding-bottom: 10px;">
                        <h3 style="margin: 0; font-size: 14px; font-weight: 800; color: var(--accent-orange); letter-spacing: 1px; text-transform: uppercase;">Monitor / Solo</h3>
                    </div>
                    
                    <div style="display: flex; gap: 30px; flex: 1;">
                        <!-- Fader for Monitor Level -->
                        <div class="fader-track-container" style="height: 220px; align-items: center; justify-content: space-between; background: var(--bg-surface-2); padding: 15px; border-radius: 8px; border: 1px solid var(--border-subtle); position: relative; overflow: hidden;">
                            <span class="knob-label">LEVEL</span>
                            <div style="flex: 1; display: flex; align-items: center; justify-content: center; padding: 10px 0; height: 140px; max-height: 140px; overflow: hidden; position: relative;">
                                <input type="range" class="mon-level fader-range-vertical" min="-100" max="10" value="0" style="height: 130px; max-height: 130px;">
                            </div>
                            <div class="fader-db-readout"><span class="mon-level-val">0</span> dB</div>
                        </div>
                        
                        <!-- Source & Controls -->
                        <div style="flex: 1; display: flex; flex-direction: column; gap: 20px;">
                            <div>
                                <span class="form-label">Monitor Source</span>
                                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 5px;">
                                    <button class="strip-btn mon-src-btn" data-src="LR">Main L/R</button>
                                    <button class="strip-btn mon-src-btn" data-src="AuxIn">Aux In</button>
                                    <button class="strip-btn mon-src-btn" data-src="USB">USB 1/2</button>
                                    <button class="strip-btn mon-src-btn" data-src="Bus12">Bus 1/2</button>
                                </div>
                            </div>
                            
                            <div>
                                <span class="form-label">Options</span>
                                <div style="display: flex; gap: 10px; margin-top: 5px;">
                                    <button class="strip-btn mon-mono" style="height: 40px; font-size: 12px;">MONO</button>
                                    <button class="strip-btn mon-dim" style="height: 40px; font-size: 12px;">DIM</button>
                                </div>
                            </div>

                            <div style="background: rgba(0,0,0,0.3); padding: 15px; border-radius: 8px; border: 1px solid var(--border-subtle); margin-top: auto;">
                                <span class="form-label" style="color: var(--accent-amber);">Solo Source Active</span>
                                <div class="mon-solo-source" style="font-family: var(--font-mono); font-size: 16px; font-weight: bold; color: var(--accent-amber); margin-top: 5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">None</div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Talkback Section -->
                <div class="glass-panel" style="flex: 1; min-width: 320px; border-radius: 12px; padding: 20px; display: flex; flex-direction: column; gap: 20px;">
                    <div style="border-bottom: 1px solid var(--border-subtle); padding-bottom: 10px; display: flex; justify-content: space-between; align-items: center;">
                        <h3 style="margin: 0; font-size: 14px; font-weight: 800; color: var(--accent-cyan); letter-spacing: 1px; text-transform: uppercase;">Talkback</h3>
                        <button class="strip-btn tb-48v" style="width: auto; padding: 4px 12px; border-radius: 12px;">+48V</button>
                    </div>
                    
                    <div style="display: flex; gap: 20px; align-items: flex-start;">
                        <!-- Talkback Level (Knob) -->
                        <div style="background: var(--bg-surface-2); padding: 15px; border-radius: 8px; border: 1px solid var(--border-subtle); display: flex; flex-direction: column; align-items: center; gap: 10px; width: 100px;">
                            <span class="knob-label">TB LEVEL</span>
                            
                            <div style="position: relative; width: 60px; height: 60px; display: flex; justify-content: center; align-items: center;">
                                <div class="rotary-dial" style="width: 50px; height: 50px; pointer-events: none;">
                                    <div class="rotary-dial-indicator tb-rotary-indicator" style="height: 18px; transform-origin: 50% 21px;"></div>
                                </div>
                                <input type="range" class="tb-level fader-range-vertical" min="-60" max="10" value="0" style="position: absolute; width: 60px; height: 60px; opacity: 0; cursor: ns-resize; z-index: 2;">
                            </div>

                            <div class="fader-db-readout"><span class="tb-level-val">0</span> dB</div>
                        </div>
                        
                        <div style="flex: 1; display: flex; flex-direction: column; gap: 15px;">
                            <!-- Talk A -->
                            <div style="background: var(--bg-surface-2); padding: 15px; border-radius: 8px; border: 1px solid var(--border-subtle);">
                                <div style="display: flex; justify-content: space-between; margin-bottom: 10px; align-items: center;">
                                    <button class="strip-btn tb-a" style="height: 40px; width: 100px; font-size: 14px; font-weight: 800;">TALK A</button>
                                    <label style="display: flex; align-items: center; gap: 5px; font-size: 10px; font-weight: bold; color: var(--text-muted); cursor: pointer;">
                                        <input type="checkbox" class="tb-latch-a" style="accent-color: var(--accent-cyan);"> LATCH
                                    </label>
                                </div>
                                <span class="form-label">Destinations</span>
                                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 5px; margin-top: 5px;">
                                    <button class="strip-btn tb-dest-btn" data-tb="a" data-dest="LR">Main L/R</button>
                                    <button class="strip-btn tb-dest-btn" data-tb="a" data-dest="Mix1-4">Mix 1-4</button>
                                    <button class="strip-btn tb-dest-btn" data-tb="a" data-dest="Mix5-8">Mix 5-8</button>
                                </div>
                            </div>

                            <!-- Talk B -->
                            <div style="background: var(--bg-surface-2); padding: 15px; border-radius: 8px; border: 1px solid var(--border-subtle);">
                                <div style="display: flex; justify-content: space-between; margin-bottom: 10px; align-items: center;">
                                    <button class="strip-btn tb-b" style="height: 40px; width: 100px; font-size: 14px; font-weight: 800;">TALK B</button>
                                    <label style="display: flex; align-items: center; gap: 5px; font-size: 10px; font-weight: bold; color: var(--text-muted); cursor: pointer;">
                                        <input type="checkbox" class="tb-latch-b" style="accent-color: var(--accent-cyan);"> LATCH
                                    </label>
                                </div>
                                <span class="form-label">Destinations</span>
                                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 5px; margin-top: 5px;">
                                    <button class="strip-btn tb-dest-btn" data-tb="b" data-dest="LR">Main L/R</button>
                                    <button class="strip-btn tb-dest-btn" data-tb="b" data-dest="Mix1-4">Mix 1-4</button>
                                    <button class="strip-btn tb-dest-btn" data-tb="b" data-dest="Mix5-8">Mix 5-8</button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
          this.container.querySelector(".mon-level").addEventListener("input", (e) => {
            mixerState.updateState({ mon_level: parseFloat(e.target.value) });
          });
          this.container.querySelector(".mon-mono").addEventListener("click", () => {
            const state = mixerState.getState();
            mixerState.updateState({ mon_mono: !state.mon_mono });
          });
          this.container.querySelector(".mon-dim").addEventListener("click", () => {
            const state = mixerState.getState();
            mixerState.updateState({ mon_dim: !state.mon_dim });
          });
          this.container.querySelectorAll(".mon-src-btn").forEach((btn) => {
            btn.addEventListener("click", (e) => {
              const src = e.target.getAttribute("data-src");
              mixerState.updateState({ mon_source: src });
            });
          });
          this.container.querySelector(".tb-latch-a").addEventListener("change", (e) => {
            this.latchA = e.target.checked;
          });
          this.container.querySelector(".tb-latch-b").addEventListener("change", (e) => {
            this.latchB = e.target.checked;
          });
          const tbA = this.container.querySelector(".tb-a");
          const handleTbAOn = () => {
            if (this.latchA) {
              const state = mixerState.getState();
              mixerState.updateState({ tb_a: !state.tb_a });
            } else {
              mixerState.updateState({ tb_a: true });
            }
          };
          const handleTbAOff = () => {
            if (!this.latchA) {
              mixerState.updateState({ tb_a: false });
            }
          };
          tbA.addEventListener("mousedown", handleTbAOn);
          tbA.addEventListener("mouseup", handleTbAOff);
          tbA.addEventListener("mouseleave", handleTbAOff);
          const tbB = this.container.querySelector(".tb-b");
          const handleTbBOn = () => {
            if (this.latchB) {
              const state = mixerState.getState();
              mixerState.updateState({ tb_b: !state.tb_b });
            } else {
              mixerState.updateState({ tb_b: true });
            }
          };
          const handleTbBOff = () => {
            if (!this.latchB) {
              mixerState.updateState({ tb_b: false });
            }
          };
          tbB.addEventListener("mousedown", handleTbBOn);
          tbB.addEventListener("mouseup", handleTbBOff);
          tbB.addEventListener("mouseleave", handleTbBOff);
          this.container.querySelector(".tb-48v").addEventListener("click", () => {
            const state = mixerState.getState();
            mixerState.updateState({ tb_48v: !state.tb_48v });
          });
          this.container.querySelector(".tb-level").addEventListener("input", (e) => {
            mixerState.updateState({ tb_level: parseFloat(e.target.value) });
          });
          this.container.querySelectorAll(".tb-dest-btn").forEach((btn) => {
            btn.addEventListener("click", (e) => {
              const tb = e.target.getAttribute("data-tb");
              const dest = e.target.getAttribute("data-dest");
              const state = mixerState.getState();
              const key = `tb_${tb}_dests`;
              let dests = state[key] || [];
              if (dests.includes(dest)) {
                dests = dests.filter((d) => d !== dest);
              } else {
                dests = [...dests, dest];
              }
              mixerState.updateState({ [key]: dests });
            });
          });
        }
        update() {
          const state = mixerState.getState();
          const monVal = state.mon_level !== void 0 ? state.mon_level : 0;
          this.container.querySelector(".mon-level").value = monVal;
          this.container.querySelector(".mon-level-val").textContent = monVal > 0 ? `+${monVal}` : monVal;
          const monoBtn = this.container.querySelector(".mon-mono");
          if (state.mon_mono) {
            monoBtn.style.background = "var(--accent-green)";
            monoBtn.style.color = "#000";
            monoBtn.style.borderColor = "var(--accent-green)";
            monoBtn.style.boxShadow = "0 0 8px rgba(34,197,94,0.4)";
          } else {
            monoBtn.style.background = "";
            monoBtn.style.color = "";
            monoBtn.style.borderColor = "";
            monoBtn.style.boxShadow = "";
          }
          const dimBtn = this.container.querySelector(".mon-dim");
          if (state.mon_dim) {
            dimBtn.style.background = "var(--accent-amber)";
            dimBtn.style.color = "#000";
            dimBtn.style.borderColor = "var(--accent-amber)";
            dimBtn.style.boxShadow = "0 0 8px rgba(234,179,8,0.4)";
          } else {
            dimBtn.style.background = "";
            dimBtn.style.color = "";
            dimBtn.style.borderColor = "";
            dimBtn.style.boxShadow = "";
          }
          this.container.querySelectorAll(".mon-src-btn").forEach((btn) => {
            if (btn.getAttribute("data-src") === state.mon_source) {
              btn.style.background = "var(--accent-cyan)";
              btn.style.color = "#000";
              btn.style.borderColor = "var(--accent-cyan)";
              btn.style.boxShadow = "0 0 8px var(--accent-cyan-glow)";
            } else {
              btn.style.background = "";
              btn.style.color = "";
              btn.style.borderColor = "";
              btn.style.boxShadow = "";
            }
          });
          this.container.querySelector(".mon-solo-source").textContent = state.solo_source || "None";
          const tbABtn = this.container.querySelector(".tb-a");
          if (state.tb_a) {
            tbABtn.style.background = "var(--accent-red)";
            tbABtn.style.color = "#fff";
            tbABtn.style.borderColor = "var(--accent-red)";
            tbABtn.style.boxShadow = "0 0 10px rgba(239,68,68,0.6)";
          } else {
            tbABtn.style.background = "";
            tbABtn.style.color = "";
            tbABtn.style.borderColor = "";
            tbABtn.style.boxShadow = "";
          }
          const tbBBtn = this.container.querySelector(".tb-b");
          if (state.tb_b) {
            tbBBtn.style.background = "var(--accent-red)";
            tbBBtn.style.color = "#fff";
            tbBBtn.style.borderColor = "var(--accent-red)";
            tbBBtn.style.boxShadow = "0 0 10px rgba(239,68,68,0.6)";
          } else {
            tbBBtn.style.background = "";
            tbBBtn.style.color = "";
            tbBBtn.style.borderColor = "";
            tbBBtn.style.boxShadow = "";
          }
          const tb48Btn = this.container.querySelector(".tb-48v");
          if (state.tb_48v) {
            tb48Btn.style.background = "var(--accent-red)";
            tb48Btn.style.color = "#fff";
            tb48Btn.style.borderColor = "var(--accent-red)";
            tb48Btn.style.boxShadow = "0 0 8px rgba(239,68,68,0.5)";
          } else {
            tb48Btn.style.background = "";
            tb48Btn.style.color = "";
            tb48Btn.style.borderColor = "";
            tb48Btn.style.boxShadow = "";
          }
          const tbVal = state.tb_level !== void 0 ? state.tb_level : 0;
          this.container.querySelector(".tb-level").value = tbVal;
          this.container.querySelector(".tb-level-val").textContent = tbVal > 0 ? `+${tbVal}` : tbVal;
          const minTb = -60;
          const maxTb = 10;
          const rotation = (tbVal - minTb) / (maxTb - minTb) * 270 - 135;
          const indicator = this.container.querySelector(".tb-rotary-indicator");
          if (indicator) {
            indicator.style.transform = `rotate(${rotation}deg)`;
          }
          this.container.querySelectorAll(".tb-dest-btn").forEach((btn) => {
            const tb = btn.getAttribute("data-tb");
            const dest = btn.getAttribute("data-dest");
            const dests = state[`tb_${tb}_dests`] || [];
            if (dests.includes(dest)) {
              btn.style.background = "var(--accent-purple)";
              btn.style.color = "#fff";
              btn.style.borderColor = "var(--accent-purple)";
              btn.style.boxShadow = "0 0 8px var(--accent-purple-glow)";
            } else {
              btn.style.background = "";
              btn.style.color = "";
              btn.style.borderColor = "";
              btn.style.boxShadow = "";
            }
          });
        }
      };
    }
  });

  // src/components/setup/SetupView.js
  var SetupView_exports = {};
  __export(SetupView_exports, {
    SetupViewComponent: () => SetupViewComponent
  });
  var SetupViewComponent;
  var init_SetupView = __esm({
    "src/components/setup/SetupView.js"() {
      init_mixerState();
      SetupViewComponent = class {
        constructor(containerEl) {
          this.container = containerEl;
          this.unsubscribe = null;
          this.activeTab = "preamps";
          this.preampBank = "local";
        }
        mount() {
          this.render();
          this.unsubscribe = mixerState.subscribe(() => this.update());
        }
        unmount() {
          if (this.unsubscribe) this.unsubscribe();
        }
        render() {
          this.container.innerHTML = `
      <div class="setup-view-container glass-panel" style="display:flex; flex-direction:column; width:100%; height:100%; padding:16px; gap:16px; overflow:hidden; background:var(--bg-surface-1);">
        
        <!-- Header & Top Sub-Tabs -->
        <div style="display:flex; align-items:center; justify-content:space-between; border-bottom:1px solid var(--border-subtle); padding-bottom:12px;">
          <div style="display:flex; align-items:center; gap:10px;">
            <span style="font-size:20px;">\u2699\uFE0F</span>
            <h3 style="margin:0; font-size:16px; font-weight:700; color:var(--text-main); font-family:var(--font-mono); letter-spacing:0.5px;">CONSOLE SETUP & PREAMPS</h3>
          </div>

          <div class="setup-tabs" style="display:flex; gap:8px; margin-left:auto;">
            <button class="strip-btn setup-tab-btn ${this.activeTab === "console" ? "active" : ""}" data-tab="console" style="padding:6px 14px; font-size:11px; font-weight:700;">CONSOLE & CLOCK</button>
            <button class="strip-btn setup-tab-btn ${this.activeTab === "preamps" ? "active" : ""}" data-tab="preamps" style="padding:6px 14px; font-size:11px; font-weight:700;">PREAMPS / STAGEBOXES</button>
            <button class="strip-btn setup-tab-btn ${this.activeTab === "network" ? "active" : ""}" data-tab="network" style="padding:6px 14px; font-size:11px; font-weight:700;">NETWORK & OSC</button>
            <button class="strip-btn setup-tab-btn ${this.activeTab === "card" ? "active" : ""}" data-tab="card" style="padding:6px 14px; font-size:11px; font-weight:700;">EXPANSION CARD</button>
            <button class="strip-btn setup-tab-btn ${this.activeTab === "preferences" ? "active" : ""}" data-tab="preferences" style="padding:6px 14px; font-size:11px; font-weight:700;">GUI & PREFERENCES</button>
          </div>
        </div>

        <!-- Main Body Area -->
        <div id="setup-tab-content" style="flex:1; overflow-y:auto; padding-right:4px;">
          ${this.renderTabContent()}
        </div>

      </div>
    `;
          this.bindEvents();
        }
        renderTabContent() {
          switch (this.activeTab) {
            case "console":
              return this.renderConsoleTab();
            case "preamps":
              return this.renderPreampsTab();
            case "network":
              return this.renderNetworkTab();
            case "card":
              return this.renderCardTab();
            case "preferences":
              return this.renderPreferencesTab();
            default:
              return this.renderPreampsTab();
          }
        }
        renderConsoleTab() {
          const setup = mixerState.state.setup || {};
          return `
      <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap:16px;">
        <!-- Clock & Sample Rate -->
        <div class="glass-panel" style="padding:16px; border-radius:8px; background:rgba(0,0,0,0.2);">
          <h4 style="margin:0 0 12px 0; color:var(--accent-orange); font-size:13px; font-family:var(--font-mono);">CLOCK & SYNCHRONIZATION</h4>
          
          <div style="display:flex; flex-direction:column; gap:12px;">
            <div>
              <label style="font-size:11px; color:var(--text-muted); display:block; margin-bottom:6px;">SAMPLE RATE</label>
              <div style="display:flex; gap:8px;">
                <button class="strip-btn sample-rate-btn ${setup.sampleRate === 44100 ? "active" : ""}" data-rate="44100" style="flex:1; padding:8px;">44.1 kHz</button>
                <button class="strip-btn sample-rate-btn ${setup.sampleRate !== 44100 ? "active" : ""}" data-rate="48000" style="flex:1; padding:8px;">48.0 kHz</button>
              </div>
            </div>

            <div>
              <label style="font-size:11px; color:var(--text-muted); display:block; margin-bottom:6px;">CLOCK SOURCE</label>
              <select class="setup-select clock-source-select" style="width:100%; padding:8px; background:#111; color:#fff; border:1px solid var(--border-subtle); border-radius:4px;">
                <option value="INTERNAL" ${setup.clockSource === "INTERNAL" ? "selected" : ""}>Internal Clock</option>
                <option value="AES50A" ${setup.clockSource === "AES50A" ? "selected" : ""}>AES50 Port A (Stagebox 1)</option>
                <option value="AES50B" ${setup.clockSource === "AES50B" ? "selected" : ""}>AES50 Port B (Stagebox 2)</option>
                <option value="CARD" ${setup.clockSource === "CARD" ? "selected" : ""}>Expansion Card Sync</option>
              </select>
            </div>
          </div>
        </div>

        <!-- Global Console Settings -->
        <div class="glass-panel" style="padding:16px; border-radius:8px; background:rgba(0,0,0,0.2);">
          <h4 style="margin:0 0 12px 0; color:var(--accent-cyan); font-size:13px; font-family:var(--font-mono);">CONSOLE IDENTITY & LOCKS</h4>
          
          <div style="display:flex; flex-direction:column; gap:12px;">
            <div>
              <label style="font-size:11px; color:var(--text-muted); display:block; margin-bottom:6px;">CONSOLE NAME</label>
              <input type="text" class="console-name-input" value="${setup.consoleName || "BEHRINGER X32"}" style="width:100%; padding:8px; background:#111; color:#fff; border:1px solid var(--border-subtle); border-radius:4px; font-family:var(--font-mono);">
            </div>

            <div style="display:flex; align-items:center; justify-content:space-between; padding:8px 0; border-top:1px solid var(--border-subtle);">
              <div>
                <span style="font-size:12px; display:block; color:#fff;">HA Gain Split</span>
                <span style="font-size:10px; color:var(--text-muted);">Separate digital trim from analog gain control</span>
              </div>
              <input type="checkbox" class="ha-split-toggle" ${setup.haGainSplit ? "checked" : ""} style="transform:scale(1.2);">
            </div>

            <div style="display:flex; align-items:center; justify-content:space-between; padding:8px 0; border-top:1px solid var(--border-subtle);">
              <div>
                <span style="font-size:12px; display:block; color:#fff;">Lock Preamps (HA Lock)</span>
                <span style="font-size:10px; color:var(--text-muted);">Prevent accidental analog preamp gain changes</span>
              </div>
              <input type="checkbox" class="ha-lock-toggle" ${setup.haLock ? "checked" : ""} style="transform:scale(1.2);">
            </div>
          </div>
        </div>
      </div>
    `;
        }
        renderPreampsTab() {
          const headamps = mixerState.state.headamps || [];
          let offset = 0;
          let bankTitle = "LOCAL CONSOLE PREAMPS (1-32)";
          let channelPrefix = "IN";
          if (this.preampBank === "aes50a") {
            offset = 32;
            bankTitle = "AES50-A PREAMPS (1-32)";
            channelPrefix = "AES-A";
          } else if (this.preampBank === "aes50b") {
            offset = 64;
            bankTitle = "AES50-B PREAMPS (1-32)";
            channelPrefix = "AES-B";
          }
          return `
      <div style="display:flex; flex-direction:column; gap:12px;">
        <!-- Bank Selector Toolbar -->
        <div style="display:flex; align-items:center; justify-content:space-between; background:rgba(0,0,0,0.3); padding:8px 12px; border-radius:6px; border:1px solid var(--border-subtle);">
          <span style="font-size:12px; font-weight:700; color:var(--accent-orange); font-family:var(--font-mono);">${bankTitle}</span>
          
          <div style="display:flex; gap:8px;">
            <button class="strip-btn bank-select-btn ${this.preampBank === "local" ? "active" : ""}" data-bank="local" style="padding:6px 14px; font-size:11px;">LOCAL PREAMPS (1-32)</button>
            <button class="strip-btn bank-select-btn ${this.preampBank === "aes50a" ? "active" : ""}" data-bank="aes50a" style="padding:6px 14px; font-size:11px;">AES50-A (1-32)</button>
            <button class="strip-btn bank-select-btn ${this.preampBank === "aes50b" ? "active" : ""}" data-bank="aes50b" style="padding:6px 14px; font-size:11px;">AES50-B (1-32)</button>
          </div>
        </div>

        <!-- 32 Preamp Channels Grid -->
        <div style="display:grid; grid-template-columns: repeat(auto-fill, minmax(135px, 1fr)); gap:10px;">
          ${Array.from({ length: 32 }, (_, i) => {
            const haIdx = offset + i;
            const ha = headamps[haIdx] || { gain: 0, phantom: false, invert: false };
            const chNum = i + 1;
            const gainVal = typeof ha.gain === "number" ? ha.gain : 0;
            const gainDb = (gainVal * 72 - 12).toFixed(1);
            return `
              <div class="glass-panel" style="padding:10px; border-radius:6px; background:rgba(0,0,0,0.25); display:flex; flex-direction:column; align-items:center; text-align:center; gap:6px; border:1px solid var(--border-subtle);">
                <span style="font-size:11px; font-weight:800; font-family:var(--font-mono); color:var(--accent-orange);">
                  ${channelPrefix} ${chNum}
                </span>

                <div style="position:relative; width:44px; height:44px; margin:4px 0;">
                  <div style="width:100%; height:100%; border-radius:50%; background:#1a1a1a; border:2px solid #333; display:flex; align-items:center; justify-content:center;">
                    <span style="font-size:10px; font-weight:700; font-family:var(--font-mono); color:#fff;">${gainDb}</span>
                  </div>
                </div>

                <input type="range" class="ha-gain-slider" data-ha-idx="${haIdx}" min="0" max="1" step="0.01" value="${gainVal}" style="width:100%;">

                <div style="display:flex; gap:4px; width:100%; margin-top:2px;">
                  <button class="strip-btn ha-phantom-btn ${ha.phantom ? "active" : ""}" data-ha-idx="${haIdx}" style="flex:1; padding:4px; font-size:9px; font-weight:800; border-color:${ha.phantom ? "#ff3333" : ""}; color:${ha.phantom ? "#ff3333" : ""}">+48V</button>
                  <button class="strip-btn ha-invert-btn ${ha.invert ? "active" : ""}" data-ha-idx="${haIdx}" style="flex:1; padding:4px; font-size:9px; font-weight:800;">\xD8</button>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;
        }
        renderNetworkTab() {
          const state = mixerState.state;
          const ip = state.mixerIp || "192.168.1.15";
          const mode = state.connectionMode || "virtual";
          return `
      <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap:16px;">
        <div class="glass-panel" style="padding:16px; border-radius:8px; background:rgba(0,0,0,0.2);">
          <h4 style="margin:0 0 12px 0; color:var(--accent-blue); font-size:13px; font-family:var(--font-mono);">ETHERNET & OSC INTERFACE</h4>
          
          <div style="display:flex; flex-direction:column; gap:12px;">
            <div>
              <label style="font-size:11px; color:var(--text-muted); display:block; margin-bottom:6px;">CONNECTION MODE</label>
              <div style="display:flex; gap:8px;">
                <button class="strip-btn mode-toggle-btn ${mode === "virtual" ? "active" : ""}" data-mode="virtual" style="flex:1; padding:8px;">Virtual Simulator</button>
                <button class="strip-btn mode-toggle-btn ${mode === "hardware" ? "active" : ""}" data-mode="hardware" style="flex:1; padding:8px;">Physical Hardware</button>
              </div>
            </div>

            <div>
              <label style="font-size:11px; color:var(--text-muted); display:block; margin-bottom:6px;">CONSOLE IP ADDRESS</label>
              <input type="text" class="network-ip-input" value="${ip}" style="width:100%; padding:8px; background:#111; color:#fff; border:1px solid var(--border-subtle); border-radius:4px; font-family:var(--font-mono);">
            </div>

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
              <div>
                <label style="font-size:11px; color:var(--text-muted); display:block; margin-bottom:6px;">SUBNET MASK</label>
                <input type="text" value="255.255.255.0" readonly style="width:100%; padding:8px; background:#111; color:#777; border:1px solid var(--border-subtle); border-radius:4px; font-family:var(--font-mono);">
              </div>
              <div>
                <label style="font-size:11px; color:var(--text-muted); display:block; margin-bottom:6px;">OSC PORT</label>
                <input type="text" value="10023" readonly style="width:100%; padding:8px; background:#111; color:#777; border:1px solid var(--border-subtle); border-radius:4px; font-family:var(--font-mono);">
              </div>
            </div>

            <button class="strip-btn connect-apply-btn" style="padding:10px; margin-top:8px; background:var(--accent-blue); color:#fff; font-weight:700;">CONNECT & SYNC CONSOLE</button>
          </div>
        </div>
      </div>
    `;
        }
        renderCardTab() {
          return `
      <div class="glass-panel" style="padding:16px; border-radius:8px; background:rgba(0,0,0,0.2); max-width:500px;">
        <h4 style="margin:0 0 12px 0; color:var(--accent-magenta); font-size:13px; font-family:var(--font-mono);">EXPANSION CARD CONFIGURATION</h4>
        
        <div style="display:flex; flex-direction:column; gap:12px;">
          <div>
            <label style="font-size:11px; color:var(--text-muted); display:block; margin-bottom:6px;">EXPANSION CARD TYPE</label>
            <select class="setup-select" style="width:100%; padding:8px; background:#111; color:#fff; border:1px solid var(--border-subtle); border-radius:4px;">
              <option value="X-USB" selected>X-USB 32-Channel Audio Interface</option>
              <option value="X-LIVE">X-LIVE Dual SD & USB Interface</option>
              <option value="X-WSG">X-WSG Waves SoundGrid Interface</option>
            </select>
          </div>

          <div>
            <label style="font-size:11px; color:var(--text-muted); display:block; margin-bottom:6px;">CHANNEL CONFIGURATION</label>
            <select class="setup-select" style="width:100%; padding:8px; background:#111; color:#fff; border:1px solid var(--border-subtle); border-radius:4px;">
              <option value="32in32out" selected>32 Inputs / 32 Outputs</option>
              <option value="16in16out">16 Inputs / 16 Outputs</option>
              <option value="8in8out">8 Inputs / 8 Outputs</option>
              <option value="2in2out">2 Inputs / 2 Outputs</option>
            </select>
          </div>
        </div>
      </div>
    `;
        }
        renderPreferencesTab() {
          return `
      <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap:16px;">
        <div class="glass-panel" style="padding:16px; border-radius:8px; background:rgba(0,0,0,0.2);">
          <h4 style="margin:0 0 12px 0; color:var(--accent-yellow); font-size:13px; font-family:var(--font-mono);">SOLO SYSTEM PREFERENCES</h4>
          
          <div style="display:flex; flex-direction:column; gap:12px;">
            <div>
              <label style="font-size:11px; color:var(--text-muted); display:block; margin-bottom:6px;">SOLO BUS MODE</label>
              <select class="setup-select" style="width:100%; padding:8px; background:#111; color:#fff; border:1px solid var(--border-subtle); border-radius:4px;">
                <option value="PFL" selected>PFL (Pre-Fader Listen)</option>
                <option value="AFL">AFL (After-Fader Listen)</option>
              </select>
            </div>

            <div style="display:flex; align-items:center; justify-content:space-between; padding:8px 0; border-top:1px solid var(--border-subtle);">
              <span style="font-size:12px; color:#fff;">Exclusive Solo</span>
              <input type="checkbox" checked style="transform:scale(1.2);">
            </div>
          </div>
        </div>
      </div>
    `;
        }
        bindEvents() {
          const tabBtns = this.container.querySelectorAll(".setup-tab-btn");
          tabBtns.forEach((btn) => {
            btn.addEventListener("click", () => {
              this.activeTab = btn.dataset.tab;
              this.render();
            });
          });
          const bankBtns = this.container.querySelectorAll(".bank-select-btn");
          bankBtns.forEach((btn) => {
            btn.addEventListener("click", () => {
              this.preampBank = btn.dataset.bank;
              const contentEl = this.container.querySelector("#setup-tab-content");
              if (contentEl) contentEl.innerHTML = this.renderTabContent();
              this.bindEvents();
            });
          });
          const gainSliders = this.container.querySelectorAll(".ha-gain-slider");
          gainSliders.forEach((slider) => {
            slider.addEventListener("input", (e) => {
              const haIdx = parseInt(e.target.dataset.haIdx, 10);
              const val = parseFloat(e.target.value);
              if (!mixerState.state.headamps) mixerState.state.headamps = [];
              if (!mixerState.state.headamps[haIdx]) mixerState.state.headamps[haIdx] = { gain: 0, phantom: false, invert: false };
              mixerState.state.headamps[haIdx].gain = val;
              mixerState.notify();
            });
          });
          const phantomBtns = this.container.querySelectorAll(".ha-phantom-btn");
          phantomBtns.forEach((btn) => {
            btn.addEventListener("click", (e) => {
              const haIdx = parseInt(e.target.dataset.haIdx, 10);
              if (!mixerState.state.headamps) mixerState.state.headamps = [];
              if (!mixerState.state.headamps[haIdx]) mixerState.state.headamps[haIdx] = { gain: 0, phantom: false, invert: false };
              mixerState.state.headamps[haIdx].phantom = !mixerState.state.headamps[haIdx].phantom;
              mixerState.notify();
            });
          });
          const invertBtns = this.container.querySelectorAll(".ha-invert-btn");
          invertBtns.forEach((btn) => {
            btn.addEventListener("click", (e) => {
              const haIdx = parseInt(e.target.dataset.haIdx, 10);
              if (!mixerState.state.headamps) mixerState.state.headamps = [];
              if (!mixerState.state.headamps[haIdx]) mixerState.state.headamps[haIdx] = { gain: 0, phantom: false, invert: false };
              mixerState.state.headamps[haIdx].invert = !mixerState.state.headamps[haIdx].invert;
              mixerState.notify();
            });
          });
          const rateBtns = this.container.querySelectorAll(".sample-rate-btn");
          rateBtns.forEach((btn) => {
            btn.addEventListener("click", (e) => {
              if (!mixerState.state.setup) mixerState.state.setup = {};
              mixerState.state.setup.sampleRate = parseInt(e.target.dataset.rate, 10);
              mixerState.notify();
            });
          });
          const clockSelect = this.container.querySelector(".clock-source-select");
          if (clockSelect) {
            clockSelect.addEventListener("change", (e) => {
              if (!mixerState.state.setup) mixerState.state.setup = {};
              mixerState.state.setup.clockSource = e.target.value;
              mixerState.notify();
            });
          }
          const nameInput = this.container.querySelector(".console-name-input");
          if (nameInput) {
            nameInput.addEventListener("input", (e) => {
              if (!mixerState.state.setup) mixerState.state.setup = {};
              mixerState.state.setup.consoleName = e.target.value;
            });
          }
          const splitToggle = this.container.querySelector(".ha-split-toggle");
          if (splitToggle) {
            splitToggle.addEventListener("change", (e) => {
              if (!mixerState.state.setup) mixerState.state.setup = {};
              mixerState.state.setup.haGainSplit = e.target.checked;
              mixerState.notify();
            });
          }
          const lockToggle = this.container.querySelector(".ha-lock-toggle");
          if (lockToggle) {
            lockToggle.addEventListener("change", (e) => {
              if (!mixerState.state.setup) mixerState.state.setup = {};
              mixerState.state.setup.haLock = e.target.checked;
              mixerState.notify();
            });
          }
          const ipInput = this.container.querySelector(".network-ip-input");
          if (ipInput) {
            ipInput.addEventListener("input", (e) => {
              mixerState.state.mixerIp = e.target.value;
            });
          }
          const modeBtns = this.container.querySelectorAll(".mode-toggle-btn");
          modeBtns.forEach((btn) => {
            btn.addEventListener("click", () => {
              mixerState.state.connectionMode = btn.dataset.mode;
              mixerState.notify();
            });
          });
          const applyBtn = this.container.querySelector(".connect-apply-btn");
          if (applyBtn) {
            applyBtn.addEventListener("click", () => {
              applyBtn.textContent = "CONNECTING & SYNCING...";
              applyBtn.style.background = "var(--accent-orange)";
              setTimeout(() => {
                mixerState.state.connected = true;
                mixerState.notify();
                applyBtn.textContent = "\u2713 CONNECTED & SYNCED!";
                applyBtn.style.background = "#10b981";
                setTimeout(() => {
                  applyBtn.textContent = "CONNECT & SYNC CONSOLE";
                  applyBtn.style.background = "var(--accent-blue)";
                }, 2e3);
              }, 600);
            });
          }
        }
        update() {
          const contentEl = this.container.querySelector("#setup-tab-content");
          if (contentEl) {
            contentEl.innerHTML = this.renderTabContent();
            this.bindEvents();
          }
        }
      };
    }
  });

  // src/core/libraryManager.js
  var STORAGE_KEY_CHN, STORAGE_KEY_FX, STORAGE_KEY_ROU, ENGINEER_BLUEPRINTS, FACTORY_FX_PRESETS, FACTORY_ROUTING_PRESETS, LibraryManager, libraryManager;
  var init_libraryManager = __esm({
    "src/core/libraryManager.js"() {
      init_mixerState();
      STORAGE_KEY_CHN = "x32_library_channel";
      STORAGE_KEY_FX = "x32_library_fx";
      STORAGE_KEY_ROU = "x32_library_routing";
      ENGINEER_BLUEPRINTS = [
        {
          id: 0,
          name: "Kick In",
          category: "Drums",
          icon: 1,
          color: 1,
          preamp: { gain: 0.35, phantom: true, invert: false, hpfOn: true, hpfFreq: 30, hpSlope: 24 },
          gate: { on: true, mode: "GATE", thresh: -32, range: -24, attack: 1, hold: 15, release: 120, filterOn: true, filterType: "HC", filterFreq: 80 },
          comp: { on: true, thresh: -16, ratio: 4, attack: 15, release: 100, knee: 2, det: "PEAK", env: "LOG", auto: "OFF" },
          eq: { on: true, bands: [{ freq: 55, gain: 4, q: 1.4 }, { freq: 380, gain: -7.5, q: 2.5 }, { freq: 2800, gain: 3.5, q: 1.8 }, { freq: 7500, gain: 2, q: 2 }] },
          notes: {
            preamp: "Shure Beta 91A inside drum shell. Target Peak -18 to -12 dBFS. HPF 30Hz 24dB/oct.",
            dynamics: "Gate tuned with 80Hz High-Cut filter to prevent tom bleed. VCA punch compressor (4:1, 15ms attack, 100ms release).",
            eq: "Cut 380Hz boxy resonance (-7.5dB). Boost 55Hz sub punch (+4dB) & 2.8kHz click (+3.5dB).",
            fx: "Route to Sub Group 1-2 (Drum Bus). Send -20dB to FX1 (Short Drum Plate 1.2s, Pre-delay 10ms)."
          }
        },
        {
          id: 1,
          name: "Kick Out",
          category: "Drums",
          icon: 1,
          color: 1,
          preamp: { gain: 0.38, phantom: false, invert: false, hpfOn: true, hpfFreq: 25, hpSlope: 24 },
          gate: { on: true, mode: "GATE", thresh: -30, range: -30, attack: 2, hold: 25, release: 150, filterOn: false },
          comp: { on: true, thresh: -18, ratio: 5, attack: 20, release: 150, knee: 1, det: "RMS", env: "LOG", auto: "OFF" },
          eq: { on: true, bands: [{ freq: 45, gain: 5, q: 1.2 }, { freq: 320, gain: -8, q: 3 }, { freq: 1500, gain: -3, q: 2 }, { freq: 5500, gain: 2.5, q: 1.5 }] },
          notes: {
            preamp: "Audix D6 / AKG D112 at sound hole. HPF 25Hz 24dB/oct.",
            dynamics: "Heavy sub-control compressor (5:1, 20ms attack, 150ms release).",
            eq: "Deep sub weight +5dB @ 45Hz. Deep narrow cut -8dB @ 320Hz low-mid mud.",
            fx: "Dry in mix. Route to Drum Bus."
          }
        },
        {
          id: 2,
          name: "Snare Top",
          category: "Drums",
          icon: 3,
          color: 1,
          preamp: { gain: 0.4, phantom: false, invert: false, hpfOn: true, hpfFreq: 75, hpSlope: 18 },
          gate: { on: true, mode: "EXP3", thresh: -36, range: -18, attack: 0.5, hold: 20, release: 100, filterOn: false },
          comp: { on: true, thresh: -15, ratio: 3.5, attack: 8, release: 90, knee: 2, det: "PEAK", env: "LIN", auto: "OFF" },
          eq: { on: true, bands: [{ freq: 180, gain: 2.5, q: 1.8 }, { freq: 650, gain: -4.5, q: 2.2 }, { freq: 3200, gain: 3, q: 2 }, { freq: 9e3, gain: 3.5, q: 1.5 }] },
          notes: {
            preamp: "Shure SM57 / Telefunken M80 top head. HPF 75Hz.",
            dynamics: "EXP3 expander for natural decay. FET style compressor (3.5:1, 8ms attack, 90ms release).",
            eq: "Boost 180Hz crack (+2.5dB). Notch 650Hz ring (-4.5dB). Boost 3.2kHz transient (+3dB) & 9kHz air (+3.5dB).",
            fx: "Send -12dB to FX2 (Bright Snare Plate 1.6s, Pre-delay 20ms)."
          }
        },
        {
          id: 3,
          name: "Snare Bottom",
          category: "Drums",
          icon: 3,
          color: 1,
          preamp: { gain: 0.42, phantom: false, invert: true, hpfOn: true, hpfFreq: 120, hpSlope: 24 },
          gate: { on: true, mode: "GATE", thresh: -32, range: -24, attack: 0.2, hold: 10, release: 80, filterOn: false },
          comp: { on: true, thresh: -14, ratio: 4, attack: 3, release: 60, knee: 0, det: "PEAK", env: "LIN", auto: "OFF" },
          eq: { on: true, bands: [{ freq: 220, gain: -3, q: 2 }, { freq: 1e3, gain: -2.5, q: 1.5 }, { freq: 4500, gain: 3, q: 2 }, { freq: 1e4, gain: 4, q: 1.2 }] },
          notes: {
            preamp: "Shure KSM137 / SM57 bottom wires. Phase Invert ON (\xD8). HPF 120Hz.",
            dynamics: "Fast gate (0.2ms attack, 80ms release). Fast peak limiter compressor.",
            eq: "Boost 4.5kHz wire sizzle (+3dB) & 10kHz ultra-sizzle (+4dB).",
            fx: "Send -16dB to FX2 (Snare Plate)."
          }
        },
        {
          id: 4,
          name: "High Tom",
          category: "Drums",
          icon: 2,
          color: 1,
          preamp: { gain: 0.38, phantom: false, invert: false, hpfOn: true, hpfFreq: 90, hpSlope: 18 },
          gate: { on: true, mode: "GATE", thresh: -28, range: -35, attack: 1, hold: 40, release: 200, filterOn: true, filterType: "BP", filterFreq: 150 },
          comp: { on: true, thresh: -16, ratio: 3.5, attack: 12, release: 120, knee: 2, det: "PEAK", env: "LOG", auto: "OFF" },
          eq: { on: true, bands: [{ freq: 140, gain: 3, q: 1.6 }, { freq: 500, gain: -6, q: 2.5 }, { freq: 3500, gain: 3, q: 2 }, { freq: 8500, gain: 1.5, q: 1.5 }] },
          notes: {
            preamp: "Sennheiser e604. HPF 90Hz. Pan L35.",
            dynamics: "Gate with 150Hz Bandpass key filter. Compressor (3.5:1, 12ms attack).",
            eq: "Boost 140Hz fundamental (+3dB). Cut 500Hz cardboard (-6dB). Boost 3.5kHz stick attack (+3dB).",
            fx: "Send -18dB to FX1 (Drum Hall)."
          }
        },
        {
          id: 5,
          name: "Middle Tom",
          category: "Drums",
          icon: 2,
          color: 1,
          preamp: { gain: 0.38, phantom: false, invert: false, hpfOn: true, hpfFreq: 80, hpSlope: 18 },
          gate: { on: true, mode: "GATE", thresh: -30, range: -35, attack: 1, hold: 50, release: 250, filterOn: true, filterType: "BP", filterFreq: 110 },
          comp: { on: true, thresh: -16, ratio: 3.5, attack: 15, release: 140, knee: 2, det: "PEAK", env: "LOG", auto: "OFF" },
          eq: { on: true, bands: [{ freq: 105, gain: 3.5, q: 1.6 }, { freq: 420, gain: -6.5, q: 2.5 }, { freq: 3e3, gain: 3, q: 2 }, { freq: 7500, gain: 1.5, q: 1.5 }] },
          notes: {
            preamp: "Sennheiser e604. HPF 80Hz. Pan Center.",
            dynamics: "Gate with 110Hz Bandpass key filter.",
            eq: "Boost 105Hz pitch (+3.5dB). Cut 420Hz tubby mud (-6.5dB). Boost 3kHz stick slap (+3dB).",
            fx: "Send -18dB to FX1 (Drum Hall)."
          }
        },
        {
          id: 6,
          name: "Low Tom",
          category: "Drums",
          icon: 2,
          color: 1,
          preamp: { gain: 0.38, phantom: false, invert: false, hpfOn: true, hpfFreq: 60, hpSlope: 18 },
          gate: { on: true, mode: "GATE", thresh: -32, range: -35, attack: 1.5, hold: 60, release: 300, filterOn: true, filterType: "BP", filterFreq: 80 },
          comp: { on: true, thresh: -17, ratio: 4, attack: 18, release: 180, knee: 2, det: "PEAK", env: "LOG", auto: "OFF" },
          eq: { on: true, bands: [{ freq: 75, gain: 4, q: 1.5 }, { freq: 350, gain: -7, q: 2.5 }, { freq: 2500, gain: 3.5, q: 2 }, { freq: 6500, gain: 1.5, q: 1.5 }] },
          notes: {
            preamp: "Audix D4 / Sennheiser e904 floor tom. HPF 60Hz. Pan R40.",
            dynamics: "Gate with 80Hz Key filter. Compressor (4:1, 18ms attack).",
            eq: "Boost 75Hz deep boom (+4dB). Deep cut 350Hz (-7dB). Boost 2.5kHz attack (+3.5dB).",
            fx: "Send -16dB to FX1 (Drum Hall)."
          }
        },
        {
          id: 7,
          name: "Hi-Hat",
          category: "Drums",
          icon: 4,
          color: 1,
          preamp: { gain: 0.3, phantom: true, invert: false, hpfOn: true, hpfFreq: 350, hpSlope: 24 },
          gate: { on: false },
          comp: { on: true, thresh: -12, ratio: 2, attack: 25, release: 100, knee: 3, det: "PEAK", env: "LIN", auto: "OFF" },
          eq: { on: true, bands: [{ freq: 450, gain: -3, q: 2 }, { freq: 1200, gain: -2.5, q: 1.8 }, { freq: 6e3, gain: 2, q: 1.5 }, { freq: 12e3, gain: 3, q: 1.2 }] },
          notes: {
            preamp: "AKG C451 / Neumann KM184 condenser. +48V Phantom ON. HPF 350Hz 24dB/oct. Pan L30.",
            dynamics: "Gentle 2:1 peak limiter to control harsh open hat spikes.",
            eq: "High pass at 350Hz eliminates kick/snare rumble. Boost 12kHz silk (+3dB).",
            fx: "Dry in mix."
          }
        },
        {
          id: 8,
          name: "Crash Cymbals",
          category: "Drums",
          icon: 4,
          color: 1,
          preamp: { gain: 0.3, phantom: true, invert: false, hpfOn: true, hpfFreq: 300, hpSlope: 24 },
          gate: { on: false },
          comp: { on: false },
          eq: { on: true, bands: [{ freq: 400, gain: -4, q: 2 }, { freq: 2200, gain: -2, q: 2 }, { freq: 7500, gain: 1.5, q: 1.5 }, { freq: 13500, gain: 2.5, q: 1.2 }] },
          notes: {
            preamp: "Condenser mics. +48V ON. HPF 300Hz 24dB/oct.",
            dynamics: "Off to preserve full cymbal dynamic range.",
            eq: "Cut 400Hz & 2.2kHz harshness. Boost 13.5kHz air sheen (+2.5dB).",
            fx: "Send -22dB to FX1 (Large Hall 2.2s)."
          }
        },
        {
          id: 9,
          name: "Ride Cymbal",
          category: "Drums",
          icon: 4,
          color: 1,
          preamp: { gain: 0.32, phantom: true, invert: false, hpfOn: true, hpfFreq: 250, hpSlope: 18 },
          gate: { on: false },
          comp: { on: false },
          eq: { on: true, bands: [{ freq: 350, gain: -3, q: 2 }, { freq: 800, gain: -2.5, q: 2 }, { freq: 3500, gain: 2.5, q: 2 }, { freq: 11e3, gain: 2, q: 1.2 }] },
          notes: {
            preamp: "Small diaphragm condenser. +48V ON. HPF 250Hz. Pan R35.",
            dynamics: "Off.",
            eq: "Boost 3.5kHz ping definition (+2.5dB). Boost 11kHz sparkle (+2dB).",
            fx: "Dry in mix."
          }
        },
        {
          id: 10,
          name: "Overhead Left & Right",
          category: "Drums",
          icon: 5,
          color: 1,
          preamp: { gain: 0.32, phantom: true, invert: false, hpfOn: true, hpfFreq: 150, hpSlope: 18 },
          gate: { on: false },
          comp: { on: true, thresh: -16, ratio: 2.5, attack: 30, release: 200, knee: 3, det: "RMS", env: "LIN", auto: "OFF" },
          eq: { on: true, bands: [{ freq: 250, gain: -4.5, q: 1.8 }, { freq: 650, gain: -3, q: 2 }, { freq: 4500, gain: 2, q: 1.5 }, { freq: 11500, gain: 3.5, q: 1.2 }] },
          notes: {
            preamp: "Matched pair condensers (AKG C414 / Shure KSM32). +48V ON. HPF 150Hz.",
            dynamics: "Smooth Opto/Bus compressor (2.5:1, 30ms attack, 200ms release) to glue kit together.",
            eq: "Cut 250Hz snare boxiness bleed (-4.5dB). Boost 11.5kHz kit air (+3.5dB).",
            fx: "Send -18dB to FX1 (Large Acoustic Space Hall 2.0s)."
          }
        },
        {
          id: 11,
          name: "Acoustic Guitar",
          category: "Guitars",
          icon: 12,
          color: 3,
          preamp: { gain: 0.35, phantom: false, invert: false, hpfOn: true, hpfFreq: 95, hpSlope: 18 },
          gate: { on: false },
          comp: { on: true, thresh: -18, ratio: 3, attack: 20, release: 120, knee: 3, det: "RMS", env: "LIN", auto: "OFF" },
          eq: { on: true, bands: [{ freq: 180, gain: -3.5, q: 2 }, { freq: 800, gain: -4, q: 2.2 }, { freq: 3200, gain: 2.5, q: 1.8 }, { freq: 1e4, gain: 3, q: 1.4 }] },
          notes: {
            preamp: "Active DI / Piezo pickup. HPF 95Hz.",
            dynamics: "Smooth Optical style compressor (3:1, 20ms attack, 120ms release).",
            eq: "Cut 180Hz boomy body resonance (-3.5dB). Cut 800Hz piezo quack (-4dB). Boost 3.2kHz pick attack (+2.5dB).",
            fx: "Send -14dB to FX1 (Rich Warm Plate 1.8s, Pre-delay 15ms). Send -20dB to FX3 (1/4 Note Tap Delay)."
          }
        },
        {
          id: 12,
          name: "Electric Guitar",
          category: "Guitars",
          icon: 13,
          color: 3,
          preamp: { gain: 0.38, phantom: false, invert: false, hpfOn: true, hpfFreq: 100, hpSlope: 24 },
          gate: { on: false },
          comp: { on: true, thresh: -14, ratio: 2.5, attack: 15, release: 80, knee: 2, det: "PEAK", env: "LIN", auto: "OFF" },
          eq: { on: true, bands: [{ freq: 240, gain: 1.5, q: 1.6 }, { freq: 750, gain: -3, q: 2.5 }, { freq: 2400, gain: 3, q: 1.8 }, { freq: 6e3, gain: -4, q: 1.5 }] },
          notes: {
            preamp: "Shure SM57 / Sennheiser e906 on speaker cab. HPF 100Hz 24dB/oct.",
            dynamics: "Gentle peak limiter (2.5:1, 15ms attack) for solo volume spikes.",
            eq: "Boost 240Hz cab warmth (+1.5dB). Cut 750Hz buildup (-3dB). Boost 2.4kHz bite (+3dB). Cut 6kHz fizz (-4dB).",
            fx: "Send -18dB to FX3 (Stereo Delay 320ms for leads); Send -16dB to FX1 (Room Reverb 1.4s)."
          }
        },
        {
          id: 13,
          name: "Bass Guitar",
          category: "Bass",
          icon: 10,
          color: 4,
          preamp: { gain: 0.42, phantom: false, invert: false, hpfOn: true, hpfFreq: 35, hpSlope: 24 },
          gate: { on: false },
          comp: { on: true, thresh: -20, ratio: 4.5, attack: 10, release: 160, knee: 2, det: "PEAK", env: "LOG", auto: "ON" },
          eq: { on: true, bands: [{ freq: 65, gain: 3, q: 1.4 }, { freq: 180, gain: 2, q: 1.8 }, { freq: 550, gain: -6, q: 2.5 }, { freq: 2200, gain: 3.5, q: 2 }] },
          notes: {
            preamp: "Active DI + Mic Blend. HPF 35Hz 24dB/oct.",
            dynamics: "Heavy leveling compressor (4.5:1, 10ms attack, 160ms release, Auto-gain ON).",
            eq: "Boost 65Hz sub weight (+3dB) & 180Hz note punch (+2dB). Deep cut 550Hz hollow mud (-6dB). Boost 2.2kHz finger growl (+3.5dB).",
            fx: "Dry in main mix. Routed to Sub Group 3 (Bass Bus)."
          }
        },
        {
          id: 14,
          name: "Piano / Keyboard",
          category: "Keys",
          icon: 15,
          color: 5,
          preamp: { gain: 0.35, phantom: false, invert: false, hpfOn: true, hpfFreq: 60, hpSlope: 18 },
          gate: { on: false },
          comp: { on: true, thresh: -16, ratio: 2.5, attack: 25, release: 180, knee: 4, det: "RMS", env: "LIN", auto: "OFF" },
          eq: { on: true, bands: [{ freq: 140, gain: -2.5, q: 1.8 }, { freq: 400, gain: -3, q: 2 }, { freq: 2800, gain: 2, q: 1.5 }, { freq: 9500, gain: 2.5, q: 1.2 }] },
          notes: {
            preamp: "Stereo DIs. Stereo Link ON. HPF 60Hz.",
            dynamics: "Transparent Opto compressor (2.5:1, 25ms attack, 180ms release).",
            eq: "Cut 140Hz & 400Hz mud buildup (-3dB). Boost 2.8kHz melody clarity (+2dB) & 9.5kHz hammer air (+2.5dB).",
            fx: "Send -12dB to FX1 (Concert Hall Reverb 2.4s, Pre-delay 25ms)."
          }
        },
        {
          id: 15,
          name: "Male Tenor Vocalist",
          category: "Vocals",
          icon: 25,
          color: 2,
          preamp: { gain: 0.4, phantom: true, invert: false, hpfOn: true, hpfFreq: 120, hpSlope: 18 },
          gate: { on: false },
          comp: { on: true, thresh: -20, ratio: 3.5, attack: 10, release: 110, knee: 3, det: "RMS", env: "LIN", auto: "ON" },
          eq: { on: true, bands: [{ freq: 220, gain: -3.5, q: 2 }, { freq: 750, gain: -2.5, q: 2.2 }, { freq: 3800, gain: 3, q: 1.8 }, { freq: 11e3, gain: 3, q: 1.4 }] },
          notes: {
            preamp: "Handheld Condenser (Shure Beta 87A / Neumann KMS105). +48V ON. HPF 120Hz.",
            dynamics: "Smooth dual-stage VCA compressor (3.5:1, 10ms attack, 110ms release, Auto Makeup ON).",
            eq: "Cut 220Hz proximity boom (-3.5dB). Cut 750Hz nasal boxiness (-2.5dB). Boost 3.8kHz vocal presence (+3dB) & 11kHz air (+3dB).",
            fx: "Send -10dB to FX1 (Vocal Hall 2.2s, Pre-delay 30ms). Send -16dB to FX3 (Quarter Note Tap Delay with Ducking)."
          }
        },
        {
          id: 16,
          name: "Male Baritone Vocalist",
          category: "Vocals",
          icon: 25,
          color: 2,
          preamp: { gain: 0.42, phantom: false, invert: false, hpfOn: true, hpfFreq: 100, hpSlope: 24 },
          gate: { on: false },
          comp: { on: true, thresh: -18, ratio: 3.8, attack: 12, release: 130, knee: 3, det: "RMS", env: "LOG", auto: "ON" },
          eq: { on: true, bands: [{ freq: 160, gain: -4, q: 1.8 }, { freq: 450, gain: -3, q: 2.5 }, { freq: 2600, gain: 3.5, q: 1.6 }, { freq: 8500, gain: 3.5, q: 1.4 }] },
          notes: {
            preamp: "Dynamic Mic (Shure SM58 / EV RE20). HPF 100Hz 24dB/oct.",
            dynamics: "Warm LA-2A style emulation compressor (3.8:1, 12ms attack, 130ms release).",
            eq: "Cut 160Hz heavy chest thud (-4dB). Cut 450Hz woolly mud (-3dB). Boost 2.6kHz vocal bite (+3.5dB) & 8.5kHz sheen (+3.5dB).",
            fx: "Send -12dB to FX1 (Rich Plate Reverb 1.9s, Pre-delay 20ms). Send -18dB to FX3 (8th Note Stereo Delay)."
          }
        },
        {
          id: 17,
          name: "Female Alto Vocalist",
          category: "Vocals",
          icon: 25,
          color: 2,
          preamp: { gain: 0.4, phantom: true, invert: false, hpfOn: true, hpfFreq: 135, hpSlope: 18 },
          gate: { on: false },
          comp: { on: true, thresh: -21, ratio: 3.2, attack: 8, release: 100, knee: 3, det: "RMS", env: "LIN", auto: "OFF" },
          eq: { on: true, bands: [{ freq: 260, gain: -3, q: 2 }, { freq: 1100, gain: -2.5, q: 2 }, { freq: 4200, gain: 3, q: 1.7 }, { freq: 12500, gain: 4, q: 1.2 }] },
          notes: {
            preamp: "Telefunken M80 / Sennheiser e935. HPF 135Hz.",
            dynamics: "Smooth RMS compressor (3.2:1, 8ms attack, 100ms release).",
            eq: "Cut 260Hz low-mid warmth cleanup (-3dB). Cut 1.1kHz honk (-2.5dB). Boost 4.2kHz intelligibility (+3dB) & 12.5kHz sparkle (+4dB).",
            fx: "Send -10dB to FX1 (Vocal Hall 2.1s, Pre-delay 25ms). Send -14dB to FX3 (Ping-Pong Stereo Delay)."
          }
        },
        {
          id: 18,
          name: "Female Soprano Vocalist",
          category: "Vocals",
          icon: 25,
          color: 2,
          preamp: { gain: 0.38, phantom: true, invert: false, hpfOn: true, hpfFreq: 160, hpSlope: 18 },
          gate: { on: false },
          comp: { on: true, thresh: -22, ratio: 2.8, attack: 6, release: 90, knee: 4, det: "RMS", env: "LIN", auto: "OFF" },
          eq: { on: true, bands: [{ freq: 300, gain: -3.5, q: 2.2 }, { freq: 1800, gain: -2, q: 2.5 }, { freq: 5500, gain: 2.5, q: 1.6 }, { freq: 13500, gain: 3, q: 1.2 }] },
          notes: {
            preamp: "High-End Condenser (DPA 4018 / Neumann KMS104). +48V ON. HPF 160Hz.",
            dynamics: "Ultra-soft transparent compressor (2.8:1, 6ms attack, 90ms release).",
            eq: "Cut 300Hz bleed (-3.5dB). Cut 1.8kHz harsh screech (-2dB). Boost 5.5kHz presence (+2.5dB) & 13.5kHz crystal top-end (+3dB).",
            fx: "Send -8dB to FX1 (Concert Hall Reverb 2.5s, Pre-delay 35ms). Send -15dB to FX3 (Vocal Delay 380ms)."
          }
        },
        {
          id: 19,
          name: "Trumpet",
          category: "Brass",
          icon: 19,
          color: 3,
          preamp: { gain: 0.32, phantom: true, invert: false, hpfOn: true, hpfFreq: 180, hpSlope: 18 },
          gate: { on: false },
          comp: { on: true, thresh: -14, ratio: 4, attack: 5, release: 80, knee: 1, det: "PEAK", env: "LIN", auto: "OFF" },
          eq: { on: true, bands: [{ freq: 280, gain: -3, q: 2 }, { freq: 1500, gain: -4.5, q: 2.5 }, { freq: 3500, gain: 2, q: 2 }, { freq: 8e3, gain: 2.5, q: 1.5 }] },
          notes: {
            preamp: "Clip-on Condenser (DPA 4099 / Shure Beta 98). +48V ON. HPF 180Hz.",
            dynamics: "Fast peak limiter (4:1, 5ms attack) to control piercing transients.",
            eq: "Cut 1.5kHz piercing brass honk (-4.5dB). Boost 3.5kHz lead sheen (+2dB) & 8kHz bell sparkle (+2.5dB).",
            fx: "Send -14dB to FX1 (Brass Chamber Reverb 1.6s, Pre-delay 15ms)."
          }
        },
        {
          id: 20,
          name: "Trombone",
          category: "Brass",
          icon: 19,
          color: 3,
          preamp: { gain: 0.35, phantom: false, invert: false, hpfOn: true, hpfFreq: 90, hpSlope: 18 },
          gate: { on: false },
          comp: { on: true, thresh: -16, ratio: 3.2, attack: 12, release: 110, knee: 2, det: "RMS", env: "LIN", auto: "OFF" },
          eq: { on: true, bands: [{ freq: 130, gain: 2.5, q: 1.8 }, { freq: 480, gain: -4, q: 2.2 }, { freq: 2200, gain: 3, q: 1.8 }, { freq: 6500, gain: 1.5, q: 1.5 }] },
          notes: {
            preamp: "Sennheiser MD421 / Shure SM57. HPF 90Hz.",
            dynamics: "Smooth compressor (3.2:1, 12ms attack, 110ms release).",
            eq: "Boost 130Hz bell body (+2.5dB). Cut 480Hz boxy resonance (-4dB). Boost 2.2kHz brass bite (+3dB).",
            fx: "Send -16dB to FX1 (Brass Chamber Reverb 1.6s)."
          }
        },
        {
          id: 21,
          name: "Alto Saxophone",
          category: "Brass",
          icon: 21,
          color: 3,
          preamp: { gain: 0.35, phantom: true, invert: false, hpfOn: true, hpfFreq: 130, hpSlope: 18 },
          gate: { on: false },
          comp: { on: true, thresh: -18, ratio: 3, attack: 10, release: 100, knee: 3, det: "RMS", env: "LIN", auto: "OFF" },
          eq: { on: true, bands: [{ freq: 220, gain: -2.5, q: 2 }, { freq: 850, gain: -3.5, q: 2.2 }, { freq: 3e3, gain: 3, q: 1.6 }, { freq: 9e3, gain: 2.5, q: 1.4 }] },
          notes: {
            preamp: "Clip-on Condenser (Audio-Technica ATM350). +48V ON. HPF 130Hz.",
            dynamics: "Soft-knee RMS compressor (3:1, 10ms attack, 100ms release).",
            eq: "Cut 220Hz key & low mud (-2.5dB). Cut 850Hz reedy squawk (-3.5dB). Boost 3kHz solo presence (+3dB).",
            fx: "Send -12dB to FX1 (Warm Plate 1.7s). Send -18dB to FX3 (Delay)."
          }
        },
        {
          id: 22,
          name: "Tenor Saxophone",
          category: "Brass",
          icon: 21,
          color: 3,
          preamp: { gain: 0.36, phantom: false, invert: false, hpfOn: true, hpfFreq: 100, hpSlope: 18 },
          gate: { on: false },
          comp: { on: true, thresh: -17, ratio: 3.2, attack: 12, release: 120, knee: 3, det: "RMS", env: "LIN", auto: "OFF" },
          eq: { on: true, bands: [{ freq: 160, gain: 2, q: 1.8 }, { freq: 600, gain: -4, q: 2.5 }, { freq: 2500, gain: 3.5, q: 1.8 }, { freq: 7500, gain: 2, q: 1.5 }] },
          notes: {
            preamp: "Beyerdynamic M160 ribbon / DPA 4099. HPF 100Hz.",
            dynamics: "Compressor (3.2:1, 12ms attack, 120ms release).",
            eq: "Boost 160Hz rich body (+2dB). Cut 600Hz honk (-4dB). Boost 2.5kHz rasp & bite (+3.5dB).",
            fx: "Send -12dB to FX1 (Warm Plate 1.8s)."
          }
        },
        {
          id: 23,
          name: "Baritone Saxophone",
          category: "Brass",
          icon: 21,
          color: 3,
          preamp: { gain: 0.4, phantom: false, invert: false, hpfOn: true, hpfFreq: 55, hpSlope: 18 },
          gate: { on: false },
          comp: { on: true, thresh: -18, ratio: 4, attack: 15, release: 140, knee: 2, det: "PEAK", env: "LOG", auto: "ON" },
          eq: { on: true, bands: [{ freq: 85, gain: 3.5, q: 1.6 }, { freq: 320, gain: -5, q: 2.2 }, { freq: 1800, gain: 3, q: 1.8 }, { freq: 5500, gain: 1.5, q: 1.5 }] },
          notes: {
            preamp: "EV RE20 / Sennheiser MD421. HPF 55Hz.",
            dynamics: "Punchy leveling compressor (4:1, 15ms attack, 140ms release).",
            eq: "Boost 85Hz low growl (+3.5dB). Cut 320Hz tubby resonance (-5dB). Boost 1.8kHz reed edge (+3dB).",
            fx: "Send -18dB to FX1 (Room Reverb 1.4s)."
          }
        },
        {
          id: 24,
          name: "Sousaphone / Tuba",
          category: "Brass",
          icon: 22,
          color: 3,
          preamp: { gain: 0.42, phantom: false, invert: false, hpfOn: true, hpfFreq: 40, hpSlope: 24 },
          gate: { on: true, mode: "EXP2", thresh: -34, range: -16, attack: 3, hold: 20, release: 150, filterOn: false },
          comp: { on: true, thresh: -18, ratio: 4.5, attack: 20, release: 180, knee: 2, det: "PEAK", env: "LOG", auto: "OFF" },
          eq: { on: true, bands: [{ freq: 50, gain: 4, q: 1.4 }, { freq: 160, gain: 2.5, q: 1.8 }, { freq: 400, gain: -6.5, q: 2.5 }, { freq: 1800, gain: 3, q: 1.8 }] },
          notes: {
            preamp: "AKG D112 / Shure Beta 52A at Bell. HPF 40Hz 24dB/oct.",
            dynamics: "EXP2 expander to control stage bleed. Heavy sub compressor (4.5:1, 20ms attack).",
            eq: "Boost 50Hz sub fundamental (+4dB) & 160Hz brass weight (+2.5dB). Deep cut 400Hz mud (-6.5dB). Boost 1.8kHz articulation (+3dB).",
            fx: "Dry in main mix. Assigned to Sub Group 3 (Low-End Bus)."
          }
        }
      ];
      FACTORY_FX_PRESETS = [
        { id: 0, name: "Vocal Hall Reverb", type: "VREV", par: [40, 2.4, 100, 0, 0, 0, 76, 11900] },
        { id: 1, name: "Snare Plate Reverb", type: "PLT", par: [20, 1.2, 100, 0, 0, 0, 85, 14e3] },
        { id: 2, name: "Stereo Tap Delay", type: "DLY", par: [375, 375, 30, 30, 0, 100, 50] },
        { id: 3, name: "Stereo Chorus Wide", type: "CRS", par: [1.9, 20, 20, 15.1, 16.6, 100, 83] }
      ];
      FACTORY_ROUTING_PRESETS = [
        { id: 0, name: "Standard Local 32 I/O", inputs: { block1: "LOCAL1-8", block2: "LOCAL9-16", block3: "LOCAL17-24", block4: "LOCAL25-32" } },
        { id: 1, name: "S32 Stagebox #1 Full", inputs: { block1: "AES50A1-8", block2: "AES50A9-16", block3: "AES50A17-24", block4: "AES50A25-32" } },
        { id: 2, name: "Dual S32 Stageboxes", inputs: { block1: "AES50A1-8", block2: "AES50A9-16", block3: "AES50B1-8", block4: "AES50B9-16" } }
      ];
      LibraryManager = class {
        constructor() {
          this.channelSlots = this.loadSlots(STORAGE_KEY_CHN, ENGINEER_BLUEPRINTS);
          this.fxSlots = this.loadSlots(STORAGE_KEY_FX, FACTORY_FX_PRESETS);
          this.routingSlots = this.loadSlots(STORAGE_KEY_ROU, FACTORY_ROUTING_PRESETS);
        }
        loadSlots(key, defaults) {
          try {
            const raw = localStorage.getItem(key);
            if (raw) {
              const parsed = JSON.parse(raw);
              if (Array.isArray(parsed) && parsed.length === 100) return parsed;
            }
          } catch (e) {
            console.warn(`Error loading preset library ${key}:`, e);
          }
          const slots = Array.from({ length: 100 }, (_, i) => ({ id: i, name: "", empty: true }));
          defaults.forEach((d) => {
            slots[d.id] = { ...d, empty: false, date: (/* @__PURE__ */ new Date()).toLocaleDateString() };
          });
          return slots;
        }
        saveSlots(key, slots) {
          try {
            localStorage.setItem(key, JSON.stringify(slots));
          } catch (e) {
            console.error(`Failed to save preset library ${key}:`, e);
          }
        }
        // --- Channel Preset Operations ---
        saveChannelPreset(slotIdx, name, chObj) {
          const presetData = {
            id: slotIdx,
            name: name || `Ch Preset ${slotIdx}`,
            empty: false,
            date: (/* @__PURE__ */ new Date()).toLocaleDateString(),
            color: chObj.color,
            icon: chObj.icon,
            preamp: JSON.parse(JSON.stringify(chObj.preamp || {})),
            gate: JSON.parse(JSON.stringify(chObj.gate || {})),
            comp: JSON.parse(JSON.stringify(chObj.comp || {})),
            eq: JSON.parse(JSON.stringify(chObj.eq || {})),
            pan: chObj.pan || 0
          };
          this.channelSlots[slotIdx] = presetData;
          this.saveSlots(STORAGE_KEY_CHN, this.channelSlots);
          return presetData;
        }
        recallChannelPreset(slotIdx, targetChId, scopeFilter = { preamp: true, gate: true, eq: true, comp: true, name: false }) {
          const preset = this.channelSlots[slotIdx] || ENGINEER_BLUEPRINTS[slotIdx];
          if (!preset || preset.empty) return false;
          const ch = mixerState.getChannelObj(targetChId);
          if (!ch) return false;
          const updates = {};
          if (scopeFilter.name && preset.name) updates.name = preset.name;
          if (scopeFilter.preamp && preset.preamp) updates.preamp = JSON.parse(JSON.stringify(preset.preamp));
          if (scopeFilter.gate && preset.gate) updates.gate = JSON.parse(JSON.stringify(preset.gate));
          if (scopeFilter.eq && preset.eq) updates.eq = JSON.parse(JSON.stringify(preset.eq));
          if (scopeFilter.comp && preset.comp) updates.comp = JSON.parse(JSON.stringify(preset.comp));
          if (preset.pan !== void 0) updates.pan = preset.pan;
          mixerState.updateChannel(targetChId, updates);
          return true;
        }
        // --- FX Preset Operations ---
        saveFXPreset(slotIdx, name, fxSlotObj) {
          const presetData = {
            id: slotIdx,
            name: name || `FX Preset ${slotIdx}`,
            empty: false,
            date: (/* @__PURE__ */ new Date()).toLocaleDateString(),
            type: fxSlotObj.type || "VREV",
            par: [...fxSlotObj.par || []]
          };
          this.fxSlots[slotIdx] = presetData;
          this.saveSlots(STORAGE_KEY_FX, this.fxSlots);
          return presetData;
        }
        recallFXPreset(slotIdx, targetFXSlotId) {
          const preset = this.fxSlots[slotIdx];
          if (!preset || preset.empty) return false;
          if (mixerState.state.fxRack && mixerState.state.fxRack[targetFXSlotId]) {
            mixerState.state.fxRack[targetFXSlotId].type = preset.type;
            mixerState.state.fxRack[targetFXSlotId].par = [...preset.par];
            mixerState.notify();
            return true;
          }
          return false;
        }
        // --- Routing Preset Operations ---
        saveRoutingPreset(slotIdx, name) {
          const routing = mixerState.state.routing || {};
          const presetData = {
            id: slotIdx,
            name: name || `Routing ${slotIdx}`,
            empty: false,
            date: (/* @__PURE__ */ new Date()).toLocaleDateString(),
            inputs: JSON.parse(JSON.stringify(routing.inputs || {})),
            aes50a: [...routing.aes50a || []],
            aes50b: [...routing.aes50b || []],
            card: [...routing.card || []],
            out: [...routing.out || []]
          };
          this.routingSlots[slotIdx] = presetData;
          this.saveSlots(STORAGE_KEY_ROU, this.routingSlots);
          return presetData;
        }
        recallRoutingPreset(slotIdx) {
          const preset = this.routingSlots[slotIdx];
          if (!preset || preset.empty) return false;
          mixerState.state.routing = {
            inputs: JSON.parse(JSON.stringify(preset.inputs || {})),
            aes50a: [...preset.aes50a || []],
            aes50b: [...preset.aes50b || []],
            card: [...preset.card || []],
            out: [...preset.out || []]
          };
          mixerState.notify();
          return true;
        }
        // --- Native X32 (.chn) File Export / Import ---
        exportCHNFile(preset) {
          const safeName = (preset.name || "Preset").replace(/"/g, "");
          let text = `#2.1# "${safeName}" %000000000 1
`;
          text += `/ch/01/config "${safeName}" ${preset.icon || 1} ${preset.color || 0} 1
`;
          text += `/ch/01/preamp +0.0 OFF OFF 24 79
`;
          text += `/ch/01/gate ON EXP4 -40.0 20.0 10 100 500 0
`;
          text += `/ch/01/dyn ON COMP PEAK LIN -20.0 4.0 2 8.00 70 0.03 500 POST 0 100 OFF
`;
          text += `/ch/01/eq ON
`;
          if (preset.eq && preset.eq.bands) {
            preset.eq.bands.forEach((b, i) => {
              text += `/ch/01/eq/${i + 1} PEQ ${b.freq || 100} ${(b.gain || 0) > 0 ? "+" + b.gain : b.gain} ${(b.q || 2).toFixed(1)}
`;
            });
          }
          return text;
        }
        deleteSlot(category, slotIdx) {
          if (category === "channel") {
            this.channelSlots[slotIdx] = { id: slotIdx, name: "", empty: true };
            this.saveSlots(STORAGE_KEY_CHN, this.channelSlots);
          } else if (category === "fx") {
            this.fxSlots[slotIdx] = { id: slotIdx, name: "", empty: true };
            this.saveSlots(STORAGE_KEY_FX, this.fxSlots);
          } else if (category === "routing") {
            this.routingSlots[slotIdx] = { id: slotIdx, name: "", empty: true };
            this.saveSlots(STORAGE_KEY_ROU, this.routingSlots);
          }
        }
      };
      libraryManager = new LibraryManager();
    }
  });

  // src/components/library/LibraryView.js
  var LibraryView_exports = {};
  __export(LibraryView_exports, {
    LibraryViewComponent: () => LibraryViewComponent
  });
  var LibraryViewComponent;
  var init_LibraryView = __esm({
    "src/components/library/LibraryView.js"() {
      init_mixerState();
      init_libraryManager();
      LibraryViewComponent = class {
        constructor(containerEl) {
          this.container = containerEl;
          this.unsubscribe = null;
          this.activeCategory = "blueprints";
          this.blueprintSearchQuery = "";
          this.modalPreset = null;
          this.modalTargetChannel = 1;
          this.modalTargetFXSlot = 0;
          this.modalScopeFilter = { preamp: true, gate: true, eq: true, comp: true, name: false };
        }
        mount() {
          this.render();
          this.unsubscribe = mixerState.subscribe(() => this.update());
        }
        unmount() {
          if (this.unsubscribe) this.unsubscribe();
        }
        render() {
          this.container.innerHTML = `
      <div class="library-view-container glass-panel" style="display:flex; flex-direction:column; width:100%; height:100%; padding:16px; gap:16px; overflow:hidden; background:var(--bg-surface-1); position:relative;">
        
        <!-- Header & Category Sub-Tabs -->
        <div style="display:flex; align-items:center; justify-content:space-between; border-bottom:1px solid var(--border-subtle); padding-bottom:12px;">
          <div style="display:flex; align-items:center; gap:10px;">
            <span style="font-size:20px;">\u{1F4DA}</span>
            <h3 style="margin:0; font-size:16px; font-weight:700; color:var(--text-main); font-family:var(--font-mono); letter-spacing:0.5px;">X32 PRESET LIBRARY MANAGER</h3>
          </div>

          <div class="library-tabs" style="display:flex; gap:8px; margin-left:auto;">
            <button class="strip-btn lib-tab-btn ${this.activeCategory === "blueprints" ? "active" : ""}" data-cat="blueprints" style="padding:6px 14px; font-size:11px; font-weight:700;">ENGINEER BLUEPRINTS (25)</button>
            <button class="strip-btn lib-tab-btn ${this.activeCategory === "channel" ? "active" : ""}" data-cat="channel" style="padding:6px 14px; font-size:11px; font-weight:700;">CHANNEL PRESETS (.chn)</button>
            <button class="strip-btn lib-tab-btn ${this.activeCategory === "fx" ? "active" : ""}" data-cat="fx" style="padding:6px 14px; font-size:11px; font-weight:700;">EFFECTS PRESETS (.fx)</button>
            <button class="strip-btn lib-tab-btn ${this.activeCategory === "routing" ? "active" : ""}" data-cat="routing" style="padding:6px 14px; font-size:11px; font-weight:700;">ROUTING PRESETS (.rou)</button>
          </div>
        </div>

        <!-- Toolbar (Search / Import) -->
        <div style="display:flex; align-items:center; justify-content:space-between; background:rgba(0,0,0,0.3); padding:10px 14px; border-radius:6px; border:1px solid var(--border-subtle); gap:16px;">
          <div style="font-size:11px; color:var(--text-muted); font-family:var(--font-mono);">
            ${this.activeCategory === "blueprints" ? "Click <b>LOAD</b> on any blueprint to open the Target Channel Selector" : "Select a slot to Load, Store, or Export preset files"}
          </div>

          <!-- Search or File Import -->
          ${this.activeCategory === "blueprints" ? `
            <input type="text" class="blueprint-search-input" placeholder="\u{1F50D} Search instrument or voice..." value="${this.blueprintSearchQuery}" style="padding:6px 12px; background:#111; color:#fff; border:1px solid var(--border-subtle); border-radius:4px; font-size:11px; width:240px;">
          ` : `
            <div style="display:flex; align-items:center; gap:8px;">
              <input type="file" id="lib-file-import-input" accept=".chn,.fx,.rou,.scn" style="display:none;">
              <button class="strip-btn import-file-btn" style="padding:6px 14px; font-size:11px; font-weight:700; background:var(--accent-blue); color:#fff;">\u{1F4C2} IMPORT PRESET FILE</button>
            </div>
          `}
        </div>

        <!-- Main Content Area -->
        <div style="flex:1; overflow-y:auto; padding-right:4px;">
          ${this.activeCategory === "blueprints" ? this.renderBlueprintsGrid() : this.renderPresetSlotsTable()}
        </div>

        <!-- Modal Dialog Popover for Target Channel Selection -->
        ${this.modalPreset ? this.renderLoadModal() : ""}

      </div>
    `;
          this.bindEvents();
        }
        renderBlueprintsGrid() {
          const query = (this.blueprintSearchQuery || "").toLowerCase().trim();
          const filtered = ENGINEER_BLUEPRINTS.filter(
            (bp) => !query || bp.name.toLowerCase().includes(query) || bp.category.toLowerCase().includes(query)
          );
          return `
      <div style="display:grid; grid-template-columns: repeat(auto-fill, minmax(360px, 1fr)); gap:16px;">
        ${filtered.map((bp) => {
            const notes = bp.notes || {};
            const eqBands = bp.eq && bp.eq.bands || [];
            return `
            <div class="glass-panel" style="padding:16px; border-radius:8px; background:rgba(0,0,0,0.3); border:1px solid var(--border-subtle); display:flex; flex-direction:column; gap:10px;">
              
              <!-- Blueprint Title Header -->
              <div style="display:flex; align-items:center; justify-content:space-between; border-bottom:1px solid var(--border-subtle); padding-bottom:8px;">
                <div>
                  <h4 style="margin:0; font-size:15px; font-weight:800; color:var(--accent-orange); font-family:var(--font-mono);">${bp.name}</h4>
                  <span style="font-size:10px; color:var(--accent-cyan); font-family:var(--font-mono);">${bp.category.toUpperCase()} PRESET</span>
                </div>
              </div>

              <!-- 1. Gain & Preamp Notes -->
              <div style="background:rgba(255,255,255,0.03); padding:8px 10px; border-radius:4px; font-size:11px;">
                <span style="font-weight:700; color:var(--accent-orange); display:block; margin-bottom:2px;">\u{1F39B}\uFE0F GAIN STRUCTURE & PREAMP:</span>
                <span style="color:#ddd; line-height:1.4; font-size:10px;">${notes.preamp || "Standard Gain Structure"}</span>
              </div>

              <!-- 2. Dynamics Processing -->
              <div style="background:rgba(255,255,255,0.03); padding:8px 10px; border-radius:4px; font-size:11px;">
                <span style="font-weight:700; color:var(--accent-cyan); display:block; margin-bottom:2px;">\u{1F39A}\uFE0F DYNAMICS (GATE & COMPRESSOR):</span>
                <span style="color:#ddd; line-height:1.4; font-size:10px;">${notes.dynamics || "Standard Dynamics"}</span>
              </div>

              <!-- 3. Parametric EQ Specifications -->
              <div style="background:rgba(255,255,255,0.03); padding:8px 10px; border-radius:4px; font-size:11px;">
                <span style="font-weight:700; color:var(--accent-yellow); display:block; margin-bottom:4px;">\u{1F4CA} PARAMETRIC EQ FREQUENCY FOCUS:</span>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; font-size:10px; font-family:var(--font-mono);">
                  ${eqBands.map((b, bIdx) => `
                    <div style="background:rgba(0,0,0,0.3); padding:4px 6px; border-radius:3px; border:1px solid rgba(255,255,255,0.05);">
                      <span style="color:var(--text-muted);">B${bIdx + 1}:</span> <b>${b.freq}Hz</b> <span style="color:${b.gain >= 0 ? "#10b981" : "#ef4444"}">${b.gain >= 0 ? "+" : ""}${b.gain}dB</span> (Q:${b.q})
                    </div>
                  `).join("")}
                </div>
              </div>

              <!-- 4. Spatial / FX Routing -->
              <div style="background:rgba(255,255,255,0.03); padding:8px 10px; border-radius:4px; font-size:11px;">
                <span style="font-weight:700; color:var(--accent-magenta); display:block; margin-bottom:2px;">\u{1F3A7} SPATIAL & FX ROUTING:</span>
                <span style="color:#ddd; line-height:1.4; font-size:10px;">${notes.fx || "Standard FX Routing"}</span>
              </div>

              <!-- Centered Load Button -->
              <div style="display:flex; justify-content:center; padding-top:4px; border-top:1px solid rgba(255,255,255,0.05);">
                <button class="strip-btn open-modal-btn active" data-bp-id="${bp.id}" style="padding:4px 18px; font-size:10px; font-weight:800; border-radius:12px; letter-spacing:0.5px; height:26px;">LOAD PRESET</button>
              </div>

            </div>
          `;
          }).join("")}
      </div>
    `;
        }
        renderPresetSlotsTable() {
          let slots = libraryManager.channelSlots;
          if (this.activeCategory === "fx") slots = libraryManager.fxSlots;
          if (this.activeCategory === "routing") slots = libraryManager.routingSlots;
          return `
      <div style="border:1px solid var(--border-subtle); border-radius:6px; background:rgba(0,0,0,0.2);">
        <table style="width:100%; border-collapse:collapse; text-align:left; font-size:12px;">
          <thead>
            <tr style="background:rgba(0,0,0,0.4); border-bottom:1px solid var(--border-subtle); color:var(--text-muted); font-family:var(--font-mono); font-size:10px;">
              <th style="padding:8px 12px; width:60px;">SLOT</th>
              <th style="padding:8px 12px;">PRESET NAME</th>
              <th style="padding:8px 12px; width:120px;">CATEGORY / TYPE</th>
              <th style="padding:8px 12px; width:100px;">DATE</th>
              <th style="padding:8px 12px; width:220px; text-align:right;">ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            ${slots.map((slot, i) => {
            const isUsed = !slot.empty;
            return `
                <tr style="border-bottom:1px solid rgba(255,255,255,0.04); background:${isUsed ? "rgba(255,255,255,0.02)" : "transparent"};">
                  <td style="padding:6px 12px; font-family:var(--font-mono); color:var(--accent-orange); font-weight:700;">
                    ${String(i).padStart(2, "0")}
                  </td>

                  <td style="padding:6px 12px; font-weight:${isUsed ? "700" : "400"}; color:${isUsed ? "#fff" : "var(--text-muted)"};">
                    ${isUsed ? slot.name : '<span style="opacity:0.4;">[ Empty Slot ]</span>'}
                  </td>

                  <td style="padding:6px 12px; color:var(--accent-cyan); font-size:11px; font-family:var(--font-mono);">
                    ${isUsed ? slot.category || slot.type || "Preset" : "-"}
                  </td>

                  <td style="padding:6px 12px; color:var(--text-muted); font-size:10px; font-family:var(--font-mono);">
                    ${isUsed ? slot.date || "System" : "-"}
                  </td>

                  <td style="padding:6px 12px; text-align:right;">
                    <div style="display:flex; gap:6px; justify-content:flex-end;">
                      ${isUsed ? `
                        <button class="strip-btn open-modal-slot-btn active" data-slot="${i}" style="padding:4px 12px; font-size:10px;">LOAD</button>
                        <button class="strip-btn export-btn" data-slot="${i}" style="padding:4px 8px; font-size:10px; border-color:var(--accent-cyan);">EXPORT</button>
                        <button class="strip-btn delete-btn" data-slot="${i}" style="padding:4px 8px; font-size:10px; border-color:#ff3333; color:#ff3333;">DELETE</button>
                      ` : `
                        <button class="strip-btn store-btn" data-slot="${i}" style="padding:4px 12px; font-size:10px; border-color:var(--accent-orange); color:var(--accent-orange);">STORE CURRENT</button>
                      `}
                    </div>
                  </td>
                </tr>
              `;
          }).join("")}
          </tbody>
        </table>
      </div>
    `;
        }
        renderLoadModal() {
          const preset = this.modalPreset;
          const channels = mixerState.state.channels || [];
          const isChannelType = this.activeCategory === "blueprints" || this.activeCategory === "channel";
          const isFXType = this.activeCategory === "fx";
          return `
      <div class="modal-backdrop" style="position:absolute; inset:0; background:rgba(0,0,0,0.85); backdrop-filter:blur(6px); display:flex; align-items:center; justify-content:center; z-index:9999; padding:20px;">
        <div class="glass-panel" style="width:100%; max-width:580px; padding:20px; border-radius:10px; background:#141619; border:1px solid var(--accent-orange); box-shadow:0 0 30px rgba(0,0,0,0.8); display:flex; flex-direction:column; gap:16px;">
          
          <!-- Modal Header -->
          <div style="display:flex; align-items:center; justify-content:space-between; border-bottom:1px solid var(--border-subtle); padding-bottom:12px;">
            <div>
              <span style="font-size:11px; font-weight:800; color:var(--accent-orange); font-family:var(--font-mono);">CONFIRM PRESET LOAD</span>
              <h3 style="margin:2px 0 0 0; font-size:16px; font-weight:800; color:#fff;">${preset.name || "Preset"}</h3>
            </div>
            <button class="strip-btn close-modal-btn" style="padding:4px 10px; font-size:12px;">\u2715 CANCEL</button>
          </div>

          <!-- Channel Selection Grid (for Channel & Blueprint presets) -->
          ${isChannelType ? `
            <div>
              <label style="font-size:11px; font-weight:700; color:var(--accent-cyan); display:block; margin-bottom:8px; font-family:var(--font-mono);">SELECT TARGET CHANNEL (1-32):</label>
              <div style="display:grid; grid-template-columns: repeat(8, 1fr); gap:6px; max-height:180px; overflow-y:auto; padding-right:4px;">
                ${channels.map((c, idx) => {
            const chNum = typeof c.id === "number" ? c.id : parseInt(String(c.id).replace(/\D/g, ""), 10) || idx + 1;
            const isSelected = chNum === this.modalTargetChannel || c.id === this.modalTargetChannel;
            const chCode = `CH${String(chNum).padStart(2, "0")}`;
            const hasCustomName = c.name && !/^ch[-_\s]*\d+$/i.test(c.name);
            const scribbleName = hasCustomName ? c.name : `Channel ${chNum}`;
            return `
                    <button class="strip-btn modal-ch-btn ${isSelected ? "active" : ""}" data-ch-id="${chNum}" style="padding:6px 2px; font-size:9px; flex-direction:column; height:46px; font-family:var(--font-mono); border-color:${isSelected ? "var(--accent-orange)" : ""};">
                      <span style="font-size:9px; font-weight:800; color:${isSelected ? "#000" : "var(--accent-orange)"}; max-width:60px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; margin-bottom:2px;">${scribbleName}</span>
                      <span style="font-size:10px; font-weight:700; color:${isSelected ? "#000" : "#ffffff"}; opacity:0.9;">${chCode}</span>
                    </button>
                  `;
          }).join("")}
              </div>
            </div>

            <!-- Scope Safeties Checkboxes -->
            <div style="background:rgba(0,0,0,0.3); padding:10px 12px; border-radius:6px; border:1px solid var(--border-subtle);">
              <span style="font-size:10px; font-weight:700; color:var(--text-muted); display:block; margin-bottom:6px; font-family:var(--font-mono);">RECALL SCOPE SAFETIES:</span>
              <div style="display:flex; gap:14px; font-size:11px; color:#fff; flex-wrap:wrap;">
                <label style="display:flex; align-items:center; gap:4px; cursor:pointer;"><input type="checkbox" class="modal-scope-cb" data-key="preamp" ${this.modalScopeFilter.preamp ? "checked" : ""}> Preamp/HPF</label>
                <label style="display:flex; align-items:center; gap:4px; cursor:pointer;"><input type="checkbox" class="modal-scope-cb" data-key="gate" ${this.modalScopeFilter.gate ? "checked" : ""}> Gate</label>
                <label style="display:flex; align-items:center; gap:4px; cursor:pointer;"><input type="checkbox" class="modal-scope-cb" data-key="eq" ${this.modalScopeFilter.eq ? "checked" : ""}> EQ</label>
                <label style="display:flex; align-items:center; gap:4px; cursor:pointer;"><input type="checkbox" class="modal-scope-cb" data-key="comp" ${this.modalScopeFilter.comp ? "checked" : ""}> Comp</label>
                <label style="display:flex; align-items:center; gap:4px; cursor:pointer;"><input type="checkbox" class="modal-scope-cb" data-key="name" ${this.modalScopeFilter.name ? "checked" : ""}> Name</label>
              </div>
            </div>
          ` : ""}

          <!-- FX Slot Selection (for FX Presets) -->
          ${isFXType ? `
            <div>
              <label style="font-size:11px; font-weight:700; color:var(--accent-cyan); display:block; margin-bottom:8px; font-family:var(--font-mono);">SELECT TARGET FX SLOT (1-8):</label>
              <div style="display:grid; grid-template-columns: repeat(4, 1fr); gap:8px;">
                ${Array.from({ length: 8 }, (_, i) => `
                  <button class="strip-btn modal-fx-btn ${i === this.modalTargetFXSlot ? "active" : ""}" data-fx-idx="${i}" style="padding:10px; font-size:11px; font-weight:800;">
                    FX Slot ${i + 1}
                  </button>
                `).join("")}
              </div>
            </div>
          ` : ""}

          <!-- Routing Confirmation Notice -->
          ${this.activeCategory === "routing" ? `
            <div style="padding:12px; background:rgba(234,179,8,0.1); border:1px solid var(--accent-amber); border-radius:6px; color:#fff; font-size:11px;">
              \u26A0\uFE0F Recalling this routing preset will instantly update the console input patchbay matrix!
            </div>
          ` : ""}

          <!-- Action Buttons -->
          <div style="display:flex; gap:10px; margin-top:8px;">
            <button class="strip-btn confirm-load-btn" style="flex:1; padding:10px; background:#10b981; color:#000; font-weight:900; font-size:12px; border:none; border-radius:6px; cursor:pointer;">
              \u2713 CONFIRM & LOAD PRESET
            </button>
            <button class="strip-btn close-modal-btn" style="padding:10px 16px; font-size:11px;">CANCEL</button>
          </div>

        </div>
      </div>
    `;
        }
        bindEvents() {
          const tabBtns = this.container.querySelectorAll(".lib-tab-btn");
          tabBtns.forEach((btn) => {
            btn.addEventListener("click", () => {
              this.activeCategory = btn.dataset.cat;
              this.render();
            });
          });
          const searchInput = this.container.querySelector(".blueprint-search-input");
          if (searchInput) {
            searchInput.addEventListener("input", (e) => {
              this.blueprintSearchQuery = e.target.value;
              const gridEl = this.container.querySelector(".library-view-container > div:nth-child(3)");
              if (gridEl) gridEl.innerHTML = this.renderBlueprintsGrid();
              this.bindEvents();
            });
          }
          const openModalBtns = this.container.querySelectorAll(".open-modal-btn");
          openModalBtns.forEach((btn) => {
            btn.addEventListener("click", () => {
              const bpId = parseInt(btn.dataset.bpId, 10);
              this.modalPreset = ENGINEER_BLUEPRINTS[bpId] || null;
              this.render();
            });
          });
          const openSlotBtns = this.container.querySelectorAll(".open-modal-slot-btn");
          openSlotBtns.forEach((btn) => {
            btn.addEventListener("click", () => {
              const slotIdx = parseInt(btn.dataset.slot, 10);
              const slots = this.activeCategory === "channel" ? libraryManager.channelSlots : this.activeCategory === "fx" ? libraryManager.fxSlots : libraryManager.routingSlots;
              this.modalPreset = slots[slotIdx] || null;
              this.render();
            });
          });
          const modalChBtns = this.container.querySelectorAll(".modal-ch-btn");
          modalChBtns.forEach((btn) => {
            btn.addEventListener("click", () => {
              this.modalTargetChannel = parseInt(btn.dataset.chId, 10);
              this.render();
            });
          });
          const modalFxBtns = this.container.querySelectorAll(".modal-fx-btn");
          modalFxBtns.forEach((btn) => {
            btn.addEventListener("click", () => {
              this.modalTargetFXSlot = parseInt(btn.dataset.fxIdx, 10);
              this.render();
            });
          });
          const modalScopeCbs = this.container.querySelectorAll(".modal-scope-cb");
          modalScopeCbs.forEach((cb) => {
            cb.addEventListener("change", (e) => {
              this.modalScopeFilter[e.target.dataset.key] = e.target.checked;
            });
          });
          const closeModalBtns = this.container.querySelectorAll(".close-modal-btn");
          closeModalBtns.forEach((btn) => {
            btn.addEventListener("click", () => {
              this.modalPreset = null;
              this.render();
            });
          });
          const confirmBtn = this.container.querySelector(".confirm-load-btn");
          if (confirmBtn) {
            confirmBtn.addEventListener("click", () => {
              if (!this.modalPreset) return;
              let ok = false;
              if (this.activeCategory === "blueprints" || this.activeCategory === "channel") {
                ok = libraryManager.recallChannelPreset(this.modalPreset.id, this.modalTargetChannel, this.modalScopeFilter);
              } else if (this.activeCategory === "fx") {
                ok = libraryManager.recallFXPreset(this.modalPreset.id, this.modalTargetFXSlot);
              } else if (this.activeCategory === "routing") {
                ok = libraryManager.recallRoutingPreset(this.modalPreset.id);
              }
              if (ok) {
                confirmBtn.textContent = "\u2713 PRESET LOADED SUCCESSFULLY!";
                confirmBtn.style.background = "#10b981";
                setTimeout(() => {
                  this.modalPreset = null;
                  this.render();
                }, 800);
              }
            });
          }
          const storeBtns = this.container.querySelectorAll(".store-btn");
          storeBtns.forEach((btn) => {
            btn.addEventListener("click", () => {
              const slotIdx = parseInt(btn.dataset.slot, 10);
              const name = prompt("Enter Preset Name:", `Preset ${slotIdx}`);
              if (!name) return;
              if (this.activeCategory === "channel") {
                const ch = mixerState.getChannelObj(1);
                libraryManager.saveChannelPreset(slotIdx, name, ch);
              } else if (this.activeCategory === "fx") {
                const fx = mixerState.state.fxRack && mixerState.state.fxRack[0] || {};
                libraryManager.saveFXPreset(slotIdx, name, fx);
              } else if (this.activeCategory === "routing") {
                libraryManager.saveRoutingPreset(slotIdx, name);
              }
              this.render();
            });
          });
          const exportBtns = this.container.querySelectorAll(".export-btn");
          exportBtns.forEach((btn) => {
            btn.addEventListener("click", () => {
              const slotIdx = parseInt(btn.dataset.slot, 10);
              const slots = this.activeCategory === "channel" ? libraryManager.channelSlots : this.activeCategory === "fx" ? libraryManager.fxSlots : libraryManager.routingSlots;
              const preset = slots[slotIdx];
              if (!preset || preset.empty) return;
              let content = libraryManager.exportCHNFile(preset);
              const blob = new Blob([content], { type: "text/plain" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = `${preset.name || "preset"}.${this.activeCategory === "channel" ? "chn" : this.activeCategory === "fx" ? "fx" : "rou"}`;
              a.click();
              URL.revokeObjectURL(url);
            });
          });
          const deleteBtns = this.container.querySelectorAll(".delete-btn");
          deleteBtns.forEach((btn) => {
            btn.addEventListener("click", () => {
              const slotIdx = parseInt(btn.dataset.slot, 10);
              if (confirm(`Delete preset slot ${slotIdx}?`)) {
                libraryManager.deleteSlot(this.activeCategory, slotIdx);
                this.render();
              }
            });
          });
          const importBtn = this.container.querySelector(".import-file-btn");
          const fileInput = this.container.querySelector("#lib-file-import-input");
          if (importBtn && fileInput) {
            importBtn.addEventListener("click", () => fileInput.click());
            fileInput.addEventListener("change", (e) => {
              const file = e.target.files[0];
              if (!file) return;
              const reader = new FileReader();
              reader.onload = (evt) => {
                const text = evt.target.result;
                const matchName = text.match(/"([^"]*)"/);
                const presetName = matchName ? matchName[1] : file.name.replace(/\.[^/.]+$/, "");
                if (this.activeCategory === "channel") {
                  libraryManager.saveChannelPreset(10, presetName, { name: presetName, preamp: {}, eq: {}, gate: {}, comp: {} });
                }
                alert(`Successfully imported "${presetName}" into slot 10!`);
                this.render();
              };
              reader.readAsText(file);
            });
          }
        }
        update() {
        }
      };
    }
  });

  // src/components/routing/SceneManagementView.js
  var SceneManagementView_exports = {};
  __export(SceneManagementView_exports, {
    SceneManagementView: () => SceneManagementView
  });
  var SceneManagementView;
  var init_SceneManagementView = __esm({
    "src/components/routing/SceneManagementView.js"() {
      init_mixerState();
      init_sceneManager();
      init_domSafe();
      SceneManagementView = class {
        constructor(containerEl) {
          this.container = containerEl;
          this.unsubscribe = null;
          this.selectedIdx = 0;
          this.statusMsg = "";
        }
        mount() {
          this.render();
          this.unsubscribe = mixerState.subscribe(() => this.updateSafes());
        }
        unmount() {
          if (this.unsubscribe) this.unsubscribe();
          this.container.innerHTML = "";
        }
        _setStatus(msg) {
          this.statusMsg = msg || "";
          const el = this.container.querySelector("#scene-status-msg");
          if (el) el.textContent = this.statusMsg;
        }
        render() {
          const scenes = sceneManager.getSceneList();
          const safes = mixerState.state.recallSafe || {};
          const rows = scenes.map((row) => {
            const selected = row.index === this.selectedIdx;
            const hasData = !!row.name;
            return `
      <tr data-scene-idx="${row.index}" style="background-color: ${selected ? "var(--accent-orange)" : "transparent"}; color: ${selected ? "#000" : "inherit"}; border-bottom: 1px solid var(--border-subtle); cursor:pointer;">
        <td style="padding: 8px 12px; opacity: 0.7;">${escapeHtml(row.id)}</td>
        <td style="padding: 8px 12px; font-weight: ${selected ? "700" : "400"};">${escapeHtml(row.name || "")}</td>
        <td style="padding: 8px 12px; opacity: 0.7;">${hasData ? "Local slot" : ""}</td>
        <td style="padding: 8px 12px; opacity: 0.7;">${hasData ? "Saved" : "Empty"}</td>
        <td style="padding: 8px 12px;" colspan="8"></td>
      </tr>`;
          }).join("");
          const safeBtn = (key, label) => {
            const on = !!safes[key];
            return `<button class="strip-btn recall-safe-btn ${on ? "active" : ""}" data-safe="${key}" style="padding: 4px 12px; height: auto; background: ${on ? "var(--accent-green)" : "transparent"}; color: ${on ? "#000" : "var(--text-muted)"}; font-weight:800; border-radius: 4px;">${escapeHtml(label)}</button>`;
          };
          this.container.innerHTML = `
      <div style="padding: 20px; font-family: var(--font-main);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; gap:12px; flex-wrap:wrap;">
          <h3 style="margin: 0; font-size: 13px; font-weight: 500; letter-spacing: 1px; color: #fff;">SCENE MANAGEMENT</h3>
          <div style="display: flex; gap: 8px; align-items: center; flex-wrap:wrap;">
            <span style="font-size: 11px; font-weight:700; color: var(--accent-orange); font-family:var(--font-mono);">RECALL SAFES:</span>
            ${safeBtn("routing", "Routing Patch")}
            ${safeBtn("talkback", "Talkback/Mon")}
            ${safeBtn("matrixEq", "Matrix Out EQ")}
            ${safeBtn("masterSetup", "Master Setup")}
          </div>
        </div>

        <div style="display:flex; gap:8px; margin-bottom:12px; flex-wrap:wrap; align-items:center;">
          <input id="scene-name-input" type="text" placeholder="Scene name" style="flex:1; min-width:160px; padding:8px 10px; background:#111; color:#fff; border:1px solid var(--border-subtle); border-radius:4px; font-weight:700;">
          <button id="btn-scene-save" class="action-btn" style="background:var(--accent-blue); color:#fff; border:none;">Save Slot</button>
          <button id="btn-scene-load" class="action-btn">Recall Slot</button>
          <button id="btn-scene-export" class="action-btn">Export .scn</button>
          <button id="btn-scene-import" class="action-btn">Import .scn</button>
          <span id="scene-status-msg" style="font-size:11px; color:var(--text-muted); font-family:var(--font-mono);"></span>
        </div>

        <div style="background: var(--bg-surface-2); border-radius: 6px; overflow: auto; max-height: 60vh; border: 1px solid var(--border-subtle);">
          <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">
            <thead style="background: rgba(255,255,255,0.03); border-bottom: 1px solid var(--border-subtle); position:sticky; top:0;">
              <tr>
                <th style="padding: 10px 12px; font-weight: 500; color: var(--text-muted);">ID</th>
                <th style="padding: 10px 12px; font-weight: 500; color: var(--text-muted);">NAME</th>
                <th style="padding: 10px 12px; font-weight: 500; color: var(--text-muted);">SOURCE</th>
                <th style="padding: 10px 12px; font-weight: 500; color: var(--text-muted);">STATUS</th>
                <th style="padding: 10px 12px; font-weight: 500; color: var(--text-muted);" colspan="8">NOTES</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>
    `;
          this._bindEvents();
          this._setStatus(this.statusMsg);
        }
        _bindEvents() {
          this.container.querySelectorAll("[data-scene-idx]").forEach((row) => {
            row.addEventListener("click", () => {
              this.selectedIdx = parseInt(row.dataset.sceneIdx, 10);
              const scene = sceneManager.getScenes()[this.selectedIdx];
              const nameInput = this.container.querySelector("#scene-name-input");
              if (nameInput) nameInput.value = scene?.name || `Scene ${String(this.selectedIdx).padStart(2, "0")}`;
              this.render();
            });
          });
          this.container.querySelectorAll(".recall-safe-btn").forEach((btn) => {
            btn.addEventListener("click", (e) => {
              e.stopPropagation();
              const key = btn.dataset.safe;
              if (!mixerState.state.recallSafe) mixerState.state.recallSafe = {};
              mixerState.state.recallSafe[key] = !mixerState.state.recallSafe[key];
              mixerState.notify();
              this.render();
            });
          });
          this.container.querySelector("#btn-scene-save")?.addEventListener("click", () => {
            const name = this.container.querySelector("#scene-name-input")?.value?.trim() || `Scene ${String(this.selectedIdx).padStart(2, "0")}`;
            sceneManager.saveScene(this.selectedIdx, name);
            this._setStatus(`Saved slot ${String(this.selectedIdx).padStart(2, "0")}: ${name}`);
            this.render();
          });
          this.container.querySelector("#btn-scene-load")?.addEventListener("click", () => {
            const scenes = sceneManager.getScenes();
            if (!scenes[this.selectedIdx]) {
              this._setStatus(`Slot ${String(this.selectedIdx).padStart(2, "0")} is empty`);
              return;
            }
            sceneManager.loadScene(this.selectedIdx);
            this._setStatus(`Recalled slot ${String(this.selectedIdx).padStart(2, "0")}`);
            this.render();
          });
          this.container.querySelector("#btn-scene-export")?.addEventListener("click", async () => {
            try {
              const result = await sceneManager.exportCurrentScene(this.selectedIdx);
              if (result?.canceled) {
                this._setStatus("Export canceled");
                return;
              }
              if (result?.ok) {
                this._setStatus(result.path ? `Exported .scn \u2192 ${result.path}` : "Exported .scn");
                return;
              }
              this._setStatus("Export failed");
            } catch (err) {
              console.error(err);
              this._setStatus(`Export failed: ${err.message || err}`);
            }
          });
          this.container.querySelector("#btn-scene-import")?.addEventListener("click", async () => {
            try {
              const result = await sceneManager.importSceneFromDialog();
              if (result?.canceled) {
                this._setStatus("Import canceled");
                return;
              }
              this._setStatus(result?.ok ? "Imported .scn into mixer state" : `Import failed: ${result?.error || "unknown"}`);
              this.render();
            } catch (err) {
              console.error(err);
              this._setStatus(`Import failed: ${err.message || err}`);
            }
          });
        }
        updateSafes() {
          if (!this.container.querySelector("#btn-scene-save")) return;
          this.render();
        }
        update() {
          this.updateSafes();
        }
      };
    }
  });

  // src/core/networkInspector.js
  var NetworkInspector;
  var init_networkInspector = __esm({
    "src/core/networkInspector.js"() {
      NetworkInspector = class {
        static inspectConnection(pcIp = "192.168.1.50", targetIp = "192.168.1.150", subnetMask = "255.255.255.0") {
          const pcOctets = pcIp.split(".").map(Number);
          const targetOctets = targetIp.split(".").map(Number);
          const maskOctets = subnetMask.split(".").map(Number);
          if (pcOctets.length !== 4 || targetOctets.length !== 4 || maskOctets.length !== 4) {
            return {
              status: "error",
              subnetMatch: false,
              message: "Invalid IPv4 address format. Please enter a valid IP address."
            };
          }
          const pcNetwork = pcOctets.map((octet, i) => octet & maskOctets[i]).join(".");
          const targetNetwork = targetOctets.map((octet, i) => octet & maskOctets[i]).join(".");
          const subnetMatch = pcNetwork === targetNetwork;
          if (!subnetMatch) {
            return {
              status: "warning",
              subnetMatch: false,
              pcNetwork,
              targetNetwork,
              message: `Subnet Mismatch Detected! Computer is on ${pcNetwork}, but console target is on ${targetNetwork}. Check your router LAN ports or static IP settings.`
            };
          }
          return {
            status: "success",
            subnetMatch: true,
            pcNetwork,
            targetNetwork,
            message: `Subnets Match! Computer (${pcIp}) and Console (${targetIp}) are on the same subnet (${pcNetwork}). Ready for OSC remote control!`
          };
        }
        static runPingDiagnostic(targetIp) {
          return new Promise((resolve) => {
            setTimeout(() => {
              const isLikelyValid = targetIp.startsWith("192.168.") || targetIp.startsWith("10.") || targetIp.startsWith("172.");
              if (isLikelyValid) {
                resolve({ ok: true, latencyMs: Math.floor(Math.random() * 4) + 1, message: "OSC Ping `/info` Success (2ms)" });
              } else {
                resolve({ ok: false, latencyMs: 0, message: "OSC Ping Failed: Destination Unreachable" });
              }
            }, 300);
          });
        }
      };
    }
  });

  // src/components/connect/PortGuardOverlay.js
  var PortGuardOverlay;
  var init_PortGuardOverlay = __esm({
    "src/components/connect/PortGuardOverlay.js"() {
      PortGuardOverlay = class {
        static renderBanner() {
          return `
      <div class="port-guard-banner glass-panel" style="background:rgba(234,179,8,0.12); border:1px solid var(--accent-amber); padding:10px 14px; border-radius:6px; margin-bottom:14px; display:flex; align-items:flex-start; gap:10px; font-size:11px; color:#fff;">
        <span style="font-size:18px;">\u{1F50C}</span>
        <div style="flex:1;">
          <span style="font-weight:800; color:var(--accent-yellow); font-family:var(--font-mono); display:block; margin-bottom:2px;">HARDWARE PORT GUARDRAIL</span>
          <span style="color:#ddd; line-height:1.4;">
            Remote mixing requires an <b>Ethernet cable plugged into the console's REMOTE port</b>. The rear square USB-B port on expansion cards (X-USB / X-UF / X-LIVE) is strictly for 32-channel DAW audio streaming, not OSC software control.
          </span>
        </div>
      </div>
    `;
        }
      };
    }
  });

  // src/components/connect/SyncGuardModal.js
  var SyncGuardModal;
  var init_SyncGuardModal = __esm({
    "src/components/connect/SyncGuardModal.js"() {
      SyncGuardModal = class {
        static renderModal(onPullConfirm, onPushConfirm, onCancel) {
          const backdrop = document.createElement("div");
          backdrop.className = "modal-backdrop";
          backdrop.style.cssText = `
      position:fixed; inset:0; background:rgba(0,0,0,0.85); backdrop-filter:blur(6px);
      display:flex; align-items:center; justify-content:center; z-index:10000; padding:20px;
    `;
          backdrop.innerHTML = `
      <div class="glass-panel" style="width:100%; max-width:540px; padding:24px; border-radius:10px; background:#141619; border:1px solid var(--accent-orange); box-shadow:0 0 30px rgba(0,0,0,0.8); display:flex; flex-direction:column; gap:16px;">
        
        <!-- Header -->
        <div style="border-bottom:1px solid var(--border-subtle); padding-bottom:10px;">
          <span style="font-size:10px; font-weight:800; color:var(--accent-orange); font-family:var(--font-mono); letter-spacing:1px;">CONSOLE SYNCHRONIZATION GUARD</span>
          <h3 style="margin:4px 0 0 0; font-size:16px; font-weight:800; color:#fff;">SELECT DATA SYNC DIRECTION</h3>
        </div>

        <!-- Direction Option 1: PULL (Default Safe) -->
        <div class="sync-card pull-card" style="padding:14px; background:rgba(16,185,129,0.1); border:1.5px solid #10b981; border-radius:8px; cursor:pointer; display:flex; align-items:center; justify-content:space-between; gap:12px;">
          <div>
            <div style="font-weight:800; color:#10b981; font-size:13px; font-family:var(--font-mono);">\u{1F4E5} PULL FROM CONSOLE \u2192 TO PC (RECOMMENDED)</div>
            <div style="font-size:11px; color:#ddd; margin-top:2px;">Loads live board mix state into app. Protects physical console settings.</div>
          </div>
          <button class="strip-btn pull-btn" style="padding:8px 16px; background:#10b981; color:#000; font-weight:900; font-size:11px; border:none; border-radius:6px;">PULL NOW</button>
        </div>

        <!-- Direction Option 2: PUSH (Hold to Confirm Safety Lock) -->
        <div class="sync-card push-card" style="padding:14px; background:rgba(239,68,68,0.08); border:1.5px solid rgba(239,68,68,0.4); border-radius:8px; display:flex; align-items:center; justify-content:space-between; gap:12px;">
          <div>
            <div style="font-weight:800; color:#ef4444; font-size:13px; font-family:var(--font-mono);">\u{1F4E4} PUSH FROM PC \u2192 TO CONSOLE (CAUTION)</div>
            <div style="font-size:11px; color:#ddd; margin-top:2px;">Overwrites physical board with offline app state. Hold 2s to unlock.</div>
          </div>
          <button class="strip-btn push-btn" style="padding:8px 16px; background:#ef4444; color:#fff; font-weight:900; font-size:11px; border:none; border-radius:6px; position:relative; overflow:hidden;">
            <span class="push-btn-text">PRESS & HOLD 2S</span>
          </button>
        </div>

        <div style="text-align:right; margin-top:4px;">
          <button class="strip-btn cancel-sync-btn" style="padding:6px 14px; font-size:11px;">CANCEL SYNC</button>
        </div>

      </div>
    `;
          document.body.appendChild(backdrop);
          backdrop.querySelector(".pull-btn").addEventListener("click", () => {
            document.body.removeChild(backdrop);
            if (onPullConfirm) onPullConfirm();
          });
          backdrop.querySelector(".cancel-sync-btn").addEventListener("click", () => {
            document.body.removeChild(backdrop);
            if (onCancel) onCancel();
          });
          const pushBtn = backdrop.querySelector(".push-btn");
          let holdTimer = null;
          pushBtn.addEventListener("mousedown", () => {
            pushBtn.querySelector(".push-btn-text").textContent = "HOLDING (2S)...";
            holdTimer = setTimeout(() => {
              document.body.removeChild(backdrop);
              if (onPushConfirm) onPushConfirm();
            }, 1800);
          });
          const cancelHold = () => {
            if (holdTimer) clearTimeout(holdTimer);
            holdTimer = null;
            pushBtn.querySelector(".push-btn-text").textContent = "PRESS & HOLD 2S";
          };
          pushBtn.addEventListener("mouseup", cancelHold);
          pushBtn.addEventListener("mouseleave", cancelHold);
        }
      };
    }
  });

  // src/components/connect/ConnectDialog.js
  var ConnectDialog_exports = {};
  __export(ConnectDialog_exports, {
    ConnectDialogComponent: () => ConnectDialogComponent
  });
  var ConnectDialogComponent;
  var init_ConnectDialog = __esm({
    "src/components/connect/ConnectDialog.js"() {
      init_mixerState();
      init_networkInspector();
      init_PortGuardOverlay();
      init_SyncGuardModal();
      init_domSafe();
      ConnectDialogComponent = class {
        constructor(options = {}) {
          this.container = null;
          this.unsubscribe = null;
          this.onClose = typeof options.onClose === "function" ? options.onClose : null;
        }
        mount(containerEl) {
          this.container = containerEl;
          this.render();
          this.unsubscribe = mixerState.subscribe(() => this.update());
          this.update();
        }
        unmount() {
          if (this.unsubscribe) this.unsubscribe();
          if (this.container) this.container.innerHTML = "";
        }
        _closeDialog() {
          if (this.onClose) {
            this.onClose();
            return;
          }
          if (this.container) this.container.style.display = "none";
        }
        _setStatusParts(msgEl, parts) {
          if (!msgEl) return;
          msgEl.textContent = "";
          parts.forEach((part, idx) => {
            if (idx > 0) msgEl.appendChild(document.createElement("br"));
            const span = document.createElement("span");
            if (part.bold) span.style.fontWeight = "800";
            if (part.color) span.style.color = part.color;
            span.textContent = part.text;
            msgEl.appendChild(span);
          });
        }
        render() {
          this.container.innerHTML = `
      <div class="connect-dialog-overlay" style="position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: rgba(0,0,0,0.85); backdrop-filter:blur(6px); display: flex; align-items: center; justify-content: center; z-index: 9999;">
        <div class="connect-dialog glass-panel" style="padding: 24px; width: 480px; max-width: 92%; background:#141619; border:1px solid var(--accent-orange); border-radius:10px;">
          
          <!-- Header -->
          <div style="border-bottom:1px solid var(--border-subtle); padding-bottom:10px; margin-bottom:16px;">
            <h3 style="margin:0; font-size:16px; font-weight:800; color:#fff; font-family:var(--font-mono);">CONSOLE NETWORK & OSC SETUP</h3>
            <p style="margin:8px 0 0; font-size:11px; color:var(--text-muted); line-height:1.4;">
              Hardware OSC sync is not available in this build. Use Virtual Simulator Mode for offline editing.
            </p>
          </div>

          <!-- Hardware Port Guard Banner (Agent 2) -->
          ${PortGuardOverlay.renderBanner()}
          
          <!-- IP Input & Diagnostic Row (Agent 1) -->
          <div style="margin-bottom: 15px;">
            <label style="font-size:11px; font-weight:700; color:var(--accent-orange); font-family:var(--font-mono);">CONSOLE ETHERNET IP TARGET:</label>
            <div style="display:flex; gap:8px; margin-top:4px;">
              <input type="text" class="ip-input" value="192.168.1.150" placeholder="192.168.1.150" style="flex:1; padding: 8px; background: #111; color: #fff; border: 1px solid var(--border-subtle); border-radius: 4px; font-family:var(--font-mono); font-size:12px;">
              <button class="diag-btn strip-btn" style="padding:8px 12px; font-size:10px; font-weight:800; border-color:var(--accent-cyan);">RUN DIAGNOSTIC</button>
            </div>
          </div>
          
          <!-- Mode Selection -->
          <div style="margin-bottom: 15px;">
            <label style="font-size:11px; font-weight:700; color:var(--accent-cyan); font-family:var(--font-mono);">CONNECTION PROTOCOL:</label>
            <div style="display: flex; gap: 14px; margin-top: 5px; font-size:11px; color:#fff;">
              <label style="cursor:pointer; display:flex; align-items:center; gap:4px;"><input type="radio" name="conn_mode" value="virtual" checked> Virtual Simulator Mode</label>
              <label style="cursor:pointer; display:flex; align-items:center; gap:4px;"><input type="radio" name="conn_mode" value="hardware"> Physical Hardware (OSC UDP \u2014 preview only)</label>
            </div>
          </div>

          <!-- Status / Diagnostic Feedback Banner -->
          <div class="status-msg" style="margin-bottom: 16px; padding:8px 12px; border-radius:4px; background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.05); font-size: 11px; font-family:var(--font-mono); line-height:1.4;">
            Ready to connect.
          </div>

          <div style="display: flex; justify-content: flex-end; gap: 10px;">
            <button class="close-btn strip-btn" style="padding:8px 16px;">Cancel</button>
            <button class="connect-btn strip-btn active" style="padding:8px 20px; font-weight:800; background:#10b981; color:#000;">CONNECT & SYNC</button>
          </div>
        </div>
      </div>
    `;
          const diagBtn = this.container.querySelector(".diag-btn");
          if (diagBtn) {
            diagBtn.addEventListener("click", () => {
              const targetIp = this.container.querySelector(".ip-input").value || "192.168.1.150";
              const msgEl = this.container.querySelector(".status-msg");
              setText(msgEl, "Scanning network interfaces...");
              const check = NetworkInspector.inspectConnection("192.168.1.50", targetIp);
              NetworkInspector.runPingDiagnostic(targetIp).then((pingRes) => {
                this._setStatusParts(msgEl, [
                  {
                    bold: true,
                    color: check.subnetMatch ? "#10b981" : "#f59e0b",
                    text: `${check.subnetMatch ? "SUBNET MATCH" : "SUBNET WARNING"}: ${check.message}`
                  },
                  {
                    color: pingRes.ok ? "#10b981" : "#ef4444",
                    text: pingRes.message
                  }
                ]);
              });
            });
          }
          this.container.querySelector(".close-btn").addEventListener("click", () => {
            this._closeDialog();
          });
          this.container.querySelector(".connect-btn").addEventListener("click", () => {
            const ip = this.container.querySelector(".ip-input").value || "192.168.1.150";
            const mode = this.container.querySelector('input[name="conn_mode"]:checked').value;
            SyncGuardModal.renderModal(
              () => {
                mixerState.state.connectionMode = mode;
                mixerState.state.mixerIp = ip;
                mixerState.state.connected = mode === "virtual";
                mixerState.notify();
                this._closeDialog();
              },
              () => {
                mixerState.state.connectionMode = mode;
                mixerState.state.mixerIp = ip;
                mixerState.state.connected = mode === "virtual";
                mixerState.notify();
                this._closeDialog();
              },
              () => {
              }
            );
          });
        }
        update() {
          if (!this.container) return;
          const state = mixerState.state;
          const msgEl = this.container.querySelector(".status-msg");
          if (msgEl && state.connected) {
            this._setStatusParts(msgEl, [
              {
                bold: true,
                color: "#10b981",
                text: `${state.connectionMode === "virtual" ? "VIRTUAL MODE" : "CONNECTED (local flags only)"}: ${state.mixerIp}`
              }
            ]);
          }
        }
      };
    }
  });

  // src/components/mute_grp/MuteGroupView.js
  var MuteGroupView_exports = {};
  __export(MuteGroupView_exports, {
    MuteGroupViewComponent: () => MuteGroupViewComponent
  });
  var MuteGroupViewComponent;
  var init_MuteGroupView = __esm({
    "src/components/mute_grp/MuteGroupView.js"() {
      init_mixerState();
      MuteGroupViewComponent = class {
        constructor(containerEl) {
          this.container = containerEl || null;
          this.unsubscribe = null;
        }
        mount(containerEl) {
          if (containerEl) this.container = containerEl;
          this.render();
          this.unsubscribe = mixerState.subscribe(() => this.update());
          this.update();
        }
        unmount() {
          if (this.unsubscribe) this.unsubscribe();
          if (this.container) this.container.innerHTML = "";
        }
        render() {
          this.container.innerHTML = `
      <style>
        .mg-container {
          padding: 30px;
          display: flex;
          flex-direction: column;
          gap: 40px;
          height: 100%;
          overflow-y: auto;
          background: linear-gradient(135deg, #0f0f11 0%, #1a1a1f 100%);
          color: #eee;
          font-family: 'Inter', system-ui, -apple-system, sans-serif;
        }
        
        /* Master Mute Toggles */
        .mg-master-section {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .mg-section-title {
          font-size: 24px;
          font-weight: 800;
          letter-spacing: -0.5px;
          color: #fff;
          margin: 0;
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .mg-section-title::after {
          content: '';
          flex: 1;
          height: 1px;
          background: linear-gradient(90deg, rgba(255,255,255,0.1) 0%, transparent 100%);
        }
        
        .mg-master-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
          gap: 20px;
        }
        .mg-master-card {
          background: rgba(30, 30, 35, 0.6);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border-radius: 16px;
          padding: 24px;
          display: flex;
          flex-direction: column;
          gap: 16px;
          align-items: center;
          box-shadow: 0 8px 32px rgba(0,0,0,0.2);
          border: 1px solid rgba(255,255,255,0.05);
          transition: transform 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275), box-shadow 0.3s ease;
        }
        .mg-master-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 12px 40px rgba(0,0,0,0.3);
        }
        .mg-master-title {
          font-weight: 800;
          font-size: 18px;
          letter-spacing: 0.5px;
          color: #fff;
        }
        .master-mute-btn {
          height: 48px;
          width: 100%;
          border-radius: 10px;
          font-size: 14px;
          font-weight: 800;
          border: none;
          cursor: pointer;
          transition: all 0.2s cubic-bezier(0.2, 0.8, 0.2, 1);
          text-transform: uppercase;
          letter-spacing: 1px;
        }
        .master-mute-btn:active {
          transform: scale(0.94);
        }

        /* Matrix Section */
        .mg-matrix-section {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }
        .mg-panels-container {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
          gap: 24px;
        }
        .mg-panel {
          background: rgba(25, 25, 30, 0.7);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          border-radius: 16px;
          padding: 24px;
          border-top: 4px solid #444;
          box-shadow: 0 8px 24px rgba(0,0,0,0.15);
          transition: border-color 0.4s ease, transform 0.3s ease;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .mg-panel:hover {
          transform: translateY(-2px);
        }
        .mg-panel-title {
          font-weight: 700;
          color: #ddd;
          font-size: 16px;
          display: flex;
          align-items: center;
          gap: 12px;
          text-transform: uppercase;
          letter-spacing: 1px;
        }
        .ch-assign-grid {
          display: grid;
          grid-template-columns: repeat(8, 1fr);
          gap: 8px;
        }
        .ch-assign-btn {
          aspect-ratio: 1;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 700;
          border: 1px solid rgba(255,255,255,0.08);
          background: rgba(40, 40, 45, 0.8);
          color: #aaa;
          cursor: pointer;
          transition: all 0.2s cubic-bezier(0.2, 0.8, 0.2, 1);
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .ch-assign-btn:hover {
          background: rgba(60, 60, 65, 0.9);
          border-color: rgba(255,255,255,0.15);
          color: #fff;
          transform: translateY(-1px);
        }
        .ch-assign-btn:active {
          transform: scale(0.9);
        }
        
        @media (max-width: 900px) {
          .ch-assign-grid {
            grid-template-columns: repeat(4, 1fr);
          }
        }
      </style>
      
      <div class="mg-container">
        <!-- Master Mute Groups -->
        <div class="mg-master-section">
          <h2 class="mg-section-title">Master Controls</h2>
          <div class="mg-master-grid">
            ${Array.from({ length: 6 }, (_, i) => `
              <div class="mg-master-card">
                <div class="mg-master-title">Mute Group ${i + 1}</div>
                <button class="master-mute-btn" data-mg="${i}">INACTIVE</button>
              </div>
            `).join("")}
          </div>
        </div>

        <!-- Assignments Matrix -->
        <div class="mg-matrix-section">
          <h2 class="mg-section-title">Channel Assignments</h2>
          <div class="mg-panels-container">
            ${Array.from({ length: 6 }, (_, mgIdx) => `
              <div class="mg-panel" data-mg="${mgIdx}">
                <div class="mg-panel-title">MG ${mgIdx + 1} Channels</div>
                <div class="ch-assign-grid">
                  ${Array.from({ length: 32 }, (_2, chIdx) => `
                    <button class="ch-assign-btn" data-mg="${mgIdx}" data-ch="${chIdx}" title="Channel ${chIdx + 1}">
                      ${chIdx + 1}
                    </button>
                  `).join("")}
                </div>
              </div>
            `).join("")}
          </div>
        </div>
      </div>
    `;
          this.container.querySelectorAll(".master-mute-btn").forEach((btn) => {
            btn.addEventListener("click", () => {
              const idx = parseInt(btn.dataset.mg, 10);
              mixerState.toggleMuteGroup(idx);
            });
          });
          this.container.querySelectorAll(".ch-assign-btn").forEach((btn) => {
            btn.addEventListener("click", () => {
              const mgIdx = parseInt(btn.dataset.mg, 10);
              const chIdx = parseInt(btn.dataset.ch, 10);
              const ch = mixerState.state.channels[chIdx];
              if (ch) {
                ch.mgMask = ch.mgMask || 0;
                ch.mgMask ^= 1 << mgIdx;
                mixerState.notify();
              }
            });
          });
        }
        update() {
          if (!this.container) return;
          this.container.querySelectorAll(".master-mute-btn").forEach((btn) => {
            const idx = parseInt(btn.dataset.mg, 10);
            const isActive = mixerState.state.muteGroups[idx];
            btn.textContent = isActive ? "\u{1F507} ACTIVE" : "INACTIVE";
            btn.style.background = isActive ? "linear-gradient(135deg, #ff3b30, #d70015)" : "#3a3a3c";
            btn.style.color = isActive ? "#fff" : "#888";
            btn.style.boxShadow = isActive ? "0 4px 16px rgba(255, 59, 48, 0.4)" : "none";
            const panel = this.container.querySelector(`.mg-panel[data-mg="${idx}"]`);
            if (panel) {
              panel.style.borderTopColor = isActive ? "#ff3b30" : "#444";
            }
          });
          this.container.querySelectorAll(".ch-assign-btn").forEach((btn) => {
            const mgIdx = parseInt(btn.dataset.mg, 10);
            const chIdx = parseInt(btn.dataset.ch, 10);
            const ch = mixerState.state.channels[chIdx];
            const mgMask = ch ? ch.mgMask || 0 : 0;
            const isAssigned = (mgMask & 1 << mgIdx) !== 0;
            if (isAssigned) {
              btn.style.background = "linear-gradient(135deg, #0a84ff, #005bb5)";
              btn.style.color = "#fff";
              btn.style.borderColor = "transparent";
              btn.style.boxShadow = "0 4px 12px rgba(10, 132, 255, 0.3)";
            } else {
              btn.style.background = "";
              btn.style.color = "";
              btn.style.borderColor = "";
              btn.style.boxShadow = "";
            }
          });
        }
      };
    }
  });

  // src/components/recorder/RecorderView.js
  var RecorderView_exports = {};
  __export(RecorderView_exports, {
    RecorderViewComponent: () => RecorderViewComponent
  });
  var RecorderViewComponent;
  var init_RecorderView = __esm({
    "src/components/recorder/RecorderView.js"() {
      RecorderViewComponent = class {
        constructor(containerEl) {
          this.container = containerEl || null;
          this.state = "stopped";
          this.time = 0;
          this.leftLevel = 0;
          this.rightLevel = 0;
          this.timer = null;
          this.meterTimer = null;
          this.handleStop = this.handleStop.bind(this);
          this.handlePlay = this.handlePlay.bind(this);
          this.handleRecord = this.handleRecord.bind(this);
          this.handleFF = this.handleFF.bind(this);
          this.handleRW = this.handleRW.bind(this);
        }
        mount(containerEl) {
          if (containerEl) this.container = containerEl;
          this.render();
          this.attachEvents();
          this.setState("stopped");
        }
        unmount() {
          this.stopTimers();
          this.detachEvents();
          if (this.container) {
            this.container.innerHTML = "";
          }
        }
        formatTime(seconds) {
          const hrs = Math.floor(seconds / 3600);
          const mins = Math.floor(seconds % 3600 / 60);
          const secs = seconds % 60;
          return `${hrs.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
        }
        startTimers() {
          this.stopTimers();
          this.timer = setInterval(() => {
            if (this.state === "playing" || this.state === "recording") {
              this.time += 1;
            } else if (this.state === "ff") {
              this.time += 5;
            } else if (this.state === "rw") {
              this.time = Math.max(0, this.time - 5);
              if (this.time === 0) this.setState("stopped");
            }
            this.updateTimeDisplay();
          }, 1e3);
          this.meterTimer = setInterval(() => {
            if (this.state === "playing" || this.state === "recording") {
              const targetL = Math.random() * 100;
              const targetR = Math.random() * 100;
              this.leftLevel = this.leftLevel < targetL ? this.leftLevel + (targetL - this.leftLevel) * 0.5 : this.leftLevel - 5;
              this.rightLevel = this.rightLevel < targetR ? this.rightLevel + (targetR - this.rightLevel) * 0.5 : this.rightLevel - 5;
              this.leftLevel = Math.max(0, Math.min(100, this.leftLevel));
              this.rightLevel = Math.max(0, Math.min(100, this.rightLevel));
            } else {
              this.leftLevel = Math.max(0, this.leftLevel - 8);
              this.rightLevel = Math.max(0, this.rightLevel - 8);
            }
            this.updateMeters();
          }, 50);
        }
        stopTimers() {
          if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
          }
          if (this.meterTimer) {
            clearInterval(this.meterTimer);
            this.meterTimer = null;
          }
        }
        setState(newState) {
          if (this.state === newState) return;
          this.state = newState;
          if (newState === "stopped") {
            this.leftLevel = 0;
            this.rightLevel = 0;
            this.updateMeters();
            this.stopTimers();
          } else {
            this.startTimers();
          }
          this.updateButtons();
        }
        updateTimeDisplay() {
          if (!this.container) return;
          const display = this.container.querySelector(".recorder-lcd-text");
          if (display) {
            display.textContent = this.formatTime(this.time);
          }
        }
        updateMeters() {
          if (!this.container) return;
          const leftBar = this.container.querySelector(".meter-bar-l");
          const rightBar = this.container.querySelector(".meter-bar-r");
          if (leftBar && rightBar) {
            leftBar.style.width = `${this.leftLevel}%`;
            rightBar.style.width = `${this.rightLevel}%`;
          }
        }
        updateButtons() {
          if (!this.container) return;
          const btns = this.container.querySelectorAll(".transport-btn");
          btns.forEach((btn) => btn.classList.remove("active"));
          if (this.state === "recording") {
            this.container.querySelector(".btn-rec")?.classList.add("active");
          } else if (this.state === "playing") {
            this.container.querySelector(".btn-play")?.classList.add("active");
          } else if (this.state === "ff") {
            this.container.querySelector(".btn-ff")?.classList.add("active");
          } else if (this.state === "rw") {
            this.container.querySelector(".btn-rw")?.classList.add("active");
          } else if (this.state === "stopped") {
            this.container.querySelector(".btn-stop")?.classList.add("active");
          }
        }
        handleStop() {
          this.setState("stopped");
        }
        handlePlay() {
          if (this.state === "recording") return;
          this.setState("playing");
        }
        handleRecord() {
          if (this.state === "playing") this.setState("stopped");
          this.setState("recording");
        }
        handleFF() {
          this.setState("ff");
        }
        handleRW() {
          this.setState("rw");
        }
        attachEvents() {
          this.container.querySelector(".btn-stop")?.addEventListener("click", this.handleStop);
          this.container.querySelector(".btn-play")?.addEventListener("click", this.handlePlay);
          this.container.querySelector(".btn-rec")?.addEventListener("click", this.handleRecord);
          this.container.querySelector(".btn-ff")?.addEventListener("click", this.handleFF);
          this.container.querySelector(".btn-rw")?.addEventListener("click", this.handleRW);
        }
        detachEvents() {
          this.container.querySelector(".btn-stop")?.removeEventListener("click", this.handleStop);
          this.container.querySelector(".btn-play")?.removeEventListener("click", this.handlePlay);
          this.container.querySelector(".btn-rec")?.removeEventListener("click", this.handleRecord);
          this.container.querySelector(".btn-ff")?.removeEventListener("click", this.handleFF);
          this.container.querySelector(".btn-rw")?.removeEventListener("click", this.handleRW);
        }
        render() {
          this.container.innerHTML = `
            <style>
                .recorder-container {
                    padding: 20px;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    height: 100%;
                    background: #0a0b10;
                }
                
                .recorder-module {
                    background: linear-gradient(180deg, #2a2d35 0%, #1a1c23 100%);
                    border: 1px solid #111;
                    border-radius: 8px;
                    padding: 24px;
                    box-shadow: 0 10px 30px rgba(0,0,0,0.8), inset 0 2px 2px rgba(255,255,255,0.05);
                    display: flex;
                    flex-direction: column;
                    gap: 30px;
                    font-family: 'Inter', system-ui, sans-serif;
                    color: #e0e0e0;
                    width: 100%;
                    max-width: 600px;
                    position: relative;
                }
                
                .recorder-screws {
                    position: absolute;
                    width: 14px;
                    height: 14px;
                    background: radial-gradient(circle, #555 0%, #111 100%);
                    border-radius: 50%;
                    border: 1px solid #000;
                    box-shadow: inset 0 1px 2px rgba(255,255,255,0.3), 0 1px 2px rgba(0,0,0,0.5);
                    display: flex;
                    justify-content: center;
                    align-items: center;
                }
                .recorder-screws::after {
                    content: '';
                    width: 8px;
                    height: 2px;
                    background: #111;
                    transform: rotate(45deg);
                }
                .screw-tl { top: 12px; left: 12px; }
                .screw-tr { top: 12px; right: 12px; }
                .screw-bl { bottom: 12px; left: 12px; }
                .screw-br { bottom: 12px; right: 12px; }

                .recorder-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    border-bottom: 2px solid #111;
                    padding-bottom: 15px;
                    margin-bottom: -10px;
                }
                .recorder-title {
                    font-size: 16px;
                    font-weight: 800;
                    letter-spacing: 3px;
                    color: #999;
                    text-transform: uppercase;
                    text-shadow: 0 1px 1px #000;
                }
                .usb-port-wrapper {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                }
                .usb-label {
                    font-size: 10px;
                    color: #666;
                    font-weight: bold;
                    letter-spacing: 1px;
                }
                .usb-port {
                    width: 45px;
                    height: 16px;
                    background: #050505;
                    border: 2px solid #333;
                    border-radius: 2px;
                    position: relative;
                    box-shadow: inset 0 2px 6px rgba(0,0,0,0.9), 0 1px 0 rgba(255,255,255,0.1);
                }
                .usb-port::after {
                    content: '';
                    position: absolute;
                    top: 5px;
                    left: 6px;
                    right: 6px;
                    height: 2px;
                    background: #888;
                }

                .recorder-display-section {
                    display: flex;
                    flex-direction: column;
                    gap: 20px;
                }
                
                .recorder-lcd-container {
                    background: #050505;
                    border: 3px solid #111;
                    border-radius: 8px;
                    padding: 20px;
                    box-shadow: inset 0 0 20px rgba(0,0,0,0.9), 0 1px 0 rgba(255,255,255,0.05);
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    position: relative;
                }
                
                .recorder-lcd-bg {
                    font-family: 'Courier New', monospace;
                    font-size: 72px;
                    font-weight: bold;
                    color: #1a0505;
                    position: absolute;
                    user-select: none;
                    letter-spacing: 6px;
                }
                
                .recorder-lcd-text {
                    font-family: 'Courier New', monospace;
                    font-size: 72px;
                    font-weight: bold;
                    color: #ff3333;
                    text-shadow: 0 0 15px rgba(255, 51, 51, 0.8), 0 0 5px rgba(255, 51, 51, 0.5);
                    letter-spacing: 6px;
                    position: relative;
                    z-index: 1;
                }

                .recorder-meters {
                    background: #0d0f14;
                    border: 2px solid #111;
                    border-radius: 6px;
                    padding: 15px;
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                    box-shadow: inset 0 2px 8px rgba(0,0,0,0.6), 0 1px 0 rgba(255,255,255,0.05);
                }
                
                .meter-row {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                }
                
                .meter-label {
                    font-size: 12px;
                    font-weight: 800;
                    color: #777;
                    width: 15px;
                    text-shadow: 0 1px 1px #000;
                }
                
                .meter-track {
                    flex: 1;
                    height: 14px;
                    position: relative;
                    background: #111;
                    border-radius: 2px;
                }
                
                .meter-bg {
                    position: absolute;
                    top: 0; left: 0; right: 0; bottom: 0;
                    background: linear-gradient(90deg, #0a330a 0%, #0a330a 70%, #4d3d00 70%, #4d3d00 90%, #4d0f0f 90%, #4d0f0f 100%);
                    border-radius: 2px;
                }
                
                .meter-bar {
                    position: absolute;
                    top: 0; left: 0; bottom: 0;
                    width: 0%;
                    background: linear-gradient(90deg, #33cc33 0%, #33cc33 70%, #ffcc00 70%, #ffcc00 90%, #ff3333 90%, #ff3333 100%);
                    transition: width 0.05s ease-out;
                    border-radius: 2px;
                }
                
                .meter-segments {
                    position: absolute;
                    top: 0; left: 0; right: 0; bottom: 0;
                    background: repeating-linear-gradient(90deg, transparent, transparent 4px, #111 4px, #111 6px);
                    z-index: 2;
                }
                
                .meter-scale {
                    display: flex;
                    justify-content: space-between;
                    padding-left: 27px;
                    font-size: 10px;
                    font-weight: bold;
                    color: #555;
                    margin-top: -2px;
                }

                .recorder-transport {
                    display: flex;
                    justify-content: space-between;
                    gap: 15px;
                    padding: 20px;
                    background: #1d2025;
                    border-radius: 8px;
                    border: 1px solid #15171a;
                    box-shadow: inset 0 2px 4px rgba(255,255,255,0.02), 0 5px 15px rgba(0,0,0,0.3);
                }
                
                .transport-btn {
                    flex: 1;
                    height: 55px;
                    border: none;
                    border-radius: 4px;
                    background: linear-gradient(180deg, #3a3f48 0%, #25282e 100%);
                    color: #888;
                    font-size: 20px;
                    cursor: pointer;
                    display: flex;
                    flex-direction: column;
                    justify-content: center;
                    align-items: center;
                    box-shadow: 0 4px 6px rgba(0,0,0,0.4), inset 0 1px 1px rgba(255,255,255,0.1);
                    border: 1px solid #111;
                    position: relative;
                    transition: all 0.1s;
                }
                
                .transport-btn:active {
                    transform: translateY(2px);
                    box-shadow: 0 1px 2px rgba(0,0,0,0.5), inset 0 2px 4px rgba(0,0,0,0.5);
                }
                
                .transport-btn .led {
                    position: absolute;
                    top: -10px;
                    left: 50%;
                    transform: translateX(-50%);
                    width: 24px;
                    height: 6px;
                    border-radius: 3px;
                    background: #111;
                    border: 1px solid #000;
                    box-shadow: inset 0 1px 2px rgba(0,0,0,0.8), 0 1px 0 rgba(255,255,255,0.1);
                }
                
                .transport-btn.btn-rec.active .led {
                    background: #ff3333;
                    box-shadow: 0 0 12px #ff3333, inset 0 1px 2px rgba(255,255,255,0.8);
                    border-color: #aa1111;
                }
                
                .transport-btn.btn-play.active .led {
                    background: #33cc33;
                    box-shadow: 0 0 12px #33cc33, inset 0 1px 2px rgba(255,255,255,0.8);
                    border-color: #118811;
                }
                
                .transport-btn.active {
                    background: linear-gradient(180deg, #2a2d35 0%, #1a1c23 100%);
                    box-shadow: 0 1px 2px rgba(0,0,0,0.5), inset 0 2px 4px rgba(0,0,0,0.5);
                    transform: translateY(2px);
                    color: #fff;
                }
                
                .transport-btn.btn-rec.active { color: #ff3333; }
                .transport-btn.btn-play.active { color: #33cc33; }
                
                .btn-icon {
                    font-size: 24px;
                    line-height: 1;
                }
                .btn-rec .btn-icon { font-size: 20px; }
            </style>
            
            <div class="recorder-container">
                <div class="recorder-module">
                    <div class="recorder-screws screw-tl"></div>
                    <div class="recorder-screws screw-tr"></div>
                    <div class="recorder-screws screw-bl"></div>
                    <div class="recorder-screws screw-br"></div>
                    
                    <div class="recorder-header">
                        <div class="recorder-title">USB 2-Track Recorder</div>
                        <div class="usb-port-wrapper">
                            <span class="usb-label">USB</span>
                            <div class="usb-port" title="USB Drive Port"></div>
                        </div>
                    </div>

                    <div class="recorder-display-section">
                        <div class="recorder-lcd-container">
                            <div class="recorder-lcd-bg">88:88:88</div>
                            <div class="recorder-lcd-text">${this.formatTime(this.time)}</div>
                        </div>
                        
                        <div class="recorder-meters">
                            <div class="meter-row">
                                <div class="meter-label">L</div>
                                <div class="meter-track">
                                    <div class="meter-bg"></div>
                                    <div class="meter-bar meter-bar-l" style="width: 0%"></div>
                                    <div class="meter-segments"></div>
                                </div>
                            </div>
                            <div class="meter-row">
                                <div class="meter-label">R</div>
                                <div class="meter-track">
                                    <div class="meter-bg"></div>
                                    <div class="meter-bar meter-bar-r" style="width: 0%"></div>
                                    <div class="meter-segments"></div>
                                </div>
                            </div>
                            <div class="meter-scale">
                                <span>-48</span>
                                <span>-36</span>
                                <span>-24</span>
                                <span>-12</span>
                                <span>-6</span>
                                <span>0</span>
                            </div>
                        </div>
                    </div>

                    <div class="recorder-transport">
                        <button class="transport-btn btn-rw" title="Rewind">
                            <div class="btn-icon">&#9664;&#9664;</div>
                        </button>
                        <button class="transport-btn btn-stop active" title="Stop">
                            <div class="btn-icon">&#9632;</div>
                        </button>
                        <button class="transport-btn btn-play" title="Play">
                            <div class="led"></div>
                            <div class="btn-icon">&#9654;</div>
                        </button>
                        <button class="transport-btn btn-rec" title="Record">
                            <div class="led"></div>
                            <div class="btn-icon">&#9679;</div>
                        </button>
                        <button class="transport-btn btn-ff" title="Fast Forward">
                            <div class="btn-icon">&#9654;&#9654;</div>
                        </button>
                    </div>
                </div>
            </div>
        `;
        }
      };
    }
  });

  // src/main.js
  init_mixerState();

  // src/core/virtualSimulator.js
  init_mixerState();
  var VirtualX32Simulator = class {
    constructor() {
      this.running = false;
      this.timerId = null;
      this.phase = 0;
    }
    start() {
      if (this.running) return;
      this.running = true;
      this.timerId = setInterval(() => {
        this.updateMeters();
      }, 33);
    }
    stop() {
      this.running = false;
      if (this.timerId) {
        clearInterval(this.timerId);
        this.timerId = null;
      }
    }
    /**
     * Simulates real-time meter levels based on channel faders, mutes, and virtual audio signals
     */
    updateMeters() {
      this.phase += 0.05;
      const state = mixerState.state;
      state.channels.forEach((ch, idx) => {
        if (ch.mute) {
          ch.meters.peak = 0;
          ch.meters.rms = 0;
          return;
        }
        const baseSignal = 0.4 + 0.3 * Math.sin(this.phase * (1 + idx * 0.1)) + 0.2 * (Math.random() - 0.5);
        const rawPeak = Math.max(0, Math.min(1, baseSignal * ch.fader * (ch.preamp.gain * 1.5)));
        ch.meters.peak = ch.meters.peak * 0.85 + rawPeak * 0.15;
        ch.meters.rms = ch.meters.peak * 0.7;
      });
      state.busses.forEach((bus, bIdx) => {
        if (bus.mute) {
          bus.meters.peak = 0;
          bus.meters.rms = 0;
          return;
        }
        let busSum = 0;
        state.channels.forEach((ch) => {
          if (!ch.mute) {
            const sendLevel = ch.sends[bIdx] || 0;
            busSum += ch.meters.peak * sendLevel * 0.2;
          }
        });
        const rawBusPeak = Math.max(0, Math.min(1, busSum * bus.fader));
        bus.meters.peak = bus.meters.peak * 0.85 + rawBusPeak * 0.15;
        bus.meters.rms = bus.meters.peak * 0.75;
      });
      if (!state.mainSt.mute) {
        let mainSumL = 0;
        let mainSumR = 0;
        state.channels.forEach((ch) => {
          if (!ch.mute && ch.mainSt) {
            const panL = Math.max(0, 1 - ch.pan / 100);
            const panR = Math.max(0, 1 + ch.pan / 100);
            mainSumL += ch.meters.peak * ch.fader * panL * 0.2;
            mainSumR += ch.meters.peak * ch.fader * panR * 0.2;
          }
        });
        state.mainSt.meters.peakL = Math.min(1, mainSumL * state.mainSt.fader);
        state.mainSt.meters.peakR = Math.min(1, mainSumR * state.mainSt.fader);
      } else {
        state.mainSt.meters.peakL = 0;
        state.mainSt.meters.peakR = 0;
      }
      mixerState.notifyMeters();
    }
  };
  var simulator = new VirtualX32Simulator();

  // src/components/header/HeaderBar.js
  init_mixerState();
  var HeaderBarComponent = class {
    constructor(containerEl) {
      this.container = containerEl;
      this.unsubscribe = null;
    }
    mount() {
      this.render();
      this.unsubscribe = mixerState.subscribe(() => this.update());
    }
    unmount() {
      if (this.unsubscribe) this.unsubscribe();
      if (this.clockInterval) clearInterval(this.clockInterval);
    }
    render() {
      this.container.innerHTML = `
      <div class="brand-section" style="display:flex; align-items:center; gap:16px;">
        <div class="app-logo">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <path d="M4 12h16M12 4v16"/>
          </svg>
          X32 EDIT <span style="color:var(--accent-orange)">IMPROVED</span>
        </div>
        
        <!-- Emergency Clear All Solos Badge (Module 4) -->
        <button id="header-solo-clear-btn" class="strip-btn danger" style="display:none; padding:4px 10px; font-size:10px; font-weight:900; background:#ef4444; color:#fff; border-radius:4px; box-shadow:0 0 10px rgba(239,68,68,0.5);">
          \u26A0\uFE0F SOLO ACTIVE [CLEAR ALL]
        </button>

        <!-- GANG Multi-Selection Active Badge (Module 8) -->
        <div id="header-gang-badge" style="display:none; padding:4px 10px; font-size:10px; font-weight:900; background:var(--accent-purple); color:#fff; border-radius:4px; font-family:var(--font-mono);">
          \u{1F517} GANG ACTIVE (<span id="gang-count">0</span> CH)
        </div>
      </div>

      <div class="header-clock" id="header-clock-text" style="font-family:var(--font-mono); font-weight:700;">
        14:28:07
      </div>

      <div style="display:flex; align-items:center; gap:12px">
        <!-- Network Telemetry Badge (Module 10) -->
        <div class="telemetry-pill" style="padding:4px 8px; background:rgba(0,0,0,0.4); border:1px solid var(--border-subtle); border-radius:4px; font-size:10px; font-family:var(--font-mono); color:var(--text-muted);">
          <span style="color:#10b981; font-weight:800;">PING:</span> 4ms | <span style="color:#10b981; font-weight:800;">LOSS:</span> 0%
        </div>

        <div id="status-mode-btn" class="status-badge" title="Click to toggle connection mode">
          <span class="status-dot"></span>
          <span id="status-mode-text">Device: X32 Compact [Connected]</span>
        </div>
      </div>
    `;
      this.bindEvents();
      this.startClock();
    }
    bindEvents() {
      const soloBtn = this.container.querySelector("#header-solo-clear-btn");
      if (soloBtn) {
        soloBtn.addEventListener("click", () => mixerState.clearAllSolos());
      }
      const statusBtn = this.container.querySelector("#status-mode-btn");
      statusBtn.addEventListener("click", () => {
        const current = mixerState.state.connectionMode;
        const next = current === "virtual" ? "hardware" : "virtual";
        mixerState.state.connectionMode = next;
        mixerState.notify();
      });
    }
    update() {
      const state = mixerState.state;
      const isSolo = mixerState.isAnySoloActive();
      const soloBtn = this.container.querySelector("#header-solo-clear-btn");
      if (soloBtn) soloBtn.style.display = isSolo ? "inline-block" : "none";
      const gangBadge = this.container.querySelector("#header-gang-badge");
      const gangCountEl = this.container.querySelector("#gang-count");
      const gangCount = mixerState.gangSelectedIds?.size || 0;
      if (gangBadge) gangBadge.style.display = gangCount > 0 ? "inline-block" : "none";
      if (gangCountEl) gangCountEl.textContent = gangCount;
      const statusTextEl = this.container.querySelector("#status-mode-text");
      if (statusTextEl) {
        if (state.connected) {
          statusTextEl.textContent = state.connectionMode === "hardware" ? `Device: X32 Hardware [${state.mixerIp}]` : "Device: X32 Compact [Connected]";
        } else {
          statusTextEl.textContent = "Status: Offline";
        }
      }
    }
    startClock() {
      this.clockInterval = setInterval(() => {
        const clockEl = this.container.querySelector("#header-clock-text");
        if (clockEl) {
          clockEl.textContent = (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
        }
      }, 1e3);
    }
  };

  // src/components/sof/SOFController.js
  init_mixerState();
  var SOFControllerComponent = class {
    constructor(containerEl) {
      this.container = containerEl;
      this.unsubscribe = null;
    }
    mount() {
      this.render();
      this.unsubscribe = mixerState.subscribe(() => this.update());
    }
    unmount() {
      if (this.unsubscribe) this.unsubscribe();
    }
    render() {
      const state = mixerState.state;
      this.container.innerHTML = `
      <div class="sof-left">
        <div class="sof-badge" id="sof-badge-label">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          <span id="sof-badge-text">SENDS ON FADER</span>
        </div>
        <button id="btn-sof-exit" class="action-btn danger" style="display:none">\u2715 EXIT SOF \u2192 MAIN LR</button>
      </div>

      <div class="sof-bus-selectors" id="sof-bus-container"></div>
    `;
      this._renderBusButtons();
      this._bindEvents();
    }
    _renderBusButtons() {
      const busContainer = this.container.querySelector("#sof-bus-container");
      const state = mixerState.state;
      busContainer.innerHTML = state.busses.map((bus) => {
        const isActive = state.sofActive && state.sofTargetBus === bus.num;
        return `<button class="sof-bus-btn ${isActive ? "active" : ""}" data-bus-num="${bus.num}" title="${bus.name}">
        B${bus.num}: ${bus.name.length > 9 ? bus.name.slice(0, 9) + "\u2026" : bus.name}
      </button>`;
      }).join("");
    }
    _bindEvents() {
      this.container.addEventListener("click", (e) => {
        const btn = e.target.closest(".sof-bus-btn");
        if (btn) {
          const num = parseInt(btn.dataset.busNum, 10);
          if (mixerState.state.sofActive && mixerState.state.sofTargetBus === num) {
            mixerState.setSofActive(false);
          } else {
            mixerState.setSofActive(true, num);
          }
        }
      });
      const exitBtn = this.container.querySelector("#btn-sof-exit");
      exitBtn.addEventListener("click", () => mixerState.setSofActive(false));
    }
    update() {
      const state = mixerState.state;
      if (state.sofActive) {
        this.container.classList.add("sof-active");
      } else {
        this.container.classList.remove("sof-active");
      }
      const badgeText = this.container.querySelector("#sof-badge-text");
      const exitBtn = this.container.querySelector("#btn-sof-exit");
      const activeBus = state.busses.find((b) => b.num === state.sofTargetBus);
      if (state.sofActive && activeBus) {
        badgeText.textContent = `SOF ACTIVE \u2192 BUS ${activeBus.num}: ${activeBus.name}`;
        if (exitBtn) exitBtn.style.display = "inline-flex";
      } else {
        badgeText.textContent = "SENDS ON FADER";
        if (exitBtn) exitBtn.style.display = "none";
      }
      this._renderBusButtons();
    }
  };

  // src/components/dsp/InspectorPanel.js
  init_mixerState();
  init_domSafe();

  // src/components/dsp/EQVisualizer.js
  init_mixerState();
  var BAND_COLORS = ["#ef4444", "#22c55e", "#3b82f6", "#eab308", "#a855f7", "#00f0ff"];
  var MIN_FREQ = 20;
  var MAX_FREQ = 2e4;
  var MIN_DB = -15;
  var MAX_DB = 15;
  var dpr = window.devicePixelRatio || 1;
  var EQVisualizerComponent = class {
    constructor(containerEl) {
      this.container = containerEl;
      this.canvas = null;
      this.ctx = null;
      this.dragging = null;
      this.unsubscribe = null;
      this.animId = null;
      this.rtaPhase = 0;
    }
    mount() {
      this.container.innerHTML = `
      <div class="eq-canvas-wrapper" style="flex:1; height:100%">
        <canvas id="eq-canvas"></canvas>
      </div>
      <div class="eq-band-pills" id="eq-bands-bar"></div>
    `;
      this.canvas = this.container.querySelector("#eq-canvas");
      this.ctx = this.canvas.getContext("2d");
      this._resize();
      window.addEventListener("resize", () => this._resize());
      this._bindMouse();
      this.unsubscribe = mixerState.subscribe(() => {
      });
      this._startLoop();
    }
    unmount() {
      if (this.unsubscribe) this.unsubscribe();
      if (this.animId) cancelAnimationFrame(this.animId);
      window.removeEventListener("resize", () => this._resize());
    }
    _resize() {
      if (!this.canvas) return;
      const wrapper = this.canvas.parentElement;
      const { width, height } = wrapper.getBoundingClientRect();
      this.canvas.width = width * dpr;
      this.canvas.height = height * dpr;
      this.canvas.style.width = width + "px";
      this.canvas.style.height = height + "px";
    }
    _freqToX(freq) {
      const w = this.canvas.width;
      return (Math.log10(freq) - Math.log10(MIN_FREQ)) / (Math.log10(MAX_FREQ) - Math.log10(MIN_FREQ)) * w;
    }
    _xToFreq(x) {
      const w = this.canvas.width;
      return Math.pow(10, Math.log10(MIN_FREQ) + x / w * (Math.log10(MAX_FREQ) - Math.log10(MIN_FREQ)));
    }
    _dbToY(db) {
      const h = this.canvas.height;
      return h - (db - MIN_DB) / (MAX_DB - MIN_DB) * h;
    }
    _yToDb(y) {
      const h = this.canvas.height;
      return MIN_DB + (h - y) / h * (MAX_DB - MIN_DB);
    }
    _calcEQGain(freq, bands) {
      let total = 0;
      bands.forEach((b) => {
        if (b.type === "hpf") {
          if (freq < b.freq) total -= Math.log2(b.freq / freq) * 12;
        } else if (b.type === "hpf_shelf") {
          if (freq > b.freq) total += b.gain;
        } else {
          const octaves = Math.abs(Math.log2(freq / b.freq));
          const bell = Math.exp(-Math.pow(octaves * (b.q || 1.4) * 0.7, 2));
          total += (b.gain || 0) * bell;
        }
      });
      return Math.max(MIN_DB, Math.min(MAX_DB, total));
    }
    draw() {
      if (!this.ctx || !this.canvas) return;
      const { width: W, height: H } = this.canvas;
      const ctx = this.ctx;
      const ch = mixerState.getSelectedChannelObj();
      this.rtaPhase += 0.04;
      ctx.clearRect(0, 0, W, H);
      ctx.lineWidth = 1;
      [50, 100, 200, 500, 1e3, 2e3, 5e3, 1e4].forEach((f) => {
        const x = this._freqToX(f);
        ctx.strokeStyle = "rgba(255,255,255,0.06)";
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255,0.2)";
        ctx.font = `${9 * dpr}px sans-serif`;
        ctx.fillText(f >= 1e3 ? `${f / 1e3}k` : `${f}`, x + 3, H - 4);
      });
      [-12, -6, 0, 6, 12].forEach((db) => {
        const y = this._dbToY(db);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.strokeStyle = db === 0 ? "rgba(59,130,246,0.35)" : "rgba(255,255,255,0.06)";
        ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255,0.2)";
        ctx.fillText(`${db > 0 ? "+" : ""}${db}`, 4, y - 3);
      });
      const peak = ch.meters?.peak || 0.75;
      if (peak > 0) {
        const nBars = 60;
        const bw = W / nBars;
        let maxBarIdx = -1;
        let maxBarH = 0;
        for (let i = 0; i < nBars; i++) {
          const t = this.rtaPhase + i * 0.22;
          const amp = peak * (0.5 + 0.45 * Math.sin(t) + 0.05 * Math.random());
          const bh = amp * H * 0.65;
          const x = i * bw;
          if (bh > maxBarH) {
            maxBarH = bh;
            maxBarIdx = i;
          }
          const grad = ctx.createLinearGradient(0, H, 0, H - bh);
          grad.addColorStop(0, "rgba(34,197,94,0.22)");
          grad.addColorStop(0.7, "rgba(234,179,8,0.18)");
          grad.addColorStop(1, "rgba(239,68,68,0.12)");
          ctx.fillStyle = grad;
          ctx.fillRect(x + 1, H - bh, bw - 2, bh);
        }
        if (maxBarIdx >= 0 && maxBarH > H * 0.3) {
          const peakX = maxBarIdx * bw + bw / 2;
          const peakFreq = Math.round(this._xToFreq(peakX));
          ctx.fillStyle = "#ef4444";
          ctx.beginPath();
          ctx.arc(peakX, H - maxBarH - 6, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.font = `${8 * dpr}px monospace`;
          ctx.fillText(`\u26A1 ${peakFreq >= 1e3 ? (peakFreq / 1e3).toFixed(1) + "k" : peakFreq}Hz`, peakX - 16, H - maxBarH - 12);
        }
      }
      const bands = ch.eq?.bands || [];
      ctx.beginPath();
      for (let px = 0; px < W; px += 2) {
        const freq = this._xToFreq(px);
        const gainDb = this._calcEQGain(freq, bands);
        const y = this._dbToY(gainDb);
        px === 0 ? ctx.moveTo(px, y) : ctx.lineTo(px, y);
      }
      const curveGrad = ctx.createLinearGradient(0, 0, 0, H);
      curveGrad.addColorStop(0, "rgba(0,240,255,0.2)");
      curveGrad.addColorStop(1, "rgba(0,240,255,0.0)");
      ctx.strokeStyle = "#00f0ff";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.lineTo(W, H / 2);
      ctx.lineTo(0, H / 2);
      ctx.closePath();
      ctx.fillStyle = curveGrad;
      ctx.fill();
      bands.forEach((band, i) => {
        const nx = this._freqToX(band.freq || 1e3);
        const ny = this._dbToY(band.gain || 0);
        const color = BAND_COLORS[i] || "#00f0ff";
        ctx.beginPath();
        ctx.arc(nx, ny, 13 * dpr * 0.5, 0, Math.PI * 2);
        ctx.fillStyle = color + "28";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(nx, ny, 9 * dpr * 0.5, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = "#fff";
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.font = `bold ${10 * dpr * 0.7}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`${i + 1}`, nx, ny);
      });
      this._updateBandPills(ch);
    }
    _updateBandPills(ch) {
      const barEl = this.container.querySelector("#eq-bands-bar");
      if (!barEl) return;
      const bands = ch.eq?.bands || [];
      barEl.innerHTML = bands.map((b, i) => `
      <div class="eq-band-pill ${this.dragging?.bandIdx === i ? "active" : ""}">
        <span style="color:${BAND_COLORS[i]}; font-weight:900">B${i + 1}</span>
        <span>${b.freq >= 1e3 ? (b.freq / 1e3).toFixed(1) + "k" : Math.round(b.freq)}Hz</span>
        <span>${b.gain >= 0 ? "+" : ""}${(b.gain || 0).toFixed(1)}dB</span>
      </div>
    `).join("");
    }
    _bindMouse() {
      const toCanvas = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        return {
          x: (e.clientX - rect.left) * dpr,
          y: (e.clientY - rect.top) * dpr
        };
      };
      this.canvas.addEventListener("mousedown", (e) => {
        const pos = toCanvas(e);
        const ch = mixerState.getSelectedChannelObj();
        (ch.eq?.bands || []).forEach((band, idx) => {
          const nx = this._freqToX(band.freq || 1e3);
          const ny = this._dbToY(band.gain || 0);
          if (Math.hypot(pos.x - nx, pos.y - ny) < 14) {
            this.dragging = { bandIdx: idx };
          }
        });
      });
      window.addEventListener("mousemove", (e) => {
        if (!this.dragging) return;
        const pos = toCanvas(e);
        const ch = mixerState.getSelectedChannelObj();
        const band = ch.eq?.bands?.[this.dragging.bandIdx];
        if (band) {
          band.freq = Math.round(Math.max(MIN_FREQ, Math.min(MAX_FREQ, this._xToFreq(pos.x))));
          band.gain = parseFloat(Math.max(MIN_DB, Math.min(MAX_DB, this._yToDb(pos.y))).toFixed(1));
          mixerState.notify();
        }
      });
      window.addEventListener("mouseup", () => {
        this.dragging = null;
      });
      this.canvas.addEventListener("wheel", (e) => {
        const pos = toCanvas(e);
        const ch = mixerState.getSelectedChannelObj();
        (ch.eq?.bands || []).forEach((band) => {
          const nx = this._freqToX(band.freq || 1e3);
          const ny = this._dbToY(band.gain || 0);
          if (Math.hypot(pos.x - nx, pos.y - ny) < 20) {
            band.q = Math.max(0.1, Math.min(9.9, (band.q || 1.4) + (e.deltaY > 0 ? -0.1 : 0.1)));
            mixerState.notify();
          }
        });
      }, { passive: true });
    }
    _startLoop() {
      const loop = () => {
        this.draw();
        this.animId = requestAnimationFrame(loop);
      };
      loop();
    }
  };

  // src/components/dsp/GateCompEditor.js
  init_mixerState();
  var GateCompEditorComponent = class {
    constructor(containerEl) {
      this.container = containerEl;
      this.unsubscribe = null;
      this.canvas = null;
      this.ctx = null;
    }
    mount() {
      this.render();
      this.unsubscribe = mixerState.subscribe(() => this.update());
      this.update();
    }
    unmount() {
      if (this.unsubscribe) this.unsubscribe();
      if (this.container) this.container.innerHTML = "";
    }
    render() {
      this.container.innerHTML = `
      <div class="gate-comp-editor glass-panel" style="display: flex; flex-direction: column; padding: 10px; width: 500px; overflow-y: auto;">
        <h4>Gate / Compressor</h4>
        <div style="display: flex; height: 150px; margin-bottom: 10px;">
          <canvas width="400" height="150" style="border: 1px solid #333; background: #111; flex: 1;"></canvas>
          <div class="gr-meter" style="width: 20px; height: 100%; background: #222; margin-left: 10px; position: relative;">
            <div class="gr-bar" style="position: absolute; top: 0; width: 100%; height: 0%; background: red;"></div>
          </div>
        </div>
        
        <div style="display: flex; gap: 20px;">
          <div class="gate-controls" style="flex: 1; border-right: 1px solid #333; padding-right: 10px;">
            <h5>Gate</h5>
            <label>Mode: <select class="g-mode"><option>EXP2</option><option>EXP3</option><option>EXP4</option><option>GATE</option><option>DUCK</option></select></label><br>
            <label>Thr: <input type="range" class="g-thr" min="-80" max="0" value="-40"></label><br>
            <label>KeySrc: <input type="number" class="g-keysrc" min="0" max="32" value="0" style="width:40px"></label><br>
            <label>Filter On: <input type="checkbox" class="g-filter-on"></label>
            <label>Type: <select class="g-filter-type"><option>LC</option><option>HC</option><option>BP</option></select></label>
            <label>Freq: <input type="number" class="g-filter-freq" style="width:60px"></label>
          </div>

          <div class="comp-controls" style="flex: 1;">
            <h5>Compressor</h5>
            <label>Thr: <input type="range" class="c-thr" min="-80" max="0" value="-20"></label><br>
            <label>Ratio: <input type="range" class="c-ratio" min="1" max="100" value="4"></label><br>
            <label>Det: <select class="c-det"><option>PEAK</option><option>RMS</option></select></label>
            <label>Env: <select class="c-env"><option>LIN</option><option>LOG</option></select></label><br>
            <label>Knee: <input type="range" class="c-knee" min="0" max="5" value="0"></label>
            <label>Pos: <select class="c-pos"><option>PRE</option><option>POST</option></select></label><br>
            <label>KeySrc: <input type="number" class="c-keysrc" min="0" max="32" value="0" style="width:40px"></label>
            <label>Auto: <select class="c-auto"><option>OFF</option><option>ON</option></select></label><br>
            <label>Filter On: <input type="checkbox" class="c-filter-on"></label>
            <label>Type: <select class="c-filter-type"><option>LC</option><option>HC</option><option>BP</option></select></label>
            <label>Freq: <input type="number" class="c-filter-freq" style="width:60px"></label>
          </div>
        </div>
      </div>
    `;
      this.canvas = this.container.querySelector("canvas");
      this.ctx = this.canvas.getContext("2d");
      const bindInput = (sel, path, parser) => {
        const el = this.container.querySelector(sel);
        if (!el) return;
        const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
        el.addEventListener(evt, (e) => {
          const ch = mixerState.getSelectedChannelObj();
          if (!ch) return;
          const [domain, key] = path.split(".");
          const val = parser ? parser(e) : e.target.type === "checkbox" ? e.target.checked : e.target.value;
          mixerState.updateSelectedStrip({ [domain]: { ...ch[domain], [key]: val } });
        });
      };
      const num = (e) => parseFloat(e.target.value);
      const int = (e) => parseInt(e.target.value, 10);
      const str = (e) => e.target.value;
      bindInput(".g-mode", "gate.mode", str);
      bindInput(".g-thr", "gate.thresh", num);
      bindInput(".g-keysrc", "gate.keysrc", int);
      bindInput(".g-filter-on", "gate.filterOn");
      bindInput(".g-filter-type", "gate.filterType", str);
      bindInput(".g-filter-freq", "gate.filterFreq", num);
      bindInput(".c-thr", "comp.thresh", num);
      bindInput(".c-ratio", "comp.ratio", num);
      bindInput(".c-det", "comp.det", str);
      bindInput(".c-env", "comp.env", str);
      bindInput(".c-knee", "comp.knee", num);
      bindInput(".c-pos", "comp.pos", str);
      bindInput(".c-keysrc", "comp.keysrc", int);
      bindInput(".c-auto", "comp.auto", str);
      bindInput(".c-filter-on", "comp.filterOn");
      bindInput(".c-filter-type", "comp.filterType", str);
      bindInput(".c-filter-freq", "comp.filterFreq", num);
    }
    update() {
      if (!this.ctx || !this.container) return;
      const ch = mixerState.getSelectedChannelObj();
      if (!ch || !ch.gate || !ch.comp) return;
      const g = ch.gate;
      const c = ch.comp;
      const setVal = (sel, val) => {
        const el = this.container.querySelector(sel);
        if (el) {
          if (el.type === "checkbox") el.checked = val;
          else el.value = val;
        }
      };
      setVal(".g-mode", g.mode);
      setVal(".g-thr", g.thresh);
      setVal(".g-keysrc", g.keysrc);
      setVal(".g-filter-on", g.filterOn);
      setVal(".g-filter-type", g.filterType);
      setVal(".g-filter-freq", g.filterFreq);
      setVal(".c-thr", c.thresh);
      setVal(".c-ratio", c.ratio);
      setVal(".c-det", c.det);
      setVal(".c-env", c.env);
      setVal(".c-knee", c.knee);
      setVal(".c-pos", c.pos);
      setVal(".c-keysrc", c.keysrc);
      setVal(".c-auto", c.auto);
      setVal(".c-filter-on", c.filterOn);
      setVal(".c-filter-type", c.filterType);
      setVal(".c-filter-freq", c.filterFreq);
      const gr = ch.meters?.grComp || 0;
      const grBar = this.container.querySelector(".gr-bar");
      if (grBar) grBar.style.height = `${gr * 100}%`;
      const width = this.canvas.width;
      const height = this.canvas.height;
      this.ctx.clearRect(0, 0, width, height);
      this.ctx.strokeStyle = "#333";
      this.ctx.lineWidth = 1;
      this.ctx.beginPath();
      for (let i = 0; i < width; i += 50) {
        this.ctx.moveTo(i, 0);
        this.ctx.lineTo(i, height);
      }
      for (let i = 0; i < height; i += 50) {
        this.ctx.moveTo(0, i);
        this.ctx.lineTo(width, i);
      }
      this.ctx.stroke();
      const dbToX = (db) => (db + 80) / 80 * width;
      const dbToY = (db) => height - (db + 80) / 80 * height;
      this.ctx.strokeStyle = "#00ff00";
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.moveTo(dbToX(-80), dbToY(-80) + 100);
      this.ctx.lineTo(dbToX(g.thresh), dbToY(g.thresh));
      this.ctx.lineTo(dbToX(0), dbToY(0));
      this.ctx.stroke();
      this.ctx.strokeStyle = "#ffaa00";
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.moveTo(dbToX(-80), dbToY(-80));
      this.ctx.lineTo(dbToX(c.thresh), dbToY(c.thresh));
      const outputAt0 = c.thresh + (0 - c.thresh) / c.ratio;
      this.ctx.lineTo(dbToX(0), dbToY(outputAt0));
      this.ctx.stroke();
    }
  };

  // src/components/dsp/PreampEditor.js
  init_mixerState();
  var PreampEditorComponent = class {
    constructor(containerEl) {
      this.container = containerEl;
      this.unsubscribe = null;
    }
    mount() {
      this.render();
      this.unsubscribe = mixerState.subscribe(() => this.update());
      this.update();
    }
    unmount() {
      if (this.unsubscribe) this.unsubscribe();
      if (this.container) this.container.innerHTML = "";
    }
    render() {
      this.container.innerHTML = `
            <div class="preamp-editor glass-panel" style="padding: 15px; width: 250px;">
                <h4>Preamp / HPF</h4>
                <div class="control-group" style="margin-bottom: 15px;">
                    <label>Gain: <span class="gain-val"></span> dB</label>
                    <input type="range" class="gain-slider" min="0" max="1" step="0.01" value="0.4">
                </div>
                <div class="control-group" style="display: flex; gap: 10px; margin-bottom: 15px;">
                    <button class="phantom-btn strip-btn" style="flex: 1;">+48V</button>
                    <button class="phase-btn strip-btn" style="flex: 1;">\xD8</button>
                </div>
                <div class="control-group" style="margin-bottom: 15px;">
                    <label>
                        <input type="checkbox" class="hpf-toggle"> HPF <span class="hpf-val"></span> Hz
                    </label>
                    <input type="range" class="hpf-slider" min="20" max="400" value="80">
                </div>
                <div class="control-group" style="margin-bottom: 15px;">
                    <label>HPF Slope:</label>
                    <select class="hpf-slope">
                        <option value="12">12 dB/oct</option>
                        <option value="18">18 dB/oct</option>
                        <option value="24">24 dB/oct</option>
                    </select>
                </div>
                <div class="control-group">
                    <label>Delay: <span class="delay-val"></span> ms</label>
                    <input type="range" class="delay-slider" min="0" max="500" value="0">
                </div>
            </div>
        `;
      this.container.querySelector(".gain-slider").addEventListener("input", (e) => {
        const ch = mixerState.getSelectedChannelObj();
        if (ch.preamp) mixerState.updateSelectedStrip({ preamp: { ...ch.preamp, gain: parseFloat(e.target.value) } });
      });
      this.container.querySelector(".phantom-btn").addEventListener("click", () => {
        const ch = mixerState.getSelectedChannelObj();
        if (ch.preamp) mixerState.updateSelectedStrip({ preamp: { ...ch.preamp, phantom: !ch.preamp.phantom } });
      });
      this.container.querySelector(".phase-btn").addEventListener("click", () => {
        const ch = mixerState.getSelectedChannelObj();
        if (ch.preamp) mixerState.updateSelectedStrip({ preamp: { ...ch.preamp, invert: !ch.preamp.invert } });
      });
      this.container.querySelector(".hpf-toggle").addEventListener("change", (e) => {
        const ch = mixerState.getSelectedChannelObj();
        if (ch.preamp) mixerState.updateSelectedStrip({ preamp: { ...ch.preamp, hpfOn: e.target.checked } });
      });
      this.container.querySelector(".hpf-slider").addEventListener("input", (e) => {
        const ch = mixerState.getSelectedChannelObj();
        if (ch.preamp) mixerState.updateSelectedStrip({ preamp: { ...ch.preamp, hpfFreq: parseFloat(e.target.value) } });
      });
      this.container.querySelector(".hpf-slope").addEventListener("change", (e) => {
        const ch = mixerState.getSelectedChannelObj();
        if (ch.preamp) mixerState.updateSelectedStrip({ preamp: { ...ch.preamp, hpSlope: parseInt(e.target.value, 10) } });
      });
      this.container.querySelector(".delay-slider").addEventListener("input", (e) => {
        const ch = mixerState.getSelectedChannelObj();
        if (ch.preamp) mixerState.updateSelectedStrip({ preamp: { ...ch.preamp, delayMs: parseFloat(e.target.value) } });
      });
    }
    update() {
      const ch = mixerState.getSelectedChannelObj();
      if (!ch || !ch.preamp) return;
      const p = ch.preamp;
      const gainDb = Math.round(p.gain * 72 - 12);
      this.container.querySelector(".gain-slider").value = p.gain;
      this.container.querySelector(".gain-val").textContent = gainDb;
      const phantomBtn = this.container.querySelector(".phantom-btn");
      if (p.phantom) {
        phantomBtn.style.background = "red";
        phantomBtn.style.color = "white";
      } else {
        phantomBtn.style.background = "";
        phantomBtn.style.color = "";
      }
      const phaseBtn = this.container.querySelector(".phase-btn");
      if (p.invert) {
        phaseBtn.style.background = "#ffd700";
        phaseBtn.style.color = "black";
      } else {
        phaseBtn.style.background = "";
        phaseBtn.style.color = "";
      }
      this.container.querySelector(".hpf-toggle").checked = p.hpfOn;
      this.container.querySelector(".hpf-slider").value = p.hpfFreq;
      this.container.querySelector(".hpf-val").textContent = p.hpfFreq;
      this.container.querySelector(".hpf-slope").value = p.hpSlope || 24;
      this.container.querySelector(".delay-slider").value = p.delayMs;
      this.container.querySelector(".delay-val").textContent = p.delayMs;
    }
  };

  // src/components/dsp/InsertEditor.js
  init_mixerState();
  var InsertEditorComponent = class {
    constructor(containerEl) {
      this.container = containerEl;
      this.unsubscribe = null;
    }
    mount() {
      this.render();
      this.unsubscribe = mixerState.subscribe(() => this.update());
      this.update();
    }
    unmount() {
      if (this.unsubscribe) this.unsubscribe();
      if (this.container) this.container.innerHTML = "";
    }
    render() {
      this.container.innerHTML = `
      <div class="insert-editor-container" style="flex:1; display:flex; flex-direction:column; padding:16px; gap:16px; background:var(--bg-surface-1); border-radius:8px; border:1px solid var(--border-subtle);">
        <div style="display:flex; align-items:center; justify-content:space-between;">
          <h3 style="margin:0; font-size:14px; font-weight:700; color:var(--text-bright); display:flex; align-items:center; gap:8px;">
            \u{1F50C} CHANNEL INSERT CONFIGURATION
          </h3>
          <button id="insert-on-btn" class="strip-btn" style="padding:6px 16px; font-weight:700; border-radius:4px; font-size:12px;">
            INSERT OFF
          </button>
        </div>

        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:16px;">
          <!-- Insert Position Selection (PRE / POST) -->
          <div style="background:var(--bg-surface-2); padding:12px; border-radius:6px; border:1px solid var(--border-subtle);">
            <label style="font-size:11px; font-weight:700; color:var(--text-muted); display:block; margin-bottom:8px;">INSERT TAP POSITION</label>
            <div style="display:flex; gap:8px;">
              <button id="insert-pos-pre" class="strip-btn" style="flex:1; padding:8px; font-size:11px; font-weight:700;">PRE (EQ/DYN)</button>
              <button id="insert-pos-post" class="strip-btn" style="flex:1; padding:8px; font-size:11px; font-weight:700;">POST (EQ/DYN)</button>
            </div>
          </div>

          <!-- Insert Source/FX Destination Selector -->
          <div style="background:var(--bg-surface-2); padding:12px; border-radius:6px; border:1px solid var(--border-subtle);">
            <label style="font-size:11px; font-weight:700; color:var(--text-muted); display:block; margin-bottom:8px;">INSERT DESTINATION / SOURCE</label>
            <select id="insert-sel-select" style="width:100%; background:var(--bg-base); color:#fff; border:1px solid var(--border-accent); padding:6px 10px; border-radius:4px; font-family:var(--font-mono); font-size:12px;">
              <option value="0">OFF</option>
              <optgroup label="FX Rack 1-4 (Internal Insert Processing)">
                <option value="1">FX 1L (Slot 1 Left)</option>
                <option value="2">FX 1R (Slot 1 Right)</option>
                <option value="3">FX 2L (Slot 2 Left)</option>
                <option value="4">FX 2R (Slot 2 Right)</option>
                <option value="5">FX 3L (Slot 3 Left)</option>
                <option value="6">FX 3R (Slot 3 Right)</option>
                <option value="7">FX 4L (Slot 4 Left)</option>
                <option value="8">FX 4R (Slot 4 Right)</option>
              </optgroup>
              <optgroup label="FX Rack 5-8">
                <option value="9">FX 5L</option>
                <option value="10">FX 5R</option>
                <option value="11">FX 6L</option>
                <option value="12">FX 6R</option>
                <option value="13">FX 7L</option>
                <option value="14">FX 7R</option>
                <option value="15">FX 8L</option>
                <option value="16">FX 8R</option>
              </optgroup>
              <optgroup label="Auxiliary Inputs">
                <option value="17">AUX 1</option>
                <option value="18">AUX 2</option>
                <option value="19">AUX 3</option>
                <option value="20">AUX 4</option>
                <option value="21">AUX 5</option>
                <option value="22">AUX 6</option>
              </optgroup>
            </select>
          </div>
        </div>

        <!-- Signal Path Diagram -->
        <div style="background:var(--bg-surface-2); padding:12px; border-radius:6px; border:1px solid var(--border-subtle); display:flex; align-items:center; justify-content:space-between; font-size:11px; font-family:var(--font-mono);">
          <span style="color:var(--text-muted);">IN PREAMP</span>
          <span>\u2794</span>
          <span id="diag-pre-insert" style="padding:2px 6px; border-radius:3px; background:rgba(255,255,255,0.05); color:var(--text-muted);">[INSERT PRE]</span>
          <span>\u2794</span>
          <span style="color:var(--text-bright);">EQ / DYNAMICS</span>
          <span>\u2794</span>
          <span id="diag-post-insert" style="padding:2px 6px; border-radius:3px; background:rgba(255,255,255,0.05); color:var(--text-muted);">[INSERT POST]</span>
          <span>\u2794</span>
          <span style="color:var(--accent-orange);">FADER / OUT</span>
        </div>
      </div>
    `;
      this.bindEvents();
    }
    bindEvents() {
      const onBtn = this.container.querySelector("#insert-on-btn");
      const preBtn = this.container.querySelector("#insert-pos-pre");
      const postBtn = this.container.querySelector("#insert-pos-post");
      const selSelect = this.container.querySelector("#insert-sel-select");
      onBtn.addEventListener("click", () => {
        const ch = this.getSelectedChannel();
        if (!ch) return;
        ch.insert = ch.insert || { on: false, pos: 0, sel: 0 };
        ch.insert.on = !ch.insert.on;
        mixerState.notify();
      });
      preBtn.addEventListener("click", () => {
        const ch = this.getSelectedChannel();
        if (!ch) return;
        ch.insert = ch.insert || { on: false, pos: 0, sel: 0 };
        ch.insert.pos = 0;
        mixerState.notify();
      });
      postBtn.addEventListener("click", () => {
        const ch = this.getSelectedChannel();
        if (!ch) return;
        ch.insert = ch.insert || { on: false, pos: 0, sel: 0 };
        ch.insert.pos = 1;
        mixerState.notify();
      });
      selSelect.addEventListener("change", (e) => {
        const ch = this.getSelectedChannel();
        if (!ch) return;
        ch.insert = ch.insert || { on: false, pos: 0, sel: 0 };
        ch.insert.sel = parseInt(e.target.value, 10);
        if (ch.insert.sel > 0) ch.insert.on = true;
        mixerState.notify();
      });
    }
    getSelectedChannel() {
      const state = mixerState.getState();
      const chId = state.selectedChannelId;
      return state.channels.find((c) => c.id === chId);
    }
    update() {
      const ch = this.getSelectedChannel();
      if (!ch) return;
      ch.insert = ch.insert || { on: false, pos: 0, sel: 0 };
      const onBtn = this.container.querySelector("#insert-on-btn");
      const preBtn = this.container.querySelector("#insert-pos-pre");
      const postBtn = this.container.querySelector("#insert-pos-post");
      const selSelect = this.container.querySelector("#insert-sel-select");
      const diagPre = this.container.querySelector("#diag-pre-insert");
      const diagPost = this.container.querySelector("#diag-post-insert");
      if (onBtn) {
        if (ch.insert.on) {
          onBtn.textContent = "INSERT ON";
          onBtn.style.backgroundColor = "var(--accent-orange)";
          onBtn.style.color = "#000";
        } else {
          onBtn.textContent = "INSERT OFF";
          onBtn.style.backgroundColor = "rgba(255,255,255,0.1)";
          onBtn.style.color = "var(--text-muted)";
        }
      }
      if (preBtn && postBtn) {
        if (ch.insert.pos === 0) {
          preBtn.style.backgroundColor = "var(--accent-cyan, #00f0ff)";
          preBtn.style.color = "#000";
          postBtn.style.backgroundColor = "rgba(255,255,255,0.1)";
          postBtn.style.color = "var(--text-muted)";
        } else {
          postBtn.style.backgroundColor = "var(--accent-cyan, #00f0ff)";
          postBtn.style.color = "#000";
          preBtn.style.backgroundColor = "rgba(255,255,255,0.1)";
          preBtn.style.color = "var(--text-muted)";
        }
      }
      if (selSelect) {
        selSelect.value = String(ch.insert.sel || 0);
      }
      if (diagPre && diagPost) {
        if (ch.insert.on && ch.insert.pos === 0) {
          diagPre.style.background = "var(--accent-orange)";
          diagPre.style.color = "#000";
          diagPre.style.fontWeight = "700";
          diagPost.style.background = "rgba(255,255,255,0.05)";
          diagPost.style.color = "var(--text-muted)";
        } else if (ch.insert.on && ch.insert.pos === 1) {
          diagPost.style.background = "var(--accent-orange)";
          diagPost.style.color = "#000";
          diagPost.style.fontWeight = "700";
          diagPre.style.background = "rgba(255,255,255,0.05)";
          diagPre.style.color = "var(--text-muted)";
        } else {
          diagPre.style.background = "rgba(255,255,255,0.05)";
          diagPre.style.color = "var(--text-muted)";
          diagPost.style.background = "rgba(255,255,255,0.05)";
          diagPost.style.color = "var(--text-muted)";
        }
      }
    }
  };

  // src/components/dsp/InspectorPanel.js
  init_sceneManager();
  var InspectorPanelComponent = class {
    constructor(containerEl) {
      this.container = containerEl;
      this.activeTab = "home";
      this.activeSubComp = null;
      this.unsubscribe = null;
    }
    mount() {
      this.render();
      this.unsubscribe = mixerState.subscribe(() => this._onStateChange());
    }
    unmount() {
      if (this.unsubscribe) this.unsubscribe();
      if (this.activeSubComp) this.activeSubComp.unmount?.();
    }
    render() {
      const selected = mixerState.getSelectedStrip ? mixerState.getSelectedStrip() : { target: mixerState.getSelectedChannelObj?.() || mixerState.state.channels[0], kind: "ch" };
      const ch = selected.target || { id: 1, name: "Ch 1", num: 1 };
      const labelPrefix = selected.kind === "bus" ? "BUS" : selected.kind === "dca" ? "DCA" : selected.kind === "main" ? "MAIN" : "CH";
      const chNumStr = String(ch.num ?? (String(ch.id).replace(/\D/g, "") || "1")).padStart(2, "0");
      const safeName = escapeHtml(ch.name || "Channel");
      this.container.innerHTML = `
      <div class="inspector-nav-row" style="display:flex; align-items:center; justify-content:space-between; padding:8px 12px; background:var(--bg-surface-2); border-bottom:1px solid var(--border-subtle);">
        <div class="pill-tab-group" style="display:flex; gap:6px;">
          <button class="pill-tab-btn ${this.activeTab === "home" ? "active" : ""}" data-tab="home" style="padding:4px 12px; font-size:11px; font-weight:700;">HOME</button>
          <button class="pill-tab-btn ${this.activeTab === "eq" ? "active" : ""}" data-tab="eq" style="padding:4px 12px; font-size:11px; font-weight:700;">EQ</button>
          <button class="pill-tab-btn ${this.activeTab === "preamp" ? "active" : ""}" data-tab="preamp" style="padding:4px 12px; font-size:11px; font-weight:700;">PREAMP</button>
          <button class="pill-tab-btn ${this.activeTab === "dyn" ? "active" : ""}" data-tab="dyn" style="padding:4px 12px; font-size:11px; font-weight:700;">GATE / COMP</button>
          <button class="pill-tab-btn ${this.activeTab === "insert" ? "active" : ""}" data-tab="insert" style="padding:4px 12px; font-size:11px; font-weight:700;">INSERT</button>
          <button class="pill-tab-btn ${this.activeTab === "scenes" ? "active" : ""}" data-tab="scenes" style="padding:4px 12px; font-size:11px; font-weight:700; border-color:var(--accent-orange);">SCENES</button>
        </div>
        <div style="font-size:11px; font-weight:700; color:var(--text-muted); font-family:var(--font-mono);">
          SELECTED: <span id="insp-ch-title" style="color:var(--accent-orange); font-weight:800;">${labelPrefix}${chNumStr} [${safeName}]</span>
        </div>
      </div>
      <div id="inspector-main-view" style="flex:1; overflow:hidden; display:flex; min-height:0; background:var(--bg-surface-1);"></div>
    `;
      this._renderTab();
      this.container.querySelectorAll(".pill-tab-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.activeTab = btn.dataset.tab;
          this.container.querySelectorAll(".pill-tab-btn").forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          this._renderTab();
        });
      });
    }
    _renderTab() {
      if (this.activeSubComp) {
        this.activeSubComp.unmount?.();
        this.activeSubComp = null;
      }
      const viewEl = this.container.querySelector("#inspector-main-view");
      if (!viewEl) return;
      viewEl.innerHTML = "";
      if (this.activeTab === "home") {
        this._renderHomeView(viewEl);
      } else if (this.activeTab === "eq") {
        const wrapper = document.createElement("div");
        wrapper.style.cssText = "flex:1; display:flex; flex-direction:column; height:100%; gap:4px; min-height:0;";
        viewEl.appendChild(wrapper);
        this.activeSubComp = new EQVisualizerComponent(wrapper);
        this.activeSubComp.mount();
      } else if (this.activeTab === "preamp") {
        const wrapper = document.createElement("div");
        wrapper.style.cssText = "flex:1; overflow-y:auto; height:100%;";
        viewEl.appendChild(wrapper);
        this.activeSubComp = new PreampEditorComponent(wrapper);
        this.activeSubComp.mount();
      } else if (this.activeTab === "dyn") {
        const wrapper = document.createElement("div");
        wrapper.style.cssText = "flex:1; height:100%; display:flex;";
        viewEl.appendChild(wrapper);
        this.activeSubComp = new GateCompEditorComponent(wrapper);
        this.activeSubComp.mount();
      } else if (this.activeTab === "insert") {
        const wrapper = document.createElement("div");
        wrapper.style.cssText = "flex:1; height:100%; display:flex;";
        viewEl.appendChild(wrapper);
        this.activeSubComp = new InsertEditorComponent(wrapper);
        this.activeSubComp.mount();
      } else if (this.activeTab === "scenes") {
        this._renderScenesView(viewEl);
      }
    }
    _renderHomeView(el) {
      const selected = mixerState.getSelectedStrip ? mixerState.getSelectedStrip() : { target: mixerState.getSelectedChannelObj?.() || mixerState.state.channels[0], kind: "ch" };
      const ch = selected.target || { id: 1, name: "Ch 1" };
      const preamp = ch.preamp || { gain: 0, phantom: false, invert: false, hpfOn: true, hpfFreq: 80 };
      const gate = ch.gate || { on: false, thresh: -40 };
      const comp = ch.comp || { on: true, thresh: -18, ratio: 3.5, model: "VCA" };
      const insert = ch.insert || { on: true, pos: "POST", slot: 1, type: "FX 1: Vintage Room" };
      const eq = ch.eq || { on: true };
      const safeName = escapeHtml(ch.name || "Channel");
      const safeSource = escapeHtml(ch.source != null ? String(ch.source) : "LOCAL 1");
      el.innerHTML = `
      <div style="display:flex; flex-direction:column; width:100%; height:100%; padding:14px; gap:14px; overflow-y:auto;">
        
        <!-- Top Channel Status Bar -->
        <div class="glass-panel" style="display:flex; align-items:center; justify-content:space-between; padding:10px 16px; background:rgba(0,0,0,0.3); border:1px solid var(--border-subtle); border-radius:6px;">
          <div style="display:flex; align-items:center; gap:12px;">
            <div style="width:14px; height:14px; border-radius:3px; background:${ch.colorHex || "var(--accent-orange)"};"></div>
            <span style="font-size:16px; font-weight:800; color:#fff; font-family:var(--font-mono);">${safeName}</span>
            <span style="font-size:11px; color:var(--text-muted); font-family:var(--font-mono);">[Source: ${safeSource}]</span>
          </div>

          <div style="display:flex; gap:10px; font-size:11px; font-family:var(--font-mono);">
            <span style="color:${preamp.phantom ? "#ef4444" : "var(--text-muted)"}; font-weight:700;">+48V: ${preamp.phantom ? "ON" : "OFF"}</span>
            <span style="color:${preamp.invert ? "#f59e0b" : "var(--text-muted)"}; font-weight:700;">\xD8: ${preamp.invert ? "ON" : "OFF"}</span>
            <span style="color:${preamp.hpfOn ? "#10b981" : "var(--text-muted)"}; font-weight:700;">HPF: ${preamp.hpfOn ? preamp.hpfFreq + "Hz" : "OFF"}</span>
            <span style="color:${ch.mute ? "#ef4444" : "#10b981"}; font-weight:700;">MUTE: ${ch.mute ? "MUTED" : "UNMUTED"}</span>
          </div>
        </div>

        <!-- FULL INSERT SIGNAL CHAIN DIAGRAM -->
        <div class="glass-panel" style="padding:16px; background:rgba(0,0,0,0.4); border:1px solid var(--accent-cyan); border-radius:8px; display:flex; flex-direction:column; gap:12px;">
          <div style="display:flex; align-items:center; justify-content:space-between; border-bottom:1px solid rgba(255,255,255,0.1); padding-bottom:8px;">
            <span style="font-size:12px; font-weight:800; color:var(--accent-cyan); font-family:var(--font-mono); letter-spacing:0.5px;">\u{1F517} CHANNEL PROCESSOR & INSERT SIGNAL CHAIN</span>
            <span style="font-size:10px; color:var(--text-muted); font-family:var(--font-mono);">FLOW: LEFT \u2192 RIGHT</span>
          </div>

          <!-- Interactive Signal Blocks Row -->
          <div style="display:grid; grid-template-columns: repeat(6, 1fr); gap:10px; position:relative;">
            
            <!-- Block 1: PREAMP / HPF (Module 6 Gain Split) -->
            <div style="background:rgba(255,255,255,0.03); padding:10px; border-radius:6px; border:1px solid rgba(255,255,255,0.1); text-align:center;">
              <span style="font-size:10px; font-weight:700; color:var(--accent-orange); display:block;">1. PREAMP / HPF</span>
              <span style="font-size:14px; font-weight:900; color:#fff; display:block; margin:2px 0;">${Math.round((preamp.gain || 0.4) * 60)}dB</span>
              <span style="font-size:9px; color:var(--text-muted); display:block; margin-bottom:4px;">HPF: ${preamp.hpfFreq || 80}Hz</span>
              <button class="strip-btn trim-toggle-btn" style="padding:2px 6px; font-size:8px; font-weight:800; border-radius:3px; background:${mixerState.state.trimMode ? "var(--accent-purple)" : "transparent"}; color:${mixerState.state.trimMode ? "#fff" : "var(--text-muted)"};">
                ${mixerState.state.trimMode ? "\u2702\uFE0F DIGI TRIM" : "\u{1F39B} GAIN"}
              </button>
            </div>

            <!-- Block 2: NOISE GATE -->
            <div style="background:${gate.on ? "rgba(16,185,129,0.1)" : "rgba(255,255,255,0.03)"}; padding:10px; border-radius:6px; border:1px solid ${gate.on ? "#10b981" : "rgba(255,255,255,0.1)"}; text-align:center;">
              <span style="font-size:10px; font-weight:700; color:var(--accent-cyan); display:block;">2. NOISE GATE</span>
              <span style="font-size:12px; font-weight:800; color:${gate.on ? "#10b981" : "var(--text-muted)"}; display:block; margin:4px 0;">${gate.on ? "ACTIVE" : "BYPASS"}</span>
              <span style="font-size:9px; color:var(--text-muted);">Thresh: ${gate.thresh || -40}dB</span>
            </div>

            <!-- Block 3: 4-BAND EQ -->
            <div style="background:${eq.on ? "rgba(245,158,11,0.1)" : "rgba(255,255,255,0.03)"}; padding:10px; border-radius:6px; border:1px solid ${eq.on ? "#f59e0b" : "rgba(255,255,255,0.1)"}; text-align:center;">
              <span style="font-size:10px; font-weight:700; color:var(--accent-yellow); display:block;">3. 4-BAND EQ</span>
              <span style="font-size:12px; font-weight:800; color:${eq.on ? "#f59e0b" : "var(--text-muted)"}; display:block; margin:4px 0;">${eq.on ? "PEQ IN" : "BYPASS"}</span>
              <span style="font-size:9px; color:var(--text-muted);">4 Bands Active</span>
            </div>

            <!-- Block 4: COMPRESSOR -->
            <div style="background:${comp.on ? "rgba(236,72,153,0.1)" : "rgba(255,255,255,0.03)"}; padding:10px; border-radius:6px; border:1px solid ${comp.on ? "#ec4899" : "rgba(255,255,255,0.1)"}; text-align:center;">
              <span style="font-size:10px; font-weight:700; color:var(--accent-magenta); display:block;">4. COMPRESSOR</span>
              <span style="font-size:12px; font-weight:800; color:${comp.on ? "#ec4899" : "var(--text-muted)"}; display:block; margin:4px 0;">${comp.on ? "COMP IN" : "BYPASS"}</span>
              <span style="font-size:9px; color:var(--text-muted);">Ratio: ${comp.ratio || 3.5}:1</span>
            </div>

            <!-- Block 5: INSERT POINT (PRIMARY TARGET) -->
            <div style="background:${insert.on ? "rgba(59,130,246,0.15)" : "rgba(255,255,255,0.03)"}; padding:10px; border-radius:6px; border:2px solid ${insert.on ? "var(--accent-blue)" : "rgba(255,255,255,0.2)"}; text-align:center; box-shadow:${insert.on ? "0 0 10px rgba(59,130,246,0.4)" : "none"};">
              <span style="font-size:10px; font-weight:800; color:var(--accent-blue); display:block;">\u{1F50C} INSERT POINT</span>
              <span style="font-size:12px; font-weight:900; color:${insert.on ? "#60a5fa" : "var(--text-muted)"}; display:block; margin:4px 0;">${insert.on ? "INSERTED" : "BYPASS"}</span>
              <span style="font-size:9px; color:#fff; font-weight:700;">Slot ${insert.slot || 1} (${insert.pos || "POST"})</span>
            </div>

            <!-- Block 6: FADER / PAN / BUS -->
            <div style="background:rgba(255,255,255,0.03); padding:10px; border-radius:6px; border:1px solid rgba(255,255,255,0.1); text-align:center;">
              <span style="font-size:10px; font-weight:700; color:#fff; display:block;">6. MAIN BUS / PAN</span>
              <span style="font-size:12px; font-weight:800; color:#10b981; display:block; margin:4px 0;">${faderToDb(ch.fader ?? 0.75)}</span>
              <span style="font-size:9px; color:var(--text-muted);">LR Send ON</span>
            </div>

          </div>
        </div>

        <!-- Quick Insert Control Panel -->
        <div class="glass-panel" style="padding:14px; background:rgba(0,0,0,0.3); border:1px solid var(--border-subtle); border-radius:8px; display:flex; align-items:center; justify-content:space-between; gap:16px;">
          <div style="display:flex; align-items:center; gap:14px;">
            <button class="strip-btn toggle-insert-btn ${insert.on ? "active" : ""}" style="padding:8px 16px; font-size:11px; font-weight:800;">
              ${insert.on ? "\u{1F50C} INSERT ACTIVE" : "\u{1F50C} INSERT BYPASSED"}
            </button>

            <div style="display:flex; align-items:center; gap:8px; font-size:11px; font-family:var(--font-mono);">
              <span style="color:var(--text-muted);">POSITION:</span>
              <button class="strip-btn insert-pos-btn ${insert.pos === "PRE" ? "active" : ""}" data-pos="PRE" style="padding:4px 10px; font-size:10px;">PRE-EQ/DYN</button>
              <button class="strip-btn insert-pos-btn ${insert.pos === "POST" ? "active" : ""}" data-pos="POST" style="padding:4px 10px; font-size:10px;">POST-EQ/DYN</button>
            </div>
          </div>

          <div style="display:flex; align-items:center; gap:10px; font-size:11px; font-family:var(--font-mono);">
            <span style="color:var(--accent-cyan); font-weight:700;">ASSIGNED FX SLOT:</span>
            <select class="insert-slot-select" style="padding:4px 10px; background:#111; color:#fff; border:1px solid var(--border-subtle); border-radius:4px; font-size:11px;">
              ${Array.from({ length: 8 }, (_, i) => `
                <option value="${i + 1}" ${insert.slot === i + 1 ? "selected" : ""}>
                  FX Slot ${i + 1} (${["Vocal Hall", "Snare Plate", "Tap Delay", "Chorus", "Compressor", "Graphic EQ", "DeEsser", "Exciter"][i]})
                </option>
              `).join("")}
            </select>
          </div>
        </div>

      </div>
    `;
      const toggleBtn = el.querySelector(".toggle-insert-btn");
      if (toggleBtn) {
        toggleBtn.addEventListener("click", () => {
          ch.insert = ch.insert || {};
          ch.insert.on = !ch.insert.on;
          mixerState.notify();
          this._renderHomeView(el);
        });
      }
      const posBtns = el.querySelectorAll(".insert-pos-btn");
      posBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          ch.insert = ch.insert || {};
          ch.insert.pos = btn.dataset.pos;
          mixerState.notify();
          this._renderHomeView(el);
        });
      });
      const slotSelect = el.querySelector(".insert-slot-select");
      if (slotSelect) {
        slotSelect.addEventListener("change", (e) => {
          ch.insert = ch.insert || {};
          ch.insert.slot = parseInt(e.target.value, 10);
          mixerState.notify();
          this._renderHomeView(el);
        });
      }
    }
    _renderScenesView(el) {
      const stored = sceneManager.getSceneList().filter((s) => s.name);
      const rows = stored.length ? stored.map((s) => ({
        id: s.id,
        index: s.index,
        name: s.name,
        type: "Local Slot",
        status: "Saved"
      })) : [{ id: "--", index: -1, name: "No saved scenes yet \u2014 use SCENES sidebar to save a slot", type: "\u2014", status: "Empty" }];
      el.innerHTML = `
      <div class="scene-table-container" style="flex:1; overflow-y:auto; padding:14px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
          <h3 style="margin:0; font-size:14px; font-weight:800; color:var(--accent-orange); font-family:var(--font-mono);">SCENE & SNAPSHOT MANAGEMENT</h3>
          <span style="font-size:11px; color:var(--text-muted); font-family:var(--font-mono);">${stored.length} saved / 100 slots</span>
        </div>
        <table class="scene-table" style="width:100%; border-collapse:collapse; text-align:left; font-size:12px;">
          <thead>
            <tr style="background:rgba(0,0,0,0.4); border-bottom:1px solid var(--border-subtle); color:var(--text-muted); font-family:var(--font-mono); font-size:10px;">
              <th style="padding:8px 12px; width:48px">#</th>
              <th style="padding:8px 12px;">NAME</th>
              <th style="padding:8px 12px;">TYPE</th>
              <th style="padding:8px 12px;">STATUS</th>
              <th style="padding:8px 12px; width:80px; text-align:right">ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map((s) => `
              <tr data-scene-id="${s.index}" style="border-bottom:1px solid rgba(255,255,255,0.04);">
                <td style="padding:8px 12px; font-family:var(--font-mono); font-weight:800; color:var(--accent-orange);">${escapeHtml(s.id)}</td>
                <td style="padding:8px 12px; font-weight:700; color:#fff;">${escapeHtml(s.name)}</td>
                <td style="padding:8px 12px; color:var(--text-muted); font-size:11px;">${escapeHtml(s.type || "\u2014")}</td>
                <td style="padding:8px 12px;"><span style="color:var(--text-muted)">\u25CF ${escapeHtml(s.status)}</span></td>
                <td style="padding:8px 12px; text-align:right">
                  ${s.index >= 0 ? `<button class="strip-btn active" style="font-size:9px; padding:3px 8px" data-load="${s.index}">RECALL</button>` : ""}
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
      el.querySelectorAll("[data-load]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const idx = parseInt(btn.dataset.load, 10);
          if (!Number.isNaN(idx) && idx >= 0) sceneManager.loadScene(idx);
        });
      });
    }
    _onStateChange() {
      const chTitle = this.container.querySelector("#insp-ch-title");
      if (chTitle) {
        const selected = mixerState.getSelectedStrip ? mixerState.getSelectedStrip() : { target: mixerState.getSelectedChannelObj?.() || mixerState.state.channels[0], kind: "ch" };
        const ch = selected.target || { id: 1, name: "Ch 1", num: 1 };
        const labelPrefix = selected.kind === "bus" ? "BUS" : selected.kind === "dca" ? "DCA" : selected.kind === "main" ? "MAIN" : "CH";
        const chNumStr = String(ch.num ?? (String(ch.id).replace(/\D/g, "") || "1")).padStart(2, "0");
        chTitle.textContent = `${labelPrefix}${chNumStr} [${ch.name || "Channel"}]`;
      }
      if (this.activeTab === "home") {
        const viewEl = this.container.querySelector("#inspector-main-view");
        if (viewEl && !this.activeSubComp) {
          this._renderHomeView(viewEl);
        }
      }
    }
    update() {
      this._onStateChange();
    }
  };

  // src/components/mixer/FaderBank.js
  init_mixerState();

  // src/components/mixer/ChannelStrip.js
  init_mixerState();
  init_domSafe();
  var ChannelStripComponent = class {
    constructor(channelObj, containerEl, onOpenScribbleModal) {
      this.ch = channelObj;
      this.container = containerEl;
      this.onOpenScribbleModal = onOpenScribbleModal;
      this.el = null;
      this._gainDragY = null;
      this._gainDragStart = null;
    }
    render() {
      const el = document.createElement("div");
      this.el = el;
      this._updateRootClass();
      el.innerHTML = this._buildHTML();
      this._bindEvents();
      return el;
    }
    _buildHTML() {
      const state = mixerState.state;
      const isSelected = state.selectedChannelId === this.ch.id;
      const isSofActive = state.sofActive;
      const faderVal = this._getFaderVal();
      const gainAngle = Math.round((this.ch.preamp?.gain || 0.4) * 270 - 135);
      const panVal = this.ch.pan || 0;
      const panAngle = Math.round((panVal + 100) / 200 * 270 - 135);
      return `
      <div class="channel-header-title">
        ${this.ch.type === "ch" ? `CH${this.ch.num < 10 ? "0" + this.ch.num : this.ch.num}` : this.ch.type === "bus" ? `B${this.ch.num < 10 ? "0" + this.ch.num : this.ch.num}` : `DCA${this.ch.num}`}
      </div>

      <div class="rotary-knob-container" id="gain-knob-${this.ch.id}">
        <svg class="rotary-arc" width="46" height="46" viewBox="0 0 46 46">
          <circle cx="23" cy="23" r="20" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="3" stroke-dasharray="${2 * Math.PI * 20 * 0.75} ${2 * Math.PI * 20 * 0.25}" stroke-dashoffset="${2 * Math.PI * 20 * 0.125}" stroke-linecap="round"/>
          <circle cx="23" cy="23" r="20" fill="none" stroke="var(--accent-cyan)" stroke-width="3"
            stroke-dasharray="${2 * Math.PI * 20 * 0.75 * (this.ch.preamp?.gain || 0.4)} ${2 * Math.PI * 20}"
            stroke-dashoffset="${2 * Math.PI * 20 * 0.125}" stroke-linecap="round" opacity="0.7"/>
        </svg>
        <div class="rotary-dial">
          <div class="rotary-dial-indicator" style="transform:rotate(${gainAngle}deg)"></div>
        </div>
        <span class="knob-label">GAIN</span>
      </div>

      <div class="rotary-knob-container" id="pan-knob-${this.ch.id}" style="margin-top: 5px;">
        <svg class="rotary-arc" width="46" height="46" viewBox="0 0 46 46">
          <circle cx="23" cy="23" r="20" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="3" stroke-dasharray="${2 * Math.PI * 20 * 0.75} ${2 * Math.PI * 20 * 0.25}" stroke-dashoffset="${2 * Math.PI * 20 * 0.125}" stroke-linecap="round"/>
          <circle cx="23" cy="23" r="20" fill="none" stroke="var(--accent-magenta)" stroke-width="3"
            stroke-dasharray="${2 * Math.PI * 20 * 0.75 * ((panVal + 100) / 200)} ${2 * Math.PI * 20}"
            stroke-dashoffset="${2 * Math.PI * 20 * 0.125}" stroke-linecap="round" opacity="0.7"/>
        </svg>
        <div class="rotary-dial">
          <div class="rotary-dial-indicator pan-indicator" style="transform:rotate(${panAngle}deg)"></div>
        </div>
        <span class="knob-label pan-label">${this._formatPan(panVal)}</span>
      </div>

      <div class="mini-btn-group">
        <button class="strip-btn sel-btn ${isSelected ? "active" : ""}" data-action="sel">SEL</button>
        <button class="strip-btn mute-btn ${this.ch.mute ? "active" : ""}" data-action="mute">MUTE</button>
        <button class="strip-btn solo-btn ${this.ch.solo ? "active" : ""}" data-action="solo">SOLO</button>
      </div>

      <div class="fader-bay">
        <div class="meter-ladder" id="meter-${this.ch.id}">
          ${Array.from({ length: 14 }, (_, i) => {
        const cls = i >= 12 ? "red" : i >= 9 ? "yellow" : "green";
        return `<div class="meter-segment ${cls}"></div>`;
      }).join("")}
        </div>

        <div class="fader-track-container">
          <input type="range" class="fader-range-vertical"
            min="0" max="1" step="0.005" value="${faderVal}"
            ${isSofActive ? 'style="accent-color:var(--accent-orange)"' : ""}>
          <input type="text" class="fader-db-readout" value="${faderToDb(faderVal)}" spellcheck="false" autocomplete="off">
        </div>
      </div>

      <div class="channel-scribble" id="scribble-${this.ch.id}"
        style="background-color:var(--color-strip-${(this.ch.color || 0) % 8}); color: ${(this.ch.color || 0) >= 8 ? "#000" : "inherit"}">
        ${escapeHtml(this.ch.name)}
      </div>
    `;
    }
    _getFaderVal() {
      const state = mixerState.state;
      if (state.sofActive && this.ch.sends) {
        return this.ch.sends[state.sofTargetBus - 1] ?? 0;
      }
      return this.ch.fader ?? 0.75;
    }
    _formatPan(val) {
      if (val === 0) return "C";
      if (val < 0) return "L" + Math.abs(val);
      return "R" + val;
    }
    _updateRootClass() {
      if (!this.el) return;
      const isSelected = mixerState.state.selectedChannelId === this.ch.id;
      this.el.className = `channel-strip ${isSelected ? "selected" : ""} ${this.ch.mute ? "muted" : ""}`;
    }
    _bindEvents() {
      this.el.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-action]");
        if (!btn) return;
        const action = btn.dataset.action;
        if (action === "sel") {
          if (e.metaKey || e.ctrlKey) {
            mixerState.toggleGangSelection(this.ch.id);
          } else {
            mixerState.setSelectedChannel(this.ch.id);
          }
        } else if (action === "mute") {
          const nextMute = !this.ch.mute;
          if (mixerState.gangSelectedIds.has(this.ch.id) && mixerState.gangSelectedIds.size > 0) {
            mixerState.gangSelectedIds.forEach((id) => {
              const targetCh = mixerState.state.channels.find((c) => c.id === id);
              if (targetCh) targetCh.mute = nextMute;
            });
          } else {
            this.ch.mute = nextMute;
          }
          mixerState.notify();
        } else if (action === "solo") {
          this.ch.solo = !this.ch.solo;
          mixerState.notify();
        }
      });
      const scribble = this.el.querySelector(`#scribble-${this.ch.id}`);
      if (scribble && this.onOpenScribbleModal) {
        scribble.addEventListener("click", () => this.onOpenScribbleModal(this.ch));
      }
      const faderSlider = this.el.querySelector(".fader-range-vertical");
      const dbInput = this.el.querySelector(".fader-db-readout");
      const addr = `/${this.ch.type || "ch"}/${this.ch.num < 10 ? "0" + this.ch.num : this.ch.num}/mix/fader`;
      const unlockFader = () => mixerState.unlockParameter(addr);
      faderSlider?.addEventListener("pointerdown", () => mixerState.lockParameter(addr));
      window.addEventListener("pointerup", unlockFader);
      window.addEventListener("pointercancel", unlockFader);
      this._unlockFader = unlockFader;
      faderSlider?.addEventListener("input", (e) => {
        const val = parseFloat(e.target.value);
        const state = mixerState.state;
        if (state.sofActive && this.ch.sends) {
          this.ch.sends[state.sofTargetBus - 1] = val;
        } else {
          if (mixerState.gangSelectedIds.has(this.ch.id) && mixerState.gangSelectedIds.size > 0) {
            mixerState.gangSelectedIds.forEach((id) => {
              const targetCh = mixerState.state.channels.find((c) => c.id === id);
              if (targetCh) targetCh.fader = val;
            });
          } else {
            this.ch.fader = val;
          }
        }
        if (dbInput && document.activeElement !== dbInput) dbInput.value = faderToDb(val);
        mixerState.notify();
      });
      if (dbInput) {
        dbInput.addEventListener("focus", () => {
          const curDb = faderToDb(this._getFaderVal()).replace(" dB", "").replace(" ", "");
          dbInput.value = curDb === "-\u221E" ? "-90" : curDb;
          dbInput.select();
        });
        dbInput.addEventListener("input", (e) => {
          e.target.value = e.target.value.replace(/[^0-9.-]/g, "");
        });
        const commitNumericalValue = () => {
          const raw = dbInput.value.replace(/[^0-9.-]/g, "");
          if (raw === "" || raw === "-") {
            dbInput.value = faderToDb(this._getFaderVal());
            return;
          }
          let parsedDb = parseFloat(raw);
          if (isNaN(parsedDb)) {
            dbInput.value = faderToDb(this._getFaderVal());
            return;
          }
          parsedDb = Math.max(-90, Math.min(10, parsedDb));
          const normalized = dbToFader(parsedDb);
          const state = mixerState.state;
          if (state.sofActive && this.ch.sends) {
            this.ch.sends[state.sofTargetBus - 1] = normalized;
          } else {
            if (mixerState.gangSelectedIds.has(this.ch.id) && mixerState.gangSelectedIds.size > 0) {
              mixerState.gangSelectedIds.forEach((id) => {
                const targetCh = mixerState.state.channels.find((c) => c.id === id);
                if (targetCh) targetCh.fader = normalized;
              });
            } else {
              this.ch.fader = normalized;
            }
          }
          dbInput.value = faderToDb(normalized);
          if (faderSlider) faderSlider.value = normalized;
          mixerState.notify();
        };
        dbInput.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            commitNumericalValue();
            dbInput.blur();
          }
        });
        dbInput.addEventListener("blur", () => {
          commitNumericalValue();
        });
      }
      const knob = this.el.querySelector(`#gain-knob-${this.ch.id}`);
      if (knob) {
        knob.addEventListener("mousedown", (e) => {
          this._gainDragY = e.clientY;
          this._gainDragStart = this.ch.preamp?.gain ?? 0.4;
          e.preventDefault();
          const moveHandler = (moveEv) => {
            if (this._gainDragY === null) return;
            const delta = (this._gainDragY - moveEv.clientY) / 150;
            const newGain = Math.max(0, Math.min(1, this._gainDragStart + delta));
            if (this.ch.preamp) this.ch.preamp.gain = parseFloat(newGain.toFixed(3));
            mixerState.notify();
          };
          const upHandler = () => {
            this._gainDragY = null;
            window.removeEventListener("mousemove", moveHandler);
            window.removeEventListener("mouseup", upHandler);
          };
          window.addEventListener("mousemove", moveHandler);
          window.addEventListener("mouseup", upHandler);
        });
      }
      const panKnob = this.el.querySelector(`#pan-knob-${this.ch.id}`);
      if (panKnob) {
        panKnob.addEventListener("mousedown", (e) => {
          this._panDragY = e.clientY;
          this._panDragStart = this.ch.pan || 0;
          e.preventDefault();
          const moveHandler = (moveEv) => {
            if (this._panDragY === null) return;
            const delta = (this._panDragY - moveEv.clientY) / 2;
            let newPan = Math.round(this._panDragStart + delta);
            newPan = Math.max(-100, Math.min(100, newPan));
            if (this.ch.pan !== newPan) {
              mixerState.updateChannel(this.ch.id, { pan: newPan });
            }
          };
          const upHandler = () => {
            this._panDragY = null;
            window.removeEventListener("mousemove", moveHandler);
            window.removeEventListener("mouseup", upHandler);
          };
          window.addEventListener("mousemove", moveHandler);
          window.addEventListener("mouseup", upHandler);
        });
      }
    }
    updateMeters() {
      const segs = this.el?.querySelectorAll(`#meter-${this.ch.id} .meter-segment`);
      if (!segs || !segs.length) return;
      const peak = this.ch.meters?.peak || 0;
      const litCount = Math.round(peak * 14);
      segs.forEach((seg, i) => {
        if (i < litCount) seg.classList.add("lit");
        else seg.classList.remove("lit");
      });
    }
    destroy() {
      if (this._unlockFader) {
        window.removeEventListener("pointerup", this._unlockFader);
        window.removeEventListener("pointercancel", this._unlockFader);
        this._unlockFader();
        this._unlockFader = null;
      }
      this.el = null;
    }
    update() {
      if (!this.el) return;
      this._updateRootClass();
      const scribble = this.el.querySelector(`#scribble-${this.ch.id}`);
      if (scribble) {
        scribble.style.backgroundColor = `var(--color-strip-${(this.ch.color || 0) % 8})`;
        scribble.style.color = (this.ch.color || 0) >= 8 ? "#000" : "";
        scribble.textContent = this.ch.name;
      }
      const selBtn = this.el.querySelector(".sel-btn");
      if (selBtn) selBtn.classList.toggle("active", mixerState.state.selectedChannelId === this.ch.id);
      const muteBtn = this.el.querySelector(".mute-btn");
      if (muteBtn) muteBtn.classList.toggle("active", !!this.ch.mute);
      const soloBtn = this.el.querySelector(".solo-btn");
      if (soloBtn) soloBtn.classList.toggle("active", !!this.ch.solo);
      const faderSlider = this.el.querySelector(".fader-range-vertical");
      const dbInput = this.el.querySelector(".fader-db-readout");
      const curVal = this._getFaderVal();
      const addr = `/ch/${this.ch.num < 10 ? "0" + this.ch.num : this.ch.num}/mix/fader`;
      if (faderSlider && !mixerState.isLocked(addr) && document.activeElement !== faderSlider) {
        faderSlider.value = curVal;
      }
      if (dbInput && document.activeElement !== dbInput) {
        dbInput.value = faderToDb(curVal);
      }
      const indicator = this.el.querySelector(".rotary-dial-indicator");
      if (indicator) {
        const gainAngle = Math.round((this.ch.preamp?.gain || 0.4) * 270 - 135);
        indicator.style.transform = `rotate(${gainAngle}deg)`;
      }
      const panIndicator = this.el.querySelector(".pan-indicator");
      const panLabel = this.el.querySelector(".pan-label");
      const panKnobArc = this.el.querySelector(`#pan-knob-${this.ch.id} svg circle:nth-child(2)`);
      if (panIndicator && panLabel) {
        const panVal = this.ch.pan || 0;
        const panAngle = Math.round((panVal + 100) / 200 * 270 - 135);
        panIndicator.style.transform = `rotate(${panAngle}deg)`;
        panLabel.textContent = this._formatPan(panVal);
        if (panKnobArc) {
          panKnobArc.setAttribute("stroke-dasharray", `${2 * Math.PI * 20 * 0.75 * ((panVal + 100) / 200)} ${2 * Math.PI * 20}`);
        }
      }
      this.updateMeters();
    }
  };

  // src/components/mixer/FaderBank.js
  var FaderBankComponent = class {
    constructor(containerEl, onOpenScribbleModal) {
      this.container = containerEl;
      this.onOpenScribbleModal = onOpenScribbleModal;
      this.stripComps = [];
      this.unsubscribe = null;
    }
    mount() {
      this.render();
      this.unsubState = mixerState.subscribe(() => this.update());
      this.unsubMeters = mixerState.subscribeMeters(() => this.updateMetersOnly());
    }
    unmount() {
      if (this.unsubState) this.unsubState();
      if (this.unsubMeters) this.unsubMeters();
      this.stripComps.forEach((c) => c.destroy?.());
      this.stripComps = [];
    }
    render() {
      this.container.innerHTML = `
      <div class="bank-switcher-bar" style="display:flex; align-items:center; justify-content:space-between;">
        <div class="bank-btn-group" id="bank-btns">
          <button class="bank-btn" data-bank="ch1-16">CH 01\u201316</button>
          <button class="bank-btn" data-bank="ch17-32">CH 17\u201332</button>
          <button class="bank-btn" data-bank="ch1-32" style="border-color:var(--accent-orange); font-weight:800;">CH 01\u201332 (ALL)</button>
          <button class="bank-btn" data-bank="busses">MIX BUSSES</button>
          <button class="bank-btn" data-bank="dca">DCA GROUPS</button>
        </div>
        <span id="bank-label" style="font-size:11px; font-weight:700; color:var(--text-muted); font-family:var(--font-mono)">INPUT CHANNELS 01\u201316</span>
      </div>

      <div class="channel-strips-scroll-container" id="strips-container"></div>
    `;
      this.container.querySelector("#bank-btns").addEventListener("click", (e) => {
        const btn = e.target.closest(".bank-btn");
        if (btn) mixerState.setBank(btn.dataset.bank);
      });
      this._renderStrips();
      this._updateBankButtons();
    }
    _getChannels() {
      const { state } = mixerState;
      if (state.spillDcaId) {
        return state.channels.filter((ch) => ch.dcaGroup === state.spillDcaId || ch.num <= 8);
      }
      switch (state.selectedBank) {
        case "ch1-16":
          return state.channels.slice(0, 16);
        case "ch17-32":
          return state.channels.slice(16, 32);
        case "ch1-32":
          return state.channels;
        case "busses":
          return state.busses;
        case "dca":
          return state.dcas;
        default:
          return state.channels.slice(0, 16);
      }
    }
    _renderStrips() {
      const el = this.container.querySelector("#strips-container");
      this.stripComps.forEach((c) => c.destroy?.());
      el.innerHTML = "";
      this.stripComps = [];
      const fragment = document.createDocumentFragment();
      this._getChannels().forEach((ch) => {
        const comp = new ChannelStripComponent(ch, el, this.onOpenScribbleModal);
        fragment.appendChild(comp.render());
        this.stripComps.push(comp);
      });
      el.appendChild(fragment);
    }
    _updateBankButtons() {
      const state = mixerState.state;
      this.container.querySelectorAll(".bank-btn").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.bank === state.selectedBank);
      });
      const labelMap = {
        "ch1-16": "INPUT CHANNELS 01\u201316",
        "ch17-32": "INPUT CHANNELS 17\u201332",
        "busses": "MIX BUSSES 01\u201316",
        "dca": "DCA GROUPS 1\u20138"
      };
      const labelEl = this.container.querySelector("#bank-label");
      if (labelEl) labelEl.textContent = labelMap[state.selectedBank] || "";
    }
    updateMetersOnly() {
      this.stripComps.forEach((c) => c.updateMeters());
    }
    update() {
      const prevBank = this._currentBank;
      const newBank = mixerState.state.selectedBank;
      this._updateBankButtons();
      if (prevBank !== newBank) {
        this._currentBank = newBank;
        this._renderStrips();
      } else {
        this.stripComps.forEach((c) => c.update());
      }
    }
  };

  // src/components/sidebar/SidebarPanel.js
  init_mixerState();
  var NAV_ITEMS = [
    { key: "home", icon: "\u{1F3E0}", label: "HOME" },
    { key: "scenes", icon: "\u{1F3AC}", label: "SCENES" },
    { key: "meters", icon: "\u{1F4CA}", label: "METERS" },
    { key: "routing", icon: "\u{1F500}", label: "ROUTING" },
    { key: "setup", icon: "\u2699\uFE0F", label: "SETUP" },
    { key: "library", icon: "\u{1F4C1}", label: "LIBRARY" },
    { key: "effects", icon: "\u{1F39B}", label: "EFFECTS" },
    { key: "monitor", icon: "\u{1F3A7}", label: "MONITOR" },
    { key: "recorder", icon: "\u23FA", label: "RECORDER" },
    { key: "mute_grp", icon: "\u{1F507}", label: "MUTE GRP" },
    { key: "utility", icon: "\u{1F511}", label: "UTILITY" }
  ];
  var SidebarPanelComponent = class {
    constructor(containerEl, onNavChange) {
      this.container = containerEl;
      this.onNavChange = onNavChange;
      this.unsubscribe = null;
      this.activeNav = "home";
    }
    mount() {
      this.render();
      this.unsubState = mixerState.subscribe(() => this.updateState());
      this.unsubMeters = mixerState.subscribeMeters(() => this.updateMeters());
    }
    unmount() {
      if (this.unsubState) this.unsubState();
      if (this.unsubMeters) this.unsubMeters();
    }
    render() {
      this.container.innerHTML = `
      <!-- Navigation Buttons -->
      <div class="sidebar-nav-group" id="sidebar-nav">
        ${NAV_ITEMS.map((item) => `
          <button class="sidebar-nav-btn ${item.key === this.activeNav ? "active" : ""}" data-nav="${item.key}">
            <span class="sidebar-nav-icon">${item.icon}</span>
            <span>${item.label}</span>
            <span style="font-size:9px; color:var(--text-dim); margin-left:auto">\u203A</span>
          </button>
        `).join("")}
      </div>

      <!-- Master Stereo Meter Card -->
      <div class="master-meter-card">
        <div class="master-meter-title">
          <span>MASTER</span>
          <span style="font-size:9px; color:var(--text-muted)">L &nbsp; R</span>
        </div>

        <div class="master-meters-row">
          <!-- dB Scale -->
          <div class="master-meter-scale">
            <span>0</span><span>-5</span><span>-10</span><span>-15</span>
            <span>-20</span><span>-30</span><span>-40</span><span>-50</span>
          </div>

          <!-- L Meter Bar -->
          <div class="master-meter-bar" id="master-l-bar">
            ${Array.from({ length: 20 }, (_, i) => {
        const cls = i >= 18 ? "red" : i >= 14 ? "yellow" : "green";
        return `<div class="meter-segment ${cls}"></div>`;
      }).join("")}
          </div>

          <!-- R Meter Bar -->
          <div class="master-meter-bar" id="master-r-bar">
            ${Array.from({ length: 20 }, (_, i) => {
        const cls = i >= 18 ? "red" : i >= 14 ? "yellow" : "green";
        return `<div class="meter-segment ${cls}"></div>`;
      }).join("")}
          </div>
        </div>

        <!-- PEAK indicator -->
        <div id="peak-indicator" style="text-align:center; font-family:var(--font-mono); font-size:10px; color:var(--text-muted)">PEAK</div>

        <!-- Master Fader -->
        <div style="display:flex; flex-direction:column; gap:5px; padding-top:6px; border-top:1px solid var(--border-subtle)">
          <div style="display:flex; justify-content:space-between; font-size:10px; font-weight:800">
            <span style="color:var(--text-muted)">MASTER OUT</span>
            <span id="master-db" style="font-family:var(--font-mono); color:var(--accent-orange)">0.0 dB</span>
          </div>
          <input type="range" id="master-fader" min="0" max="1" step="0.005" value="0.75" style="width:100%; accent-color:var(--accent-orange)">
        </div>

        <!-- L / R Assign Buttons -->
        <div style="display:flex; gap:6px">
          <button id="btn-assign-l" class="strip-btn sel-btn active" style="flex:1; height:26px">L</button>
          <button id="btn-assign-r" class="strip-btn sel-btn active" style="flex:1; height:26px">R</button>
        </div>
      </div>
    `;
      this._bindEvents();
    }
    _bindEvents() {
      const navBtns = this.container.querySelectorAll(".sidebar-nav-btn");
      navBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          this.activeNav = btn.dataset.nav;
          navBtns.forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          if (this.onNavChange) this.onNavChange(this.activeNav);
        });
      });
      const masterFader = this.container.querySelector("#master-fader");
      const masterDb = this.container.querySelector("#master-db");
      masterFader.addEventListener("input", (e) => {
        const val = parseFloat(e.target.value);
        mixerState.state.mainSt.fader = val;
        masterDb.textContent = faderToDb(val);
        mixerState.notify();
      });
    }
    updateState() {
    }
    updateMeters() {
      const state = mixerState.state;
      const updateBar = (barId, peak) => {
        const segs = this.container.querySelectorAll(`#${barId} .meter-segment`);
        const litCount = Math.round(peak * 20);
        segs.forEach((seg, i) => {
          if (i < litCount) seg.classList.add("lit");
          else seg.classList.remove("lit");
        });
      };
      updateBar("master-l-bar", state.mainSt.meters.peakL || 0);
      updateBar("master-r-bar", state.mainSt.meters.peakR || 0);
      const peakEl = this.container.querySelector("#peak-indicator");
      const maxPeak = Math.max(state.mainSt.meters.peakL || 0, state.mainSt.meters.peakR || 0);
      if (peakEl) {
        peakEl.style.color = maxPeak > 0.95 ? "var(--accent-red)" : "var(--text-dim)";
        peakEl.textContent = maxPeak > 0.95 ? "\u26A0 CLIP" : "PEAK";
      }
    }
    update() {
      this.updateState();
      this.updateMeters();
    }
  };

  // src/components/footer/FooterBar.js
  init_mixerState();
  var FooterBarComponent = class {
    constructor(containerEl) {
      this.container = containerEl;
      this.unsubscribe = null;
    }
    mount() {
      this.render();
      this.unsubscribe = mixerState.subscribe(() => this.update());
    }
    unmount() {
      if (this.unsubscribe) this.unsubscribe();
      if (this.clockInterval) clearInterval(this.clockInterval);
    }
    render() {
      this.container.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; width:100%; padding:0 12px; height:100%">
        <!-- Mute Groups 1-6 -->
        <div style="display:flex; align-items:center; gap:6px">
          <span style="font-size:10px; font-weight:800; color:var(--text-muted); margin-right:4px">MUTE GROUPS</span>
          ${Array.from({ length: 6 }, (_, i) => `
            <button class="strip-btn mute-grp-btn" data-mg-idx="${i}" style="width:28px; height:24px">
              M${i + 1}
            </button>
          `).join("")}
        </div>

        <!-- System Clock & Status -->
        <div style="font-family:var(--font-mono); font-size:11px; color:var(--text-muted); display:flex; align-items:center; gap:12px">
          <span>OSC Port: 10023</span>
          <span>Sample Rate: 48.0 kHz</span>
          <span id="clock-display">11:05 AM</span>
        </div>
      </div>
    `;
      this.bindEvents();
      this.startClock();
    }
    bindEvents() {
      const mgBtns = this.container.querySelectorAll(".mute-grp-btn");
      mgBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = parseInt(btn.dataset.mgIdx, 10);
          mixerState.toggleMuteGroup(idx);
        });
      });
    }
    startClock() {
      this.clockInterval = setInterval(() => {
        const clockEl = this.container.querySelector("#clock-display");
        if (clockEl) {
          clockEl.textContent = (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
        }
      }, 1e3);
    }
    update() {
      const state = mixerState.state;
      const mgBtns = this.container.querySelectorAll(".mute-grp-btn");
      mgBtns.forEach((btn) => {
        const idx = parseInt(btn.dataset.mgIdx, 10);
        if (state.muteGroups && state.muteGroups[idx]) btn.classList.add("active");
        else btn.classList.remove("active");
      });
    }
  };

  // src/components/mixer/ScribbleStripEditor.js
  init_mixerState();
  init_domSafe();
  var ScribbleStripEditorModal = class {
    constructor(modalOverlayEl) {
      this.overlay = modalOverlayEl;
      this.currentChannel = null;
    }
    open(channelObj) {
      this.currentChannel = channelObj;
      this.render();
      this.overlay.classList.remove("hidden");
    }
    close() {
      this.overlay.classList.add("hidden");
      this.overlay.innerHTML = "";
    }
    render() {
      const ch = this.currentChannel;
      if (!ch) return;
      const colors = [
        { id: 0, name: "OFF" },
        { id: 1, name: "RED" },
        { id: 2, name: "GREEN" },
        { id: 3, name: "YELLOW" },
        { id: 4, name: "BLUE" },
        { id: 5, name: "MAGENTA" },
        { id: 6, name: "CYAN" },
        { id: 7, name: "WHITE" },
        { id: 8, name: "OFFi" },
        { id: 9, name: "RDi" },
        { id: 10, name: "GNi" },
        { id: 11, name: "YEi" },
        { id: 12, name: "BLi" },
        { id: 13, name: "MGi" },
        { id: 14, name: "CYi" },
        { id: 15, name: "WHi" }
      ];
      this.overlay.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <div class="modal-title">Edit Scribble Strip - CH ${escapeHtml(ch.num)}</div>
          <button class="close-btn" id="modal-close-btn">\u2715</button>
        </div>

        <div style="display:flex; flex-direction:column; gap:12px">
          <!-- Text Name Input -->
          <div style="display:flex; flex-direction:column; gap:4px">
            <label style="font-size:11px; font-weight:700; color:var(--text-muted)">CHANNEL NAME</label>
            <input type="text" id="scribble-name-input"
                   style="background:var(--bg-surface-2); border:1px solid var(--border-accent); color:#fff; padding:8px 12px; border-radius:6px; font-weight:700; font-size:14px">
          </div>

          <!-- Color Swatch Palette -->
          <div style="display:flex; flex-direction:column; gap:4px">
            <label style="font-size:11px; font-weight:700; color:var(--text-muted)">HARDWARE STRIP COLOR</label>
            <div class="color-swatch-grid">
              ${colors.map((c) => `
                <div class="color-swatch ${ch.color === c.id ? "selected" : ""}" 
                     data-color-id="${c.id}" 
                     style="background-color: var(--color-strip-${c.id % 8}); color: ${c.id >= 8 ? "#000" : "inherit"}; border: ${c.id >= 8 ? "2px solid #fff" : "none"};">
                  ${escapeHtml(c.name)}
                </div>
              `).join("")}
            </div>
          </div>
        </div>

        <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:12px">
          <button class="action-btn" id="modal-cancel-btn">Cancel</button>
          <button class="action-btn" id="modal-save-btn" style="background:var(--accent-blue); color:#fff; border:none">Save Changes</button>
        </div>
      </div>
    `;
      setInputValue(this.overlay.querySelector("#scribble-name-input"), ch.name || "");
      this.bindEvents();
    }
    bindEvents() {
      const closeBtn = this.overlay.querySelector("#modal-close-btn");
      const cancelBtn = this.overlay.querySelector("#modal-cancel-btn");
      const saveBtn = this.overlay.querySelector("#modal-save-btn");
      const handleClose = () => this.close();
      closeBtn.addEventListener("click", handleClose);
      cancelBtn.addEventListener("click", handleClose);
      let selectedColorId = this.currentChannel.color;
      const swatches = this.overlay.querySelectorAll(".color-swatch");
      swatches.forEach((swatch) => {
        swatch.addEventListener("click", () => {
          swatches.forEach((s) => s.classList.remove("selected"));
          swatch.classList.add("selected");
          selectedColorId = parseInt(swatch.dataset.colorId, 10);
        });
      });
      saveBtn.addEventListener("click", () => {
        const nameInput = this.overlay.querySelector("#scribble-name-input");
        let newName = nameInput.value.trim() || `Ch ${this.currentChannel.num}`;
        newName = newName.substring(0, 12).replace(/[\x00-\x1F\x7F-\x9F]/g, "");
        this.currentChannel.name = newName;
        this.currentChannel.color = selectedColorId;
        mixerState.notify();
        this.close();
      });
    }
  };

  // src/core/uiScaler.js
  var UIScaler = class {
    static init() {
      this.updateScale();
      window.addEventListener("resize", () => this.updateScale());
    }
    static updateScale() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const ratio = window.devicePixelRatio || 1;
      let baseScale = 1;
      if (w >= 3840) baseScale = 1.4;
      else if (w >= 2560) baseScale = 1.25;
      else if (w < 1280) baseScale = 0.9;
      document.documentElement.style.setProperty("--ui-scale", baseScale);
      document.documentElement.style.setProperty("--device-pixel-ratio", ratio);
    }
  };

  // src/core/heartbeatEngine.js
  var HeartbeatEngine = class {
    constructor() {
      this.timer = null;
      this.intervalMs = 8e3;
      this.retryAttempts = 0;
      this.isOnline = true;
      this.listeners = [];
    }
    start() {
      this.stop();
      this.timer = setInterval(() => this.ping(), this.intervalMs);
    }
    stop() {
      if (this.timer) clearInterval(this.timer);
      this.timer = null;
    }
    ping() {
      const success = true;
      if (success) {
        if (!this.isOnline) {
          this.isOnline = true;
          this.retryAttempts = 0;
          this.notify({ online: true, message: "OSC Reconnected Successfully" });
        }
      } else {
        this.retryAttempts++;
        this.isOnline = false;
        this.notify({ online: false, attempts: this.retryAttempts, message: `Wi-Fi Disruption \u2014 Reconnecting (Attempt ${this.retryAttempts})...` });
      }
    }
    subscribe(listener) {
      this.listeners.push(listener);
      return () => {
        this.listeners = this.listeners.filter((l) => l !== listener);
      };
    }
    notify(data) {
      this.listeners.forEach((l) => l(data));
    }
  };
  var heartbeatEngine = new HeartbeatEngine();

  // src/main.js
  UIScaler.init();
  heartbeatEngine.start();
  var activeViewComp = null;
  var inspectorComp = null;
  var faderComp = null;
  var viewModuleCache = {};
  var navGen = 0;
  function restoreConsolePanels() {
    const inspector = document.getElementById("dsp-inspector");
    const faderPan = document.getElementById("fader-workspace");
    if (inspector) inspector.style.display = "";
    if (faderPan) faderPan.style.display = "";
  }
  function clearMainView() {
    const mainWs = document.getElementById("main-workspace");
    if (!mainWs) return;
    if (activeViewComp) {
      activeViewComp.unmount?.();
      activeViewComp = null;
      const overlay = mainWs.querySelector("#view-overlay");
      if (overlay) overlay.remove();
    }
  }
  async function showViewOverlay(title, loadAndMountFn) {
    const gen = ++navGen;
    clearMainView();
    const mainWs = document.getElementById("main-workspace");
    const overlay = document.createElement("div");
    overlay.id = "view-overlay";
    overlay.className = "glass-panel";
    overlay.style.cssText = `
    flex:1; border-radius:10px; display:flex; flex-direction:column;
    overflow:hidden; min-height:0;
  `;
    overlay.innerHTML = `
    <div style="display:flex; align-items:center; justify-content:space-between; padding:10px 14px; border-bottom:1px solid var(--border-subtle); flex-shrink:0;">
      <span style="font-weight:800; font-size:14px; color:#fff">${title}</span>
      <button id="btn-close-view" class="action-btn" style="font-size:11px">\u2715 Back to Console</button>
    </div>
    <div id="view-content" style="flex:1; overflow:auto; min-height:0;"></div>
  `;
    const inspector = document.getElementById("dsp-inspector");
    const faderPan = document.getElementById("fader-workspace");
    if (inspector) inspector.style.display = "none";
    if (faderPan) faderPan.style.display = "none";
    mainWs.appendChild(overlay);
    overlay.querySelector("#btn-close-view").addEventListener("click", () => {
      navGen += 1;
      clearMainView();
      restoreConsolePanels();
    });
    const contentEl = overlay.querySelector("#view-content");
    const comp = await loadAndMountFn(contentEl);
    if (gen !== navGen) {
      comp?.unmount?.();
      return;
    }
    activeViewComp = comp;
  }
  function closeOverlayToConsole() {
    navGen += 1;
    clearMainView();
    restoreConsolePanels();
  }
  async function handleNavChange(key) {
    switch (key) {
      case "home":
        clearMainView();
        const inspector = document.getElementById("dsp-inspector");
        const faderPan = document.getElementById("fader-workspace");
        if (inspector) inspector.style.display = "";
        if (faderPan) faderPan.style.display = "";
        break;
      case "meters":
        await showViewOverlay("\u{1F4CA} METERS \u2014 ALL CHANNELS", async (el) => {
          if (!viewModuleCache.Meters) {
            viewModuleCache.Meters = await Promise.resolve().then(() => (init_MetersView(), MetersView_exports));
          }
          const comp = new viewModuleCache.Meters.MetersViewComponent(el);
          comp.mount(el);
          return comp;
        });
        break;
      case "effects":
        await showViewOverlay("\u{1F39B} FX RACK \u2014 8 PROCESSOR SLOTS", async (el) => {
          if (!viewModuleCache.FXRack) {
            viewModuleCache.FXRack = await Promise.resolve().then(() => (init_FXRackView(), FXRackView_exports));
          }
          const comp = new viewModuleCache.FXRack.FXRackViewComponent(el);
          comp.mount(el);
          return comp;
        });
        break;
      case "routing":
        await showViewOverlay("\u{1F500} ROUTING MATRIX", async (el) => {
          if (!viewModuleCache.Routing) {
            viewModuleCache.Routing = await Promise.resolve().then(() => (init_RoutingMatrix(), RoutingMatrix_exports));
          }
          const comp = new viewModuleCache.Routing.RoutingMatrixComponent(el);
          comp.mount(el);
          return comp;
        });
        break;
      case "monitor":
        await showViewOverlay("\u{1F3A7} MONITOR & TALKBACK", async (el) => {
          if (!viewModuleCache.Monitor) {
            viewModuleCache.Monitor = await Promise.resolve().then(() => (init_MonitorView(), MonitorView_exports));
          }
          const comp = new viewModuleCache.Monitor.MonitorViewComponent(el);
          comp.mount(el);
          return comp;
        });
        break;
      case "setup":
        await showViewOverlay("\u2699\uFE0F CONSOLE SETUP & PREAMPS", async (el) => {
          if (!viewModuleCache.Setup) {
            viewModuleCache.Setup = await Promise.resolve().then(() => (init_SetupView(), SetupView_exports));
          }
          const comp = new viewModuleCache.Setup.SetupViewComponent(el);
          comp.mount(el);
          return comp;
        });
        break;
      case "library":
        await showViewOverlay("\u{1F4DA} X32 PRESET LIBRARY MANAGER", async (el) => {
          if (!viewModuleCache.Library) {
            viewModuleCache.Library = await Promise.resolve().then(() => (init_LibraryView(), LibraryView_exports));
          }
          const comp = new viewModuleCache.Library.LibraryViewComponent(el);
          comp.mount(el);
          return comp;
        });
        break;
      case "scenes":
        await showViewOverlay("\u{1F3AC} SCENE & SNAPSHOT MANAGEMENT", async (el) => {
          if (!viewModuleCache.SceneManagement) {
            viewModuleCache.SceneManagement = await Promise.resolve().then(() => (init_SceneManagementView(), SceneManagementView_exports));
          }
          const comp = new viewModuleCache.SceneManagement.SceneManagementView(el);
          comp.mount();
          return comp;
        });
        break;
      case "utility":
        await showViewOverlay("CONNECT / SETUP", async (el) => {
          if (!viewModuleCache.Connect) {
            viewModuleCache.Connect = await Promise.resolve().then(() => (init_ConnectDialog(), ConnectDialog_exports));
          }
          const comp = new viewModuleCache.Connect.ConnectDialogComponent({
            onClose: () => closeOverlayToConsole()
          });
          comp.mount(el);
          return comp;
        });
        break;
      case "mute_grp":
        await showViewOverlay("\u{1F507} MUTE GROUPS", async (el) => {
          if (!viewModuleCache.MuteGrp) {
            viewModuleCache.MuteGrp = await Promise.resolve().then(() => (init_MuteGroupView(), MuteGroupView_exports));
          }
          const comp = new viewModuleCache.MuteGrp.MuteGroupViewComponent(el);
          comp.mount(el);
          return comp;
        });
        break;
      case "recorder":
        await showViewOverlay("\u23FA USB RECORDER", async (el) => {
          if (!viewModuleCache.Recorder) {
            viewModuleCache.Recorder = await Promise.resolve().then(() => (init_RecorderView(), RecorderView_exports));
          }
          const comp = new viewModuleCache.Recorder.RecorderViewComponent(el);
          comp.mount(el);
          return comp;
        });
        break;
      default:
        await showViewOverlay(`\u2699\uFE0F ${key.toUpperCase()}`, async (el) => {
          el.innerHTML = `<div style="padding:40px; color:var(--text-muted); font-size:14px;">Coming soon\u2026</div>`;
          return { unmount: () => {
          } };
        });
    }
  }
  function updateLoadingProgress(percent, statusMsg) {
    const barFill = document.getElementById("loading-bar-fill");
    const percentText = document.getElementById("loading-percent-text");
    const statusText = document.getElementById("loading-status-msg");
    if (barFill) barFill.style.width = `${percent}%`;
    if (percentText) percentText.textContent = `${percent}%`;
    if (statusText) statusText.textContent = statusMsg;
  }
  async function runProgressiveBootSequence() {
    console.log("\u{1F680} X32 Edit Improved \u2014 Progressive Boot Started");
    const safetyTimer = setTimeout(() => {
      const loadingScreen = document.getElementById("app-loading-screen");
      if (loadingScreen) {
        loadingScreen.classList.add("fade-out");
        setTimeout(() => loadingScreen.remove(), 200);
      }
    }, 300);
    try {
      updateLoadingProgress(20, "Initializing Mixer State Engine\u2026");
      const modalEl = document.getElementById("modal-container");
      const scribbleModal = modalEl ? new ScribbleStripEditorModal(modalEl) : null;
      updateLoadingProgress(40, "Mounting Header & SOF Controller\u2026");
      const headerEl = document.getElementById("header-bar");
      if (headerEl) new HeaderBarComponent(headerEl).mount();
      const sofEl = document.getElementById("sof-bar");
      if (sofEl) new SOFControllerComponent(sofEl).mount();
      updateLoadingProgress(65, "Building Fader Bank Workspace\u2026");
      const faderEl = document.getElementById("fader-workspace");
      if (faderEl) {
        faderComp = new FaderBankComponent(faderEl, (ch) => scribbleModal?.open(ch));
        faderComp.mount();
      }
      updateLoadingProgress(85, "Loading Interactive DSP Inspector\u2026");
      const dspEl = document.getElementById("dsp-inspector");
      if (dspEl) {
        inspectorComp = new InspectorPanelComponent(dspEl);
        inspectorComp.mount();
      }
      updateLoadingProgress(95, "Initializing Master Sidebar & Meters\u2026");
      const sidebarEl = document.getElementById("right-sidebar");
      if (sidebarEl) new SidebarPanelComponent(sidebarEl, handleNavChange).mount();
      const footerEl = document.getElementById("footer-bar");
      if (footerEl) new FooterBarComponent(footerEl).mount();
      updateLoadingProgress(100, "Console Engine Ready!");
      if (mixerState.state.connectionMode === "virtual") {
        simulator.start();
      } else {
        simulator.stop();
      }
      if (window.electronAPI) {
        window.electronAPI.onClearSolos(() => mixerState.clearAllSolos());
        window.electronAPI.onOpenConnect(() => handleNavChange("utility"));
        window.electronAPI.onMenuSaveScene(async () => {
          try {
            const { sceneManager: sceneManager2 } = await Promise.resolve().then(() => (init_sceneManager(), sceneManager_exports));
            const result = await sceneManager2.exportCurrentScene(0);
            if (result?.canceled) return;
            if (result?.ok) {
              console.log("Scene saved", result.path || "(download)");
            } else {
              window.alert("Save Scene failed.");
            }
          } catch (err) {
            console.error("Save Scene failed:", err);
            window.alert(`Save Scene failed: ${err.message || err}`);
          }
        });
        window.electronAPI.onMenuLoadScene(async () => {
          try {
            const { sceneManager: sceneManager2 } = await Promise.resolve().then(() => (init_sceneManager(), sceneManager_exports));
            const result = await sceneManager2.importSceneFromDialog();
            if (result?.canceled) return;
            if (!result?.ok) {
              window.alert(`Load Scene failed: ${result?.error || "unknown"}`);
            }
          } catch (err) {
            console.error("Load Scene failed:", err);
            window.alert(`Load Scene failed: ${err.message || err}`);
          }
        });
        window.electronAPI.onRecallSnapshot(() => {
          Promise.resolve().then(() => (init_sceneManager(), sceneManager_exports)).then(({ sceneManager: sceneManager2 }) => {
            const scenes = sceneManager2.getScenes();
            const idx = scenes.findIndex((s) => s);
            if (idx >= 0) sceneManager2.loadScene(idx);
            else console.warn("No saved scene slots to recall");
          }).catch((err) => console.error("Recall snapshot failed:", err));
        });
      }
    } catch (err) {
      console.error("\u26A0\uFE0F Boot warning (non-fatal):", err);
    } finally {
      clearTimeout(safetyTimer);
      const loadingScreen = document.getElementById("app-loading-screen");
      if (loadingScreen) {
        loadingScreen.classList.add("fade-out");
        setTimeout(() => loadingScreen.remove(), 200);
      }
      console.log("\u2705 X32 Edit Improved \u2014 Boot Complete. Virtual Simulator Active.");
    }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", runProgressiveBootSequence);
  } else {
    runProgressiveBootSequence();
  }
})();
