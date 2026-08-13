import { mixerState } from '../../core/mixerState.js';
import { sceneManager } from '../../core/sceneManager.js';
import { escapeHtml } from '../../core/domSafe.js';

export class SceneManagementView {
  constructor(containerEl) {
    this.container = containerEl;
    this.unsubscribe = null;
    this.selectedIdx = 0;
    this.statusMsg = '';
  }

  mount() {
    this.render();
    this.unsubscribe = mixerState.subscribe(() => this.updateSafes());
  }

  unmount() {
    if (this.unsubscribe) this.unsubscribe();
    this.container.innerHTML = '';
  }

  _setStatus(msg) {
    this.statusMsg = msg || '';
    const el = this.container.querySelector('#scene-status-msg');
    if (el) el.textContent = this.statusMsg;
  }

  render() {
    const scenes = sceneManager.getSceneList();
    const safes = mixerState.state.recallSafe || {};

    const rows = scenes.map((row) => {
      const selected = row.index === this.selectedIdx;
      const hasData = !!row.name;
      return `
      <tr data-scene-idx="${row.index}" style="background-color: ${selected ? 'var(--accent-orange)' : 'transparent'}; color: ${selected ? '#000' : 'inherit'}; border-bottom: 1px solid var(--border-subtle); cursor:pointer;">
        <td style="padding: 8px 12px; opacity: 0.7;">${escapeHtml(row.id)}</td>
        <td style="padding: 8px 12px; font-weight: ${selected ? '700' : '400'};">${escapeHtml(row.name || '')}</td>
        <td style="padding: 8px 12px; opacity: 0.7;">${hasData ? 'Local slot' : ''}</td>
        <td style="padding: 8px 12px; opacity: 0.7;">${hasData ? 'Saved' : 'Empty'}</td>
        <td style="padding: 8px 12px;" colspan="8"></td>
      </tr>`;
    }).join('');

    const safeBtn = (key, label) => {
      const on = !!safes[key];
      return `<button class="strip-btn recall-safe-btn ${on ? 'active' : ''}" data-safe="${key}" style="padding: 4px 12px; height: auto; background: ${on ? 'var(--accent-green)' : 'transparent'}; color: ${on ? '#000' : 'var(--text-muted)'}; font-weight:800; border-radius: 4px;">${escapeHtml(label)}</button>`;
    };

    this.container.innerHTML = `
      <div style="padding: 20px; font-family: var(--font-main);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; gap:12px; flex-wrap:wrap;">
          <h3 style="margin: 0; font-size: 13px; font-weight: 500; letter-spacing: 1px; color: #fff;">SCENE MANAGEMENT</h3>
          <div style="display: flex; gap: 8px; align-items: center; flex-wrap:wrap;">
            <span style="font-size: 11px; font-weight:700; color: var(--accent-orange); font-family:var(--font-mono);">RECALL SAFES:</span>
            ${safeBtn('routing', 'Routing Patch')}
            ${safeBtn('talkback', 'Talkback/Mon')}
            ${safeBtn('matrixEq', 'Matrix Out EQ')}
            ${safeBtn('masterSetup', 'Master Setup')}
          </div>
        </div>

        <div style="display:flex; gap:8px; margin-bottom:12px; flex-wrap:wrap; align-items:center;">
          <input id="scene-name-input" type="text" placeholder="Scene name" style="flex:1; min-width:160px; padding:8px 10px; background:#111; color:#fff; border:1px solid var(--border-subtle); border-radius:4px; font-weight:700;">
          <button id="btn-scene-save" class="action-btn" style="background:var(--accent-blue); color:#fff; border:none;">Save Slot</button>
          <button id="btn-scene-load" class="action-btn">Recall Slot</button>
          <button id="btn-scene-export" class="action-btn">Export .scn</button>
          <button id="btn-scene-import" class="action-btn">Import .scn</button>
          <span id="scene-status-msg" style="font-size:11px; color:var(--text-muted); font-family:var(--font-mono);"></span>
        </div>

        <div style="background: var(--bg-surface-2); border-radius: 6px; overflow: auto; max-height: 60vh; border: 1px solid var(--border-subtle);">
          <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">
            <thead style="background: rgba(255,255,255,0.03); border-bottom: 1px solid var(--border-subtle); position:sticky; top:0;">
              <tr>
                <th style="padding: 10px 12px; font-weight: 500; color: var(--text-muted);">ID</th>
                <th style="padding: 10px 12px; font-weight: 500; color: var(--text-muted);">NAME</th>
                <th style="padding: 10px 12px; font-weight: 500; color: var(--text-muted);">SOURCE</th>
                <th style="padding: 10px 12px; font-weight: 500; color: var(--text-muted);">STATUS</th>
                <th style="padding: 10px 12px; font-weight: 500; color: var(--text-muted);" colspan="8">NOTES</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>
    `;

    this._bindEvents();
    this._setStatus(this.statusMsg);
  }

