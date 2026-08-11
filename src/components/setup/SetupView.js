/* ==========================================================================
   SETUP VIEW COMPONENT
   Full X32 Console Setup, Preamps/Stageboxes (Local + 2x S32), Network, Card, Preferences
   ========================================================================== */

import { mixerState } from '../../core/mixerState.js';

export class SetupViewComponent {
  constructor(containerEl) {
    this.container = containerEl;
    this.unsubscribe = null;
    this.activeTab = 'preamps'; // 'console', 'preamps', 'network', 'card', 'preferences'
    this.preampBank = 'local';  // 'local' (0-31), 'aes50a' (32-63, S32 #1), 'aes50b' (64-95, S32 #2)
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
            <span style="font-size:20px;">⚙️</span>
            <h3 style="margin:0; font-size:16px; font-weight:700; color:var(--text-main); font-family:var(--font-mono); letter-spacing:0.5px;">CONSOLE SETUP & PREAMPS</h3>
          </div>

          <div class="setup-tabs" style="display:flex; gap:8px; margin-left:auto;">
            <button class="strip-btn setup-tab-btn ${this.activeTab === 'console' ? 'active' : ''}" data-tab="console" style="padding:6px 14px; font-size:11px; font-weight:700;">CONSOLE & CLOCK</button>
            <button class="strip-btn setup-tab-btn ${this.activeTab === 'preamps' ? 'active' : ''}" data-tab="preamps" style="padding:6px 14px; font-size:11px; font-weight:700;">PREAMPS / STAGEBOXES</button>
            <button class="strip-btn setup-tab-btn ${this.activeTab === 'network' ? 'active' : ''}" data-tab="network" style="padding:6px 14px; font-size:11px; font-weight:700;">NETWORK & OSC</button>
            <button class="strip-btn setup-tab-btn ${this.activeTab === 'card' ? 'active' : ''}" data-tab="card" style="padding:6px 14px; font-size:11px; font-weight:700;">EXPANSION CARD</button>
            <button class="strip-btn setup-tab-btn ${this.activeTab === 'preferences' ? 'active' : ''}" data-tab="preferences" style="padding:6px 14px; font-size:11px; font-weight:700;">GUI & PREFERENCES</button>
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
      case 'console':
        return this.renderConsoleTab();
      case 'preamps':
        return this.renderPreampsTab();
      case 'network':
        return this.renderNetworkTab();
      case 'card':
        return this.renderCardTab();
      case 'preferences':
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
                <button class="strip-btn sample-rate-btn ${setup.sampleRate === 44100 ? 'active' : ''}" data-rate="44100" style="flex:1; padding:8px;">44.1 kHz</button>
                <button class="strip-btn sample-rate-btn ${setup.sampleRate !== 44100 ? 'active' : ''}" data-rate="48000" style="flex:1; padding:8px;">48.0 kHz</button>
              </div>
            </div>

            <div>
              <label style="font-size:11px; color:var(--text-muted); display:block; margin-bottom:6px;">CLOCK SOURCE</label>
              <select class="setup-select clock-source-select" style="width:100%; padding:8px; background:#111; color:#fff; border:1px solid var(--border-subtle); border-radius:4px;">
                <option value="INTERNAL" ${setup.clockSource === 'INTERNAL' ? 'selected' : ''}>Internal Clock</option>
                <option value="AES50A" ${setup.clockSource === 'AES50A' ? 'selected' : ''}>AES50 Port A (Stagebox 1)</option>
                <option value="AES50B" ${setup.clockSource === 'AES50B' ? 'selected' : ''}>AES50 Port B (Stagebox 2)</option>
                <option value="CARD" ${setup.clockSource === 'CARD' ? 'selected' : ''}>Expansion Card Sync</option>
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
              <input type="text" class="console-name-input" value="${setup.consoleName || 'BEHRINGER X32'}" style="width:100%; padding:8px; background:#111; color:#fff; border:1px solid var(--border-subtle); border-radius:4px; font-family:var(--font-mono);">
            </div>

            <div style="display:flex; align-items:center; justify-content:space-between; padding:8px 0; border-top:1px solid var(--border-subtle);">
              <div>
                <span style="font-size:12px; display:block; color:#fff;">HA Gain Split</span>
                <span style="font-size:10px; color:var(--text-muted);">Separate digital trim from analog gain control</span>
              </div>
              <input type="checkbox" class="ha-split-toggle" ${setup.haGainSplit ? 'checked' : ''} style="transform:scale(1.2);">
            </div>

            <div style="display:flex; align-items:center; justify-content:space-between; padding:8px 0; border-top:1px solid var(--border-subtle);">
              <div>
                <span style="font-size:12px; display:block; color:#fff;">Lock Preamps (HA Lock)</span>
                <span style="font-size:10px; color:var(--text-muted);">Prevent accidental analog preamp gain changes</span>
              </div>
              <input type="checkbox" class="ha-lock-toggle" ${setup.haLock ? 'checked' : ''} style="transform:scale(1.2);">
            </div>
          </div>
        </div>
      </div>
    `;
  }

  renderPreampsTab() {
    const headamps = mixerState.state.headamps || [];
    
    // Bank offsets: Local = 0..31, AES50-A = 32..63, AES50-B = 64..95
    let offset = 0;
    let bankTitle = 'LOCAL CONSOLE PREAMPS (1-32)';
    let channelPrefix = 'IN';
    if (this.preampBank === 'aes50a') {
      offset = 32;
      bankTitle = 'AES50-A PREAMPS (1-32)';
      channelPrefix = 'AES-A';
    } else if (this.preampBank === 'aes50b') {
      offset = 64;
      bankTitle = 'AES50-B PREAMPS (1-32)';
      channelPrefix = 'AES-B';
    }

    return `
      <div style="display:flex; flex-direction:column; gap:12px;">
        <!-- Bank Selector Toolbar -->
        <div style="display:flex; align-items:center; justify-content:space-between; background:rgba(0,0,0,0.3); padding:8px 12px; border-radius:6px; border:1px solid var(--border-subtle);">
          <span style="font-size:12px; font-weight:700; color:var(--accent-orange); font-family:var(--font-mono);">${bankTitle}</span>
          
          <div style="display:flex; gap:8px;">
            <button class="strip-btn bank-select-btn ${this.preampBank === 'local' ? 'active' : ''}" data-bank="local" style="padding:6px 14px; font-size:11px;">LOCAL PREAMPS (1-32)</button>
            <button class="strip-btn bank-select-btn ${this.preampBank === 'aes50a' ? 'active' : ''}" data-bank="aes50a" style="padding:6px 14px; font-size:11px;">AES50-A (1-32)</button>
            <button class="strip-btn bank-select-btn ${this.preampBank === 'aes50b' ? 'active' : ''}" data-bank="aes50b" style="padding:6px 14px; font-size:11px;">AES50-B (1-32)</button>
          </div>
        </div>

        <!-- 32 Preamp Channels Grid -->
        <div style="display:grid; grid-template-columns: repeat(auto-fill, minmax(135px, 1fr)); gap:10px;">
          ${Array.from({ length: 32 }, (_, i) => {
            const haIdx = offset + i;
            const ha = headamps[haIdx] || { gain: 0, phantom: false, invert: false };
            const chNum = i + 1;
            const gainVal = typeof ha.gain === 'number' ? ha.gain : 0;
            const gainDb = (gainVal * 72 - 12).toFixed(1); // -12dB to +60dB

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
                  <button class="strip-btn ha-phantom-btn ${ha.phantom ? 'active' : ''}" data-ha-idx="${haIdx}" style="flex:1; padding:4px; font-size:9px; font-weight:800; border-color:${ha.phantom ? '#ff3333' : ''}; color:${ha.phantom ? '#ff3333' : ''}">+48V</button>
                  <button class="strip-btn ha-invert-btn ${ha.invert ? 'active' : ''}" data-ha-idx="${haIdx}" style="flex:1; padding:4px; font-size:9px; font-weight:800;">Ø</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }


  renderNetworkTab() {
    const state = mixerState.state;
    const ip = state.mixerIp || '192.168.1.15';
    const mode = state.connectionMode || 'virtual';

    return `
      <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap:16px;">
        <div class="glass-panel" style="padding:16px; border-radius:8px; background:rgba(0,0,0,0.2);">
          <h4 style="margin:0 0 12px 0; color:var(--accent-blue); font-size:13px; font-family:var(--font-mono);">ETHERNET & OSC INTERFACE</h4>
          
          <div style="display:flex; flex-direction:column; gap:12px;">
            <div>
              <label style="font-size:11px; color:var(--text-muted); display:block; margin-bottom:6px;">CONNECTION MODE</label>
              <div style="display:flex; gap:8px;">
                <button class="strip-btn mode-toggle-btn ${mode === 'virtual' ? 'active' : ''}" data-mode="virtual" style="flex:1; padding:8px;">Virtual Simulator</button>
                <button class="strip-btn mode-toggle-btn ${mode === 'hardware' ? 'active' : ''}" data-mode="hardware" style="flex:1; padding:8px;">Physical Hardware</button>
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
    // Tab switching
    const tabBtns = this.container.querySelectorAll('.setup-tab-btn');
    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        this.activeTab = btn.dataset.tab;
        this.render();
      });
    });

    // Preamp Bank switching (Local vs S32 #1 vs S32 #2)
    const bankBtns = this.container.querySelectorAll('.bank-select-btn');
    bankBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        this.preampBank = btn.dataset.bank;
        const contentEl = this.container.querySelector('#setup-tab-content');
        if (contentEl) contentEl.innerHTML = this.renderTabContent();
        this.bindEvents();
      });
    });

    // Headamp Gain sliders
    const gainSliders = this.container.querySelectorAll('.ha-gain-slider');
    gainSliders.forEach(slider => {
      slider.addEventListener('input', (e) => {
        const haIdx = parseInt(e.target.dataset.haIdx, 10);
        const val = parseFloat(e.target.value);
        if (!mixerState.state.headamps) mixerState.state.headamps = [];
        if (!mixerState.state.headamps[haIdx]) mixerState.state.headamps[haIdx] = { gain: 0, phantom: false, invert: false };
        mixerState.state.headamps[haIdx].gain = val;
        mixerState.notify();
      });
    });

    // Headamp Phantom +48V toggles
    const phantomBtns = this.container.querySelectorAll('.ha-phantom-btn');
    phantomBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        const haIdx = parseInt(e.target.dataset.haIdx, 10);
        if (!mixerState.state.headamps) mixerState.state.headamps = [];
        if (!mixerState.state.headamps[haIdx]) mixerState.state.headamps[haIdx] = { gain: 0, phantom: false, invert: false };
        mixerState.state.headamps[haIdx].phantom = !mixerState.state.headamps[haIdx].phantom;
        mixerState.notify();
      });
    });

    // Headamp Phase Invert (Ø) toggles
    const invertBtns = this.container.querySelectorAll('.ha-invert-btn');
    invertBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        const haIdx = parseInt(e.target.dataset.haIdx, 10);
        if (!mixerState.state.headamps) mixerState.state.headamps = [];
        if (!mixerState.state.headamps[haIdx]) mixerState.state.headamps[haIdx] = { gain: 0, phantom: false, invert: false };
        mixerState.state.headamps[haIdx].invert = !mixerState.state.headamps[haIdx].invert;
        mixerState.notify();
      });
    });

    // Sample Rate buttons (44.1k / 48k)
    const rateBtns = this.container.querySelectorAll('.sample-rate-btn');
    rateBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        if (!mixerState.state.setup) mixerState.state.setup = {};
        mixerState.state.setup.sampleRate = parseInt(e.target.dataset.rate, 10);
        mixerState.notify();
      });
    });

    // Clock Source select
    const clockSelect = this.container.querySelector('.clock-source-select');
    if (clockSelect) {
      clockSelect.addEventListener('change', (e) => {
        if (!mixerState.state.setup) mixerState.state.setup = {};
        mixerState.state.setup.clockSource = e.target.value;
        mixerState.notify();
      });
    }

    // Console Name input
    const nameInput = this.container.querySelector('.console-name-input');
    if (nameInput) {
      nameInput.addEventListener('input', (e) => {
        if (!mixerState.state.setup) mixerState.state.setup = {};
        mixerState.state.setup.consoleName = e.target.value;
      });
    }

    // HA Gain Split toggle
    const splitToggle = this.container.querySelector('.ha-split-toggle');
    if (splitToggle) {
      splitToggle.addEventListener('change', (e) => {
        if (!mixerState.state.setup) mixerState.state.setup = {};
        mixerState.state.setup.haGainSplit = e.target.checked;
        mixerState.notify();
      });
    }

    // HA Lock toggle
    const lockToggle = this.container.querySelector('.ha-lock-toggle');
    if (lockToggle) {
      lockToggle.addEventListener('change', (e) => {
        if (!mixerState.state.setup) mixerState.state.setup = {};
        mixerState.state.setup.haLock = e.target.checked;
        mixerState.notify();
      });
    }

    // Network IP input
    const ipInput = this.container.querySelector('.network-ip-input');
    if (ipInput) {
      ipInput.addEventListener('input', (e) => {
        mixerState.state.mixerIp = e.target.value;
      });
    }

    // Network connection mode toggles
    const modeBtns = this.container.querySelectorAll('.mode-toggle-btn');
    modeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        mixerState.state.connectionMode = btn.dataset.mode;
        mixerState.notify();
      });
    });

    // Connect & Apply button feedback
    const applyBtn = this.container.querySelector('.connect-apply-btn');
    if (applyBtn) {
      applyBtn.addEventListener('click', () => {
        applyBtn.textContent = 'CONNECTING & SYNCING...';
        applyBtn.style.background = 'var(--accent-orange)';
        setTimeout(() => {
          mixerState.state.connected = true;
          mixerState.notify();
          applyBtn.textContent = '✓ CONNECTED & SYNCED!';
          applyBtn.style.background = '#10b981';
          setTimeout(() => {
            applyBtn.textContent = 'CONNECT & SYNC CONSOLE';
            applyBtn.style.background = 'var(--accent-blue)';
          }, 2000);
        }, 600);
      });
    }
  }

  update() {
    // Refresh tab content when mixer state changes
    const contentEl = this.container.querySelector('#setup-tab-content');
    if (contentEl) {
      contentEl.innerHTML = this.renderTabContent();
      this.bindEvents();
    }
  }
}
