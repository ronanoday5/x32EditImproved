/* ==========================================================================
   SOF CONTROLLER COMPONENT (COMPLETE)
   ========================================================================== */

import { mixerState } from '../../core/mixerState.js';

export class SOFControllerComponent {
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
        <button id="btn-sof-exit" class="action-btn danger" style="display:none">✕ EXIT SOF → MAIN LR</button>
      </div>

      <div class="sof-bus-selectors" id="sof-bus-container"></div>
    `;

    this._renderBusButtons();
    this._bindEvents();
  }

  _renderBusButtons() {
    const busContainer = this.container.querySelector('#sof-bus-container');
    const state = mixerState.state;
    busContainer.innerHTML = state.busses.map((bus) => {
      const isActive = state.sofActive && state.sofTargetBus === bus.num;
      return `<button class="sof-bus-btn ${isActive ? 'active' : ''}" data-bus-num="${bus.num}" title="${bus.name}">
        B${bus.num}: ${bus.name.length > 9 ? bus.name.slice(0,9) + '…' : bus.name}
      </button>`;
    }).join('');
  }

  _bindEvents() {
    this.container.addEventListener('click', (e) => {
      const btn = e.target.closest('.sof-bus-btn');
      if (btn) {
        const num = parseInt(btn.dataset.busNum, 10);
        if (mixerState.state.sofActive && mixerState.state.sofTargetBus === num) {
          mixerState.setSofActive(false);
        } else {
          mixerState.setSofActive(true, num);
        }
      }
    });

    const exitBtn = this.container.querySelector('#btn-sof-exit');
    exitBtn.addEventListener('click', () => mixerState.setSofActive(false));
  }

  update() {
    const state = mixerState.state;

    if (state.sofActive) {
      this.container.classList.add('sof-active');
    } else {
      this.container.classList.remove('sof-active');
    }

    const badgeText = this.container.querySelector('#sof-badge-text');
    const exitBtn = this.container.querySelector('#btn-sof-exit');
    const activeBus = state.busses.find(b => b.num === state.sofTargetBus);

    if (state.sofActive && activeBus) {
      badgeText.textContent = `SOF ACTIVE → BUS ${activeBus.num}: ${activeBus.name}`;
      if (exitBtn) exitBtn.style.display = 'inline-flex';
    } else {
      badgeText.textContent = 'SENDS ON FADER';
      if (exitBtn) exitBtn.style.display = 'none';
    }

    this._renderBusButtons();
  }
}
