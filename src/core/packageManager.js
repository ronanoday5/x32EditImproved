/* ==========================================================================
   AGENT 8: TRANSPARENT PRESET & SHOW PACKAGE MANAGER
   ========================================================================== */

import { mixerState } from './mixerState.js';
import { libraryManager } from './libraryManager.js';

export class PackageManager {
  static exportShowPackage() {
    const showData = {
      version: '4.13',
      exportDate: new Date().toISOString(),
      scenes: localStorage.getItem('x32_scenes') || '[]',
      channelPresets: libraryManager.channelSlots,
      fxPresets: libraryManager.fxSlots,
      routingPresets: libraryManager.routingSlots,
      state: mixerState.state
    };

    const json = JSON.stringify(showData, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `X32_Full_Show_Package_${new Date().toISOString().slice(0, 10)}.show.json`;
    a.click();
    URL.revokeObjectURL(url);
  }
}
