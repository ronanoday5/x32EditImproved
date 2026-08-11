import { mixerState } from '../../core/mixerState.js';

export class MetersViewComponent {
  constructor(containerEl) {
    this.container = containerEl;
    this.unsubscribe = null;
    this.animationFrameId = null;
    
    this.metersData = {
      channels: Array(32).fill(0).map(() => ({ val: -60, peak: -60, peakHoldFrames: 0, clip: false, clipFrames: 0 })),
      busses: Array(16).fill(0).map(() => ({ val: -60, peak: -60, peakHoldFrames: 0, clip: false, clipFrames: 0 })),
      matrices: Array(6).fill(0).map(() => ({ val: -60, peak: -60, peakHoldFrames: 0, clip: false, clipFrames: 0 })),
      mainL: { val: -60, peak: -60, peakHoldFrames: 0, clip: false, clipFrames: 0 },
      mainR: { val: -60, peak: -60, peakHoldFrames: 0, clip: false, clipFrames: 0 }
    };

    this.meterWidth = 14;
    this.meterHeight = 180;
    this.meterSpacingX = 26;
    this.sectionSpacingY = 80;
    
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d', { alpha: false });
    this.dpr = window.devicePixelRatio || 1;
    
    this.resizeObserver = new ResizeObserver(() => this.resizeCanvas());
    
    this.colors = {
      bg: '#0a0a0a',
      meterBg: '#111',
      tick: '#444',
      tickText: '#888',
      label: '#aaa',
      clipOn: '#ff3333',
      clipOff: '#2a0000',
      peakRed: '#ff3333',
      peakGreen: '#00e676',
      sectionTitle: '#00e5ff'
    };
  }

  mount(containerEl) {
    if (containerEl) this.container = containerEl;
    this.renderContainer();
    this.resizeObserver.observe(this.canvasContainer);
    
    this.unsubscribe = mixerState.subscribeMeters(() => this.onMetersUpdate());
    this.startLoop();
  }

  unmount() {
    if (this.unsubscribe) this.unsubscribe();
    this.resizeObserver.disconnect();
    if (this.animationFrameId) cancelAnimationFrame(this.animationFrameId);
    if (this.container) this.container.innerHTML = '';
  }

  renderContainer() {
    this.container.innerHTML = `
      <div class="meters-view glass-panel" style="padding: 20px; height: 100%; display: flex; flex-direction: column;">
        <h3 style="margin-bottom: 12px; flex-shrink: 0; color: #fff;">Meters Overview</h3>
        <div id="meters-canvas-container" style="flex: 1; overflow-y: auto; overflow-x: auto; background: #0a0a0a; border-radius: 8px; border: 1px solid #222;">
        </div>
      </div>
    `;
    this.canvasContainer = this.container.querySelector('#meters-canvas-container');
    this.canvasContainer.appendChild(this.canvas);
    
    const style = getComputedStyle(document.body);
    const cyan = style.getPropertyValue('--accent-cyan').trim();
    if (cyan) this.colors.sectionTitle = cyan;
    
    this.resizeCanvas();
  }

  resizeCanvas() {
    const requiredWidth = Math.max(
      32 * (this.meterWidth + this.meterSpacingX) + 60,
      16 * (this.meterWidth + this.meterSpacingX) + 60
    );
    
    const requiredHeight = (this.meterHeight + this.sectionSpacingY) * 3 + 40;

    this.canvas.style.width = `${requiredWidth}px`;
    this.canvas.style.height = `${requiredHeight}px`;
    
    this.canvas.width = requiredWidth * this.dpr;
    this.canvas.height = requiredHeight * this.dpr;
    
    this.ctx.scale(this.dpr, this.dpr);
    this.createGradients();
    
    this.draw();
  }
  
  createGradients() {
    const h = this.meterHeight;
    const grad = this.ctx.createLinearGradient(0, h, 0, 0);
    grad.addColorStop(0, '#00c853');
    grad.addColorStop(50/70, '#00e676');
    grad.addColorStop(60/70, '#ffd600');
    grad.addColorStop(65/70, '#ff9100');
    grad.addColorStop(1, '#ff3333');
    
    this.meterGradient = grad;
  }

  onMetersUpdate() {
    const state = mixerState.state;
    
    const updateMeterData = (target, val) => {
      let db = val > 0.001 ? (val * 70) - 60 : -60;
      if (db > 10) db = 10;
      
      if (db > target.val) {
        target.val = db;
      }
      
      if (db >= target.peak) {
          target.peak = db;
          target.peakHoldFrames = 60;
      }
      
      if (db >= 0) {
          target.clip = true;
          target.clipFrames = 30;
      }
    };

    if (state.channels) {
        state.channels.forEach((ch, i) => {
            if (this.metersData.channels[i]) updateMeterData(this.metersData.channels[i], ch.meters?.peak || 0);
        });
    }
    
    if (state.busses) {
        state.busses.forEach((b, i) => {
            if (this.metersData.busses[i]) updateMeterData(this.metersData.busses[i], b.meters?.peak || 0);
        });
    }
    
    const mtx = state.matrices || state.mtx || [];
    mtx.forEach((m, i) => {
        if (this.metersData.matrices[i]) updateMeterData(this.metersData.matrices[i], m.meters?.peak || 0);
    });
    
    updateMeterData(this.metersData.mainL, state.mainSt?.meters?.peakL || 0);
    updateMeterData(this.metersData.mainR, state.mainSt?.meters?.peakR || 0);
  }

