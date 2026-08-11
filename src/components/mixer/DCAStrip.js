import { mixerState } from '../../core/mixerState.js';

export class DCAStripComponent {
    constructor(dcaId) {
        this.dcaId = dcaId;
        this.container = null;
        this.unsubscribe = null;
    }

    mount(containerEl) {
        this.container = containerEl;
        this.render();
        this.unsubscribe = mixerState.subscribe(() => this.update());
        this.update();
    }

    unmount() {
        if (this.unsubscribe) this.unsubscribe();
        if (this.container) this.container.innerHTML = '';
    }

    render() {
        this.container.innerHTML = `
            <div class="dca-strip glass-panel" style="width: 80px; display: flex; flex-direction: column; align-items: center; padding: 10px 5px; height: 100%;">
                <div class="dca-name" style="font-size: 12px; font-weight: bold; margin-bottom: 6px;">DCA ${this.dcaId}</div>
                <button class="dca-spill-btn strip-btn" style="width: 100%; margin-bottom: 6px; font-weight: 800; background: var(--accent-orange); color:#000;">SPILL</button>
                <div class="dca-assigned" style="font-size: 10px; color: #aaa; text-align: center; height: 24px; overflow: hidden; margin-bottom: 10px;"></div>
                <button class="dca-mute strip-btn" style="width: 100%; margin-bottom: 12px;">MUTE</button>
                <input type="range" class="dca-fader" min="-100" max="10" value="0" style="writing-mode: bt-lr; -webkit-appearance: slider-vertical; height: 160px; width: 30px;">
                <div class="dca-fader-val" style="font-size: 11px; margin-top: 6px; font-family: var(--font-mono);">0.0</div>
            </div>
        `;

        this.container.querySelector('.dca-spill-btn').addEventListener('click', () => {
            mixerState.setDcaSpill(this.dcaId);
        });

        this.container.querySelector('.dca-mute').addEventListener('click', () => {
            const state = mixerState.getState();
            const current = state[`dca${this.dcaId}_mute`] || false;
            mixerState.updateState({ [`dca${this.dcaId}_mute`]: !current });
        });

        this.container.querySelector('.dca-fader').addEventListener('input', (e) => {
            mixerState.updateState({ [`dca${this.dcaId}_fader`]: parseFloat(e.target.value) });
        });
    }

    update() {
        const state = mixerState.getState();
        
        const mute = state[`dca${this.dcaId}_mute`] || false;
        const fader = state[`dca${this.dcaId}_fader`] !== undefined ? state[`dca${this.dcaId}_fader`] : 0;
        const name = state[`dca${this.dcaId}_name`] || `DCA ${this.dcaId}`;
        const assigned = state[`dca${this.dcaId}_assigned`] || []; // Array of channel numbers

        const muteBtn = this.container.querySelector('.dca-mute');
        muteBtn.style.background = mute ? 'red' : '#444';
        
        this.container.querySelector('.dca-fader').value = fader;
        this.container.querySelector('.dca-fader-val').textContent = fader.toFixed(1);
        this.container.querySelector('.dca-name').textContent = name;
        this.container.querySelector('.dca-assigned').textContent = assigned.join(', ');
    }
}
