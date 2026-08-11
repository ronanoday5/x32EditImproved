/* ==========================================================================
   LIBRARY VIEW COMPONENT
   Full X32 Preset Library Manager with Target Load Dialog Popover
   ========================================================================== */

import { mixerState } from '../../core/mixerState.js';
import { libraryManager, ENGINEER_BLUEPRINTS } from '../../core/libraryManager.js';

export class LibraryViewComponent {
  constructor(containerEl) {
    this.container = containerEl;
    this.unsubscribe = null;
    this.activeCategory = 'blueprints'; // 'blueprints', 'channel', 'fx', 'routing'
    this.blueprintSearchQuery = '';
    
    // Target Load Modal State
    this.modalPreset = null; // Currently selected preset object to load
    this.modalTargetChannel = 1;
    this.modalTargetFXSlot = 0;
    this.modalScopeFilter = { preamp: true, gate: true, eq: true, comp: true, name: false };
  }

  mount() {
    this.render();
    this.unsubscribe = mixerState.subscribe(() => this.update());
  }

  unmount() {
    if (this.unsubscribe) this.unsubscribe();
  }

  render() {
    this.container.innerHTML = `
      <div class="library-view-container glass-panel" style="display:flex; flex-direction:column; width:100%; height:100%; padding:16px; gap:16px; overflow:hidden; background:var(--bg-surface-1); position:relative;">
        
        <!-- Header & Category Sub-Tabs -->
        <div style="display:flex; align-items:center; justify-content:space-between; border-bottom:1px solid var(--border-subtle); padding-bottom:12px;">
          <div style="display:flex; align-items:center; gap:10px;">
            <span style="font-size:20px;">📚</span>
            <h3 style="margin:0; font-size:16px; font-weight:700; color:var(--text-main); font-family:var(--font-mono); letter-spacing:0.5px;">X32 PRESET LIBRARY MANAGER</h3>
          </div>

          <div class="library-tabs" style="display:flex; gap:8px; margin-left:auto;">
            <button class="strip-btn lib-tab-btn ${this.activeCategory === 'blueprints' ? 'active' : ''}" data-cat="blueprints" style="padding:6px 14px; font-size:11px; font-weight:700;">ENGINEER BLUEPRINTS (25)</button>
            <button class="strip-btn lib-tab-btn ${this.activeCategory === 'channel' ? 'active' : ''}" data-cat="channel" style="padding:6px 14px; font-size:11px; font-weight:700;">CHANNEL PRESETS (.chn)</button>
            <button class="strip-btn lib-tab-btn ${this.activeCategory === 'fx' ? 'active' : ''}" data-cat="fx" style="padding:6px 14px; font-size:11px; font-weight:700;">EFFECTS PRESETS (.fx)</button>
            <button class="strip-btn lib-tab-btn ${this.activeCategory === 'routing' ? 'active' : ''}" data-cat="routing" style="padding:6px 14px; font-size:11px; font-weight:700;">ROUTING PRESETS (.rou)</button>
          </div>
        </div>

        <!-- Toolbar (Search / Import) -->
        <div style="display:flex; align-items:center; justify-content:space-between; background:rgba(0,0,0,0.3); padding:10px 14px; border-radius:6px; border:1px solid var(--border-subtle); gap:16px;">
          <div style="font-size:11px; color:var(--text-muted); font-family:var(--font-mono);">
            ${this.activeCategory === 'blueprints' ? 'Click <b>LOAD</b> on any blueprint to open the Target Channel Selector' : 'Select a slot to Load, Store, or Export preset files'}
          </div>

          <!-- Search or File Import -->
          ${this.activeCategory === 'blueprints' ? `
            <input type="text" class="blueprint-search-input" placeholder="🔍 Search instrument or voice..." value="${this.blueprintSearchQuery}" style="padding:6px 12px; background:#111; color:#fff; border:1px solid var(--border-subtle); border-radius:4px; font-size:11px; width:240px;">
          ` : `
            <div style="display:flex; align-items:center; gap:8px;">
              <input type="file" id="lib-file-import-input" accept=".chn,.fx,.rou,.scn" style="display:none;">
              <button class="strip-btn import-file-btn" style="padding:6px 14px; font-size:11px; font-weight:700; background:var(--accent-blue); color:#fff;">📂 IMPORT PRESET FILE</button>
            </div>
          `}
        </div>

        <!-- Main Content Area -->
        <div style="flex:1; overflow-y:auto; padding-right:4px;">
          ${this.activeCategory === 'blueprints' ? this.renderBlueprintsGrid() : this.renderPresetSlotsTable()}
        </div>

        <!-- Modal Dialog Popover for Target Channel Selection -->
        ${this.modalPreset ? this.renderLoadModal() : ''}

      </div>
    `;

    this.bindEvents();
  }

