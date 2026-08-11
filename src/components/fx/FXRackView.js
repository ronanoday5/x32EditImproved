import { mixerState } from '../../core/mixerState.js';

const FX_ALGORITHMS = [
    "Hall Reverb", "Chamber Reverb", "Room Reverb", "Rich Plate Reverb", "Plate Reverb", "Gated Reverb", 
    "Reverse Reverb", "Vintage Room", "Vintage Reverb", "Stereo Chorus", "Stereo Flanger", "Stereo Pitch Shifter", 
    "Dual Pitch Shifter", "Chorus+Chamber", "Flanger+Chamber", "Delay+Chamber", "Delay+Chorus", "Delay+Flanger", 
    "Modulation Delay", "Stereo Delay", "3-Tap Delay", "Rhythm Delay", "Stereo Graphic EQ", "Dual Graphic EQ", 
    "Stereo TruEQ", "Dual TruEQ", "Stereo Phaser", "Rotary Speaker", "Wave Designer", "Precision Limiter", 
    "Stereo Enhancer", "Dual Enhancer", "Stereo Exciter", "Dual Exciter", "Stereo Guitar Amp", "Dual Guitar Amp", 
    "Stereo Tube Stage", "Dual Tube Stage", "Stereo Imager", "Tremolo/Panner", "Mood Filter", "Stereo DeEsser", 
    "Dual DeEsser", "Stereo Xtec EQ1", "Dual Xtec EQ1", "Stereo Xtec EQ5", "Dual Xtec EQ5", "Stereo Fair Compressor", 
    "M/S Fair Compressor", "Dual Fair Compressor", "Stereo Leisure Compressor", "Dual Leisure Compressor", 
    "Stereo Ultimo Compressor", "Dual Ultimo Compressor", "Sound Maxer", "Edison EX1", "Suboctaver", 
    "Dimensional Chorus", "Stereo Combinator", "Dual Combinator"
];

const FX_TYPES = {
    reverb: { color: 'var(--accent-orange)', name: 'REVERB' },
    delay: { color: 'var(--accent-blue)', name: 'DELAY' },
    eq: { color: 'var(--accent-cyan)', name: 'EQUALIZER' },
    dynamics: { color: 'var(--accent-purple)', name: 'DYNAMICS' },
    generic: { color: 'var(--accent-green)', name: 'MULTI-FX' }
};

function getFXTypeInfo(algo) {
    if (!algo) return { type: 'reverb', ...FX_TYPES['reverb'] };
    const lowerAlgo = algo.toLowerCase();
    if (lowerAlgo.includes('eq')) return { type: 'eq', ...FX_TYPES['eq'] };
    if (lowerAlgo.includes('delay')) return { type: 'delay', ...FX_TYPES['delay'] };
    if (lowerAlgo.includes('compressor') || lowerAlgo.includes('limiter')) return { type: 'dynamics', ...FX_TYPES['dynamics'] };
    if (lowerAlgo.includes('reverb') || lowerAlgo.includes('room') || lowerAlgo.includes('plate')) return { type: 'reverb', ...FX_TYPES['reverb'] };
    return { type: 'generic', ...FX_TYPES['generic'] };
}

