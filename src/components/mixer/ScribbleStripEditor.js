/* ==========================================================================
   SCRIBBLE STRIP MODAL EDITOR
   ========================================================================== */

import { mixerState } from '../../core/mixerState.js';
import { escapeHtml, setInputValue } from '../../core/domSafe.js';

export class ScribbleStripEditorModal {
  constructor(modalOverlayEl) {
    this.overlay = modalOverlayEl;
    this.currentChannel = null;
  }

  open(channelObj) {
    this.currentChannel = channelObj;
    this.render();
    this.overlay.classList.remove('hidden');
  }

  close() {
    this.overlay.classList.add('hidden');
    this.overlay.innerHTML = '';
  }

  render() {
    const ch = this.currentChannel;
    if (!ch) return;

    const colors = [
      { id: 0, name: 'OFF' },
      { id: 1, name: 'RED' },
      { id: 2, name: 'GREEN' },
      { id: 3, name: 'YELLOW' },
      { id: 4, name: 'BLUE' },
      { id: 5, name: 'MAGENTA' },
      { id: 6, name: 'CYAN' },
      { id: 7, name: 'WHITE' },
      { id: 8, name: 'OFFi' },
      { id: 9, name: 'RDi' },
      { id: 10, name: 'GNi' },
      { id: 11, name: 'YEi' },
      { id: 12, name: 'BLi' },
      { id: 13, name: 'MGi' },
      { id: 14, name: 'CYi' },
      { id: 15, name: 'WHi' }
    ];

    this.overlay.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <div class="modal-title">Edit Scribble Strip - CH ${escapeHtml(ch.num)}</div>
          <button class="close-btn" id="modal-close-btn">✕</button>
        </div>

        <div style="display:flex; flex-direction:column; gap:12px">
          <!-- Text Name Input -->
          <div style="display:flex; flex-direction:column; gap:4px">
            <label style="font-size:11px; font-weight:700; color:var(--text-muted)">CHANNEL NAME</label>
            <input type="text" id="scribble-name-input"
                   style="background:var(--bg-surface-2); border:1px solid var(--border-accent); color:#fff; padding:8px 12px; border-radius:6px; font-weight:700; font-size:14px">
          </div>

          <!-- Color Swatch Palette -->
          <div style="display:flex; flex-direction:column; gap:4px">
            <label style="font-size:11px; font-weight:700; color:var(--text-muted)">HARDWARE STRIP COLOR</label>
            <div class="color-swatch-grid">
              ${colors.map((c) => `
                <div class="color-swatch ${ch.color === c.id ? 'selected' : ''}" 
                     data-color-id="${c.id}" 
                     style="background-color: var(--color-strip-${c.id % 8}); color: ${c.id >= 8 ? '#000' : 'inherit'}; border: ${c.id >= 8 ? '2px solid #fff' : 'none'};">
                  ${escapeHtml(c.name)}
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:12px">
          <button class="action-btn" id="modal-cancel-btn">Cancel</button>
          <button class="action-btn" id="modal-save-btn" style="background:var(--accent-blue); color:#fff; border:none">Save Changes</button>
        </div>
      </div>
    `;

    setInputValue(this.overlay.querySelector('#scribble-name-input'), ch.name || '');
    this.bindEvents();
  }

  bindEvents() {
    const closeBtn = this.overlay.querySelector('#modal-close-btn');
    const cancelBtn = this.overlay.querySelector('#modal-cancel-btn');
    const saveBtn = this.overlay.querySelector('#modal-save-btn');

    const handleClose = () => this.close();
    closeBtn.addEventListener('click', handleClose);
    cancelBtn.addEventListener('click', handleClose);

    // Color Swatch selector
    let selectedColorId = this.currentChannel.color;
    const swatches = this.overlay.querySelectorAll('.color-swatch');
    swatches.forEach((swatch) => {
      swatch.addEventListener('click', () => {
        swatches.forEach((s) => s.classList.remove('selected'));
        swatch.classList.add('selected');
        selectedColorId = parseInt(swatch.dataset.colorId, 10);
      });
    });

    // Save button
    saveBtn.addEventListener('click', () => {
      const nameInput = this.overlay.querySelector('#scribble-name-input');
      let newName = nameInput.value.trim() || `Ch ${this.currentChannel.num}`;
      
      // Limit to 12 chars and strip control characters
      newName = newName.substring(0, 12).replace(/[\x00-\x1F\x7F-\x9F]/g, '');
      
      this.currentChannel.name = newName;
      this.currentChannel.color = selectedColorId;
      mixerState.notify();
      this.close();
    });
  }
}
