/* ==========================================================================
   FOOTER BAR COMPONENT
   ========================================================================== */

import { mixerState } from '../../core/mixerState.js';

export class FooterBarComponent {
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
          `).join('')}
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
    const mgBtns = this.container.querySelectorAll('.mute-grp-btn');
    mgBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.mgIdx, 10);
        mixerState.toggleMuteGroup(idx);
      });
    });
  }

  startClock() {
    this.clockInterval = setInterval(() => {
      const clockEl = this.container.querySelector('#clock-display');
      if (clockEl) {
        clockEl.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      }
    }, 1000);
  }

  update() {
    const state = mixerState.state;
    const mgBtns = this.container.querySelectorAll('.mute-grp-btn');
    mgBtns.forEach((btn) => {
      const idx = parseInt(btn.dataset.mgIdx, 10);
      if (state.muteGroups && state.muteGroups[idx]) btn.classList.add('active');
      else btn.classList.remove('active');
    });
  }
}
