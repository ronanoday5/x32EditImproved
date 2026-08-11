/* ==========================================================================
   X32 CHANNEL INSERT EDITOR COMPONENT
   ========================================================================== */

import { mixerState } from '../../core/mixerState.js';

export class InsertEditorComponent {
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
      <div class="insert-editor-container" style="flex:1; display:flex; flex-direction:column; padding:16px; gap:16px; background:var(--bg-surface-1); border-radius:8px; border:1px solid var(--border-subtle);">
        <div style="display:flex; align-items:center; justify-content:space-between;">
          <h3 style="margin:0; font-size:14px; font-weight:700; color:var(--text-bright); display:flex; align-items:center; gap:8px;">
            🔌 CHANNEL INSERT CONFIGURATION
          </h3>
          <button id="insert-on-btn" class="strip-btn" style="padding:6px 16px; font-weight:700; border-radius:4px; font-size:12px;">
            INSERT OFF
          </button>
        </div>

        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:16px;">
          <!-- Insert Position Selection (PRE / POST) -->
          <div style="background:var(--bg-surface-2); padding:12px; border-radius:6px; border:1px solid var(--border-subtle);">
            <label style="font-size:11px; font-weight:700; color:var(--text-muted); display:block; margin-bottom:8px;">INSERT TAP POSITION</label>
            <div style="display:flex; gap:8px;">
              <button id="insert-pos-pre" class="strip-btn" style="flex:1; padding:8px; font-size:11px; font-weight:700;">PRE (EQ/DYN)</button>
              <button id="insert-pos-post" class="strip-btn" style="flex:1; padding:8px; font-size:11px; font-weight:700;">POST (EQ/DYN)</button>
            </div>
          </div>

          <!-- Insert Source/FX Destination Selector -->
          <div style="background:var(--bg-surface-2); padding:12px; border-radius:6px; border:1px solid var(--border-subtle);">
            <label style="font-size:11px; font-weight:700; color:var(--text-muted); display:block; margin-bottom:8px;">INSERT DESTINATION / SOURCE</label>
            <select id="insert-sel-select" style="width:100%; background:var(--bg-base); color:#fff; border:1px solid var(--border-accent); padding:6px 10px; border-radius:4px; font-family:var(--font-mono); font-size:12px;">
              <option value="0">OFF</option>
              <optgroup label="FX Rack 1-4 (Internal Insert Processing)">
                <option value="1">FX 1L (Slot 1 Left)</option>
                <option value="2">FX 1R (Slot 1 Right)</option>
                <option value="3">FX 2L (Slot 2 Left)</option>
                <option value="4">FX 2R (Slot 2 Right)</option>
                <option value="5">FX 3L (Slot 3 Left)</option>
                <option value="6">FX 3R (Slot 3 Right)</option>
                <option value="7">FX 4L (Slot 4 Left)</option>
                <option value="8">FX 4R (Slot 4 Right)</option>
              </optgroup>
              <optgroup label="FX Rack 5-8">
                <option value="9">FX 5L</option>
                <option value="10">FX 5R</option>
                <option value="11">FX 6L</option>
                <option value="12">FX 6R</option>
                <option value="13">FX 7L</option>
                <option value="14">FX 7R</option>
                <option value="15">FX 8L</option>
                <option value="16">FX 8R</option>
              </optgroup>
              <optgroup label="Auxiliary Inputs">
                <option value="17">AUX 1</option>
                <option value="18">AUX 2</option>
                <option value="19">AUX 3</option>
                <option value="20">AUX 4</option>
                <option value="21">AUX 5</option>
                <option value="22">AUX 6</option>
              </optgroup>
            </select>
          </div>
        </div>

