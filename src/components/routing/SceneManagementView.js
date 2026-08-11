import { mixerState } from '../../core/mixerState.js';

export class SceneManagementView {
  constructor(containerEl) {
    this.container = containerEl;
    this.unsubscribe = null;
  }

  mount() {
    this.render();
    this.unsubscribe = mixerState.subscribe(() => this.update());
  }

  unmount() {
    if (this.unsubscribe) this.unsubscribe();
    this.container.innerHTML = '';
  }

  render() {
    // Default state: 100 blank scene slots (00 to 99)
    const data = Array.from({ length: 100 }, (_, i) => ({
      id: String(i).padStart(2, '0'),
      name: '',
      importData: '',
      status: '',
      selected: i === 0
    }));

    const rows = data.map(row => `
      <tr style="background-color: ${row.selected ? 'var(--accent-orange)' : 'transparent'}; color: ${row.selected ? '#000' : 'inherit'}; border-bottom: 1px solid var(--border-subtle);">
        <td style="padding: 8px 12px; opacity: 0.7;">${row.id}</td>
        <td style="padding: 8px 12px; font-weight: ${row.selected ? '700' : '400'};">${row.name}</td>
        <td style="padding: 8px 12px; opacity: 0.7;">${row.importData}</td>
        <td style="padding: 8px 12px; opacity: 0.7;">${row.status}</td>
        <td style="padding: 8px 12px; border-left: 1px solid rgba(255,255,255,0.05);"></td>
        <td style="padding: 8px 12px; border-left: 1px solid rgba(255,255,255,0.05);"></td>
        <td style="padding: 8px 12px; border-left: 1px solid rgba(255,255,255,0.05);"></td>
        <td style="padding: 8px 12px; border-left: 1px solid rgba(255,255,255,0.05);"></td>
        <td style="padding: 8px 12px; border-left: 1px solid rgba(255,255,255,0.05);"></td>
        <td style="padding: 8px 12px; border-left: 1px solid rgba(255,255,255,0.05);"></td>
        <td style="padding: 8px 12px; border-left: 1px solid rgba(255,255,255,0.05);"></td>
        <td style="padding: 8px 12px; border-left: 1px solid rgba(255,255,255,0.05);"></td>
      </tr>
    `).join('');

    this.container.innerHTML = `
      <div style="padding: 20px; font-family: var(--font-main);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
          <h3 style="margin: 0; font-size: 13px; font-weight: 500; letter-spacing: 1px; color: #fff;">SCENE MANAGEMENT & RECALL SAFE AUDITOR</h3>
          <div style="display: flex; gap: 8px; align-items: center;">
            <span style="font-size: 11px; font-weight:700; color: var(--accent-orange); font-family:var(--font-mono);">RECALL SAFES:</span>
            <button class="strip-btn recall-safe-btn active" data-safe="routing" style="padding: 4px 12px; height: auto; background: var(--accent-green); color: #000; font-weight:800; border-radius: 4px;">🔒 Routing Patch</button>
            <button class="strip-btn recall-safe-btn active" data-safe="talkback" style="padding: 4px 12px; height: auto; background: var(--accent-green); color: #000; font-weight:800; border-radius: 4px;">🔒 Talkback/Mon</button>
            <button class="strip-btn recall-safe-btn active" data-safe="matrixEq" style="padding: 4px 12px; height: auto; background: var(--accent-green); color: #000; font-weight:800; border-radius: 4px;">🔒 Matrix Out EQ</button>
            <button class="strip-btn recall-safe-btn active" data-safe="masterSetup" style="padding: 4px 12px; height: auto; background: var(--accent-green); color: #000; font-weight:800; border-radius: 4px;">🔒 Master Setup</button>
          </div>
        </div>
        <div style="background: var(--bg-surface-2); border-radius: 6px; overflow: hidden; border: 1px solid var(--border-subtle);">
          <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">
            <thead style="background: rgba(255,255,255,0.03); border-bottom: 1px solid var(--border-subtle);">
              <tr>
                <th style="padding: 10px 12px; font-weight: 500; color: var(--text-muted);">ID</th>
                <th style="padding: 10px 12px; font-weight: 500; color: var(--text-muted);">NAME</th>
                <th style="padding: 10px 12px; font-weight: 500; color: var(--text-muted);">IMPORT DATA</th>
                <th style="padding: 10px 12px; font-weight: 500; color: var(--text-muted);">STATUS</th>
                <th style="padding: 10px 12px; font-weight: 500; color: var(--text-muted);">Chat ...</th>
                <th style="padding: 10px 12px; font-weight: 500; color: var(--text-muted);">MIDI</th>
                <th style="padding: 10px 12px; font-weight: 500; color: var(--text-muted);">ROUTING</th>
                <th style="padding: 10px 12px; font-weight: 500; color: var(--text-muted);">PANNING</th>
                <th style="padding: 10px 12px; font-weight: 500; color: var(--text-muted);">RECORDER</th>
                <th style="padding: 10px 12px; font-weight: 500; color: var(--text-muted);">MUTE GRP</th>
                <th style="padding: 10px 12px; font-weight: 500; color: var(--text-muted);">UTILITY</th>
                <th style="padding: 10px 12px; font-weight: 500; color: var(--text-muted);">Talk...</th>
              </tr>
            </thead>
            <tbody>
              ${rows}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  update() {
    // Dynamic updates can be applied here
  }
}
