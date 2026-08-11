/* ==========================================================================
   INTERACTIVE VECTOR EQ CANVAS & RTA SPECTRUM VISUALIZER (COMPLETE)
   ========================================================================== */

import { mixerState } from '../../core/mixerState.js';

const BAND_COLORS = ['#ef4444', '#22c55e', '#3b82f6', '#eab308', '#a855f7', '#00f0ff'];
const MIN_FREQ = 20, MAX_FREQ = 20000, MIN_DB = -15, MAX_DB = 15;
const dpr = window.devicePixelRatio || 1;

export class EQVisualizerComponent {
  constructor(containerEl) {
    this.container = containerEl;
    this.canvas = null;
    this.ctx = null;
    this.dragging = null; // { bandIdx }
    this.unsubscribe = null;
    this.animId = null;
    this.rtaPhase = 0;
  }

  mount() {
    this.container.innerHTML = `
      <div class="eq-canvas-wrapper" style="flex:1; height:100%">
        <canvas id="eq-canvas"></canvas>
      </div>
      <div class="eq-band-pills" id="eq-bands-bar"></div>
    `;

    this.canvas = this.container.querySelector('#eq-canvas');
    this.ctx = this.canvas.getContext('2d');
    this._resize();
    window.addEventListener('resize', () => this._resize());
    this._bindMouse();
    this.unsubscribe = mixerState.subscribe(() => {}); // state changes trigger loop redraw
    this._startLoop();
  }

  unmount() {
    if (this.unsubscribe) this.unsubscribe();
    if (this.animId) cancelAnimationFrame(this.animId);
    window.removeEventListener('resize', () => this._resize());
  }

  _resize() {
    if (!this.canvas) return;
    const wrapper = this.canvas.parentElement;
    const { width, height } = wrapper.getBoundingClientRect();
    this.canvas.width = width * dpr;
    this.canvas.height = height * dpr;
    this.canvas.style.width = width + 'px';
    this.canvas.style.height = height + 'px';
  }

  _freqToX(freq) {
    const w = this.canvas.width;
    return ((Math.log10(freq) - Math.log10(MIN_FREQ)) / (Math.log10(MAX_FREQ) - Math.log10(MIN_FREQ))) * w;
  }

  _xToFreq(x) {
    const w = this.canvas.width;
    return Math.pow(10, Math.log10(MIN_FREQ) + (x / w) * (Math.log10(MAX_FREQ) - Math.log10(MIN_FREQ)));
  }

  _dbToY(db) {
    const h = this.canvas.height;
    return h - ((db - MIN_DB) / (MAX_DB - MIN_DB)) * h;
  }

  _yToDb(y) {
    const h = this.canvas.height;
    return MIN_DB + ((h - y) / h) * (MAX_DB - MIN_DB);
  }

  _calcEQGain(freq, bands) {
    let total = 0;
    bands.forEach(b => {
      if (b.type === 'hpf') {
        if (freq < b.freq) total -= Math.log2(b.freq / freq) * 12;
      } else if (b.type === 'hpf_shelf') {
        if (freq > b.freq) total += b.gain;
      } else {
        const octaves = Math.abs(Math.log2(freq / b.freq));
        const bell = Math.exp(-Math.pow(octaves * (b.q || 1.4) * 0.7, 2));
        total += (b.gain || 0) * bell;
      }
    });
    return Math.max(MIN_DB, Math.min(MAX_DB, total));
  }

  draw() {
    if (!this.ctx || !this.canvas) return;
    const { width: W, height: H } = this.canvas;
    const ctx = this.ctx;
    const ch = mixerState.getSelectedChannelObj();
    this.rtaPhase += 0.04;

    ctx.clearRect(0, 0, W, H);

    // Grid
    ctx.lineWidth = 1;
    [50, 100, 200, 500, 1000, 2000, 5000, 10000].forEach(f => {
      const x = this._freqToX(f);
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.font = `${9 * dpr}px sans-serif`;
      ctx.fillText(f >= 1000 ? `${f / 1000}k` : `${f}`, x + 3, H - 4);
    });

    [-12, -6, 0, 6, 12].forEach(db => {
      const y = this._dbToY(db);
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y);
      ctx.strokeStyle = db === 0 ? 'rgba(59,130,246,0.35)' : 'rgba(255,255,255,0.06)';
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.fillText(`${db > 0 ? '+' : ''}${db}`, 4, y - 3);
    });

