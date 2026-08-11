import { mixerState } from '../../core/mixerState.js';

export class GateCompEditorComponent {
  constructor(containerEl) {
    this.container = containerEl;
    this.unsubscribe = null;
    this.canvas = null;
    this.ctx = null;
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
      <div class="gate-comp-editor glass-panel" style="display: flex; flex-direction: column; padding: 10px; width: 500px; overflow-y: auto;">
        <h4>Gate / Compressor</h4>
        <div style="display: flex; height: 150px; margin-bottom: 10px;">
          <canvas width="400" height="150" style="border: 1px solid #333; background: #111; flex: 1;"></canvas>
          <div class="gr-meter" style="width: 20px; height: 100%; background: #222; margin-left: 10px; position: relative;">
            <div class="gr-bar" style="position: absolute; top: 0; width: 100%; height: 0%; background: red;"></div>
          </div>
        </div>
        
        <div style="display: flex; gap: 20px;">
          <div class="gate-controls" style="flex: 1; border-right: 1px solid #333; padding-right: 10px;">
            <h5>Gate</h5>
            <label>Mode: <select class="g-mode"><option>EXP2</option><option>EXP3</option><option>EXP4</option><option>GATE</option><option>DUCK</option></select></label><br>
            <label>Thr: <input type="range" class="g-thr" min="-80" max="0" value="-40"></label><br>
            <label>KeySrc: <input type="number" class="g-keysrc" min="0" max="32" value="0" style="width:40px"></label><br>
            <label>Filter On: <input type="checkbox" class="g-filter-on"></label>
            <label>Type: <select class="g-filter-type"><option>LC</option><option>HC</option><option>BP</option></select></label>
            <label>Freq: <input type="number" class="g-filter-freq" style="width:60px"></label>
          </div>

          <div class="comp-controls" style="flex: 1;">
            <h5>Compressor</h5>
            <label>Thr: <input type="range" class="c-thr" min="-80" max="0" value="-20"></label><br>
            <label>Ratio: <input type="range" class="c-ratio" min="1" max="100" value="4"></label><br>
            <label>Det: <select class="c-det"><option>PEAK</option><option>RMS</option></select></label>
            <label>Env: <select class="c-env"><option>LIN</option><option>LOG</option></select></label><br>
            <label>Knee: <input type="range" class="c-knee" min="0" max="5" value="0"></label>
            <label>Pos: <select class="c-pos"><option>PRE</option><option>POST</option></select></label><br>
            <label>KeySrc: <input type="number" class="c-keysrc" min="0" max="32" value="0" style="width:40px"></label>
            <label>Auto: <select class="c-auto"><option>OFF</option><option>ON</option></select></label><br>
            <label>Filter On: <input type="checkbox" class="c-filter-on"></label>
            <label>Type: <select class="c-filter-type"><option>LC</option><option>HC</option><option>BP</option></select></label>
            <label>Freq: <input type="number" class="c-filter-freq" style="width:60px"></label>
          </div>
        </div>
      </div>
    `;

    this.canvas = this.container.querySelector('canvas');
    this.ctx = this.canvas.getContext('2d');
    
    const bindInput = (sel, path, parser) => {
      const el = this.container.querySelector(sel);
      if(!el) return;
      const evt = el.tagName === 'SELECT' || el.type === 'checkbox' ? 'change' : 'input';
      el.addEventListener(evt, (e) => {
        const ch = mixerState.getSelectedChannelObj();
        if(!ch) return;
        const [domain, key] = path.split('.');
        const val = parser ? parser(e) : (e.target.type === 'checkbox' ? e.target.checked : e.target.value);
        mixerState.updateChannel(ch.id, { [domain]: { ...ch[domain], [key]: val } });
      });
    };

    const num = e => parseFloat(e.target.value);
    const int = e => parseInt(e.target.value, 10);
    const str = e => e.target.value;

    bindInput('.g-mode', 'gate.mode', str);
    bindInput('.g-thr', 'gate.thresh', num);
    bindInput('.g-keysrc', 'gate.keysrc', int);
    bindInput('.g-filter-on', 'gate.filterOn');
    bindInput('.g-filter-type', 'gate.filterType', str);
    bindInput('.g-filter-freq', 'gate.filterFreq', num);

    bindInput('.c-thr', 'comp.thresh', num);
    bindInput('.c-ratio', 'comp.ratio', num);
    bindInput('.c-det', 'comp.det', str);
    bindInput('.c-env', 'comp.env', str);
    bindInput('.c-knee', 'comp.knee', num);
    bindInput('.c-pos', 'comp.pos', str);
    bindInput('.c-keysrc', 'comp.keysrc', int);
    bindInput('.c-auto', 'comp.auto', str);
    bindInput('.c-filter-on', 'comp.filterOn');
    bindInput('.c-filter-type', 'comp.filterType', str);
    bindInput('.c-filter-freq', 'comp.filterFreq', num);
  }

  update() {
    if (!this.ctx || !this.container) return;
    
    const ch = mixerState.getSelectedChannelObj();
    if(!ch || !ch.gate || !ch.comp) return;

    const g = ch.gate;
    const c = ch.comp;

    const setVal = (sel, val) => {
      const el = this.container.querySelector(sel);
      if(el) {
        if(el.type === 'checkbox') el.checked = val;
        else el.value = val;
      }
    };

    setVal('.g-mode', g.mode);
    setVal('.g-thr', g.thresh);
    setVal('.g-keysrc', g.keysrc);
    setVal('.g-filter-on', g.filterOn);
    setVal('.g-filter-type', g.filterType);
    setVal('.g-filter-freq', g.filterFreq);

    setVal('.c-thr', c.thresh);
    setVal('.c-ratio', c.ratio);
    setVal('.c-det', c.det);
    setVal('.c-env', c.env);
    setVal('.c-knee', c.knee);
    setVal('.c-pos', c.pos);
    setVal('.c-keysrc', c.keysrc);
    setVal('.c-auto', c.auto);
    setVal('.c-filter-on', c.filterOn);
    setVal('.c-filter-type', c.filterType);
    setVal('.c-filter-freq', c.filterFreq);

    const gr = ch.meters?.grComp || 0;
    const grBar = this.container.querySelector('.gr-bar');
    if (grBar) grBar.style.height = `${gr * 100}%`;

    const width = this.canvas.width;
    const height = this.canvas.height;
    this.ctx.clearRect(0, 0, width, height);

    this.ctx.strokeStyle = '#333';
    this.ctx.lineWidth = 1;
    this.ctx.beginPath();
    for (let i = 0; i < width; i += 50) {
      this.ctx.moveTo(i, 0); this.ctx.lineTo(i, height);
    }
    for (let i = 0; i < height; i += 50) {
      this.ctx.moveTo(0, i); this.ctx.lineTo(width, i);
    }
    this.ctx.stroke();

    const dbToX = (db) => ((db + 80) / 80) * width;
    const dbToY = (db) => height - (((db + 80) / 80) * height);

    this.ctx.strokeStyle = '#00ff00';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.moveTo(dbToX(-80), dbToY(-80) + 100);
    this.ctx.lineTo(dbToX(g.thresh), dbToY(g.thresh));
    this.ctx.lineTo(dbToX(0), dbToY(0));
    this.ctx.stroke();

    this.ctx.strokeStyle = '#ffaa00';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.moveTo(dbToX(-80), dbToY(-80));
    this.ctx.lineTo(dbToX(c.thresh), dbToY(c.thresh));
    
    const outputAt0 = c.thresh + (0 - c.thresh) / c.ratio;
    this.ctx.lineTo(dbToX(0), dbToY(outputAt0));
    this.ctx.stroke();
  }
}