  _bindEvents() {
    this.container.querySelectorAll('[data-scene-idx]').forEach((row) => {
      row.addEventListener('click', () => {
        this.selectedIdx = parseInt(row.dataset.sceneIdx, 10);
        const scene = sceneManager.getScenes()[this.selectedIdx];
        const nameInput = this.container.querySelector('#scene-name-input');
        if (nameInput) nameInput.value = scene?.name || `Scene ${String(this.selectedIdx).padStart(2, '0')}`;
        this.render();
      });
    });

    this.container.querySelectorAll('.recall-safe-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const key = btn.dataset.safe;
        if (!mixerState.state.recallSafe) mixerState.state.recallSafe = {};
        mixerState.state.recallSafe[key] = !mixerState.state.recallSafe[key];
        mixerState.notify();
        this.render();
      });
    });

    this.container.querySelector('#btn-scene-save')?.addEventListener('click', () => {
      const name = this.container.querySelector('#scene-name-input')?.value?.trim()
        || `Scene ${String(this.selectedIdx).padStart(2, '0')}`;
      sceneManager.saveScene(this.selectedIdx, name);
      this._setStatus(`Saved slot ${String(this.selectedIdx).padStart(2, '0')}: ${name}`);
      this.render();
    });

    this.container.querySelector('#btn-scene-load')?.addEventListener('click', () => {
      const scenes = sceneManager.getScenes();
      if (!scenes[this.selectedIdx]) {
        this._setStatus(`Slot ${String(this.selectedIdx).padStart(2, '0')} is empty`);
        return;
      }
      sceneManager.loadScene(this.selectedIdx);
      this._setStatus(`Recalled slot ${String(this.selectedIdx).padStart(2, '0')}`);
      this.render();
    });

    this.container.querySelector('#btn-scene-export')?.addEventListener('click', async () => {
      try {
        const result = await sceneManager.exportCurrentScene(this.selectedIdx);
        if (result?.canceled) {
          this._setStatus('Export canceled');
          return;
        }
        if (result?.ok) {
          this._setStatus(result.path ? `Exported .scn → ${result.path}` : 'Exported .scn');
          return;
        }
        this._setStatus('Export failed');
      } catch (err) {
        console.error(err);
        this._setStatus(`Export failed: ${err.message || err}`);
      }
    });

    this.container.querySelector('#btn-scene-import')?.addEventListener('click', async () => {
      try {
        const result = await sceneManager.importSceneFromDialog();
        if (result?.canceled) {
          this._setStatus('Import canceled');
          return;
        }
        this._setStatus(result?.ok ? 'Imported .scn into mixer state' : `Import failed: ${result?.error || 'unknown'}`);
        this.render();
      } catch (err) {
        console.error(err);
        this._setStatus(`Import failed: ${err.message || err}`);
      }
    });
  }

  updateSafes() {
    // Re-render safe button styles without losing selection if table is open
    if (!this.container.querySelector('#btn-scene-save')) return;
    this.render();
  }

  update() {
    this.updateSafes();
  }
}
