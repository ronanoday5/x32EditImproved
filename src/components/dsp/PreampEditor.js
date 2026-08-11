import { mixerState } from '../../core/mixerState.js';

export class PreampEditorComponent {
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
        if (this.container) this.container.innerHTML = '';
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
                    <button class="phase-btn strip-btn" style="flex: 1;">Ø</button>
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

        this.container.querySelector('.gain-slider').addEventListener('input', (e) => {
            const ch = mixerState.getSelectedChannelObj();
            if(ch.preamp) mixerState.updateChannel(ch.id, { preamp: { ...ch.preamp, gain: parseFloat(e.target.value) } });
        });

        this.container.querySelector('.phantom-btn').addEventListener('click', () => {
            const ch = mixerState.getSelectedChannelObj();
            if(ch.preamp) mixerState.updateChannel(ch.id, { preamp: { ...ch.preamp, phantom: !ch.preamp.phantom } });
        });

        this.container.querySelector('.phase-btn').addEventListener('click', () => {
            const ch = mixerState.getSelectedChannelObj();
            if(ch.preamp) mixerState.updateChannel(ch.id, { preamp: { ...ch.preamp, invert: !ch.preamp.invert } });
        });

        this.container.querySelector('.hpf-toggle').addEventListener('change', (e) => {
            const ch = mixerState.getSelectedChannelObj();
            if(ch.preamp) mixerState.updateChannel(ch.id, { preamp: { ...ch.preamp, hpfOn: e.target.checked } });
        });

        this.container.querySelector('.hpf-slider').addEventListener('input', (e) => {
            const ch = mixerState.getSelectedChannelObj();
            if(ch.preamp) mixerState.updateChannel(ch.id, { preamp: { ...ch.preamp, hpfFreq: parseFloat(e.target.value) } });
        });

        this.container.querySelector('.hpf-slope').addEventListener('change', (e) => {
            const ch = mixerState.getSelectedChannelObj();
            if(ch.preamp) mixerState.updateChannel(ch.id, { preamp: { ...ch.preamp, hpSlope: parseInt(e.target.value, 10) } });
        });

        this.container.querySelector('.delay-slider').addEventListener('input', (e) => {
            const ch = mixerState.getSelectedChannelObj();
            if(ch.preamp) mixerState.updateChannel(ch.id, { preamp: { ...ch.preamp, delayMs: parseFloat(e.target.value) } });
        });
    }

    update() {
        const ch = mixerState.getSelectedChannelObj();
        if (!ch || !ch.preamp) return;
        const p = ch.preamp;

        const gainDb = Math.round(p.gain * 72 - 12);
        this.container.querySelector('.gain-slider').value = p.gain;
        this.container.querySelector('.gain-val').textContent = gainDb;
        
        const phantomBtn = this.container.querySelector('.phantom-btn');
        if (p.phantom) {
            phantomBtn.style.background = 'red';
            phantomBtn.style.color = 'white';
        } else {
            phantomBtn.style.background = '';
            phantomBtn.style.color = '';
        }

        const phaseBtn = this.container.querySelector('.phase-btn');
        if (p.invert) {
            phaseBtn.style.background = '#ffd700';
            phaseBtn.style.color = 'black';
        } else {
            phaseBtn.style.background = '';
            phaseBtn.style.color = '';
        }

        this.container.querySelector('.hpf-toggle').checked = p.hpfOn;
        this.container.querySelector('.hpf-slider').value = p.hpfFreq;
        this.container.querySelector('.hpf-val').textContent = p.hpfFreq;
        this.container.querySelector('.hpf-slope').value = p.hpSlope || 24;

        this.container.querySelector('.delay-slider').value = p.delayMs;
        this.container.querySelector('.delay-val').textContent = p.delayMs;
    }
}