        <!-- Signal Path Diagram -->
        <div style="background:var(--bg-surface-2); padding:12px; border-radius:6px; border:1px solid var(--border-subtle); display:flex; align-items:center; justify-content:space-between; font-size:11px; font-family:var(--font-mono);">
          <span style="color:var(--text-muted);">IN PREAMP</span>
          <span>➔</span>
          <span id="diag-pre-insert" style="padding:2px 6px; border-radius:3px; background:rgba(255,255,255,0.05); color:var(--text-muted);">[INSERT PRE]</span>
          <span>➔</span>
          <span style="color:var(--text-bright);">EQ / DYNAMICS</span>
          <span>➔</span>
          <span id="diag-post-insert" style="padding:2px 6px; border-radius:3px; background:rgba(255,255,255,0.05); color:var(--text-muted);">[INSERT POST]</span>
          <span>➔</span>
          <span style="color:var(--accent-orange);">FADER / OUT</span>
        </div>
      </div>
    `;

    this.bindEvents();
  }

  bindEvents() {
    const onBtn = this.container.querySelector('#insert-on-btn');
    const preBtn = this.container.querySelector('#insert-pos-pre');
    const postBtn = this.container.querySelector('#insert-pos-post');
    const selSelect = this.container.querySelector('#insert-sel-select');

    onBtn.addEventListener('click', () => {
      const ch = this.getSelectedChannel();
      if (!ch) return;
      ch.insert = ch.insert || { on: false, pos: 0, sel: 0 };
      ch.insert.on = !ch.insert.on;
      mixerState.notify();
    });

    preBtn.addEventListener('click', () => {
      const ch = this.getSelectedChannel();
      if (!ch) return;
      ch.insert = ch.insert || { on: false, pos: 0, sel: 0 };
      ch.insert.pos = 0; // PRE
      mixerState.notify();
    });

    postBtn.addEventListener('click', () => {
      const ch = this.getSelectedChannel();
      if (!ch) return;
      ch.insert = ch.insert || { on: false, pos: 0, sel: 0 };
      ch.insert.pos = 1; // POST
      mixerState.notify();
    });

    selSelect.addEventListener('change', (e) => {
      const ch = this.getSelectedChannel();
      if (!ch) return;
      ch.insert = ch.insert || { on: false, pos: 0, sel: 0 };
      ch.insert.sel = parseInt(e.target.value, 10);
      if (ch.insert.sel > 0) ch.insert.on = true;
      mixerState.notify();
    });
  }

  getSelectedChannel() {
    const state = mixerState.getState();
    const chId = state.selectedChannelId;
    return state.channels.find(c => c.id === chId);
  }

  update() {
    const ch = this.getSelectedChannel();
    if (!ch) return;

    ch.insert = ch.insert || { on: false, pos: 0, sel: 0 };

    const onBtn = this.container.querySelector('#insert-on-btn');
    const preBtn = this.container.querySelector('#insert-pos-pre');
    const postBtn = this.container.querySelector('#insert-pos-post');
    const selSelect = this.container.querySelector('#insert-sel-select');
    const diagPre = this.container.querySelector('#diag-pre-insert');
    const diagPost = this.container.querySelector('#diag-post-insert');

    if (onBtn) {
      if (ch.insert.on) {
        onBtn.textContent = 'INSERT ON';
        onBtn.style.backgroundColor = 'var(--accent-orange)';
        onBtn.style.color = '#000';
      } else {
        onBtn.textContent = 'INSERT OFF';
        onBtn.style.backgroundColor = 'rgba(255,255,255,0.1)';
        onBtn.style.color = 'var(--text-muted)';
      }
    }

    if (preBtn && postBtn) {
      if (ch.insert.pos === 0) {
        preBtn.style.backgroundColor = 'var(--accent-cyan, #00f0ff)';
        preBtn.style.color = '#000';
        postBtn.style.backgroundColor = 'rgba(255,255,255,0.1)';
        postBtn.style.color = 'var(--text-muted)';
      } else {
        postBtn.style.backgroundColor = 'var(--accent-cyan, #00f0ff)';
        postBtn.style.color = '#000';
        preBtn.style.backgroundColor = 'rgba(255,255,255,0.1)';
        preBtn.style.color = 'var(--text-muted)';
      }
    }

    if (selSelect) {
      selSelect.value = String(ch.insert.sel || 0);
    }

    if (diagPre && diagPost) {
      if (ch.insert.on && ch.insert.pos === 0) {
        diagPre.style.background = 'var(--accent-orange)';
        diagPre.style.color = '#000';
        diagPre.style.fontWeight = '700';
        diagPost.style.background = 'rgba(255,255,255,0.05)';
        diagPost.style.color = 'var(--text-muted)';
      } else if (ch.insert.on && ch.insert.pos === 1) {
        diagPost.style.background = 'var(--accent-orange)';
        diagPost.style.color = '#000';
        diagPost.style.fontWeight = '700';
        diagPre.style.background = 'rgba(255,255,255,0.05)';
        diagPre.style.color = 'var(--text-muted)';
      } else {
        diagPre.style.background = 'rgba(255,255,255,0.05)';
        diagPre.style.color = 'var(--text-muted)';
        diagPost.style.background = 'rgba(255,255,255,0.05)';
        diagPost.style.color = 'var(--text-muted)';
      }
    }
  }
}
