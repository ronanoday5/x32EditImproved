import { mixerState } from '../../core/mixerState.js';

export class MuteGroupViewComponent {
  constructor(containerEl) {
    this.container = containerEl || null;
    this.unsubscribe = null;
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
      <style>
        .mg-container {
          padding: 30px;
          display: flex;
          flex-direction: column;
          gap: 40px;
          height: 100%;
          overflow-y: auto;
          background: linear-gradient(135deg, #0f0f11 0%, #1a1a1f 100%);
          color: #eee;
          font-family: 'Inter', system-ui, -apple-system, sans-serif;
        }
        
        /* Master Mute Toggles */
        .mg-master-section {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .mg-section-title {
          font-size: 24px;
          font-weight: 800;
          letter-spacing: -0.5px;
          color: #fff;
          margin: 0;
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .mg-section-title::after {
          content: '';
          flex: 1;
          height: 1px;
          background: linear-gradient(90deg, rgba(255,255,255,0.1) 0%, transparent 100%);
        }
        
        .mg-master-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
          gap: 20px;
        }
        .mg-master-card {
          background: rgba(30, 30, 35, 0.6);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border-radius: 16px;
          padding: 24px;
          display: flex;
          flex-direction: column;
          gap: 16px;
          align-items: center;
          box-shadow: 0 8px 32px rgba(0,0,0,0.2);
          border: 1px solid rgba(255,255,255,0.05);
          transition: transform 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275), box-shadow 0.3s ease;
        }
        .mg-master-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 12px 40px rgba(0,0,0,0.3);
        }
        .mg-master-title {
          font-weight: 800;
          font-size: 18px;
          letter-spacing: 0.5px;
          color: #fff;
        }
        .master-mute-btn {
          height: 48px;
          width: 100%;
          border-radius: 10px;
          font-size: 14px;
          font-weight: 800;
          border: none;
          cursor: pointer;
          transition: all 0.2s cubic-bezier(0.2, 0.8, 0.2, 1);
          text-transform: uppercase;
          letter-spacing: 1px;
        }
        .master-mute-btn:active {
          transform: scale(0.94);
        }

        /* Matrix Section */
        .mg-matrix-section {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }
        .mg-panels-container {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
          gap: 24px;
        }
        .mg-panel {
          background: rgba(25, 25, 30, 0.7);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          border-radius: 16px;
          padding: 24px;
          border-top: 4px solid #444;
          box-shadow: 0 8px 24px rgba(0,0,0,0.15);
          transition: border-color 0.4s ease, transform 0.3s ease;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .mg-panel:hover {
          transform: translateY(-2px);
        }
        .mg-panel-title {
          font-weight: 700;
          color: #ddd;
          font-size: 16px;
          display: flex;
          align-items: center;
          gap: 12px;
          text-transform: uppercase;
          letter-spacing: 1px;
        }
        .ch-assign-grid {
          display: grid;
          grid-template-columns: repeat(8, 1fr);
          gap: 8px;
        }
        .ch-assign-btn {
          aspect-ratio: 1;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 700;
          border: 1px solid rgba(255,255,255,0.08);
          background: rgba(40, 40, 45, 0.8);
          color: #aaa;
          cursor: pointer;
          transition: all 0.2s cubic-bezier(0.2, 0.8, 0.2, 1);
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .ch-assign-btn:hover {
          background: rgba(60, 60, 65, 0.9);
          border-color: rgba(255,255,255,0.15);
          color: #fff;
          transform: translateY(-1px);
        }
        .ch-assign-btn:active {
          transform: scale(0.9);
        }
        
        @media (max-width: 900px) {
          .ch-assign-grid {
            grid-template-columns: repeat(4, 1fr);
          }
        }
      </style>
      
      <div class="mg-container">
        <!-- Master Mute Groups -->
        <div class="mg-master-section">
          <h2 class="mg-section-title">Master Controls</h2>
          <div class="mg-master-grid">
            ${Array.from({length: 6}, (_, i) => `
              <div class="mg-master-card">
                <div class="mg-master-title">Mute Group ${i + 1}</div>
                <button class="master-mute-btn" data-mg="${i}">INACTIVE</button>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Assignments Matrix -->
        <div class="mg-matrix-section">
          <h2 class="mg-section-title">Channel Assignments</h2>
          <div class="mg-panels-container">
            ${Array.from({length: 6}, (_, mgIdx) => `
              <div class="mg-panel" data-mg="${mgIdx}">
                <div class="mg-panel-title">MG ${mgIdx + 1} Channels</div>
                <div class="ch-assign-grid">
                  ${Array.from({length: 32}, (_, chIdx) => `
                    <button class="ch-assign-btn" data-mg="${mgIdx}" data-ch="${chIdx}" title="Channel ${chIdx + 1}">
                      ${chIdx + 1}
                    </button>
                  `).join('')}
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    // Event listeners for Master Mute Groups
    this.container.querySelectorAll('.master-mute-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.mg, 10);
        mixerState.toggleMuteGroup(idx);
      });
    });

    // Event listeners for Channel Assignments
    this.container.querySelectorAll('.ch-assign-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const mgIdx = parseInt(btn.dataset.mg, 10);
        const chIdx = parseInt(btn.dataset.ch, 10);
        const ch = mixerState.state.channels[chIdx];
        if (ch) {
          ch.mgMask = ch.mgMask || 0;
          ch.mgMask ^= (1 << mgIdx);
          mixerState.notify();
        }
      });
    });
  }

  update() {
    if (!this.container) return;
    
    // Update Master Mute Toggles
    this.container.querySelectorAll('.master-mute-btn').forEach(btn => {
      const idx = parseInt(btn.dataset.mg, 10);
      const isActive = mixerState.state.muteGroups[idx];
      
      btn.textContent = isActive ? '🔇 ACTIVE' : 'INACTIVE';
      btn.style.background = isActive ? 'linear-gradient(135deg, #ff3b30, #d70015)' : '#3a3a3c';
      btn.style.color = isActive ? '#fff' : '#888';
      btn.style.boxShadow = isActive ? '0 4px 16px rgba(255, 59, 48, 0.4)' : 'none';
      
      const panel = this.container.querySelector(`.mg-panel[data-mg="${idx}"]`);
      if (panel) {
        panel.style.borderTopColor = isActive ? '#ff3b30' : '#444';
      }
    });

    // Update Channel Assignments
    this.container.querySelectorAll('.ch-assign-btn').forEach(btn => {
      const mgIdx = parseInt(btn.dataset.mg, 10);
      const chIdx = parseInt(btn.dataset.ch, 10);
      const ch = mixerState.state.channels[chIdx];
      
      const mgMask = ch ? (ch.mgMask || 0) : 0;
      const isAssigned = (mgMask & (1 << mgIdx)) !== 0;

      if (isAssigned) {
        btn.style.background = 'linear-gradient(135deg, #0a84ff, #005bb5)';
        btn.style.color = '#fff';
        btn.style.borderColor = 'transparent';
        btn.style.boxShadow = '0 4px 12px rgba(10, 132, 255, 0.3)';
      } else {
        btn.style.background = '';
        btn.style.color = '';
        btn.style.borderColor = '';
        btn.style.boxShadow = '';
      }
    });
  }
}
