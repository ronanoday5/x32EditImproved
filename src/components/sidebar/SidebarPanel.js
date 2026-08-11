/* ==========================================================================
   COMPLETE SIDEBAR PANEL — NAVIGATION + MASTER METERS + MASTER FADER
   ========================================================================== */

import { mixerState, faderToDb } from '../../core/mixerState.js';

// Navigation items with emojis matching reference screenshots
const NAV_ITEMS = [
  { key: 'home',     icon: '🏠', label: 'HOME' },
  { key: 'scenes',   icon: '🎬', label: 'SCENES' },
  { key: 'meters',   icon: '📊', label: 'METERS' },
  { key: 'routing',  icon: '🔀', label: 'ROUTING' },
  { key: 'setup',    icon: '⚙️', label: 'SETUP' },
  { key: 'library',  icon: '📁', label: 'LIBRARY' },
  { key: 'effects',  icon: '🎛', label: 'EFFECTS' },
  { key: 'monitor',  icon: '🎧', label: 'MONITOR' },
  { key: 'recorder', icon: '⏺', label: 'RECORDER' },
  { key: 'mute_grp', icon: '🔇', label: 'MUTE GRP' },
  { key: 'utility',  icon: '🔑', label: 'UTILITY' },
];

export class SidebarPanelComponent {
  constructor(containerEl, onNavChange) {
    this.container = containerEl;
    this.onNavChange = onNavChange;
    this.unsubscribe = null;
    this.activeNav = 'home';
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
        ${NAV_ITEMS.map(item => `
          <button class="sidebar-nav-btn ${item.key === this.activeNav ? 'active' : ''}" data-nav="${item.key}">
            <span class="sidebar-nav-icon">${item.icon}</span>
            <span>${item.label}</span>
            <span style="font-size:9px; color:var(--text-dim); margin-left:auto">›</span>
          </button>
        `).join('')}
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
              const cls = i >= 18 ? 'red' : i >= 14 ? 'yellow' : 'green';
              return `<div class="meter-segment ${cls}"></div>`;
            }).join('')}
          </div>

          <!-- R Meter Bar -->
          <div class="master-meter-bar" id="master-r-bar">
            ${Array.from({ length: 20 }, (_, i) => {
              const cls = i >= 18 ? 'red' : i >= 14 ? 'yellow' : 'green';
              return `<div class="meter-segment ${cls}"></div>`;
            }).join('')}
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
    const navBtns = this.container.querySelectorAll('.sidebar-nav-btn');
    navBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        this.activeNav = btn.dataset.nav;
        navBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        if (this.onNavChange) this.onNavChange(this.activeNav);
      });
    });

    const masterFader = this.container.querySelector('#master-fader');
    const masterDb = this.container.querySelector('#master-db');
    masterFader.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value);
      mixerState.state.mainSt.fader = val;
      masterDb.textContent = faderToDb(val);
      mixerState.notify();
    });
  }

  updateState() {
    // Only updates state-dependent UI if needed
  }

  updateMeters() {
    const state = mixerState.state;

    const updateBar = (barId, peak) => {
      const segs = this.container.querySelectorAll(`#${barId} .meter-segment`);
      const litCount = Math.round(peak * 20);
      segs.forEach((seg, i) => {
        if (i < litCount) seg.classList.add('lit');
        else seg.classList.remove('lit');
      });
    };

    updateBar('master-l-bar', state.mainSt.meters.peakL || 0);
    updateBar('master-r-bar', state.mainSt.meters.peakR || 0);

    const peakEl = this.container.querySelector('#peak-indicator');
    const maxPeak = Math.max(state.mainSt.meters.peakL || 0, state.mainSt.meters.peakR || 0);
    if (peakEl) {
      peakEl.style.color = maxPeak > 0.95 ? 'var(--accent-red)' : 'var(--text-dim)';
      peakEl.textContent = maxPeak > 0.95 ? '⚠ CLIP' : 'PEAK';
    }
  }

  update() {
    this.updateState();
    this.updateMeters();
  }
}
