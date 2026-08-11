/* ==========================================================================
   AGENT 2: HARDWARE PORT GUARD & USB ROUTING GUARDRAIL
   ========================================================================== */

export class PortGuardOverlay {
  static renderBanner() {
    return `
      <div class="port-guard-banner glass-panel" style="background:rgba(234,179,8,0.12); border:1px solid var(--accent-amber); padding:10px 14px; border-radius:6px; margin-bottom:14px; display:flex; align-items:flex-start; gap:10px; font-size:11px; color:#fff;">
        <span style="font-size:18px;">🔌</span>
        <div style="flex:1;">
          <span style="font-weight:800; color:var(--accent-yellow); font-family:var(--font-mono); display:block; margin-bottom:2px;">HARDWARE PORT GUARDRAIL</span>
          <span style="color:#ddd; line-height:1.4;">
            Remote mixing requires an <b>Ethernet cable plugged into the console's REMOTE port</b>. The rear square USB-B port on expansion cards (X-USB / X-UF / X-LIVE) is strictly for 32-channel DAW audio streaming, not OSC software control.
          </span>
        </div>
      </div>
    `;
  }
}
