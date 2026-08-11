import { mixerState } from '../../core/mixerState.js';

export class SceneSafesView {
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
      selected: i === 0
    }));

    const checkIcon = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`;

    const rows = data.map(row => `
      <tr style="background-color: ${row.selected ? 'var(--accent-red)' : 'transparent'}; color: ${row.selected ? '#fff' : 'inherit'}; border-bottom: 1px solid var(--border-subtle);">
        <td style="padding: 8px 12px; opacity: 0.7;">${row.id}</td>
        <td style="padding: 8px 12px;">${row.name}</td>
        <td style="padding: 8px 12px; text-align: center;">${checkIcon}</td>
        <td style="padding: 8px 12px; text-align: center;">${checkIcon}</td>
        <td style="padding: 8px 12px; text-align: center;">${checkIcon}</td>
        <td style="padding: 8px 12px; text-align: center;">${checkIcon}</td>
        <td style="padding: 8px 12px; text-align: center;">${checkIcon}</td>
        <td style="padding: 8px 12px; text-align: center;">${checkIcon}</td>
        <td style="padding: 8px 12px; text-align: center;">${checkIcon}</td>
        <td style="padding: 8px 12px; text-align: center;">${checkIcon}</td>
      </tr>
    `).join('');

    this.container.innerHTML = `
      <div style="padding: 20px; font-family: var(--font-main);">
        <div style="display: flex; justify-content: center; margin-bottom: 12px;">
          <h3 style="margin: 0; font-size: 14px; font-weight: 500; letter-spacing: 1px; color: #fff;">Scene Safes</h3>
        </div>
        <div style="background: var(--bg-surface-2); border-radius: 6px; overflow: hidden; border: 1px solid var(--border-subtle);">
          <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">
            <thead style="background: rgba(255,255,255,0.03); border-bottom: 1px solid var(--border-subtle);">
              <tr>
                <th style="padding: 10px 12px; font-weight: 500; color: var(--text-muted);">#</th>
                <th style="padding: 10px 12px; font-weight: 500; color: var(--text-muted);">Name</th>
                <th style="padding: 10px 12px; font-weight: 500; color: var(--text-muted); text-align: center;">Routing I/O</th>
                <th style="padding: 10px 12px; font-weight: 500; color: var(--text-muted); text-align: center;">Output Patch</th>
                <th style="padding: 10px 12px; font-weight: 500; color: var(--text-muted); text-align: center;">Preamp (HA)</th>
                <th style="padding: 10px 12px; font-weight: 500; color: var(--text-muted); text-align: center;">Configuration</th>
                <th style="padding: 10px 12px; font-weight: 500; color: var(--text-muted); text-align: center;">Output Patch (trre)</th>
                <th style="padding: 10px 12px; font-weight: 500; color: var(--text-muted); text-align: center;">Configuration</th>
                <th style="padding: 10px 12px; font-weight: 500; color: var(--text-muted); text-align: center;">Modifier Data</th>
                <th style="padding: 10px 12px; font-weight: 500; color: var(--text-muted); text-align: center;">Other</th>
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
