/* ==========================================================================
   AGENT 7: BI-DIRECTIONAL SAFETY-LOCKED SYNC ENGINE
   ========================================================================== */

export class SyncGuardModal {
  static renderModal(onPullConfirm, onPushConfirm, onCancel) {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.style.cssText = `
      position:fixed; inset:0; background:rgba(0,0,0,0.85); backdrop-filter:blur(6px);
      display:flex; align-items:center; justify-content:center; z-index:10000; padding:20px;
    `;

    backdrop.innerHTML = `
      <div class="glass-panel" style="width:100%; max-width:540px; padding:24px; border-radius:10px; background:#141619; border:1px solid var(--accent-orange); box-shadow:0 0 30px rgba(0,0,0,0.8); display:flex; flex-direction:column; gap:16px;">
        
        <!-- Header -->
        <div style="border-bottom:1px solid var(--border-subtle); padding-bottom:10px;">
          <span style="font-size:10px; font-weight:800; color:var(--accent-orange); font-family:var(--font-mono); letter-spacing:1px;">CONSOLE SYNCHRONIZATION GUARD</span>
          <h3 style="margin:4px 0 0 0; font-size:16px; font-weight:800; color:#fff;">SELECT DATA SYNC DIRECTION</h3>
        </div>

        <!-- Direction Option 1: PULL (Default Safe) -->
        <div class="sync-card pull-card" style="padding:14px; background:rgba(16,185,129,0.1); border:1.5px solid #10b981; border-radius:8px; cursor:pointer; display:flex; align-items:center; justify-content:space-between; gap:12px;">
          <div>
            <div style="font-weight:800; color:#10b981; font-size:13px; font-family:var(--font-mono);">📥 PULL FROM CONSOLE → TO PC (RECOMMENDED)</div>
            <div style="font-size:11px; color:#ddd; margin-top:2px;">Loads live board mix state into app. Protects physical console settings.</div>
          </div>
          <button class="strip-btn pull-btn" style="padding:8px 16px; background:#10b981; color:#000; font-weight:900; font-size:11px; border:none; border-radius:6px;">PULL NOW</button>
        </div>

        <!-- Direction Option 2: PUSH (Hold to Confirm Safety Lock) -->
        <div class="sync-card push-card" style="padding:14px; background:rgba(239,68,68,0.08); border:1.5px solid rgba(239,68,68,0.4); border-radius:8px; display:flex; align-items:center; justify-content:space-between; gap:12px;">
          <div>
            <div style="font-weight:800; color:#ef4444; font-size:13px; font-family:var(--font-mono);">📤 PUSH FROM PC → TO CONSOLE (CAUTION)</div>
            <div style="font-size:11px; color:#ddd; margin-top:2px;">Overwrites physical board with offline app state. Hold 2s to unlock.</div>
          </div>
          <button class="strip-btn push-btn" style="padding:8px 16px; background:#ef4444; color:#fff; font-weight:900; font-size:11px; border:none; border-radius:6px; position:relative; overflow:hidden;">
            <span class="push-btn-text">PRESS & HOLD 2S</span>
          </button>
        </div>

        <div style="text-align:right; margin-top:4px;">
          <button class="strip-btn cancel-sync-btn" style="padding:6px 14px; font-size:11px;">CANCEL SYNC</button>
        </div>

      </div>
    `;

    document.body.appendChild(backdrop);

    // Event Bindings
    backdrop.querySelector('.pull-btn').addEventListener('click', () => {
      document.body.removeChild(backdrop);
      if (onPullConfirm) onPullConfirm();
    });

    backdrop.querySelector('.cancel-sync-btn').addEventListener('click', () => {
      document.body.removeChild(backdrop);
      if (onCancel) onCancel();
    });

    // Hold-to-confirm for PUSH
    const pushBtn = backdrop.querySelector('.push-btn');
    let holdTimer = null;
    pushBtn.addEventListener('mousedown', () => {
      pushBtn.querySelector('.push-btn-text').textContent = 'HOLDING (2S)...';
      holdTimer = setTimeout(() => {
        document.body.removeChild(backdrop);
        if (onPushConfirm) onPushConfirm();
      }, 1800);
    });

    const cancelHold = () => {
      if (holdTimer) clearTimeout(holdTimer);
      holdTimer = null;
      pushBtn.querySelector('.push-btn-text').textContent = 'PRESS & HOLD 2S';
    };

    pushBtn.addEventListener('mouseup', cancelHold);
    pushBtn.addEventListener('mouseleave', cancelHold);
  }
}
