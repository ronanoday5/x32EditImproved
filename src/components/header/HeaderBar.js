/* ==========================================================================
   HEADER BAR COMPONENT (REF MOCKUP STYLE)
   ========================================================================== */

import { mixerState } from '../../core/mixerState.js';

export class HeaderBarComponent {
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
          ⚠️ SOLO ACTIVE [CLEAR ALL]
        </button>

        <!-- GANG Multi-Selection Active Badge (Module 8) -->
        <div id="header-gang-badge" style="display:none; padding:4px 10px; font-size:10px; font-weight:900; background:var(--accent-purple); color:#fff; border-radius:4px; font-family:var(--font-mono);">
          🔗 GANG ACTIVE (<span id="gang-count">0</span> CH)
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
    const soloBtn = this.container.querySelector('#header-solo-clear-btn');
    if (soloBtn) {
      soloBtn.addEventListener('click', () => mixerState.clearAllSolos());
    }

    const statusBtn = this.container.querySelector('#status-mode-btn');
    statusBtn.addEventListener('click', () => {
      const current = mixerState.state.connectionMode;
      const next = current === 'virtual' ? 'hardware' : 'virtual';
      mixerState.state.connectionMode = next;
      mixerState.notify();
    });
  }

  update() {
    const state = mixerState.state;
    const isSolo = mixerState.isAnySoloActive();
    const soloBtn = this.container.querySelector('#header-solo-clear-btn');
    if (soloBtn) soloBtn.style.display = isSolo ? 'inline-block' : 'none';

    const gangBadge = this.container.querySelector('#header-gang-badge');
    const gangCountEl = this.container.querySelector('#gang-count');
    const gangCount = mixerState.gangSelectedIds?.size || 0;
    if (gangBadge) gangBadge.style.display = gangCount > 0 ? 'inline-block' : 'none';
    if (gangCountEl) gangCountEl.textContent = gangCount;

    const statusTextEl = this.container.querySelector('#status-mode-text');
    if (statusTextEl) {
      if (state.connected) {
        statusTextEl.textContent = state.connectionMode === 'hardware' ? `Device: X32 Hardware [${state.mixerIp}]` : 'Device: X32 Compact [Connected]';
      } else {
        statusTextEl.textContent = 'Status: Offline';
      }
    }
  }

  startClock() {
    this.clockInterval = setInterval(() => {
      const clockEl = this.container.querySelector('#header-clock-text');
      if (clockEl) {
        clockEl.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
      }
    }, 1000);
  }
}
