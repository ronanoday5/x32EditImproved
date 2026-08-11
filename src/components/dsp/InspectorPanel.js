/* ==========================================================================
   COMPLETE INSPECTOR PANEL — WIRES ALL DSP SUBVIEWS
   With Channel Summary & Complete Insert Signal Chain on HOME tab
   and dedicated SCENES tab
   ========================================================================== */

import { mixerState, faderToDb } from '../../core/mixerState.js';
import { EQVisualizerComponent } from './EQVisualizer.js';
import { GateCompEditorComponent } from './GateCompEditor.js';
import { PreampEditorComponent } from './PreampEditor.js';
import { InsertEditorComponent } from './InsertEditor.js';

export class InspectorPanelComponent {
  constructor(containerEl) {
    this.container = containerEl;
    this.activeTab = 'home'; // Default to Home view with Insert Signal Chain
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
    const ch = mixerState.getSelectedChannelObj ? mixerState.getSelectedChannelObj() : (mixerState.state.channels && mixerState.state.channels[0]) || { id: 1, name: 'Ch 1' };
    const chNumStr = typeof ch.id === 'number' ? String(ch.id).padStart(2, '0') : String(ch.id).replace(/\D/g, '').padStart(2, '0');

    this.container.innerHTML = `
      <div class="inspector-nav-row" style="display:flex; align-items:center; justify-content:space-between; padding:8px 12px; background:var(--bg-surface-2); border-bottom:1px solid var(--border-subtle);">
        <div class="pill-tab-group" style="display:flex; gap:6px;">
          <button class="pill-tab-btn ${this.activeTab === 'home' ? 'active' : ''}" data-tab="home" style="padding:4px 12px; font-size:11px; font-weight:700;">🏠 HOME</button>
          <button class="pill-tab-btn ${this.activeTab === 'eq' ? 'active' : ''}" data-tab="eq" style="padding:4px 12px; font-size:11px; font-weight:700;">📈 EQ</button>
          <button class="pill-tab-btn ${this.activeTab === 'preamp' ? 'active' : ''}" data-tab="preamp" style="padding:4px 12px; font-size:11px; font-weight:700;">🎚 PREAMP</button>
          <button class="pill-tab-btn ${this.activeTab === 'dyn' ? 'active' : ''}" data-tab="dyn" style="padding:4px 12px; font-size:11px; font-weight:700;">⚡ GATE / COMP</button>
          <button class="pill-tab-btn ${this.activeTab === 'insert' ? 'active' : ''}" data-tab="insert" style="padding:4px 12px; font-size:11px; font-weight:700;">🔌 INSERT</button>
          <button class="pill-tab-btn ${this.activeTab === 'scenes' ? 'active' : ''}" data-tab="scenes" style="padding:4px 12px; font-size:11px; font-weight:700; border-color:var(--accent-orange);">🎬 SCENES</button>
        </div>
        <div style="font-size:11px; font-weight:700; color:var(--text-muted); font-family:var(--font-mono);">
          SELECTED: <span id="insp-ch-title" style="color:var(--accent-orange); font-weight:800;">CH${chNumStr} [${ch.name || 'Channel'}]</span>
        </div>
      </div>
      <div id="inspector-main-view" style="flex:1; overflow:hidden; display:flex; min-height:0; background:var(--bg-surface-1);"></div>
    `;

    this._renderTab();

    this.container.querySelectorAll('.pill-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.activeTab = btn.dataset.tab;
        this.container.querySelectorAll('.pill-tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this._renderTab();
      });
    });
  }

  _renderTab() {
    if (this.activeSubComp) { this.activeSubComp.unmount?.(); this.activeSubComp = null; }
    const viewEl = this.container.querySelector('#inspector-main-view');
    if (!viewEl) return;
    viewEl.innerHTML = '';

    if (this.activeTab === 'home') {
      this._renderHomeView(viewEl);
    } else if (this.activeTab === 'eq') {
      const wrapper = document.createElement('div');
      wrapper.style.cssText = 'flex:1; display:flex; flex-direction:column; height:100%; gap:4px; min-height:0;';
      viewEl.appendChild(wrapper);
      this.activeSubComp = new EQVisualizerComponent(wrapper);
      this.activeSubComp.mount();
    } else if (this.activeTab === 'preamp') {
      const wrapper = document.createElement('div');
      wrapper.style.cssText = 'flex:1; overflow-y:auto; height:100%;';
      viewEl.appendChild(wrapper);
      this.activeSubComp = new PreampEditorComponent(wrapper);
      this.activeSubComp.mount();
    } else if (this.activeTab === 'dyn') {
      const wrapper = document.createElement('div');
      wrapper.style.cssText = 'flex:1; height:100%; display:flex;';
      viewEl.appendChild(wrapper);
      this.activeSubComp = new GateCompEditorComponent(wrapper);
      this.activeSubComp.mount();
    } else if (this.activeTab === 'insert') {
      const wrapper = document.createElement('div');
      wrapper.style.cssText = 'flex:1; height:100%; display:flex;';
      viewEl.appendChild(wrapper);
      this.activeSubComp = new InsertEditorComponent(wrapper);
      this.activeSubComp.mount();
    } else if (this.activeTab === 'scenes') {
      this._renderScenesView(viewEl);
    }
  }

  _renderHomeView(el) {
    const ch = mixerState.getSelectedChannelObj ? mixerState.getSelectedChannelObj() : (mixerState.state.channels && mixerState.state.channels[0]) || { id: 1, name: 'Ch 1' };
    const preamp = ch.preamp || { gain: 0, phantom: false, invert: false, hpfOn: true, hpfFreq: 80 };
    const gate = ch.gate || { on: false, thresh: -40 };
    const comp = ch.comp || { on: true, thresh: -18, ratio: 3.5, model: 'VCA' };
    const insert = ch.insert || { on: true, pos: 'POST', slot: 1, type: 'FX 1: Vintage Room' };
    const eq = ch.eq || { on: true };

    el.innerHTML = `
      <div style="display:flex; flex-direction:column; width:100%; height:100%; padding:14px; gap:14px; overflow-y:auto;">
        
        <!-- Top Channel Status Bar -->
        <div class="glass-panel" style="display:flex; align-items:center; justify-content:space-between; padding:10px 16px; background:rgba(0,0,0,0.3); border:1px solid var(--border-subtle); border-radius:6px;">
          <div style="display:flex; align-items:center; gap:12px;">
            <div style="width:14px; height:14px; border-radius:3px; background:${ch.colorHex || 'var(--accent-orange)'};"></div>
            <span style="font-size:16px; font-weight:800; color:#fff; font-family:var(--font-mono);">${ch.name || 'Channel'}</span>
            <span style="font-size:11px; color:var(--text-muted); font-family:var(--font-mono);">[Source: ${ch.source || 'LOCAL 1'}]</span>
          </div>

          <div style="display:flex; gap:10px; font-size:11px; font-family:var(--font-mono);">
            <span style="color:${preamp.phantom ? '#ef4444' : 'var(--text-muted)'}; font-weight:700;">+48V: ${preamp.phantom ? 'ON' : 'OFF'}</span>
            <span style="color:${preamp.invert ? '#f59e0b' : 'var(--text-muted)'}; font-weight:700;">Ø: ${preamp.invert ? 'ON' : 'OFF'}</span>
            <span style="color:${preamp.hpfOn ? '#10b981' : 'var(--text-muted)'}; font-weight:700;">HPF: ${preamp.hpfOn ? preamp.hpfFreq + 'Hz' : 'OFF'}</span>
            <span style="color:${ch.mute ? '#ef4444' : '#10b981'}; font-weight:700;">MUTE: ${ch.mute ? 'MUTED' : 'UNMUTED'}</span>
          </div>
        </div>

        <!-- FULL INSERT SIGNAL CHAIN DIAGRAM -->
        <div class="glass-panel" style="padding:16px; background:rgba(0,0,0,0.4); border:1px solid var(--accent-cyan); border-radius:8px; display:flex; flex-direction:column; gap:12px;">
          <div style="display:flex; align-items:center; justify-content:space-between; border-bottom:1px solid rgba(255,255,255,0.1); padding-bottom:8px;">
            <span style="font-size:12px; font-weight:800; color:var(--accent-cyan); font-family:var(--font-mono); letter-spacing:0.5px;">🔗 CHANNEL PROCESSOR & INSERT SIGNAL CHAIN</span>
            <span style="font-size:10px; color:var(--text-muted); font-family:var(--font-mono);">FLOW: LEFT → RIGHT</span>
          </div>

          <!-- Interactive Signal Blocks Row -->
          <div style="display:grid; grid-template-columns: repeat(6, 1fr); gap:10px; position:relative;">
            
            <!-- Block 1: PREAMP / HPF (Module 6 Gain Split) -->
            <div style="background:rgba(255,255,255,0.03); padding:10px; border-radius:6px; border:1px solid rgba(255,255,255,0.1); text-align:center;">
              <span style="font-size:10px; font-weight:700; color:var(--accent-orange); display:block;">1. PREAMP / HPF</span>
              <span style="font-size:14px; font-weight:900; color:#fff; display:block; margin:2px 0;">${Math.round((preamp.gain || 0.4) * 60)}dB</span>
              <span style="font-size:9px; color:var(--text-muted); display:block; margin-bottom:4px;">HPF: ${preamp.hpfFreq || 80}Hz</span>
              <button class="strip-btn trim-toggle-btn" style="padding:2px 6px; font-size:8px; font-weight:800; border-radius:3px; background:${mixerState.state.trimMode ? 'var(--accent-purple)' : 'transparent'}; color:${mixerState.state.trimMode ? '#fff' : 'var(--text-muted)'};">
                ${mixerState.state.trimMode ? '✂️ DIGI TRIM' : '🎛 GAIN'}
              </button>
            </div>

            <!-- Block 2: NOISE GATE -->
            <div style="background:${gate.on ? 'rgba(16,185,129,0.1)' : 'rgba(255,255,255,0.03)'}; padding:10px; border-radius:6px; border:1px solid ${gate.on ? '#10b981' : 'rgba(255,255,255,0.1)'}; text-align:center;">
              <span style="font-size:10px; font-weight:700; color:var(--accent-cyan); display:block;">2. NOISE GATE</span>
              <span style="font-size:12px; font-weight:800; color:${gate.on ? '#10b981' : 'var(--text-muted)'}; display:block; margin:4px 0;">${gate.on ? 'ACTIVE' : 'BYPASS'}</span>
              <span style="font-size:9px; color:var(--text-muted);">Thresh: ${gate.thresh || -40}dB</span>
            </div>

            <!-- Block 3: 4-BAND EQ -->
            <div style="background:${eq.on ? 'rgba(245,158,11,0.1)' : 'rgba(255,255,255,0.03)'}; padding:10px; border-radius:6px; border:1px solid ${eq.on ? '#f59e0b' : 'rgba(255,255,255,0.1)'}; text-align:center;">
              <span style="font-size:10px; font-weight:700; color:var(--accent-yellow); display:block;">3. 4-BAND EQ</span>
              <span style="font-size:12px; font-weight:800; color:${eq.on ? '#f59e0b' : 'var(--text-muted)'}; display:block; margin:4px 0;">${eq.on ? 'PEQ IN' : 'BYPASS'}</span>
              <span style="font-size:9px; color:var(--text-muted);">4 Bands Active</span>
            </div>

            <!-- Block 4: COMPRESSOR -->
            <div style="background:${comp.on ? 'rgba(236,72,153,0.1)' : 'rgba(255,255,255,0.03)'}; padding:10px; border-radius:6px; border:1px solid ${comp.on ? '#ec4899' : 'rgba(255,255,255,0.1)'}; text-align:center;">
              <span style="font-size:10px; font-weight:700; color:var(--accent-magenta); display:block;">4. COMPRESSOR</span>
              <span style="font-size:12px; font-weight:800; color:${comp.on ? '#ec4899' : 'var(--text-muted)'}; display:block; margin:4px 0;">${comp.on ? 'COMP IN' : 'BYPASS'}</span>
              <span style="font-size:9px; color:var(--text-muted);">Ratio: ${comp.ratio || 3.5}:1</span>
            </div>

            <!-- Block 5: INSERT POINT (PRIMARY TARGET) -->
            <div style="background:${insert.on ? 'rgba(59,130,246,0.15)' : 'rgba(255,255,255,0.03)'}; padding:10px; border-radius:6px; border:2px solid ${insert.on ? 'var(--accent-blue)' : 'rgba(255,255,255,0.2)'}; text-align:center; box-shadow:${insert.on ? '0 0 10px rgba(59,130,246,0.4)' : 'none'};">
              <span style="font-size:10px; font-weight:800; color:var(--accent-blue); display:block;">🔌 INSERT POINT</span>
              <span style="font-size:12px; font-weight:900; color:${insert.on ? '#60a5fa' : 'var(--text-muted)'}; display:block; margin:4px 0;">${insert.on ? 'INSERTED' : 'BYPASS'}</span>
              <span style="font-size:9px; color:#fff; font-weight:700;">Slot ${insert.slot || 1} (${insert.pos || 'POST'})</span>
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
            <button class="strip-btn toggle-insert-btn ${insert.on ? 'active' : ''}" style="padding:8px 16px; font-size:11px; font-weight:800;">
              ${insert.on ? '🔌 INSERT ACTIVE' : '🔌 INSERT BYPASSED'}
            </button>

            <div style="display:flex; align-items:center; gap:8px; font-size:11px; font-family:var(--font-mono);">
              <span style="color:var(--text-muted);">POSITION:</span>
              <button class="strip-btn insert-pos-btn ${insert.pos === 'PRE' ? 'active' : ''}" data-pos="PRE" style="padding:4px 10px; font-size:10px;">PRE-EQ/DYN</button>
              <button class="strip-btn insert-pos-btn ${insert.pos === 'POST' ? 'active' : ''}" data-pos="POST" style="padding:4px 10px; font-size:10px;">POST-EQ/DYN</button>
            </div>
          </div>

          <div style="display:flex; align-items:center; gap:10px; font-size:11px; font-family:var(--font-mono);">
            <span style="color:var(--accent-cyan); font-weight:700;">ASSIGNED FX SLOT:</span>
            <select class="insert-slot-select" style="padding:4px 10px; background:#111; color:#fff; border:1px solid var(--border-subtle); border-radius:4px; font-size:11px;">
              ${Array.from({ length: 8 }, (_, i) => `
                <option value="${i + 1}" ${insert.slot === i + 1 ? 'selected' : ''}>
                  FX Slot ${i + 1} (${['Vocal Hall', 'Snare Plate', 'Tap Delay', 'Chorus', 'Compressor', 'Graphic EQ', 'DeEsser', 'Exciter'][i]})
                </option>
              `).join('')}
            </select>
          </div>
        </div>

      </div>
    `;

    // Event Listeners for Insert Quick Controls
    const toggleBtn = el.querySelector('.toggle-insert-btn');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        ch.insert = ch.insert || {};
        ch.insert.on = !ch.insert.on;
        mixerState.notify();
        this._renderHomeView(el);
      });
    }

    const posBtns = el.querySelectorAll('.insert-pos-btn');
    posBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        ch.insert = ch.insert || {};
        ch.insert.pos = btn.dataset.pos;
        mixerState.notify();
        this._renderHomeView(el);
      });
    });

    const slotSelect = el.querySelector('.insert-slot-select');
    if (slotSelect) {
      slotSelect.addEventListener('change', (e) => {
        ch.insert = ch.insert || {};
        ch.insert.slot = parseInt(e.target.value, 10);
        mixerState.notify();
        this._renderHomeView(el);
      });
    }
  }

  _renderScenesView(el) {
    let scenes = [];
    try {
      const raw = localStorage.getItem('x32_scenes');
      if (raw) scenes = JSON.parse(raw);
    } catch (e) {
      scenes = [];
    }
    const defaultRows = [
      { id: 10, name: 'MRCC Setup', type: 'X32 Import Data', status: 'Online' },
      { id: 20, name: 'Soundcheck', type: 'X32 Import Scene', status: 'Online' },
      { id: 40, name: 'Show Start', type: 'X32 Import Scene', status: 'Online' },
      { id: 50, name: 'Intermission', type: 'X32 Import Scene', status: 'Online' },
      { id: 60, name: 'Act 2', type: 'X32 Import Scene', status: 'Online', active: true },
      { id: 70, name: 'Keys Bass 1', type: 'Snapshots', status: 'Online' },
      { id: 80, name: 'Keys Bass 2', type: 'Snapshots', status: 'Online' },
    ].concat(scenes);

    el.innerHTML = `
      <div class="scene-table-container" style="flex:1; overflow-y:auto; padding:14px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
          <h3 style="margin:0; font-size:14px; font-weight:800; color:var(--accent-orange); font-family:var(--font-mono);">🎬 SCENE & SNAPSHOT MANAGEMENT</h3>
          <span style="font-size:11px; color:var(--text-muted); font-family:var(--font-mono);">100 Scene Slots Available</span>
        </div>
        <table class="scene-table" style="width:100%; border-collapse:collapse; text-align:left; font-size:12px;">
          <thead>
            <tr style="background:rgba(0,0,0,0.4); border-bottom:1px solid var(--border-subtle); color:var(--text-muted); font-family:var(--font-mono); font-size:10px;">
              <th style="padding:8px 12px; width:48px">#</th>
              <th style="padding:8px 12px;">NAME</th>
              <th style="padding:8px 12px;">TYPE</th>
              <th style="padding:8px 12px;">STATUS</th>
              <th style="padding:8px 12px; text-align:center">ROUTING</th>
              <th style="padding:8px 12px; text-align:center">OUTPUT PATCH</th>
              <th style="padding:8px 12px; text-align:center">PREAMP</th>
              <th style="padding:8px 12px; text-align:center">CONFIG</th>
              <th style="padding:8px 12px; width:80px; text-align:right">ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            ${defaultRows.map(s => `
              <tr class="${s.active ? 'selected' : ''}" data-scene-id="${s.id}" style="border-bottom:1px solid rgba(255,255,255,0.04); background:${s.active ? 'rgba(245,158,11,0.15)' : 'transparent'};">
                <td style="padding:8px 12px; font-family:var(--font-mono); font-weight:800; color:var(--accent-orange);">${s.id}</td>
                <td style="padding:8px 12px; font-weight:700; color:#fff;">${s.name}</td>
                <td style="padding:8px 12px; color:var(--text-muted); font-size:11px;">${s.type || '—'}</td>
                <td style="padding:8px 12px;"><span style="color:${s.active ? '#10b981' : 'var(--text-muted)'}">● ${s.status}</span></td>
                <td style="padding:8px 12px; text-align:center">✓</td>
                <td style="padding:8px 12px; text-align:center">✓</td>
                <td style="padding:8px 12px; text-align:center">✓</td>
                <td style="padding:8px 12px; text-align:center">✓</td>
                <td style="padding:8px 12px; text-align:right">
                  <button class="strip-btn active" style="font-size:9px; padding:3px 8px" data-load="${s.id}">RECALL</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    el.querySelectorAll('[data-scene-id]').forEach(row => {
      row.addEventListener('click', (e) => {
        if (e.target.closest('[data-load]')) return;
        el.querySelectorAll('tr').forEach(r => r.classList.remove('selected'));
        row.classList.add('selected');
      });
    });
  }

  _onStateChange() {
    const chTitle = this.container.querySelector('#insp-ch-title');
    if (chTitle) {
      const ch = mixerState.getSelectedChannelObj ? mixerState.getSelectedChannelObj() : (mixerState.state.channels && mixerState.state.channels[0]) || { id: 1, name: 'Ch 1' };
      const chNumStr = typeof ch.id === 'number' ? String(ch.id).padStart(2, '0') : String(ch.id).replace(/\D/g, '').padStart(2, '0');
      chTitle.textContent = `CH${chNumStr} [${ch.name || 'Channel'}]`;
    }

    if (this.activeTab === 'home') {
      const viewEl = this.container.querySelector('#inspector-main-view');
      if (viewEl && !this.activeSubComp) {
        this._renderHomeView(viewEl);
      }
    }
  }

  update() { this._onStateChange(); }
}