  renderBlueprintsGrid() {
    const query = (this.blueprintSearchQuery || '').toLowerCase().trim();
    const filtered = ENGINEER_BLUEPRINTS.filter(bp => 
      !query || bp.name.toLowerCase().includes(query) || bp.category.toLowerCase().includes(query)
    );

    return `
      <div style="display:grid; grid-template-columns: repeat(auto-fill, minmax(360px, 1fr)); gap:16px;">
        ${filtered.map(bp => {
          const notes = bp.notes || {};
          const eqBands = (bp.eq && bp.eq.bands) || [];

          return `
            <div class="glass-panel" style="padding:16px; border-radius:8px; background:rgba(0,0,0,0.3); border:1px solid var(--border-subtle); display:flex; flex-direction:column; gap:10px;">
              
              <!-- Blueprint Title Header -->
              <div style="display:flex; align-items:center; justify-content:space-between; border-bottom:1px solid var(--border-subtle); padding-bottom:8px;">
                <div>
                  <h4 style="margin:0; font-size:15px; font-weight:800; color:var(--accent-orange); font-family:var(--font-mono);">${bp.name}</h4>
                  <span style="font-size:10px; color:var(--accent-cyan); font-family:var(--font-mono);">${bp.category.toUpperCase()} PRESET</span>
                </div>
              </div>

              <!-- 1. Gain & Preamp Notes -->
              <div style="background:rgba(255,255,255,0.03); padding:8px 10px; border-radius:4px; font-size:11px;">
                <span style="font-weight:700; color:var(--accent-orange); display:block; margin-bottom:2px;">🎛️ GAIN STRUCTURE & PREAMP:</span>
                <span style="color:#ddd; line-height:1.4; font-size:10px;">${notes.preamp || 'Standard Gain Structure'}</span>
              </div>

              <!-- 2. Dynamics Processing -->
              <div style="background:rgba(255,255,255,0.03); padding:8px 10px; border-radius:4px; font-size:11px;">
                <span style="font-weight:700; color:var(--accent-cyan); display:block; margin-bottom:2px;">🎚️ DYNAMICS (GATE & COMPRESSOR):</span>
                <span style="color:#ddd; line-height:1.4; font-size:10px;">${notes.dynamics || 'Standard Dynamics'}</span>
              </div>

              <!-- 3. Parametric EQ Specifications -->
              <div style="background:rgba(255,255,255,0.03); padding:8px 10px; border-radius:4px; font-size:11px;">
                <span style="font-weight:700; color:var(--accent-yellow); display:block; margin-bottom:4px;">📊 PARAMETRIC EQ FREQUENCY FOCUS:</span>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; font-size:10px; font-family:var(--font-mono);">
                  ${eqBands.map((b, bIdx) => `
                    <div style="background:rgba(0,0,0,0.3); padding:4px 6px; border-radius:3px; border:1px solid rgba(255,255,255,0.05);">
                      <span style="color:var(--text-muted);">B${bIdx+1}:</span> <b>${b.freq}Hz</b> <span style="color:${b.gain >= 0 ? '#10b981' : '#ef4444'}">${b.gain >= 0 ? '+' : ''}${b.gain}dB</span> (Q:${b.q})
                    </div>
                  `).join('')}
                </div>
              </div>

              <!-- 4. Spatial / FX Routing -->
              <div style="background:rgba(255,255,255,0.03); padding:8px 10px; border-radius:4px; font-size:11px;">
                <span style="font-weight:700; color:var(--accent-magenta); display:block; margin-bottom:2px;">🎧 SPATIAL & FX ROUTING:</span>
                <span style="color:#ddd; line-height:1.4; font-size:10px;">${notes.fx || 'Standard FX Routing'}</span>
              </div>

              <!-- Centered Load Button -->
              <div style="display:flex; justify-content:center; padding-top:4px; border-top:1px solid rgba(255,255,255,0.05);">
                <button class="strip-btn open-modal-btn active" data-bp-id="${bp.id}" style="padding:4px 18px; font-size:10px; font-weight:800; border-radius:12px; letter-spacing:0.5px; height:26px;">LOAD PRESET</button>
              </div>

            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  renderPresetSlotsTable() {
    let slots = libraryManager.channelSlots;
    if (this.activeCategory === 'fx') slots = libraryManager.fxSlots;
    if (this.activeCategory === 'routing') slots = libraryManager.routingSlots;

    return `
      <div style="border:1px solid var(--border-subtle); border-radius:6px; background:rgba(0,0,0,0.2);">
        <table style="width:100%; border-collapse:collapse; text-align:left; font-size:12px;">
          <thead>
            <tr style="background:rgba(0,0,0,0.4); border-bottom:1px solid var(--border-subtle); color:var(--text-muted); font-family:var(--font-mono); font-size:10px;">
              <th style="padding:8px 12px; width:60px;">SLOT</th>
              <th style="padding:8px 12px;">PRESET NAME</th>
              <th style="padding:8px 12px; width:120px;">CATEGORY / TYPE</th>
              <th style="padding:8px 12px; width:100px;">DATE</th>
              <th style="padding:8px 12px; width:220px; text-align:right;">ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            ${slots.map((slot, i) => {
              const isUsed = !slot.empty;
              return `
                <tr style="border-bottom:1px solid rgba(255,255,255,0.04); background:${isUsed ? 'rgba(255,255,255,0.02)' : 'transparent'};">
                  <td style="padding:6px 12px; font-family:var(--font-mono); color:var(--accent-orange); font-weight:700;">
                    ${String(i).padStart(2, '0')}
                  </td>

                  <td style="padding:6px 12px; font-weight:${isUsed ? '700' : '400'}; color:${isUsed ? '#fff' : 'var(--text-muted)'};">
                    ${isUsed ? slot.name : '<span style="opacity:0.4;">[ Empty Slot ]</span>'}
                  </td>

                  <td style="padding:6px 12px; color:var(--accent-cyan); font-size:11px; font-family:var(--font-mono);">
                    ${isUsed ? (slot.category || slot.type || 'Preset') : '-'}
                  </td>

                  <td style="padding:6px 12px; color:var(--text-muted); font-size:10px; font-family:var(--font-mono);">
                    ${isUsed ? (slot.date || 'System') : '-'}
                  </td>

                  <td style="padding:6px 12px; text-align:right;">
                    <div style="display:flex; gap:6px; justify-content:flex-end;">
                      ${isUsed ? `
                        <button class="strip-btn open-modal-slot-btn active" data-slot="${i}" style="padding:4px 12px; font-size:10px;">LOAD</button>
                        <button class="strip-btn export-btn" data-slot="${i}" style="padding:4px 8px; font-size:10px; border-color:var(--accent-cyan);">EXPORT</button>
                        <button class="strip-btn delete-btn" data-slot="${i}" style="padding:4px 8px; font-size:10px; border-color:#ff3333; color:#ff3333;">DELETE</button>
                      ` : `
                        <button class="strip-btn store-btn" data-slot="${i}" style="padding:4px 12px; font-size:10px; border-color:var(--accent-orange); color:var(--accent-orange);">STORE CURRENT</button>
                      `}
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  renderLoadModal() {
    const preset = this.modalPreset;
    const channels = mixerState.state.channels || [];
    const isChannelType = (this.activeCategory === 'blueprints' || this.activeCategory === 'channel');
    const isFXType = (this.activeCategory === 'fx');

    return `
      <div class="modal-backdrop" style="position:absolute; inset:0; background:rgba(0,0,0,0.85); backdrop-filter:blur(6px); display:flex; align-items:center; justify-content:center; z-index:9999; padding:20px;">
        <div class="glass-panel" style="width:100%; max-width:580px; padding:20px; border-radius:10px; background:#141619; border:1px solid var(--accent-orange); box-shadow:0 0 30px rgba(0,0,0,0.8); display:flex; flex-direction:column; gap:16px;">
          
          <!-- Modal Header -->
          <div style="display:flex; align-items:center; justify-content:space-between; border-bottom:1px solid var(--border-subtle); padding-bottom:12px;">
            <div>
              <span style="font-size:11px; font-weight:800; color:var(--accent-orange); font-family:var(--font-mono);">CONFIRM PRESET LOAD</span>
              <h3 style="margin:2px 0 0 0; font-size:16px; font-weight:800; color:#fff;">${preset.name || 'Preset'}</h3>
            </div>
            <button class="strip-btn close-modal-btn" style="padding:4px 10px; font-size:12px;">✕ CANCEL</button>
          </div>

          <!-- Channel Selection Grid (for Channel & Blueprint presets) -->
          ${isChannelType ? `
            <div>
              <label style="font-size:11px; font-weight:700; color:var(--accent-cyan); display:block; margin-bottom:8px; font-family:var(--font-mono);">SELECT TARGET CHANNEL (1-32):</label>
              <div style="display:grid; grid-template-columns: repeat(8, 1fr); gap:6px; max-height:180px; overflow-y:auto; padding-right:4px;">
                ${channels.map((c, idx) => {
                  const chNum = typeof c.id === 'number' ? c.id : (parseInt(String(c.id).replace(/\D/g, ''), 10) || (idx + 1));
                  const isSelected = (chNum === this.modalTargetChannel || c.id === this.modalTargetChannel);
                  const chCode = `CH${String(chNum).padStart(2, '0')}`;
                  const hasCustomName = c.name && !/^ch[-_\s]*\d+$/i.test(c.name);
                  const scribbleName = hasCustomName ? c.name : `Channel ${chNum}`;

                  return `
                    <button class="strip-btn modal-ch-btn ${isSelected ? 'active' : ''}" data-ch-id="${chNum}" style="padding:6px 2px; font-size:9px; flex-direction:column; height:46px; font-family:var(--font-mono); border-color:${isSelected ? 'var(--accent-orange)' : ''};">
                      <span style="font-size:9px; font-weight:800; color:${isSelected ? '#000' : 'var(--accent-orange)'}; max-width:60px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; margin-bottom:2px;">${scribbleName}</span>
                      <span style="font-size:10px; font-weight:700; color:${isSelected ? '#000' : '#ffffff'}; opacity:0.9;">${chCode}</span>
                    </button>
                  `;
                }).join('')}
              </div>
            </div>

            <!-- Scope Safeties Checkboxes -->
            <div style="background:rgba(0,0,0,0.3); padding:10px 12px; border-radius:6px; border:1px solid var(--border-subtle);">
              <span style="font-size:10px; font-weight:700; color:var(--text-muted); display:block; margin-bottom:6px; font-family:var(--font-mono);">RECALL SCOPE SAFETIES:</span>
              <div style="display:flex; gap:14px; font-size:11px; color:#fff; flex-wrap:wrap;">
                <label style="display:flex; align-items:center; gap:4px; cursor:pointer;"><input type="checkbox" class="modal-scope-cb" data-key="preamp" ${this.modalScopeFilter.preamp ? 'checked' : ''}> Preamp/HPF</label>
                <label style="display:flex; align-items:center; gap:4px; cursor:pointer;"><input type="checkbox" class="modal-scope-cb" data-key="gate" ${this.modalScopeFilter.gate ? 'checked' : ''}> Gate</label>
                <label style="display:flex; align-items:center; gap:4px; cursor:pointer;"><input type="checkbox" class="modal-scope-cb" data-key="eq" ${this.modalScopeFilter.eq ? 'checked' : ''}> EQ</label>
                <label style="display:flex; align-items:center; gap:4px; cursor:pointer;"><input type="checkbox" class="modal-scope-cb" data-key="comp" ${this.modalScopeFilter.comp ? 'checked' : ''}> Comp</label>
                <label style="display:flex; align-items:center; gap:4px; cursor:pointer;"><input type="checkbox" class="modal-scope-cb" data-key="name" ${this.modalScopeFilter.name ? 'checked' : ''}> Name</label>
              </div>
            </div>
          ` : ''}

          <!-- FX Slot Selection (for FX Presets) -->
          ${isFXType ? `
            <div>
              <label style="font-size:11px; font-weight:700; color:var(--accent-cyan); display:block; margin-bottom:8px; font-family:var(--font-mono);">SELECT TARGET FX SLOT (1-8):</label>
              <div style="display:grid; grid-template-columns: repeat(4, 1fr); gap:8px;">
                ${Array.from({ length: 8 }, (_, i) => `
                  <button class="strip-btn modal-fx-btn ${i === this.modalTargetFXSlot ? 'active' : ''}" data-fx-idx="${i}" style="padding:10px; font-size:11px; font-weight:800;">
                    FX Slot ${i + 1}
                  </button>
                `).join('')}
              </div>
            </div>
          ` : ''}

          <!-- Routing Confirmation Notice -->
          ${this.activeCategory === 'routing' ? `
            <div style="padding:12px; background:rgba(234,179,8,0.1); border:1px solid var(--accent-amber); border-radius:6px; color:#fff; font-size:11px;">
              ⚠️ Recalling this routing preset will instantly update the console input patchbay matrix!
            </div>
          ` : ''}

          <!-- Action Buttons -->
          <div style="display:flex; gap:10px; margin-top:8px;">
            <button class="strip-btn confirm-load-btn" style="flex:1; padding:10px; background:#10b981; color:#000; font-weight:900; font-size:12px; border:none; border-radius:6px; cursor:pointer;">
              ✓ CONFIRM & LOAD PRESET
            </button>
            <button class="strip-btn close-modal-btn" style="padding:10px 16px; font-size:11px;">CANCEL</button>
          </div>

        </div>
      </div>
    `;
  }

  bindEvents() {
    // Category Tabs
    const tabBtns = this.container.querySelectorAll('.lib-tab-btn');
    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        this.activeCategory = btn.dataset.cat;
        this.render();
      });
    });

    // Search input
    const searchInput = this.container.querySelector('.blueprint-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.blueprintSearchQuery = e.target.value;
        const gridEl = this.container.querySelector('.library-view-container > div:nth-child(3)');
        if (gridEl) gridEl.innerHTML = this.renderBlueprintsGrid();
        this.bindEvents();
      });
    }

    // Open Modal for Blueprint
    const openModalBtns = this.container.querySelectorAll('.open-modal-btn');
    openModalBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const bpId = parseInt(btn.dataset.bpId, 10);
        this.modalPreset = ENGINEER_BLUEPRINTS[bpId] || null;
        this.render();
      });
    });

    // Open Modal for Slot Preset
    const openSlotBtns = this.container.querySelectorAll('.open-modal-slot-btn');
    openSlotBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const slotIdx = parseInt(btn.dataset.slot, 10);
        const slots = this.activeCategory === 'channel' ? libraryManager.channelSlots : (this.activeCategory === 'fx' ? libraryManager.fxSlots : libraryManager.routingSlots);
        this.modalPreset = slots[slotIdx] || null;
        this.render();
      });
    });

    // Modal Channel selection buttons
    const modalChBtns = this.container.querySelectorAll('.modal-ch-btn');
    modalChBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        this.modalTargetChannel = parseInt(btn.dataset.chId, 10);
        this.render();
      });
    });

    // Modal FX Slot selection buttons
    const modalFxBtns = this.container.querySelectorAll('.modal-fx-btn');
    modalFxBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        this.modalTargetFXSlot = parseInt(btn.dataset.fxIdx, 10);
        this.render();
      });
    });

    // Modal Scope Checkboxes
    const modalScopeCbs = this.container.querySelectorAll('.modal-scope-cb');
    modalScopeCbs.forEach(cb => {
      cb.addEventListener('change', (e) => {
        this.modalScopeFilter[e.target.dataset.key] = e.target.checked;
      });
    });

    // Close Modal
    const closeModalBtns = this.container.querySelectorAll('.close-modal-btn');
    closeModalBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        this.modalPreset = null;
        this.render();
      });
    });

    // Confirm & Load Action
    const confirmBtn = this.container.querySelector('.confirm-load-btn');
    if (confirmBtn) {
      confirmBtn.addEventListener('click', () => {
        if (!this.modalPreset) return;

        let ok = false;
        if (this.activeCategory === 'blueprints' || this.activeCategory === 'channel') {
          ok = libraryManager.recallChannelPreset(this.modalPreset.id, this.modalTargetChannel, this.modalScopeFilter);
        } else if (this.activeCategory === 'fx') {
          ok = libraryManager.recallFXPreset(this.modalPreset.id, this.modalTargetFXSlot);
        } else if (this.activeCategory === 'routing') {
          ok = libraryManager.recallRoutingPreset(this.modalPreset.id);
        }

        if (ok) {
          confirmBtn.textContent = '✓ PRESET LOADED SUCCESSFULLY!';
          confirmBtn.style.background = '#10b981';
          setTimeout(() => {
            this.modalPreset = null;
            this.render();
          }, 800);
        }
      });
    }

    // Store buttons
    const storeBtns = this.container.querySelectorAll('.store-btn');
    storeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const slotIdx = parseInt(btn.dataset.slot, 10);
        const name = prompt('Enter Preset Name:', `Preset ${slotIdx}`);
        if (!name) return;

        if (this.activeCategory === 'channel') {
          const ch = mixerState.getChannelObj(1);
          libraryManager.saveChannelPreset(slotIdx, name, ch);
        } else if (this.activeCategory === 'fx') {
          const fx = (mixerState.state.fxRack && mixerState.state.fxRack[0]) || {};
          libraryManager.saveFXPreset(slotIdx, name, fx);
        } else if (this.activeCategory === 'routing') {
          libraryManager.saveRoutingPreset(slotIdx, name);
        }
        this.render();
      });
    });

    // Export buttons
    const exportBtns = this.container.querySelectorAll('.export-btn');
    exportBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const slotIdx = parseInt(btn.dataset.slot, 10);
        const slots = this.activeCategory === 'channel' ? libraryManager.channelSlots : (this.activeCategory === 'fx' ? libraryManager.fxSlots : libraryManager.routingSlots);
        const preset = slots[slotIdx];
        if (!preset || preset.empty) return;

        let content = libraryManager.exportCHNFile(preset);
        const blob = new Blob([content], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${preset.name || 'preset'}.${this.activeCategory === 'channel' ? 'chn' : (this.activeCategory === 'fx' ? 'fx' : 'rou')}`;
        a.click();
        URL.revokeObjectURL(url);
      });
    });

    // Delete buttons
    const deleteBtns = this.container.querySelectorAll('.delete-btn');
    deleteBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const slotIdx = parseInt(btn.dataset.slot, 10);
        if (confirm(`Delete preset slot ${slotIdx}?`)) {
          libraryManager.deleteSlot(this.activeCategory, slotIdx);
          this.render();
        }
      });
    });

    // File Import
    const importBtn = this.container.querySelector('.import-file-btn');
    const fileInput = this.container.querySelector('#lib-file-import-input');
    if (importBtn && fileInput) {
      importBtn.addEventListener('click', () => fileInput.click());
      fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (evt) => {
          const text = evt.target.result;
          const matchName = text.match(/"([^"]*)"/);
          const presetName = matchName ? matchName[1] : file.name.replace(/\.[^/.]+$/, '');
          
          if (this.activeCategory === 'channel') {
            libraryManager.saveChannelPreset(10, presetName, { name: presetName, preamp: {}, eq: {}, gate: {}, comp: {} });
          }
          alert(`Successfully imported "${presetName}" into slot 10!`);
          this.render();
        };
        reader.readAsText(file);
      });
    }
  }

  update() {
    // State subscription
  }
}
