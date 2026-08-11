/* ==========================================================================
   AGENT 3: ADAPTIVE FIRMWARE HANDSHAKE & SERIALIZATION SHIELD
   ========================================================================== */

export class FirmwareShield {
  constructor() {
    this.detectedVersion = '4.13';
    this.headerVersion = '#2.7#';
  }

  detectFromInfoString(infoStr = 'X32 v4.13') {
    const match = infoStr.match(/v?(\d+\.\d+)/i);
    if (match) {
      this.detectedVersion = match[1];
      const major = parseFloat(match[1]);
      if (major >= 4.0) {
        this.headerVersion = '#2.7#';
      } else {
        this.headerVersion = '#2.1#';
      }
    }
    return {
      version: this.detectedVersion,
      header: this.headerVersion,
      compatible: true
    };
  }

  getHeader() {
    return this.headerVersion;
  }
}

export const firmwareShield = new FirmwareShield();
