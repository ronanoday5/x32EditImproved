/* ==========================================================================
   CONNECT DIALOG WITH AGENT 1 (INSPECTOR), AGENT 2 (PORT GUARD), AGENT 7 (SYNC GUARD)
   ========================================================================== */

import { mixerState } from '../../core/mixerState.js';
import { NetworkInspector } from '../../core/networkInspector.js';
import { PortGuardOverlay } from './PortGuardOverlay.js';
import { SyncGuardModal } from './SyncGuardModal.js';
import { setText } from '../../core/domSafe.js';

export class ConnectDialogComponent {
  constructor(options = {}) {
    this.container = null;
    this.unsubscribe = null;
    this.onClose = typeof options.onClose === 'function' ? options.onClose : null;
  }

  mount(containerEl) {
    this.container = containerEl;
    this.render();
    this.unsubscribe = mixerState.subscribe(() => this.update());
    this.update();
  }

  unmount() {
    if (this.unsubscribe) this.unsubscribe();
    if (this.container) this.container.innerHTML = '';
  }

  _closeDialog() {
    if (this.onClose) {
      this.onClose();
      return;
    }
    if (this.container) this.container.style.display = 'none';
  }

  _setStatusParts(msgEl, parts) {
    if (!msgEl) return;
    msgEl.textContent = '';
    parts.forEach((part, idx) => {
      if (idx > 0) msgEl.appendChild(document.createElement('br'));
      const span = document.createElement('span');
      if (part.bold) span.style.fontWeight = '800';
      if (part.color) span.style.color = part.color;
      span.textContent = part.text;
      msgEl.appendChild(span);
    });
  }

  render() {
    this.container.innerHTML = `
      <div class="connect-dialog-overlay" style="position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: rgba(0,0,0,0.85); backdrop-filter:blur(6px); display: flex; align-items: center; justify-content: center; z-index: 9999;">
        <div class="connect-dialog glass-panel" style="padding: 24px; width: 480px; max-width: 92%; background:#141619; border:1px solid var(--accent-orange); border-radius:10px;">
          
          <!-- Header -->
          <div style="border-bottom:1px solid var(--border-subtle); padding-bottom:10px; margin-bottom:16px;">
            <h3 style="margin:0; font-size:16px; font-weight:800; color:#fff; font-family:var(--font-mono);">CONSOLE NETWORK & OSC SETUP</h3>
            <p style="margin:8px 0 0; font-size:11px; color:var(--text-muted); line-height:1.4;">
              Hardware OSC sync is not available in this build. Use Virtual Simulator Mode for offline editing.
            </p>
          </div>

          <!-- Hardware Port Guard Banner (Agent 2) -->
          ${PortGuardOverlay.renderBanner()}
          
          <!-- IP Input & Diagnostic Row (Agent 1) -->
          <div style="margin-bottom: 15px;">
            <label style="font-size:11px; font-weight:700; color:var(--accent-orange); font-family:var(--font-mono);">CONSOLE ETHERNET IP TARGET:</label>
            <div style="display:flex; gap:8px; margin-top:4px;">
              <input type="text" class="ip-input" value="192.168.1.150" placeholder="192.168.1.150" style="flex:1; padding: 8px; background: #111; color: #fff; border: 1px solid var(--border-subtle); border-radius: 4px; font-family:var(--font-mono); font-size:12px;">
              <button class="diag-btn strip-btn" style="padding:8px 12px; font-size:10px; font-weight:800; border-color:var(--accent-cyan);">RUN DIAGNOSTIC</button>
            </div>
          </div>
          
          <!-- Mode Selection -->
          <div style="margin-bottom: 15px;">
            <label style="font-size:11px; font-weight:700; color:var(--accent-cyan); font-family:var(--font-mono);">CONNECTION PROTOCOL:</label>
            <div style="display: flex; gap: 14px; margin-top: 5px; font-size:11px; color:#fff;">
              <label style="cursor:pointer; display:flex; align-items:center; gap:4px;"><input type="radio" name="conn_mode" value="virtual" checked> Virtual Simulator Mode</label>
              <label style="cursor:pointer; display:flex; align-items:center; gap:4px;"><input type="radio" name="conn_mode" value="hardware"> Physical Hardware (OSC UDP — preview only)</label>
            </div>
          </div>

          <!-- Status / Diagnostic Feedback Banner -->
          <div class="status-msg" style="margin-bottom: 16px; padding:8px 12px; border-radius:4px; background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.05); font-size: 11px; font-family:var(--font-mono); line-height:1.4;">
            Ready to connect.
          </div>

          <div style="display: flex; justify-content: flex-end; gap: 10px;">
            <button class="close-btn strip-btn" style="padding:8px 16px;">Cancel</button>
            <button class="connect-btn strip-btn active" style="padding:8px 20px; font-weight:800; background:#10b981; color:#000;">CONNECT & SYNC</button>
          </div>
        </div>
      </div>
    `;

    const diagBtn = this.container.querySelector('.diag-btn');
    if (diagBtn) {
      diagBtn.addEventListener('click', () => {
        const targetIp = this.container.querySelector('.ip-input').value || '192.168.1.150';
        const msgEl = this.container.querySelector('.status-msg');
        setText(msgEl, 'Scanning network interfaces...');

        const check = NetworkInspector.inspectConnection('192.168.1.50', targetIp);
        NetworkInspector.runPingDiagnostic(targetIp).then(pingRes => {
          this._setStatusParts(msgEl, [
            {
              bold: true,
              color: check.subnetMatch ? '#10b981' : '#f59e0b',
              text: `${check.subnetMatch ? 'SUBNET MATCH' : 'SUBNET WARNING'}: ${check.message}`
            },
            {
              color: pingRes.ok ? '#10b981' : '#ef4444',
              text: pingRes.message
            }
          ]);
        });
      });
    }

    this.container.querySelector('.close-btn').addEventListener('click', () => {
      this._closeDialog();
    });

    this.container.querySelector('.connect-btn').addEventListener('click', () => {
      const ip = this.container.querySelector('.ip-input').value || '192.168.1.150';
      const mode = this.container.querySelector('input[name="conn_mode"]:checked').value;

      SyncGuardModal.renderModal(
        () => {
          mixerState.state.connectionMode = mode;
          mixerState.state.mixerIp = ip;
          mixerState.state.connected = mode === 'virtual';
          mixerState.notify();
          this._closeDialog();
        },
        () => {
          mixerState.state.connectionMode = mode;
          mixerState.state.mixerIp = ip;
          mixerState.state.connected = mode === 'virtual';
          mixerState.notify();
          this._closeDialog();
        },
        () => {}
      );
    });
  }

  update() {
    if (!this.container) return;
    const state = mixerState.state;
    const msgEl = this.container.querySelector('.status-msg');

    if (msgEl && state.connected) {
      this._setStatusParts(msgEl, [
        {
          bold: true,
          color: '#10b981',
          text: `${state.connectionMode === 'virtual' ? 'VIRTUAL MODE' : 'CONNECTED (local flags only)'}: ${state.mixerIp}`
        }
      ]);
    }
  }
}
