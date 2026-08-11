/* ==========================================================================
   AGENT 6: FLUID GLASSMORPHIC UI & HIGH-DPI RESOLUTION SCALER
   ========================================================================== */

export class UIScaler {
  static init() {
    this.updateScale();
    window.addEventListener('resize', () => this.updateScale());
  }

  static updateScale() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const ratio = window.devicePixelRatio || 1;

    // Apply scale multiplier to CSS root variable
    let baseScale = 1.0;
    if (w >= 3840) baseScale = 1.4;       // 4K Ultra HD
    else if (w >= 2560) baseScale = 1.25;  // 1440p QHD
    else if (w < 1280) baseScale = 0.9;   // Compact Laptop

    document.documentElement.style.setProperty('--ui-scale', baseScale);
    document.documentElement.style.setProperty('--device-pixel-ratio', ratio);
  }
}