export class FXRackViewComponent {
    constructor(containerEl) {
        this.container = containerEl || null;
        this.unsubscribe = null;
        this.currentAlgos = Array(9).fill(null);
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

    renderKnob(slot, param, label, value, min, max, unit, step, accentColor) {
        return `
            <div style="display: flex; flex-direction: column; align-items: center; width: 65px; gap: 4px;">
                <div style="font-size: 9px; font-weight: 800; color: var(--text-dim); text-transform: uppercase; text-shadow: 0 1px 1px #000; letter-spacing: 0.5px; text-align: center;">${label}</div>
                <div class="fx-param-val" data-slot="${slot}" data-param="${param}" data-unit="${unit}" style="
                    font-family: var(--font-mono); font-size: 11px; color: ${accentColor}; 
                    background: #0a0b10; padding: 3px 6px; border-radius: 4px; 
                    border: 1px solid #2a2e3d; min-width: 55px; text-align: center;
                    box-shadow: inset 0 1px 3px rgba(0,0,0,0.8);
                ">${value}${unit}</div>
                <input type="range" class="fx-param-slider" data-slot="${slot}" data-param="${param}" min="${min}" max="${max}" step="${step}" value="${value}" style="
                    width: 100%; accent-color: ${accentColor}; cursor: pointer;
                ">
            </div>
        `;
    }

    renderSlot(i, state) {
        const on = state[`fx${i}_on`] || false;
        const algo = state[`fx${i}_algo`] || FX_ALGORITHMS[0];
        
        this.currentAlgos[i] = algo;
        
        const fxInfo = getFXTypeInfo(algo);
        const fxType = fxInfo.type;
        const accentColor = fxInfo.color;

        let controlsHtml = '';

        if (fxType === 'reverb') {
            const mix = state[`fx${i}_mix`] !== undefined ? state[`fx${i}_mix`] : 50;
            const predelay = state[`fx${i}_predelay`] !== undefined ? state[`fx${i}_predelay`] : 10;
            const decay = state[`fx${i}_decay`] !== undefined ? state[`fx${i}_decay`] : 2.5;

            controlsHtml = `
                <div class="fx-controls" style="display: flex; gap: 20px; align-items: center; justify-content: space-around; flex: 1;">
                    ${this.renderKnob(i, 'mix', 'Mix', mix, 0, 100, '%', 1, accentColor)}
                    ${this.renderKnob(i, 'predelay', 'PreDelay', predelay, 0, 200, 'ms', 1, accentColor)}
                    ${this.renderKnob(i, 'decay', 'Decay', decay, 0.1, 10, 's', 0.1, accentColor)}
                </div>
            `;
        } else if (fxType === 'delay') {
            const mix = state[`fx${i}_mix`] !== undefined ? state[`fx${i}_mix`] : 50;
            const time = state[`fx${i}_time`] !== undefined ? state[`fx${i}_time`] : 500;
            const feedback = state[`fx${i}_feedback`] !== undefined ? state[`fx${i}_feedback`] : 30;

            controlsHtml = `
                <div class="fx-controls" style="display: flex; gap: 20px; align-items: center; justify-content: space-around; flex: 1;">
                    ${this.renderKnob(i, 'mix', 'Mix', mix, 0, 100, '%', 1, accentColor)}
                    ${this.renderKnob(i, 'time', 'Time', time, 1, 3000, 'ms', 10, accentColor)}
                    ${this.renderKnob(i, 'feedback', 'Feedback', feedback, 0, 100, '%', 1, accentColor)}
                </div>
            `;
        } else if (fxType === 'eq') {
            let slidersHtml = '';
            const bands = [63, 160, 400, 1000, 2500, 6300, 16000];
            bands.forEach((band, idx) => {
                const val = state[`fx${i}_eq_${idx}`] !== undefined ? state[`fx${i}_eq_${idx}`] : 0;
                const displayVal = val > 0 ? '+' + val : val;
                slidersHtml += `
                    <div style="display: flex; flex-direction: column; align-items: center; width: 35px; gap: 4px;">
                        <div class="fx-param-val" data-slot="${i}" data-param="eq_${idx}" data-unit="dB" style="font-size: 9px; color: ${accentColor}; font-family: var(--font-mono);">${displayVal}dB</div>
                        <div style="height: 60px; display: flex; align-items: center;">
                            <input type="range" class="fx-param-slider" data-slot="${i}" data-param="eq_${idx}" min="-15" max="15" step="0.5" value="${val}" style="
                                writing-mode: vertical-lr; direction: rtl; -webkit-appearance: slider-vertical; 
                                width: 20px; height: 100%; accent-color: ${accentColor}; cursor: pointer;
                            ">
                        </div>
                        <div style="font-size: 9px; color: var(--text-dim); text-align: center; font-weight: 700;">${band >= 1000 ? band/1000+'k' : band}</div>
                    </div>
                `;
            });
            controlsHtml = `
                <div class="fx-controls eq-controls" style="display: flex; gap: 15px; align-items: center; justify-content: center; flex: 1; padding: 0 20px;">
                    ${slidersHtml}
                </div>
            `;
        } else if (fxType === 'dynamics') {
            const threshold = state[`fx${i}_threshold`] !== undefined ? state[`fx${i}_threshold`] : -20;
            const ratio = state[`fx${i}_ratio`] !== undefined ? state[`fx${i}_ratio`] : 4;
            const attack = state[`fx${i}_attack`] !== undefined ? state[`fx${i}_attack`] : 10;
            const release = state[`fx${i}_release`] !== undefined ? state[`fx${i}_release`] : 100;
            const gain = state[`fx${i}_gain`] !== undefined ? state[`fx${i}_gain`] : 0;

            controlsHtml = `
                <div class="fx-controls" style="display: flex; gap: 12px; align-items: center; justify-content: space-around; flex: 1;">
                    ${this.renderKnob(i, 'threshold', 'Thresh', threshold, -60, 0, 'dB', 1, accentColor)}
                    ${this.renderKnob(i, 'ratio', 'Ratio', ratio, 1, 20, ':1', 0.5, accentColor)}
                    ${this.renderKnob(i, 'attack', 'Attack', attack, 0, 100, 'ms', 1, accentColor)}
                    ${this.renderKnob(i, 'release', 'Release', release, 10, 1000, 'ms', 10, accentColor)}
                    ${this.renderKnob(i, 'gain', 'Makeup', gain, -24, 24, 'dB', 1, accentColor)}
                </div>
            `;
        } else {
            const param1 = state[`fx${i}_param1`] !== undefined ? state[`fx${i}_param1`] : 50;
            const param2 = state[`fx${i}_param2`] !== undefined ? state[`fx${i}_param2`] : 50;
            controlsHtml = `
                <div class="fx-controls" style="display: flex; gap: 20px; align-items: center; justify-content: space-around; flex: 1;">
                    ${this.renderKnob(i, 'param1', 'Parameter 1', param1, 0, 100, '%', 1, accentColor)}
                    ${this.renderKnob(i, 'param2', 'Parameter 2', param2, 0, 100, '%', 1, accentColor)}
                </div>
            `;
        }

        let options = FX_ALGORITHMS.map(a => `<option value="${a}" ${a === algo ? 'selected' : ''}>${a}</option>`).join('');

        return `
            <div class="fx-rack-unit" style="
                background: linear-gradient(180deg, #2a2d38 0%, #171922 100%);
                border: 1px solid #3d4252;
                border-top: 1px solid #4a5163;
                border-bottom: 2px solid #000;
                border-radius: 4px;
                box-shadow: 0 10px 25px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.1);
                padding: 10px;
                display: flex;
                align-items: center;
                gap: 15px;
                height: 110px;
                position: relative;
                overflow: hidden;
            ">
                <!-- Texture overlay for brushed metal effect -->
                <div style="position: absolute; top:0; left:0; right:0; bottom:0; background: url('data:image/svg+xml;utf8,<svg viewBox=\\"0 0 200 200\\" xmlns=\\"http://www.w3.org/2000/svg\\"><filter id=\\"noiseFilter\\"><feTurbulence type=\\"fractalNoise\\" baseFrequency=\\"0.85\\" numOctaves=\\"3\\" stitchTiles=\\"stitch\\"/></filter><rect width=\\"100%\\" height=\\"100%\\" filter=\\"url(%23noiseFilter)\\" opacity=\\"0.05\\"/></svg>'); pointer-events: none;"></div>

                <!-- Rack ears left -->
                <div style="position: absolute; left: 0; top: 0; bottom: 0; width: 24px; background: linear-gradient(90deg, #111, #222); border-right: 1px solid #333; display: flex; flex-direction: column; justify-content: space-evenly; align-items: center; box-shadow: 2px 0 5px rgba(0,0,0,0.5); z-index: 2;">
                    <div style="width: 12px; height: 8px; background: #050505; border-radius: 6px; box-shadow: inset 0 2px 4px rgba(0,0,0,0.8), 0 1px 0 rgba(255,255,255,0.1);"></div>
                    <div style="width: 12px; height: 8px; background: #050505; border-radius: 6px; box-shadow: inset 0 2px 4px rgba(0,0,0,0.8), 0 1px 0 rgba(255,255,255,0.1);"></div>
                </div>

                <!-- Main Content Container -->
                <div style="display: flex; width: 100%; margin-left: 26px; margin-right: 26px; z-index: 2; align-items: center;">
                    
                    <!-- Left panel (Power, Display, Selector) -->
                    <div style="display: flex; flex-direction: column; gap: 8px; width: 180px; flex-shrink: 0; background: rgba(0,0,0,0.25); padding: 10px; border-radius: 6px; border: 1px solid rgba(255,255,255,0.05);">
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <div style="font-family: var(--font-mono); font-size: 15px; font-weight: 900; color: #fff; text-shadow: 0 2px 4px rgba(0,0,0,0.8);">
                                FX <span style="color: ${accentColor};">${i}</span>
                            </div>
                            <div style="font-size: 8px; font-weight: 800; color: var(--text-dim); text-transform: uppercase; letter-spacing: 1px;">
                                ${fxInfo.name}
                            </div>
                        </div>

                        <select class="fx-algo-select" data-slot="${i}" style="
                            width: 100%; background: #0a0b10; color: #e5e7eb;
                            border: 1px solid #333; padding: 6px 8px; border-radius: 4px;
                            font-family: var(--font-sans); font-size: 11px; font-weight: 600; outline: none;
                            box-shadow: inset 0 1px 3px rgba(0,0,0,0.5); cursor: pointer;
                        ">
                            ${options}
                        </select>
                        
                        <div style="display: flex; align-items: center; gap: 8px; margin-top: 2px;">
                            <button class="fx-on-btn" data-slot="${i}" style="
                                flex: 1; height: 24px;
                                border-radius: 4px; border: 1px solid ${on ? accentColor : '#333'};
                                background: ${on ? accentColor : '#1a1a20'};
                                color: ${on ? '#000' : '#888'};
                                font-weight: 800; font-size: 10px; letter-spacing: 1px;
                                cursor: pointer;
                                box-shadow: ${on ? '0 0 12px ' + accentColor : 'inset 0 2px 5px rgba(0,0,0,0.5)'};
                                transition: all 0.2s; text-shadow: ${on ? 'none' : '0 1px 1px #000'};
                            ">POWER</button>
                            <div class="fx-power-led" data-slot="${i}" style="width: 8px; height: 8px; border-radius: 50%; background: ${on ? accentColor : '#222'}; box-shadow: ${on ? '0 0 8px ' + accentColor : 'inset 0 1px 3px #000'}; transition: all 0.2s;"></div>
                        </div>
                    </div>

                    <!-- Spacer / Divider -->
                    <div style="width: 1px; height: 80px; background: linear-gradient(180deg, transparent, rgba(255,255,255,0.1), transparent); margin: 0 15px;"></div>

                    <!-- Right panel (Controls) -->
                    <div style="flex: 1; display: flex; align-items: center; justify-content: center; height: 100%;">
                        ${controlsHtml}
                    </div>
                </div>

                <!-- Rack ears right -->
                <div style="position: absolute; right: 0; top: 0; bottom: 0; width: 24px; background: linear-gradient(-90deg, #111, #222); border-left: 1px solid #333; display: flex; flex-direction: column; justify-content: space-evenly; align-items: center; box-shadow: -2px 0 5px rgba(0,0,0,0.5); z-index: 2;">
                    <div style="width: 12px; height: 8px; background: #050505; border-radius: 6px; box-shadow: inset 0 2px 4px rgba(0,0,0,0.8), 0 1px 0 rgba(255,255,255,0.1);"></div>
                    <div style="width: 12px; height: 8px; background: #050505; border-radius: 6px; box-shadow: inset 0 2px 4px rgba(0,0,0,0.8), 0 1px 0 rgba(255,255,255,0.1);"></div>
                </div>
            </div>
        `;
    }

    render() {
        const state = mixerState.getState();
        let slotsHtml = '';
        
        for (let i = 1; i <= 8; i++) {
            slotsHtml += this.renderSlot(i, state);
        }

        this.container.innerHTML = `
            <div class="fx-rack-view" style="width: 100%; height: 100%; overflow-y: auto; padding: 10px;">
                <div class="fx-rack-cabinet" style="
                    display: flex; flex-direction: column; gap: 4px; padding: 20px 10px; 
                    background: #08080a; border-radius: 8px; border: 2px solid #1a1a20;
                    box-shadow: inset 0 0 40px rgba(0,0,0,0.9), 0 10px 30px rgba(0,0,0,0.5);
                    max-width: 1000px; margin: 0 auto; min-height: 100%;
                ">
                    <!-- Cabinet header -->
                    <div style="display: flex; justify-content: space-between; align-items: center; padding: 0 16px 16px 16px; border-bottom: 2px solid #111; margin-bottom: 4px;">
                        <div style="font-family: var(--font-mono); color: #444; font-size: 14px; font-weight: 800; letter-spacing: 2px;">VIRTUAL FX RACK</div>
                        <div style="display: flex; gap: 6px;">
                            <div style="width: 6px; height: 6px; border-radius: 50%; background: #333;"></div>
                            <div style="width: 6px; height: 6px; border-radius: 50%; background: #333;"></div>
                            <div style="width: 6px; height: 6px; border-radius: 50%; background: #333;"></div>
                        </div>
                    </div>

                    ${slotsHtml}
                </div>
            </div>
        `;

        this.bindEvents();
    }

    bindEvents() {
        this.container.querySelectorAll('.fx-on-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const slot = e.target.getAttribute('data-slot');
                const state = mixerState.getState();
                const current = state[`fx${slot}_on`] || false;
                mixerState.updateState({ [`fx${slot}_on`]: !current });
            });
        });

        this.container.querySelectorAll('.fx-algo-select').forEach(select => {
            select.addEventListener('change', (e) => {
                const slot = e.target.getAttribute('data-slot');
                mixerState.updateState({ [`fx${slot}_algo`]: e.target.value });
            });
        });

        this.container.querySelectorAll('.fx-param-slider').forEach(slider => {
            slider.addEventListener('input', (e) => {
                const slot = e.target.getAttribute('data-slot');
                const param = e.target.getAttribute('data-param');
                mixerState.updateState({ [`fx${slot}_${param}`]: parseFloat(e.target.value) });
            });
        });
    }

    update() {
        const state = mixerState.getState();
        let needsFullRender = false;

        for (let i = 1; i <= 8; i++) {
            const algo = state[`fx${i}_algo`] || FX_ALGORITHMS[0];
            if (this.currentAlgos[i] !== algo) {
                needsFullRender = true;
                break;
            }
        }

        if (needsFullRender) {
            this.render();
            return;
        }

        // Fast update without re-rendering HTML
        for (let i = 1; i <= 8; i++) {
            const on = state[`fx${i}_on`] || false;
            const algo = state[`fx${i}_algo`] || FX_ALGORITHMS[0];
            const fxInfo = getFXTypeInfo(algo);
            const accentColor = fxInfo.color;

            const btn = this.container.querySelector(`.fx-on-btn[data-slot="${i}"]`);
            if (btn) {
                btn.style.background = on ? accentColor : '#1a1a20';
                btn.style.color = on ? '#000' : '#888';
                btn.style.borderColor = on ? accentColor : '#333';
                btn.style.boxShadow = on ? `0 0 12px ${accentColor}` : 'inset 0 2px 5px rgba(0,0,0,0.5)';
                btn.style.textShadow = on ? 'none' : '0 1px 1px #000';
            }

            const led = this.container.querySelector(`.fx-power-led[data-slot="${i}"]`);
            if (led) {
                led.style.background = on ? accentColor : '#222';
                led.style.boxShadow = on ? `0 0 8px ${accentColor}` : 'inset 0 1px 3px #000';
            }

            const sliders = this.container.querySelectorAll(`.fx-param-slider[data-slot="${i}"]`);
            sliders.forEach(slider => {
                const param = slider.getAttribute('data-param');
                const val = state[`fx${i}_${param}`];
                if (val !== undefined) {
                    slider.value = val;
                    const valDisplay = this.container.querySelector(`.fx-param-val[data-slot="${i}"][data-param="${param}"]`);
                    if (valDisplay) {
                        const unit = valDisplay.getAttribute('data-unit') || '';
                        let displayVal = val;
                        if (param.startsWith('eq_') && val > 0) displayVal = '+' + val;
                        valDisplay.textContent = displayVal + unit;
                    }
                }
            });
        }
    }
}