  startLoop() {
    const loop = () => {
      this.updateDecay();
      this.draw();
      this.animationFrameId = requestAnimationFrame(loop);
    };
    this.animationFrameId = requestAnimationFrame(loop);
  }
  
  updateDecay() {
    const decayRate = 1.5;
    const peakDecayRate = 0.5;
    
    const decayData = (target) => {
        if (target.val > -60) {
            target.val -= decayRate;
            if (target.val < -60) target.val = -60;
        }
        
        if (target.peakHoldFrames > 0) {
            target.peakHoldFrames--;
        } else if (target.peak > -60) {
            target.peak -= peakDecayRate;
            if (target.peak < -60) target.peak = -60;
        }
        
        if (target.clipFrames > 0) {
            target.clipFrames--;
        } else {
            target.clip = false;
        }
    };

    this.metersData.channels.forEach(decayData);
    this.metersData.busses.forEach(decayData);
    this.metersData.matrices.forEach(decayData);
    decayData(this.metersData.mainL);
    decayData(this.metersData.mainR);
  }

  draw() {
    const ctx = this.ctx;
    const width = parseFloat(this.canvas.style.width);
    const height = parseFloat(this.canvas.style.height);
    
    ctx.fillStyle = this.colors.bg;
    ctx.fillRect(0, 0, width, height);
    
    const drawSection = (title, items, startX, startY, getLabel) => {
      ctx.fillStyle = this.colors.sectionTitle;
      ctx.font = '600 13px "Inter", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(title, startX, startY - 25);
      
      items.forEach((item, i) => {
         const x = startX + i * (this.meterWidth + this.meterSpacingX);
         this.drawSingleMeter(ctx, x, startY, item, getLabel(i));
      });
    };
    
    let y = 50;
    let x = 40;
    
    drawSection('Inputs (1-32)', this.metersData.channels, x, y, i => `CH${(i+1).toString().padStart(2, '0')}`);
    
    y += this.meterHeight + this.sectionSpacingY;
    drawSection('Busses (1-16)', this.metersData.busses, x, y, i => `BUS${(i+1).toString().padStart(2, '0')}`);
    
    y += this.meterHeight + this.sectionSpacingY;
    drawSection('Matrices (1-6)', this.metersData.matrices, x, y, i => `MTX${i+1}`);
    
    const mainX = x + 7 * (this.meterWidth + this.meterSpacingX);
    drawSection('Main Stereo', [this.metersData.mainL, this.metersData.mainR], mainX, y, i => i === 0 ? 'MAIN L' : 'MAIN R');
  }

  drawSingleMeter(ctx, x, y, data, label) {
    const w = this.meterWidth;
    const h = this.meterHeight;
    
    ctx.fillStyle = this.colors.meterBg;
    ctx.fillRect(x, y, w, h);
    
    const mapDbToY = (db) => {
        const pct = (db + 60) / 70;
        return y + h - (pct * h);
    };
    
    ctx.fillStyle = this.colors.tickText;
    ctx.font = '9px sans-serif';
    ctx.textAlign = 'right';
    
    const ticks = [-60, -40, -20, -10, 0, 10];
    ticks.forEach(db => {
        const ty = mapDbToY(db);
        ctx.fillStyle = this.colors.tick;
        ctx.fillRect(x - 4, ty, 4, 1);
        if (db === 0 || db === -20 || db === -40) {
            ctx.fillStyle = this.colors.tickText;
            ctx.fillText(db.toString(), x - 6, ty + 3);
        }
    });

    const fillY = mapDbToY(data.val);
    const fillH = (y + h) - fillY;
    
    if (fillH > 0) {
        ctx.save();
        ctx.translate(x, y);
        ctx.fillStyle = this.meterGradient;
        const localFillY = fillY - y;
        ctx.fillRect(0, localFillY, w, fillH);
        ctx.restore();
    }
    
    const peakY = mapDbToY(data.peak);
    if (peakY <= y + h) {
        ctx.fillStyle = data.peak >= 0 ? this.colors.peakRed : this.colors.peakGreen;
        ctx.fillRect(x, peakY, w, 2);
    }
    
    ctx.fillStyle = data.clip ? this.colors.clipOn : this.colors.clipOff;
    ctx.fillRect(x, y - 10, w, 6);
    
    ctx.save();
    ctx.translate(x + w / 2, y + h + 12);
    ctx.rotate(-Math.PI / 4);
    ctx.fillStyle = this.colors.label;
    ctx.textAlign = 'right';
    ctx.font = '10px sans-serif';
    ctx.fillText(label, 0, 0);
    ctx.restore();
  }
}
