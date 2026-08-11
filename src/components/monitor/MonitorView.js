import { mixerState } from '../../core/mixerState.js';

export class MonitorViewComponent {
    constructor(containerEl) {
        this.container = containerEl || null;
        this.unsubscribe = null;
        this.latchA = false;
        this.latchB = false;
    }

    mount(containerEl) {
        if (containerEl) this.container = containerEl;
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
            <div class="monitor-view-wrapper" style="display: flex; flex-wrap: wrap; gap: 20px; padding: 20px; height: 100%; color: var(--text-main); overflow-y: auto;">
                
                <!-- Monitor Section -->
                <div class="glass-panel" style="flex: 1; min-width: 320px; border-radius: 12px; padding: 20px; display: flex; flex-direction: column; gap: 20px;">
                    <div style="border-bottom: 1px solid var(--border-subtle); padding-bottom: 10px;">
                        <h3 style="margin: 0; font-size: 14px; font-weight: 800; color: var(--accent-orange); letter-spacing: 1px; text-transform: uppercase;">Monitor / Solo</h3>
                    </div>
                    
                    <div style="display: flex; gap: 30px; flex: 1;">
                        <!-- Fader for Monitor Level -->
                        <div class="fader-track-container" style="height: 220px; align-items: center; justify-content: space-between; background: var(--bg-surface-2); padding: 15px; border-radius: 8px; border: 1px solid var(--border-subtle); position: relative; overflow: hidden;">
                            <span class="knob-label">LEVEL</span>
                            <div style="flex: 1; display: flex; align-items: center; justify-content: center; padding: 10px 0; height: 140px; max-height: 140px; overflow: hidden; position: relative;">
                                <input type="range" class="mon-level fader-range-vertical" min="-100" max="10" value="0" style="height: 130px; max-height: 130px;">
                            </div>
                            <div class="fader-db-readout"><span class="mon-level-val">0</span> dB</div>
                        </div>
                        
                        <!-- Source & Controls -->
                        <div style="flex: 1; display: flex; flex-direction: column; gap: 20px;">
                            <div>
                                <span class="form-label">Monitor Source</span>
                                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 5px;">
                                    <button class="strip-btn mon-src-btn" data-src="LR">Main L/R</button>
                                    <button class="strip-btn mon-src-btn" data-src="AuxIn">Aux In</button>
                                    <button class="strip-btn mon-src-btn" data-src="USB">USB 1/2</button>
                                    <button class="strip-btn mon-src-btn" data-src="Bus12">Bus 1/2</button>
                                </div>
                            </div>
                            
                            <div>
                                <span class="form-label">Options</span>
                                <div style="display: flex; gap: 10px; margin-top: 5px;">
                                    <button class="strip-btn mon-mono" style="height: 40px; font-size: 12px;">MONO</button>
                                    <button class="strip-btn mon-dim" style="height: 40px; font-size: 12px;">DIM</button>
                                </div>
                            </div>

                            <div style="background: rgba(0,0,0,0.3); padding: 15px; border-radius: 8px; border: 1px solid var(--border-subtle); margin-top: auto;">
                                <span class="form-label" style="color: var(--accent-amber);">Solo Source Active</span>
                                <div class="mon-solo-source" style="font-family: var(--font-mono); font-size: 16px; font-weight: bold; color: var(--accent-amber); margin-top: 5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">None</div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Talkback Section -->
                <div class="glass-panel" style="flex: 1; min-width: 320px; border-radius: 12px; padding: 20px; display: flex; flex-direction: column; gap: 20px;">
                    <div style="border-bottom: 1px solid var(--border-subtle); padding-bottom: 10px; display: flex; justify-content: space-between; align-items: center;">
                        <h3 style="margin: 0; font-size: 14px; font-weight: 800; color: var(--accent-cyan); letter-spacing: 1px; text-transform: uppercase;">Talkback</h3>
                        <button class="strip-btn tb-48v" style="width: auto; padding: 4px 12px; border-radius: 12px;">+48V</button>
                    </div>
                    
                    <div style="display: flex; gap: 20px; align-items: flex-start;">
                        <!-- Talkback Level (Knob) -->
                        <div style="background: var(--bg-surface-2); padding: 15px; border-radius: 8px; border: 1px solid var(--border-subtle); display: flex; flex-direction: column; align-items: center; gap: 10px; width: 100px;">
                            <span class="knob-label">TB LEVEL</span>
                            
                            <div style="position: relative; width: 60px; height: 60px; display: flex; justify-content: center; align-items: center;">
                                <div class="rotary-dial" style="width: 50px; height: 50px; pointer-events: none;">
                                    <div class="rotary-dial-indicator tb-rotary-indicator" style="height: 18px; transform-origin: 50% 21px;"></div>
                                </div>
                                <input type="range" class="tb-level fader-range-vertical" min="-60" max="10" value="0" style="position: absolute; width: 60px; height: 60px; opacity: 0; cursor: ns-resize; z-index: 2;">
                            </div>

                            <div class="fader-db-readout"><span class="tb-level-val">0</span> dB</div>
                        </div>
                        
                        <div style="flex: 1; display: flex; flex-direction: column; gap: 15px;">
                            <!-- Talk A -->
                            <div style="background: var(--bg-surface-2); padding: 15px; border-radius: 8px; border: 1px solid var(--border-subtle);">
                                <div style="display: flex; justify-content: space-between; margin-bottom: 10px; align-items: center;">
                                    <button class="strip-btn tb-a" style="height: 40px; width: 100px; font-size: 14px; font-weight: 800;">TALK A</button>
                                    <label style="display: flex; align-items: center; gap: 5px; font-size: 10px; font-weight: bold; color: var(--text-muted); cursor: pointer;">
                                        <input type="checkbox" class="tb-latch-a" style="accent-color: var(--accent-cyan);"> LATCH
                                    </label>
                                </div>
                                <span class="form-label">Destinations</span>
                                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 5px; margin-top: 5px;">
                                    <button class="strip-btn tb-dest-btn" data-tb="a" data-dest="LR">Main L/R</button>
                                    <button class="strip-btn tb-dest-btn" data-tb="a" data-dest="Mix1-4">Mix 1-4</button>
                                    <button class="strip-btn tb-dest-btn" data-tb="a" data-dest="Mix5-8">Mix 5-8</button>
                                </div>
                            </div>

                            <!-- Talk B -->
                            <div style="background: var(--bg-surface-2); padding: 15px; border-radius: 8px; border: 1px solid var(--border-subtle);">
                                <div style="display: flex; justify-content: space-between; margin-bottom: 10px; align-items: center;">
                                    <button class="strip-btn tb-b" style="height: 40px; width: 100px; font-size: 14px; font-weight: 800;">TALK B</button>
                                    <label style="display: flex; align-items: center; gap: 5px; font-size: 10px; font-weight: bold; color: var(--text-muted); cursor: pointer;">
                                        <input type="checkbox" class="tb-latch-b" style="accent-color: var(--accent-cyan);"> LATCH
                                    </label>
                                </div>
                                <span class="form-label">Destinations</span>
                                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 5px; margin-top: 5px;">
                                    <button class="strip-btn tb-dest-btn" data-tb="b" data-dest="LR">Main L/R</button>
                                    <button class="strip-btn tb-dest-btn" data-tb="b" data-dest="Mix1-4">Mix 1-4</button>
                                    <button class="strip-btn tb-dest-btn" data-tb="b" data-dest="Mix5-8">Mix 5-8</button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        this.container.querySelector('.mon-level').addEventListener('input', (e) => {
            mixerState.updateState({ mon_level: parseFloat(e.target.value) });
        });

        this.container.querySelector('.mon-mono').addEventListener('click', () => {
            const state = mixerState.getState();
            mixerState.updateState({ mon_mono: !state.mon_mono });
        });

        this.container.querySelector('.mon-dim').addEventListener('click', () => {
            const state = mixerState.getState();
            mixerState.updateState({ mon_dim: !state.mon_dim });
        });

        this.container.querySelectorAll('.mon-src-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const src = e.target.getAttribute('data-src');
                mixerState.updateState({ mon_source: src });
            });
        });

        // Talkback Latch Checkboxes
        this.container.querySelector('.tb-latch-a').addEventListener('change', (e) => {
            this.latchA = e.target.checked;
        });
        this.container.querySelector('.tb-latch-b').addEventListener('change', (e) => {
            this.latchB = e.target.checked;
        });

        // Talkback A Buttons
        const tbA = this.container.querySelector('.tb-a');
        const handleTbAOn = () => {
            if (this.latchA) {
                const state = mixerState.getState();
                mixerState.updateState({ tb_a: !state.tb_a });
            } else {
                mixerState.updateState({ tb_a: true });
            }
        };
        const handleTbAOff = () => {
            if (!this.latchA) {
                mixerState.updateState({ tb_a: false });
            }
        };
        tbA.addEventListener('mousedown', handleTbAOn);
        tbA.addEventListener('mouseup', handleTbAOff);
        tbA.addEventListener('mouseleave', handleTbAOff);

        // Talkback B Buttons
        const tbB = this.container.querySelector('.tb-b');
        const handleTbBOn = () => {
            if (this.latchB) {
                const state = mixerState.getState();
                mixerState.updateState({ tb_b: !state.tb_b });
            } else {
                mixerState.updateState({ tb_b: true });
            }
        };
        const handleTbBOff = () => {
            if (!this.latchB) {
                mixerState.updateState({ tb_b: false });
            }
        };
        tbB.addEventListener('mousedown', handleTbBOn);
        tbB.addEventListener('mouseup', handleTbBOff);
        tbB.addEventListener('mouseleave', handleTbBOff);

        // Talkback 48V
        this.container.querySelector('.tb-48v').addEventListener('click', () => {
            const state = mixerState.getState();
            mixerState.updateState({ tb_48v: !state.tb_48v });
        });

        // Talkback Level
        this.container.querySelector('.tb-level').addEventListener('input', (e) => {
            mixerState.updateState({ tb_level: parseFloat(e.target.value) });
        });

        // Talkback Destinations
        this.container.querySelectorAll('.tb-dest-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const tb = e.target.getAttribute('data-tb');
                const dest = e.target.getAttribute('data-dest');
                const state = mixerState.getState();
                const key = `tb_${tb}_dests`;
                let dests = state[key] || [];
                if (dests.includes(dest)) {
                    dests = dests.filter(d => d !== dest);
                } else {
                    dests = [...dests, dest];
                }
                mixerState.updateState({ [key]: dests });
            });
        });
    }

    update() {
        const state = mixerState.getState();

        // Monitor Level
        const monVal = state.mon_level !== undefined ? state.mon_level : 0;
        this.container.querySelector('.mon-level').value = monVal;
        this.container.querySelector('.mon-level-val').textContent = monVal > 0 ? `+${monVal}` : monVal;

        // Monitor Options
        const monoBtn = this.container.querySelector('.mon-mono');
        if (state.mon_mono) {
            monoBtn.style.background = 'var(--accent-green)';
            monoBtn.style.color = '#000';
            monoBtn.style.borderColor = 'var(--accent-green)';
            monoBtn.style.boxShadow = '0 0 8px rgba(34,197,94,0.4)';
        } else {
            monoBtn.style.background = '';
            monoBtn.style.color = '';
            monoBtn.style.borderColor = '';
            monoBtn.style.boxShadow = '';
        }

        const dimBtn = this.container.querySelector('.mon-dim');
        if (state.mon_dim) {
            dimBtn.style.background = 'var(--accent-amber)';
            dimBtn.style.color = '#000';
            dimBtn.style.borderColor = 'var(--accent-amber)';
            dimBtn.style.boxShadow = '0 0 8px rgba(234,179,8,0.4)';
        } else {
            dimBtn.style.background = '';
            dimBtn.style.color = '';
            dimBtn.style.borderColor = '';
            dimBtn.style.boxShadow = '';
        }

        // Monitor Source
        this.container.querySelectorAll('.mon-src-btn').forEach(btn => {
            if (btn.getAttribute('data-src') === state.mon_source) {
                btn.style.background = 'var(--accent-cyan)';
                btn.style.color = '#000';
                btn.style.borderColor = 'var(--accent-cyan)';
                btn.style.boxShadow = '0 0 8px var(--accent-cyan-glow)';
            } else {
                btn.style.background = '';
                btn.style.color = '';
                btn.style.borderColor = '';
                btn.style.boxShadow = '';
            }
        });

        // Solo Source
        this.container.querySelector('.mon-solo-source').textContent = state.solo_source || 'None';

        // Talkback A / B active states
        const tbABtn = this.container.querySelector('.tb-a');
        if (state.tb_a) {
            tbABtn.style.background = 'var(--accent-red)';
            tbABtn.style.color = '#fff';
            tbABtn.style.borderColor = 'var(--accent-red)';
            tbABtn.style.boxShadow = '0 0 10px rgba(239,68,68,0.6)';
        } else {
            tbABtn.style.background = '';
            tbABtn.style.color = '';
            tbABtn.style.borderColor = '';
            tbABtn.style.boxShadow = '';
        }

        const tbBBtn = this.container.querySelector('.tb-b');
        if (state.tb_b) {
            tbBBtn.style.background = 'var(--accent-red)';
            tbBBtn.style.color = '#fff';
            tbBBtn.style.borderColor = 'var(--accent-red)';
            tbBBtn.style.boxShadow = '0 0 10px rgba(239,68,68,0.6)';
        } else {
            tbBBtn.style.background = '';
            tbBBtn.style.color = '';
            tbBBtn.style.borderColor = '';
            tbBBtn.style.boxShadow = '';
        }

        const tb48Btn = this.container.querySelector('.tb-48v');
        if (state.tb_48v) {
            tb48Btn.style.background = 'var(--accent-red)';
            tb48Btn.style.color = '#fff';
            tb48Btn.style.borderColor = 'var(--accent-red)';
            tb48Btn.style.boxShadow = '0 0 8px rgba(239,68,68,0.5)';
        } else {
            tb48Btn.style.background = '';
            tb48Btn.style.color = '';
            tb48Btn.style.borderColor = '';
            tb48Btn.style.boxShadow = '';
        }

        // Talkback Level & Knob Rotation
        const tbVal = state.tb_level !== undefined ? state.tb_level : 0;
        this.container.querySelector('.tb-level').value = tbVal;
        this.container.querySelector('.tb-level-val').textContent = tbVal > 0 ? `+${tbVal}` : tbVal;
        
        const minTb = -60;
        const maxTb = 10;
        const rotation = ((tbVal - minTb) / (maxTb - minTb)) * 270 - 135;
        const indicator = this.container.querySelector('.tb-rotary-indicator');
        if (indicator) {
            indicator.style.transform = `rotate(${rotation}deg)`;
        }

        // Talkback Destinations
        this.container.querySelectorAll('.tb-dest-btn').forEach(btn => {
            const tb = btn.getAttribute('data-tb');
            const dest = btn.getAttribute('data-dest');
            const dests = state[`tb_${tb}_dests`] || [];
            if (dests.includes(dest)) {
                btn.style.background = 'var(--accent-purple)';
                btn.style.color = '#fff';
                btn.style.borderColor = 'var(--accent-purple)';
                btn.style.boxShadow = '0 0 8px var(--accent-purple-glow)';
            } else {
                btn.style.background = '';
                btn.style.color = '';
                btn.style.borderColor = '';
                btn.style.boxShadow = '';
            }
        });
    }
}
