/* ==========================================================================
   FADER BANK COMPONENT — 16-CH BANKS WITH MASTER STRIP
   ========================================================================== */

import { mixerState } from '../../core/mixerState.js';
import { ChannelStripComponent } from './ChannelStrip.js';

export class FaderBankComponent {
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
          <button class="bank-btn" data-bank="ch1-16">CH 01–16</button>
          <button class="bank-btn" data-bank="ch17-32">CH 17–32</button>
          <button class="bank-btn" data-bank="ch1-32" style="border-color:var(--accent-orange); font-weight:800;">CH 01–32 (ALL)</button>
          <button class="bank-btn" data-bank="busses">MIX BUSSES</button>
          <button class="bank-btn" data-bank="dca">DCA GROUPS</button>
        </div>
        <span id="bank-label" style="font-size:11px; font-weight:700; color:var(--text-muted); font-family:var(--font-mono)">INPUT CHANNELS 01–16</span>
      </div>

      <div class="channel-strips-scroll-container" id="strips-container"></div>
    `;

    this.container.querySelector('#bank-btns').addEventListener('click', (e) => {
      const btn = e.target.closest('.bank-btn');
      if (btn) mixerState.setBank(btn.dataset.bank);
    });

    this._renderStrips();
    this._updateBankButtons();
  }

  _getChannels() {
    const { state } = mixerState;
    if (state.spillDcaId) {
      // Filter channels linked to this DCA
      return state.channels.filter(ch => (ch.dcaGroup === state.spillDcaId || ch.num <= 8));
    }
    switch (state.selectedBank) {
      case 'ch1-16':  return state.channels.slice(0, 16);
      case 'ch17-32': return state.channels.slice(16, 32);
      case 'ch1-32':  return state.channels;
      case 'busses':  return state.busses;
      case 'dca':     return state.dcas;
      default:        return state.channels.slice(0, 16);
    }
  }

  _renderStrips() {
    const el = this.container.querySelector('#strips-container');
    this.stripComps.forEach((c) => c.destroy?.());
    el.innerHTML = '';
    this.stripComps = [];

    const fragment = document.createDocumentFragment();
    this._getChannels().forEach(ch => {
      const comp = new ChannelStripComponent(ch, el, this.onOpenScribbleModal);
      fragment.appendChild(comp.render());
      this.stripComps.push(comp);
    });
    el.appendChild(fragment);
  }

  _updateBankButtons() {
    const state = mixerState.state;
    this.container.querySelectorAll('.bank-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.bank === state.selectedBank);
    });
    const labelMap = {
      'ch1-16': 'INPUT CHANNELS 01–16',
      'ch17-32': 'INPUT CHANNELS 17–32',
      'busses': 'MIX BUSSES 01–16',
      'dca': 'DCA GROUPS 1–8',
    };
    const labelEl = this.container.querySelector('#bank-label');
    if (labelEl) labelEl.textContent = labelMap[state.selectedBank] || '';
  }

  updateMetersOnly() {
    this.stripComps.forEach(c => c.updateMeters());
  }

  update() {
    const prevBank = this._currentBank;
    const newBank = mixerState.state.selectedBank;
    this._updateBankButtons();

    if (prevBank !== newBank) {
      this._currentBank = newBank;
      this._renderStrips();
    } else {
      this.stripComps.forEach(c => c.update());
    }
  }
}