    // RTA spectrum simulation with Feedback Peak Spotter (Module 7)
    const peak = ch.meters?.peak || 0.75;
    if (peak > 0) {
      const nBars = 60;
      const bw = W / nBars;
      let maxBarIdx = -1;
      let maxBarH = 0;

      for (let i = 0; i < nBars; i++) {
        const t = this.rtaPhase + i * 0.22;
        const amp = peak * (0.5 + 0.45 * Math.sin(t) + 0.05 * Math.random());
        const bh = amp * H * 0.65;
        const x = i * bw;

        if (bh > maxBarH) {
          maxBarH = bh;
          maxBarIdx = i;
        }

        const grad = ctx.createLinearGradient(0, H, 0, H - bh);
        grad.addColorStop(0, 'rgba(34,197,94,0.22)');
        grad.addColorStop(0.7, 'rgba(234,179,8,0.18)');
        grad.addColorStop(1, 'rgba(239,68,68,0.12)');
        ctx.fillStyle = grad;
        ctx.fillRect(x + 1, H - bh, bw - 2, bh);
      }

      // Feedback Peak Marker Indicator
      if (maxBarIdx >= 0 && maxBarH > H * 0.3) {
        const peakX = maxBarIdx * bw + bw / 2;
        const peakFreq = Math.round(this._xToFreq(peakX));
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(peakX, H - maxBarH - 6, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = `${8 * dpr}px monospace`;
        ctx.fillText(`⚡ ${peakFreq >= 1000 ? (peakFreq / 1000).toFixed(1) + 'k' : peakFreq}Hz`, peakX - 16, H - maxBarH - 12);
      }
    }

    // EQ Curve Fill
    const bands = ch.eq?.bands || [];
    ctx.beginPath();
    for (let px = 0; px < W; px += 2) {
      const freq = this._xToFreq(px);
      const gainDb = this._calcEQGain(freq, bands);
      const y = this._dbToY(gainDb);
      px === 0 ? ctx.moveTo(px, y) : ctx.lineTo(px, y);
    }

    const curveGrad = ctx.createLinearGradient(0, 0, 0, H);
    curveGrad.addColorStop(0, 'rgba(0,240,255,0.2)');
    curveGrad.addColorStop(1, 'rgba(0,240,255,0.0)');
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.lineTo(W, H / 2); ctx.lineTo(0, H / 2); ctx.closePath();
    ctx.fillStyle = curveGrad;
    ctx.fill();

    // Band nodes
    bands.forEach((band, i) => {
      const nx = this._freqToX(band.freq || 1000);
      const ny = this._dbToY(band.gain || 0);
      const color = BAND_COLORS[i] || '#00f0ff';

      // Outer glow ring
      ctx.beginPath();
      ctx.arc(nx, ny, 13 * dpr * 0.5, 0, Math.PI * 2);
      ctx.fillStyle = color + '28';
      ctx.fill();

      // Node circle
      ctx.beginPath();
      ctx.arc(nx, ny, 9 * dpr * 0.5, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#fff';
      ctx.stroke();

      // Label
      ctx.fillStyle = '#fff';
      ctx.font = `bold ${10 * dpr * 0.7}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${i + 1}`, nx, ny);
    });

    this._updateBandPills(ch);
  }

  _updateBandPills(ch) {
    const barEl = this.container.querySelector('#eq-bands-bar');
    if (!barEl) return;
    const bands = ch.eq?.bands || [];
    barEl.innerHTML = bands.map((b, i) => `
      <div class="eq-band-pill ${this.dragging?.bandIdx === i ? 'active' : ''}">
        <span style="color:${BAND_COLORS[i]}; font-weight:900">B${i + 1}</span>
        <span>${b.freq >= 1000 ? (b.freq / 1000).toFixed(1) + 'k' : Math.round(b.freq)}Hz</span>
        <span>${b.gain >= 0 ? '+' : ''}${(b.gain || 0).toFixed(1)}dB</span>
      </div>
    `).join('');
  }

  _bindMouse() {
    const toCanvas = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: (e.clientX - rect.left) * dpr,
        y: (e.clientY - rect.top) * dpr
      };
    };

    this.canvas.addEventListener('mousedown', (e) => {
      const pos = toCanvas(e);
      const ch = mixerState.getSelectedChannelObj();
      (ch.eq?.bands || []).forEach((band, idx) => {
        const nx = this._freqToX(band.freq || 1000);
        const ny = this._dbToY(band.gain || 0);
        if (Math.hypot(pos.x - nx, pos.y - ny) < 14) {
          this.dragging = { bandIdx: idx };
        }
      });
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.dragging) return;
      const pos = toCanvas(e);
      const ch = mixerState.getSelectedChannelObj();
      const band = ch.eq?.bands?.[this.dragging.bandIdx];
      if (band) {
        band.freq = Math.round(Math.max(MIN_FREQ, Math.min(MAX_FREQ, this._xToFreq(pos.x))));
        band.gain = parseFloat(Math.max(MIN_DB, Math.min(MAX_DB, this._yToDb(pos.y))).toFixed(1));
        mixerState.notify();
      }
    });

    window.addEventListener('mouseup', () => { this.dragging = null; });

    // Scroll wheel to adjust Q
    this.canvas.addEventListener('wheel', (e) => {
      const pos = toCanvas(e);
      const ch = mixerState.getSelectedChannelObj();
      (ch.eq?.bands || []).forEach(band => {
        const nx = this._freqToX(band.freq || 1000);
        const ny = this._dbToY(band.gain || 0);
        if (Math.hypot(pos.x - nx, pos.y - ny) < 20) {
          band.q = Math.max(0.1, Math.min(9.9, (band.q || 1.4) + (e.deltaY > 0 ? -0.1 : 0.1)));
          mixerState.notify();
        }
      });
    }, { passive: true });
  }

  _startLoop() {
    const loop = () => {
      this.draw();
      this.animId = requestAnimationFrame(loop);
    };
    loop();
  }
}
