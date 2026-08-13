/* ==========================================================================
   COMPLETE CHANNEL STRIP COMPONENT
   ========================================================================== */

import { mixerState, faderToDb, dbToFader } from '../../core/mixerState.js';
import { escapeHtml } from '../../core/domSafe.js';

export class ChannelStripComponent {
  constructor(channelObj, containerEl, onOpenScribbleModal) {
    this.ch = channelObj;
    this.container = containerEl;
    this.onOpenScribbleModal = onOpenScribbleModal;
    this.el = null;
    this._gainDragY = null;
    this._gainDragStart = null;
  }

  render() {
    const el = document.createElement('div');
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
    const panAngle = Math.round(((panVal + 100) / 200) * 270 - 135);

    return `
      <div class="channel-header-title">
        ${(this.ch.type === 'ch') ? `CH${this.ch.num < 10 ? '0' + this.ch.num : this.ch.num}` :
          (this.ch.type === 'bus') ? `B${this.ch.num < 10 ? '0' + this.ch.num : this.ch.num}` :
          `DCA${this.ch.num}`}
      </div>

      <div class="rotary-knob-container" id="gain-knob-${this.ch.id}">
        <svg class="rotary-arc" width="46" height="46" viewBox="0 0 46 46">
          <circle cx="23" cy="23" r="20" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="3" stroke-dasharray="${2 * Math.PI * 20 * 0.75} ${2 * Math.PI * 20 * 0.25}" stroke-dashoffset="${2 * Math.PI * 20 * 0.125}" stroke-linecap="round"/>
          <circle cx="23" cy="23" r="20" fill="none" stroke="var(--accent-cyan)" stroke-width="3"
            stroke-dasharray="${2 * Math.PI * 20 * 0.75 * ((this.ch.preamp?.gain || 0.4))} ${2 * Math.PI * 20}"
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
        <button class="strip-btn sel-btn ${isSelected ? 'active' : ''}" data-action="sel">SEL</button>
        <button class="strip-btn mute-btn ${this.ch.mute ? 'active' : ''}" data-action="mute">MUTE</button>
        <button class="strip-btn solo-btn ${this.ch.solo ? 'active' : ''}" data-action="solo">SOLO</button>
      </div>

      <div class="fader-bay">
        <div class="meter-ladder" id="meter-${this.ch.id}">
          ${Array.from({length: 14}, (_, i) => {
            const cls = i >= 12 ? 'red' : i >= 9 ? 'yellow' : 'green';
            return `<div class="meter-segment ${cls}"></div>`;
          }).join('')}
        </div>

        <div class="fader-track-container">
          <input type="range" class="fader-range-vertical"
            min="0" max="1" step="0.005" value="${faderVal}"
            ${isSofActive ? 'style="accent-color:var(--accent-orange)"' : ''}>
          <input type="text" class="fader-db-readout" value="${faderToDb(faderVal)}" spellcheck="false" autocomplete="off">
        </div>
      </div>

      <div class="channel-scribble" id="scribble-${this.ch.id}"
        style="background-color:var(--color-strip-${(this.ch.color || 0) % 8}); color: ${(this.ch.color || 0) >= 8 ? '#000' : 'inherit'}">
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
    if (val === 0) return 'C';
    if (val < 0) return 'L' + Math.abs(val);
    return 'R' + val;
  }

  _updateRootClass() {
    if (!this.el) return;
    const isSelected = mixerState.state.selectedChannelId === this.ch.id;
    this.el.className = `channel-strip ${isSelected ? 'selected' : ''} ${this.ch.mute ? 'muted' : ''}`;
  }

  _bindEvents() {
    // Button row with Cmd/Ctrl + Click GANG Multi-Selection support
    this.el.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;
      if (action === 'sel') {
        if (e.metaKey || e.ctrlKey) {
          mixerState.toggleGangSelection(this.ch.id);
        } else {
          mixerState.setSelectedChannel(this.ch.id);
        }
      } else if (action === 'mute') {
        const nextMute = !this.ch.mute;
        if (mixerState.gangSelectedIds.has(this.ch.id) && mixerState.gangSelectedIds.size > 0) {
          mixerState.gangSelectedIds.forEach(id => {
            const targetCh = mixerState.state.channels.find(c => c.id === id);
            if (targetCh) targetCh.mute = nextMute;
          });
        } else {
          this.ch.mute = nextMute;
        }
        mixerState.notify();
      } else if (action === 'solo') {
        this.ch.solo = !this.ch.solo;
        mixerState.notify();
      }
    });

    // Scribble strip editor
    const scribble = this.el.querySelector(`#scribble-${this.ch.id}`);
    if (scribble && this.onOpenScribbleModal) {
      scribble.addEventListener('click', () => this.onOpenScribbleModal(this.ch));
    }

    // Fader with Parameter Lock (cleared on window pointerup/cancel so locks never stick)
    const faderSlider = this.el.querySelector('.fader-range-vertical');
    const dbInput = this.el.querySelector('.fader-db-readout');
    const addr = `/${this.ch.type || 'ch'}/${this.ch.num < 10 ? '0' + this.ch.num : this.ch.num}/mix/fader`;

    const unlockFader = () => mixerState.unlockParameter(addr);
    faderSlider?.addEventListener('pointerdown', () => mixerState.lockParameter(addr));
    window.addEventListener('pointerup', unlockFader);
    window.addEventListener('pointercancel', unlockFader);
    this._unlockFader = unlockFader;

    faderSlider?.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value);
      const state = mixerState.state;
      if (state.sofActive && this.ch.sends) {
        this.ch.sends[state.sofTargetBus - 1] = val;
      } else {
        if (mixerState.gangSelectedIds.has(this.ch.id) && mixerState.gangSelectedIds.size > 0) {
          mixerState.gangSelectedIds.forEach(id => {
            const targetCh = mixerState.state.channels.find(c => c.id === id);
            if (targetCh) targetCh.fader = val;
          });
        } else {
          this.ch.fader = val;
        }
      }
      if (dbInput && document.activeElement !== dbInput) dbInput.value = faderToDb(val);
      mixerState.notify();
    });

    // Interactive Numerical Text Entry (Numbers, minus, and decimal only)
    if (dbInput) {
      dbInput.addEventListener('focus', () => {
        const curDb = faderToDb(this._getFaderVal()).replace(' dB', '').replace(' ', '');
        dbInput.value = (curDb === '-∞') ? '-90' : curDb;
        dbInput.select();
      });

      // Strict Input Sanitization: Only numbers, minus sign, and decimals allowed
      dbInput.addEventListener('input', (e) => {
        e.target.value = e.target.value.replace(/[^0-9.-]/g, '');
      });

      const commitNumericalValue = () => {
        const raw = dbInput.value.replace(/[^0-9.-]/g, '');
        if (raw === '' || raw === '-') {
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
            mixerState.gangSelectedIds.forEach(id => {
              const targetCh = mixerState.state.channels.find(c => c.id === id);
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

      dbInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          commitNumericalValue();
          dbInput.blur();
        }
      });

      dbInput.addEventListener('blur', () => {
        commitNumericalValue();
      });
    }

    // Gain knob drag (dynamic listener attach/detach to prevent event pollution)
    const knob = this.el.querySelector(`#gain-knob-${this.ch.id}`);
    if (knob) {
      knob.addEventListener('mousedown', (e) => {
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
          window.removeEventListener('mousemove', moveHandler);
          window.removeEventListener('mouseup', upHandler);
        };

        window.addEventListener('mousemove', moveHandler);
        window.addEventListener('mouseup', upHandler);
      });
    }

    // Pan knob drag
    const panKnob = this.el.querySelector(`#pan-knob-${this.ch.id}`);
    if (panKnob) {
      panKnob.addEventListener('mousedown', (e) => {
        this._panDragY = e.clientY;
        this._panDragStart = this.ch.pan || 0;
        e.preventDefault();

        const moveHandler = (moveEv) => {
          if (this._panDragY === null) return;
          const delta = (this._panDragY - moveEv.clientY) / 2; // pixel to pan val
          let newPan = Math.round(this._panDragStart + delta);
          newPan = Math.max(-100, Math.min(100, newPan));
          if (this.ch.pan !== newPan) {
            mixerState.updateChannel(this.ch.id, { pan: newPan });
          }
        };

        const upHandler = () => {
          this._panDragY = null;
          window.removeEventListener('mousemove', moveHandler);
          window.removeEventListener('mouseup', upHandler);
        };

        window.addEventListener('mousemove', moveHandler);
        window.addEventListener('mouseup', upHandler);
      });
    }
  }

  updateMeters() {
    const segs = this.el?.querySelectorAll(`#meter-${this.ch.id} .meter-segment`);
    if (!segs || !segs.length) return;
    const peak = this.ch.meters?.peak || 0;
    const litCount = Math.round(peak * 14);
    segs.forEach((seg, i) => {
      if (i < litCount) seg.classList.add('lit');
      else seg.classList.remove('lit');
    });
  }

  destroy() {
    if (this._unlockFader) {
      window.removeEventListener('pointerup', this._unlockFader);
      window.removeEventListener('pointercancel', this._unlockFader);
      this._unlockFader();
      this._unlockFader = null;
    }
    this.el = null;
  }

  update() {
    if (!this.el) return;
    this._updateRootClass();

    // Scribble
    const scribble = this.el.querySelector(`#scribble-${this.ch.id}`);
    if (scribble) {
      scribble.style.backgroundColor = `var(--color-strip-${(this.ch.color || 0) % 8})`;
      scribble.style.color = (this.ch.color || 0) >= 8 ? '#000' : '';
      scribble.textContent = this.ch.name;
    }

    // Buttons
    const selBtn = this.el.querySelector('.sel-btn');
    if (selBtn) selBtn.classList.toggle('active', mixerState.state.selectedChannelId === this.ch.id);
    const muteBtn = this.el.querySelector('.mute-btn');
    if (muteBtn) muteBtn.classList.toggle('active', !!this.ch.mute);
    const soloBtn = this.el.querySelector('.solo-btn');
    if (soloBtn) soloBtn.classList.toggle('active', !!this.ch.solo);

    const faderSlider = this.el.querySelector('.fader-range-vertical');
    const dbInput = this.el.querySelector('.fader-db-readout');
    const curVal = this._getFaderVal();
    const addr = `/ch/${this.ch.num < 10 ? '0' + this.ch.num : this.ch.num}/mix/fader`;
    if (faderSlider && !mixerState.isLocked(addr) && document.activeElement !== faderSlider) {
      faderSlider.value = curVal;
    }
    if (dbInput && document.activeElement !== dbInput) {
      dbInput.value = faderToDb(curVal);
    }

    // Gain dial indicator
    const indicator = this.el.querySelector('.rotary-dial-indicator');
    if (indicator) {
      const gainAngle = Math.round((this.ch.preamp?.gain || 0.4) * 270 - 135);
      indicator.style.transform = `rotate(${gainAngle}deg)`;
    }

    // Pan dial indicator and label
    const panIndicator = this.el.querySelector('.pan-indicator');
    const panLabel = this.el.querySelector('.pan-label');
    const panKnobArc = this.el.querySelector(`#pan-knob-${this.ch.id} svg circle:nth-child(2)`);
    if (panIndicator && panLabel) {
      const panVal = this.ch.pan || 0;
      const panAngle = Math.round(((panVal + 100) / 200) * 270 - 135);
      panIndicator.style.transform = `rotate(${panAngle}deg)`;
      panLabel.textContent = this._formatPan(panVal);
      if (panKnobArc) {
        panKnobArc.setAttribute('stroke-dasharray', `${2 * Math.PI * 20 * 0.75 * ((panVal + 100) / 200)} ${2 * Math.PI * 20}`);
      }
    }

    this.updateMeters();
  }
}
